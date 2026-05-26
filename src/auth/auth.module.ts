import { Module } from '@nestjs/common';
import { JwtModule } from '@nestjs/jwt';
import { StructuredLogger } from '../common/structured-logger.service';
import { AuthController } from './auth.controller';
import { AuthService } from './auth.service';

@Module({
	imports: [
		JwtModule.register({
			secret: process.env.JWT_SECRET || 'change-me',
			signOptions: { expiresIn: '1h' },
		}),
	],
    controllers: [AuthController],
    providers: [AuthService, StructuredLogger],
	exports: [JwtModule, AuthService],
})
export class AuthModule {}
