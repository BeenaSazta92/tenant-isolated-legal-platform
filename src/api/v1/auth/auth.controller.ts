
import { Body, Controller, Post, Version, Get, UseGuards, Req } from '@nestjs/common';
import { AuthService } from './auth.service';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { AuthGuard } from '../../../common/guards/auth.guards';
import { API_VERSION } from '../../../common/constants/api_version';
import { Guest } from '../../../common/decorators/guest.decorator';
import { RefreshTokenDto } from './dto/refresh-token.dto'

@Controller({
  path: 'auth',
  version: API_VERSION.V1,
})

export class AuthController {
  constructor(private readonly authService: AuthService) {}

  @Guest()
  @Post('register')
  async register(@Body() dto: RegisterDto) {
    return this.authService.register(dto);
  }

  @Guest()
  @Post('login')
  async login(@Body() dto: LoginDto) {
    
    return this.authService.login(dto);
  }

  @Guest()
  @Post('refresh-token')
  async refresh(@Body() dto:RefreshTokenDto, @Req() req) {
    const ip = req.ip || req.headers['x-forwarded-for'] || req.connection?.remoteAddress;
    return this.authService.refreshToken(dto,ip);
  }

  @Post('logout')
  @UseGuards(AuthGuard)
  async logout(@Req() req: any) {
    return this.authService.logout(req);
  }

  @Guest()
  @Post('forgot-password')
  async forgotPassword(@Body('email') email: string) {
    return this.authService.sendOtpEmail(email);
  }

  @Guest()
  @Post('verify-otp')
  async verifyOtp(@Body() body: { email: string; otp: string }) {
    return this.authService.verifyOtp(body.email, body.otp);
  }

  @Guest()
  @Post('reset-password')
  async resetPassword(
    @Body('email') email: string,
    @Body('otp') otp: string,
    @Body('newPassword') newPassword: string,
  ) {
    return this.authService.resetPassword(email, otp, newPassword);
  }
}