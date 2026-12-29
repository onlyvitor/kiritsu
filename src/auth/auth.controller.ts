import { SignInDto } from './presentation/signin.dto.js';
import { Body, Controller, HttpCode, Post } from '@nestjs/common';
import { AuthService } from './auth.service.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/signin')
  @HttpCode(200)
  signin(@Body() credentials: SignInDto) {
    const payload = this.authService.signin(credentials);
    
  }
}
