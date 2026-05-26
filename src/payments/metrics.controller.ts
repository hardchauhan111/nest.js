import { Controller, Get } from '@nestjs/common';
import { PaymentService } from './payment.service';

@Controller('metrics')
export class MetricsController {
	constructor(private readonly paymentService: PaymentService) {}

	@Get()
	getMetrics() {
		return this.paymentService.metrics();
	}
}
