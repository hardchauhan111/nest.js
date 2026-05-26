import { MiddlewareConsumer, Module, NestModule } from '@nestjs/common';

import { AuthModule } from './auth/auth.module';
import { CardsModule } from './cards/cards.module';
import { CorrelationMiddleware } from './common/correlation.middleware';
import { StructuredLogger } from './common/structured-logger.service';
import { PaymentModule } from './payments/payment.module';
import { PrismaModule } from './prisma/prisma.module';

@Module({
	imports: [
		PrismaModule,
		AuthModule,
		CardsModule,
		PaymentModule,
	],
	providers: [StructuredLogger],
})
export class AppModule implements NestModule {
	configure(consumer: MiddlewareConsumer) {
		consumer.apply(CorrelationMiddleware).forRoutes('*');
	}
}
