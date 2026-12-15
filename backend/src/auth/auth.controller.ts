import {
  Controller,
  Post,
  Body,
  Res,
  Get,
  UseGuards,
  Req,
  HttpCode,
} from '@nestjs/common';
import type { Response, Request } from 'express';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { ForgotPasswordDto, ResetPasswordDto } from './dto/password.dto';
import { DeleteAccountDto } from './dto/delete-account.dto';
import { JwtAuthGuard } from './jwt-auth.guard';
import { ipLimit } from './ip-limit';

const COOKIE_OPTS = {
  httpOnly: true,
  secure: process.env.NODE_ENV === 'production',
  sameSite: 'lax' as const,
  maxAge: 7 * 24 * 60 * 60 * 1000,
  path: '/',
};

const WINDOW_MS = 15 * 60 * 1000;
// Per address, on top of the per-email limits in AuthService. Roomy enough for a shared
// office or school network, tight enough to stop a script.
const registerLimit = ipLimit(5, 60 * 60 * 1000);
const loginLimit = ipLimit(30, WINDOW_MS);
const forgotLimit = ipLimit(10, WINDOW_MS);
const resetLimit = ipLimit(10, WINDOW_MS);

@Controller('auth')
export class AuthController {
  constructor(private auth: AuthService) {}

  @Post('register')
  async register(
    @Body() dto: RegisterDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    registerLimit(req);
    const { user, token } = await this.auth.register(dto);
    res.cookie('access_token', token, COOKIE_OPTS);
    return { user };
  }

  @Post('login')
  @HttpCode(200)
  async login(
    @Body() dto: LoginDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    loginLimit(req);
    const { user, token } = await this.auth.login(dto);
    res.cookie('access_token', token, COOKIE_OPTS);
    return { user };
  }

  @Post('logout')
  @HttpCode(200)
  logout(@Res({ passthrough: true }) res: Response) {
    res.clearCookie('access_token', { path: '/' });
    return { ok: true };
  }

  @Get('me')
  @UseGuards(JwtAuthGuard)
  me(@Req() req: Request) {
    return (req as any).user;
  }

  @Post('delete-account')
  @HttpCode(200)
  @UseGuards(JwtAuthGuard)
  async deleteAccount(
    @Body() dto: DeleteAccountDto,
    @Req() req: Request,
    @Res({ passthrough: true }) res: Response,
  ) {
    const result = await this.auth.deleteAccount(
      (req.user as { id: string }).id,
      dto.password,
    );
    res.clearCookie('access_token', { path: '/' });
    return result;
  }

  @Post('forgot-password')
  @HttpCode(200)
  forgotPassword(@Body() dto: ForgotPasswordDto, @Req() req: Request) {
    forgotLimit(req);
    return this.auth.forgotPassword(dto.email, dto.lang);
  }

  @Post('reset-password')
  @HttpCode(200)
  resetPassword(@Body() dto: ResetPasswordDto, @Req() req: Request) {
    resetLimit(req);
    return this.auth.resetPassword(dto.token, dto.password);
  }
}
