import { Body, Controller, Get, Headers, Param, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { CreatePaymentDto } from './dto';
import { PaymentService } from './payment.service';

@Controller('payments')
@UseGuards(AuthGuard, RateLimitGuard)
export class PaymentController {
	
	constructor(private readonly paymentService: PaymentService) {}
	
	@Post()
	createPayment(
		@Body() body: CreatePaymentDto,
		@Headers('idempotency-key') idempotencyKey: string,
		@Req() req: any,
	) {
		return this.paymentService.createPayment(
			req.user.id,
			{ ...body, idempotencyKey: body.idempotencyKey || idempotencyKey },
			req.correlationId,
		);
	}
	
	@Get(':id')
	getPayment(@Param('id') id: string, @Req() req: any) {
		return this.paymentService.getPayment(req.user.id, id);
	}

	@Get()
	listPayments(@Req() req: any) {
		return this.paymentService.listPayments(req.user.id);
	}
}
