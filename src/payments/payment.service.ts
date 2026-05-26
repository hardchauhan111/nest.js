import {
	ForbiddenException,
	Injectable,
	NotFoundException,
} from '@nestjs/common';
import { PaymentStatus, Prisma } from '@prisma/client';
import { MockBankService } from '../bank/mock-bank.service';
import { StructuredLogger } from '../common/structured-logger.service';
import { PrismaService } from '../prisma/prisma.service';
import { CreatePaymentDto } from './dto';
import { getRetryDelay, isRetryableError } from './retry.service';

@Injectable()
export class PaymentService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly bank: MockBankService,
		private readonly logger: StructuredLogger,
	) {}
    
    async createPayment(userId: string, body: CreatePaymentDto, correlationId: string) {
		const startedAt = Date.now();

		if (body.idempotencyKey) {
			const existing = await this.prisma.payment.findUnique({
				where: { idempotencyKey: body.idempotencyKey },
				include: { histories: { orderBy: { createdAt: 'asc' } } },
			});
			if (existing) {
				if (existing.userId !== userId) {
					throw new ForbiddenException('Idempotency key belongs to another user');
				}
				return this.serializePayment(existing);
			}
		}

		const card = await this.prisma.card.findUnique({
			where: { token: body.cardToken },
		});

		if (!card || card.userId !== userId) {
			throw new NotFoundException('Card token was not found for this user');
		}

		const payment = await this.prisma.payment.create({
			data: {
				userId,
				cardId: card.id,
				amount: body.amount,
				currency: body.currency.toUpperCase(),
				status: PaymentStatus.INITIATED,
				idempotencyKey: body.idempotencyKey,
				correlationId,
				histories: {
					create: { currentState: PaymentStatus.INITIATED },
				},
			},
		});

		this.logger.log('info', 'payments', {
			eventType: 'PAYMENT_INITIATED',
			userId,
			transactionId: payment.id,
			correlationId,
			amount: body.amount,
			currency: body.currency.toUpperCase(),
		});

		await this.transition(payment.id, PaymentStatus.INITIATED, PaymentStatus.PROCESSING, {
			correlationId,
		});

		const processed = await this.authorizeWithRetry(payment.id, userId, card, body, correlationId);
		this.logger.log('info', 'payments', {
			eventType: 'PAYMENT_COMPLETED',
			userId,
			transactionId: processed.id,
			correlationId,
			duration: Date.now() - startedAt,
			status: processed.status,
		});

        return this.serializePayment(processed);
    }
    
    async getPayment(userId: string, id: string) {
		const payment = await this.prisma.payment.findFirst({
			where: { id, userId },
			include: { histories: { orderBy: { createdAt: 'asc' } } },
		});
		if (!payment) {
			throw new NotFoundException('Payment not found');
		}
        return this.serializePayment(payment);
    }

	async listPayments(userId: string) {
		const payments = await this.prisma.payment.findMany({
			where: { userId },
			include: { histories: { orderBy: { createdAt: 'asc' } } },
			orderBy: { createdAt: 'desc' },
			take: 50,
		});
		return payments.map((payment) => this.serializePayment(payment));
	}

	async metrics() {
		const [totalTransactions, captured, aggregate] = await Promise.all([
			this.prisma.payment.count(),
			this.prisma.payment.count({ where: { status: PaymentStatus.CAPTURED } }),
			this.prisma.payment.aggregate({ _avg: { retryCount: true } }),
		]);

		const completed = await this.prisma.payment.findMany({
			where: { status: { in: [PaymentStatus.CAPTURED, PaymentStatus.FAILED] } },
			select: { createdAt: true, updatedAt: true },
		});
		const averageResponseTime =
			completed.length === 0
				? 0
				: completed.reduce(
						(total, payment) => total + (payment.updatedAt.getTime() - payment.createdAt.getTime()),
						0,
					) / completed.length;

		return {
			totalTransactions,
			successRate: totalTransactions === 0 ? 0 : captured / totalTransactions,
			averageResponseTimeMs: Math.round(averageResponseTime),
			averageRetryCount: aggregate._avg.retryCount || 0,
		};
	}

	private async authorizeWithRetry(
		paymentId: string,
		userId: string,
		card: any,
		body: CreatePaymentDto,
		correlationId: string,
	) {
		let previousState: PaymentStatus = PaymentStatus.PROCESSING;

		for (let attempt = 1; attempt <= 4; attempt += 1) {
			const response = await this.bank.authorize({
				amount: body.amount,
				currency: body.currency.toUpperCase(),
				cardLast4: card.last4,
			});

			if (response.success) {
				await this.transition(paymentId, previousState, PaymentStatus.AUTHORIZED, {
					authorizationCode: response.authorizationCode,
					bankReference: response.bankReference,
					bankDuration: response.duration,
				});
				return this.transition(paymentId, PaymentStatus.AUTHORIZED, PaymentStatus.CAPTURED, {
					authorizationCode: response.authorizationCode,
					bankReference: response.bankReference,
				});
			}

			const retryable = isRetryableError(response.errorCode);
			if (!retryable || attempt === 4) {
				return this.transition(paymentId, previousState, PaymentStatus.FAILED, {
					errorCode: response.errorCode,
					errorMessage: response.errorMessage,
					retryCount: attempt - 1,
					bankDuration: response.duration,
				});
			}

			const delay = getRetryDelay(attempt);
			this.logger.log('warn', 'payments', {
				eventType: 'PAYMENT_RETRY_SCHEDULED',
				userId,
				transactionId: paymentId,
				correlationId,
				errorCode: response.errorCode,
				errorMessage: response.errorMessage,
				attempt,
				delay,
			});

			await this.transition(paymentId, previousState, PaymentStatus.RETRYING, {
				errorCode: response.errorCode,
				errorMessage: response.errorMessage,
				attempt,
				delay,
			});
			previousState = PaymentStatus.RETRYING;
			await this.sleep(delay);
			await this.transition(paymentId, PaymentStatus.RETRYING, PaymentStatus.PROCESSING, {
				attempt: attempt + 1,
			});
			previousState = PaymentStatus.PROCESSING;
		}
	}

	private async transition(
		paymentId: string,
		previousState: PaymentStatus,
		currentState: PaymentStatus,
		metadata: Record<string, unknown>,
	) {
		return this.prisma.payment.update({
			where: { id: paymentId },
			data: {
				status: currentState,
				authorizationCode: metadata.authorizationCode as string,
				bankReference: metadata.bankReference as string,
				errorCode: metadata.errorCode as string,
				errorMessage: metadata.errorMessage as string,
				retryCount: (metadata.retryCount as number) ?? undefined,
				histories: {
					create: {
						previousState,
						currentState,
						metadata: metadata as Prisma.InputJsonValue,
					},
				},
			},
			include: { histories: { orderBy: { createdAt: 'asc' } } },
		});
	}

	private serializePayment(payment: any) {
		return {
			id: payment.id,
			status: payment.status,
			amount: payment.amount?.toString?.() || payment.amount,
			currency: payment.currency,
			authorizationCode: payment.authorizationCode,
			bankReference: payment.bankReference,
			retryCount: payment.retryCount,
			idempotencyKey: payment.idempotencyKey,
			correlationId: payment.correlationId,
			errorCode: payment.errorCode,
			errorMessage: payment.errorMessage,
			createdAt: payment.createdAt,
			updatedAt: payment.updatedAt,
			history: payment.histories?.map((history) => ({
				previousState: history.previousState,
				currentState: history.currentState,
				metadata: history.metadata,
				createdAt: history.createdAt,
			})),
		};
	}

	private sleep(ms: number) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
}
