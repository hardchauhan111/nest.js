import { Injectable } from '@nestjs/common';
import { randomUUID } from 'crypto';

export type BankErrorCode =
	| 'INSUFFICIENT_FUNDS'
	| 'INVALID_CARD'
	| 'CARD_EXPIRED'
	| 'NETWORK_TIMEOUT'
	| 'RATE_LIMIT_EXCEEDED';

export interface BankAuthorizationRequest {
	amount: number;
	currency: string;
	cardLast4: string;
}

export interface BankAuthorizationResponse {
	success: boolean;
	authorizationCode?: string;
	bankReference?: string;
	errorCode?: BankErrorCode;
	errorMessage?: string;
	duration: number;
}

@Injectable()
export class MockBankService {
	async authorize(request: BankAuthorizationRequest): Promise<BankAuthorizationResponse> {
		const startedAt = Date.now();
		await this.sleep(100 + Math.floor(Math.random() * 2901));
		const random = Math.random() * 100;
		
		if (random <= 85) {
			return {
				success: true,
				authorizationCode: `AUTH_${randomUUID().slice(0, 8).toUpperCase()}`,
				bankReference: `BANK_${randomUUID().replace(/-/g, '')}`,
				duration: Date.now() - startedAt,
			};
		}
		
		if (random <= 93) {
			return {
				success: false,
				errorCode: 'INSUFFICIENT_FUNDS',
				errorMessage: 'Insufficient funds',
				duration: Date.now() - startedAt,
			};
		}
		
		if (random <= 95) {
			return {
				success: false,
				errorCode: 'INVALID_CARD',
				errorMessage: 'Invalid card',
				duration: Date.now() - startedAt,
			};
		}

		if (random <= 97) {
			return {
				success: false,
				errorCode: 'CARD_EXPIRED',
				errorMessage: 'Card expired',
				duration: Date.now() - startedAt,
			};
		}

		if (random <= 99) {
			return {
				success: false,
				errorCode: 'NETWORK_TIMEOUT',
				errorMessage: 'Network timeout',
				duration: Date.now() - startedAt,
			};
		}

		return {
			success: false,
			errorCode: 'RATE_LIMIT_EXCEEDED',
			errorMessage: 'Rate limit exceeded',
			duration: Date.now() - startedAt,
		};
	}

	private sleep(ms: number) {
		return new Promise((resolve) => setTimeout(resolve, ms));
	}
}
