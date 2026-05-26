import {
	CanActivate,
	ExecutionContext,
	HttpException,
	HttpStatus,
	Injectable,
} from '@nestjs/common';

interface Bucket {
	count: number;
	resetAt: number;
}

@Injectable()
export class RateLimitGuard implements CanActivate {
	private readonly buckets = new Map<string, Bucket>();
	private readonly limit = Number(process.env.RATE_LIMIT_PER_MINUTE || 60);
	private readonly windowMs = 60_000;

	canActivate(context: ExecutionContext): boolean {
		const request = context.switchToHttp().getRequest();
		const userId = request.user?.id || request.ip || 'anonymous';
		const now = Date.now();
		const bucket = this.buckets.get(userId);

		if (!bucket || bucket.resetAt <= now) {
			this.buckets.set(userId, { count: 1, resetAt: now + this.windowMs });
			return true;
		}

		if (bucket.count >= this.limit) {
			throw new HttpException('Rate limit exceeded', HttpStatus.TOO_MANY_REQUESTS);
		}

		bucket.count += 1;
		return true;
	}
}
