import {
	CanActivate,
	ExecutionContext,
	Injectable,
	UnauthorizedException,
} from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';

@Injectable()
export class AuthGuard implements CanActivate {
	constructor(private readonly jwtService: JwtService) {}

	canActivate(context: ExecutionContext): boolean {
		const request = context.switchToHttp().getRequest();
		const authorization = request.headers.authorization;

		if (!authorization?.startsWith('Bearer ')) {
			throw new UnauthorizedException('Missing bearer token');
		}

		try {
			const payload = this.jwtService.verify(authorization.slice(7), {
				secret: process.env.JWT_SECRET || 'change-me',
			});
			request.user = { id: payload.sub, email: payload.email };
			return true;
		} catch {
			throw new UnauthorizedException('Invalid bearer token');
		}
	}
}
