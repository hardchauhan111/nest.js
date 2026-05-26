import {
	IsInt,
	IsOptional,
	IsString,
	Length,
	Max,
	Min,
	MinLength,
} from 'class-validator';

export class AddCardDto {
	@IsString()
	@MinLength(12)
	cardNumber: string;

	@IsInt()
	@Min(1)
	@Max(12)
	expiryMonth: number;

	@IsInt()
	@Min(2026)
	@Max(2100)
	expiryYear: number;

	@IsOptional()
	@IsString()
	@Length(2, 255)
	cardHolderName?: string;
}
