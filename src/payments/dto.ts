import {
	IsInt,
	IsNumber,
	IsOptional,
	IsString,
	Length,
	Min,
} from 'class-validator';

export class CreatePaymentDto {
	@IsString()
	cardToken: string;

	@IsNumber()
	@Min(0.01)
	amount: number;

	@IsString()
	@Length(3, 3)
	currency: string;

	@IsOptional()
	@IsString()
	idempotencyKey?: string;
}

export class PaymentQueryDto {
	@IsOptional()
	@IsInt()
	limit?: number;
}
