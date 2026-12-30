import { promisify } from 'node:util';
import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Request, Response } from 'express';
import { AuthService } from './auth.service.js';
import { SessionAuthGuard } from './guards/session-auth.guard.js';
import { SignInDto } from './presentation/signin.dto.js';

@Controller('auth')
export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Post('/signin')
  @HttpCode(200)
  async signin(@Body() credentials: SignInDto, @Req() request: Request) {
    const payload = await this.authService.signin(credentials);

    await promisify(request.session.regenerate.bind(request.session))();
    request.session.userId = payload.id;
    request.session.role = payload.systemRole;
    await promisify(request.session.save.bind(request.session))();

    return payload;
  }

  @Post('/signout')
  @HttpCode(204)
  @UseGuards(SessionAuthGuard)
  async signout(
    @Req() request: Request,
    @Res({ passthrough: true }) response: Response,
  ): Promise<void> {
    await promisify(request.session.destroy.bind(request.session))();
    response.clearCookie('sid');
  }
}
