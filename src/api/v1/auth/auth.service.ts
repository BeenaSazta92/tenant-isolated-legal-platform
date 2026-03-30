
import { Injectable, UnauthorizedException,ConflictException, ForbiddenException, BadRequestException, Logger } from '@nestjs/common';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import * as bcrypt from 'bcrypt';
import { User, UserDocument } from '../../../schemas/user.schema';
import { RegisterDto } from './dto/register.dto';
import { LoginDto } from './dto/login.dto';
import { JwtService } from '@nestjs/jwt';
import {Role} from '../../../common/enums/role.enum'
import { PasswordReset } from '../../../schemas/password-reset.schema';
import { MailerService } from '@nestjs-modules/mailer';
import { JwtTokenService } from './jwt.token.service';
import { RefreshTokenDto } from './dto/refresh-token.dto'

@Injectable()
export class AuthService {
  private readonly logger = new Logger(AuthService.name)

  constructor(
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(PasswordReset.name) private resetModel: Model<PasswordReset>,
    private readonly jwtTokenService: JwtTokenService,
    private mailerService: MailerService,
    private jwtService: JwtService,
    ){}

  async register(dto: RegisterDto): Promise<Partial<User>> {
    if (dto.role !== Role.SYSTEM_ADMIN) {
      throw new ForbiddenException('Only SYSTEM_ADMIN can be registered through this endpoint.');
    }
    const existingAdmin = await this.userModel.findOne({ role: Role.SYSTEM_ADMIN });
    if (existingAdmin) {
      throw new ConflictException('A SYSTEM_ADMIN already exists.');
    }
    const user = new this.userModel(dto);
    await user.save();
    const { password, ...result } = user.toObject();
    return result;
  }

 async login(dto: LoginDto): Promise<{ access_token: string;refresh_token:string, user: Partial<User> }> {
    const user = await this.userModel.findOne({ email: dto.email });
    if (!user) throw new UnauthorizedException('Invalid credentials'); //
    const comparePassword = await bcrypt.compare(dto.password, user.password);
    if (!comparePassword) throw new UnauthorizedException('Invalid credentials');
    const tokens = await this.jwtTokenService.generateTokens(user);
    const { password, ...userData } = user.toObject();
    return {
      access_token: tokens.accessToken,
      refresh_token: tokens.refreshToken,
      user: userData,
    };
  }
  
  async sendOtpEmail(email: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) throw new BadRequestException('User not found');
    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const expiresAt = new Date(Date.now() + 5 * 60 * 1000);
    await this.resetModel.create({ userId: user._id.toString(), otp, expiresAt });
      try {
      await this.mailerService.sendMail({
        to: email,
        subject: 'Password Reset OTP',
        text: `Your OTP for password reset is ${otp}. It expires in 5 minutes.`,
      });
      this.logger.log(`OTP email sent to ${email}`);
      return { message: 'OTP generated successfully', otp }; 
    } catch (err) {
      this.logger.error(err);
    }
  }

  async verifyOtp(email: string, otp: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) throw new BadRequestException('User not found');
    const record = await this.resetModel.findOne({ userId: user._id.toString(), otp });
    if (!record) throw new BadRequestException('Invalid OTP');

    if (record.expiresAt < new Date()) {
      await this.resetModel.deleteOne({ _id: record._id });
      throw new BadRequestException('OTP expired');
    }
    await this.resetModel.updateOne({ _id: record._id }, { verified: true });
    return { message: 'OTP verified successfully' };
  }

  async resetPassword(email: string, otp: string, newPassword: string) {
    const user = await this.userModel.findOne({ email });
    if (!user) throw new BadRequestException('User not found');
    const record = await this.resetModel.findOne({ userId: user._id.toString, otp });
    if (!record) throw new BadRequestException('Invalid OTP');
    if (!record.verified) throw new BadRequestException('OTP not verified');
    if (record.expiresAt < new Date()) {
      await this.resetModel.deleteOne({ _id: record._id });
      throw new BadRequestException('OTP expired');
    }
    const hashedPassword = await bcrypt.hash(newPassword, 10);
    await this.userModel.updateOne({ _id: user._id }, { password: hashedPassword });
    await this.resetModel.deleteOne({ _id: record._id });
    return { message: 'Password updated successfully' };
  }
    // ----------------- REFRESH TOKEN -----------------
  async refreshToken(dto:RefreshTokenDto,ipAddress:string) {
    const data = await this.jwtTokenService.validateRefreshToken(dto.userId,dto.refresh_token, ipAddress);
    return {
      accessToken: data.accessToken,
      user: data.user,
      refresh_token: data.refreshToken
    };
  }

  async logout(user: any) {
    await this.jwtTokenService.revokeUserTokens(user?.sub);
  }


  /*************
   * if using http cookies
   */

  private buildRefreshTokenCookie(refreshToken: string) {
    return `refresh_token=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Max-Age=${7 * 24 * 60 * 60}`;
  }

  private buildAuthCookies(accessToken: string, refreshToken: string) {
    return [
      `access_token=${accessToken}; HttpOnly; Secure; SameSite=Strict; Max-Age=${15 * 60}`,
      `refresh_token=${refreshToken}; HttpOnly; Secure; SameSite=Strict; Path=/auth/refresh-token; Max-Age=${7 * 24 * 60 * 60}`,
    ];
  }

  private clearRefreshTokenCookie() {
    return `refresh_token=; HttpOnly; Max-Age=0; Path=/`;
  }
}
