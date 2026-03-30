import { Injectable, UnauthorizedException,BadRequestException } from '@nestjs/common';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { InjectModel } from '@nestjs/mongoose';
import { Model } from 'mongoose';
import { User, UserDocument } from '../../../schemas/user.schema';
import { RefreshToken, RefreshTokenDocument } from '../../../schemas/refresh-token.schema';
import { randomBytes } from 'crypto';
import {Types } from 'mongoose';


@Injectable()
export class JwtTokenService {
  private readonly REFRESH_TOKEN_LENGTH = 64;
  private readonly BCRYPT_ROUNDS = 12;
  constructor(
    private jwtService: JwtService,
    @InjectModel(User.name) private userModel: Model<UserDocument>,
    @InjectModel(RefreshToken.name) private refreshTokenModel: Model<RefreshTokenDocument>,
  ) {}

  generateAccessToken(payload: any): string {
    return this.jwtService.sign(payload);
  }

  async generateRefreshToken(user: UserDocument, device_id?: string, ip_address?: string) {
    const randomToken = randomBytes(this.REFRESH_TOKEN_LENGTH).toString('hex');
    const refresh_token = await bcrypt.hash(randomToken, this.BCRYPT_ROUNDS);
    const expires_at = new Date(Date.now() + 7 * 24 * 60 * 60 * 1000); 
    await this.refreshTokenModel.create({
      userId: user._id,
      refresh_token,
      device_id,
      ip_address,
      expires_at,
      revoked: false,
    });
    return randomToken;
  }
  
  async generateTokens(user: UserDocument, device_id?: string, ip_address?: string) {
    const payload = { _id: user._id };
    const accessToken = this.generateAccessToken(payload);
    const refreshToken = await this.generateRefreshToken(user,device_id, ip_address);
    return { accessToken, refreshToken :  refreshToken};
  }

  async validateRefreshToken(userId:string,refreshToken: string, ip_address?: string) {
   
    const res = await this.refreshTokenModel.findOne({userId: new Types.ObjectId(userId),revoked: false});
    if (!res) throw new UnauthorizedException('Refresh token not found or revoked');
    const isValid = await bcrypt.compare(refreshToken, res.refresh_token);
    if (!isValid) {
      // await this.revokeUserTokens(res?.userId.toString());
      throw new UnauthorizedException('Invalid refresh token');
    }

    if (new Date() > res.expires_at) {
      throw new UnauthorizedException('Refresh token expired');
    }
     // Revoke old refresh token (rotation)
    await this.revokeUserTokens(res?.userId.toString());
    const user = await this.userModel.findById(res.userId).orFail();
    const tokens = await this.generateTokens(user, res.device_id, ip_address);
    const { password, ...userData } = user.toObject();
    return { ...tokens, user: userData };
  }

  async revokeUserTokens(userId: string) {
    await this.refreshTokenModel.updateMany({ user: userId }, { revoked: true,revoked_at: new Date() });
  }
}