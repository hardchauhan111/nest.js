import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { MockBankService } from '../bank/mock-bank.service';
import { AuthGuard } from '../common/auth.guard';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { StructuredLogger } from '../common/structured-logger.service';
import { MetricsController } from './metrics.controller';
import { PaymentController } from './payment.controller';
import { PaymentService } from './payment.service';

@Module({
	imports: [AuthModule],
    controllers: [PaymentController, MetricsController],
    providers: [PaymentService, MockBankService, AuthGuard, RateLimitGuard, StructuredLogger],
})
export class PaymentModule {}
