import { Body, Controller, Post, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { LoginDto, RegisterDto } from './dto';

@Controller('auth')
export class AuthController {
	constructor(private readonly authService: AuthService) {}
    
    @Post('register')
    register(@Body() body: RegisterDto, @Req() req: any) {
        return this.authService.register(body, req.correlationId);
    }
    
    @Post('login')
    login(@Body() body: LoginDto, @Req() req: any) {
        return this.authService.login(body, req.correlationId);
    }
}
