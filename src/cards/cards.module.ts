import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module';
import { AuthGuard } from '../common/auth.guard';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { StructuredLogger } from '../common/structured-logger.service';
import { CardsController } from './cards.controller';
import { CardsService } from './cards.service';

@Module({
	imports: [AuthModule],
    controllers: [CardsController],
    providers: [CardsService, AuthGuard, RateLimitGuard, StructuredLogger],
	exports: [CardsService],
})
export class CardsModule {}
