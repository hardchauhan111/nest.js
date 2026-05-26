import {
	ConflictException,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { StructuredLogger } from '../common/structured-logger.service';
import { PrismaService } from '../prisma/prisma.service';
import { LoginDto, RegisterDto } from './dto';

@Injectable()
export class AuthService {
	constructor(
		private readonly prisma: PrismaService,
		private readonly jwtService: JwtService,
		private readonly logger: StructuredLogger,
	) {}
    
    async register(body: RegisterDto, correlationId?: string) {
		const existing = await this.prisma.user.findUnique({
			where: { email: body.email.toLowerCase() },
		});

		if (existing) {
			throw new ConflictException('Email is already registered');
		}

		const passwordHash = await bcrypt.hash(body.password, 12);
		const user = await this.prisma.user.create({
			data: {
				email: body.email.toLowerCase(),
				passwordHash,
			},
			select: { id: true, email: true, createdAt: true },
		});

		this.logger.log('info', 'auth', {
			eventType: 'USER_REGISTERED',
			userId: user.id,
			correlationId,
		});

        return {
            message: 'User registered successfully',
            user,
        };
    }
    
    async login(body: LoginDto, correlationId?: string) {
		const user = await this.prisma.user.findUnique({
			where: { email: body.email.toLowerCase() },
		});

		if (!user || !(await bcrypt.compare(body.password, user.passwordHash))) {
			throw new UnauthorizedException('Invalid email or password');
		}

		const accessToken = await this.jwtService.signAsync({
			sub: user.id,
			email: user.email,
		});

		this.logger.log('info', 'auth', {
			eventType: 'USER_LOGIN',
			userId: user.id,
			correlationId,
		});

        return {
            accessToken,
            user: { id: user.id, email: user.email },
        };
    }
}
