import { BadRequestException, Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';
import { StructuredLogger } from '../common/structured-logger.service';
import { PrismaService } from '../prisma/prisma.service';
import { encrypt } from './encryption';
import { isValidCard } from './luhn';
import { AddCardDto } from './dto';

@Injectable()
export class CardsService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly logger: StructuredLogger,
	) {}
    
    async addCard(userId: string, body: AddCardDto, correlationId?: string) {
		const normalizedCardNumber = body.cardNumber.replace(/\s|-/g, '');
		if (!isValidCard(normalizedCardNumber)) {
			throw new BadRequestException('Invalid card number');
		}

		const now = new Date();
		const expiresAtEndOfMonth = new Date(body.expiryYear, body.expiryMonth, 0, 23, 59, 59);
		if (expiresAtEndOfMonth < now) {
			throw new BadRequestException('Card is expired');
		}

		const card = await this.prisma.card.create({
			data: {
				userId,
				encryptedCardNumber: encrypt(normalizedCardNumber),
				last4: normalizedCardNumber.slice(-4),
				expiryMonth: body.expiryMonth,
				expiryYear: body.expiryYear,
				cardHolderName: body.cardHolderName,
				token: `card_${randomUUID().replace(/-/g, '')}`,
			},
			select: {
				id: true,
				token: true,
				last4: true,
				expiryMonth: true,
				expiryYear: true,
				cardHolderName: true,
				createdAt: true,
			},
		});

		this.logger.log('info', 'cards', {
			eventType: 'CARD_TOKENIZED',
			userId,
			correlationId,
			cardId: card.id,
			last4: card.last4,
		});

        return {
            message: 'Card added successfully',
            card,
        };
    }
    
    async getCards(userId: string) {
        return this.prisma.card.findMany({
			where: { userId },
			select: {
				token: true,
				last4: true,
				expiryMonth: true,
				expiryYear: true,
				cardHolderName: true,
				createdAt: true,
			},
			orderBy: { createdAt: 'desc' },
		});
    }
}
