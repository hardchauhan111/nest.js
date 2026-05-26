import { Body, Controller, Get, Post, Req, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../common/auth.guard';
import { RateLimitGuard } from '../common/rate-limit.guard';
import { CardsService } from './cards.service';
import { AddCardDto } from './dto';

@Controller('cards')
@UseGuards(AuthGuard, RateLimitGuard)
export class CardsController {
	
	constructor(private readonly cardsService: CardsService) {}
	
	@Post()
	addCard(@Body() body: AddCardDto, @Req() req: any) {
		return this.cardsService.addCard(req.user.id, body, req.correlationId);
	}
	
	@Get()
	getCards(@Req() req: any) {
		return this.cardsService.getCards(req.user.id);
	}
}
