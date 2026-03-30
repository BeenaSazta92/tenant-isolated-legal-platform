import { Module } from '@nestjs/common';
import { AuthService } from './auth.service';
import { AuthController } from './auth.controller';
import { MongooseModule } from '@nestjs/mongoose';
import { User, UserSchema } from '../../../schemas/user.schema';
import { JwtModule } from '@nestjs/jwt';
import { PasswordReset, PasswordResetSchema } from '../../../schemas/password-reset.schema';
import { MailerModule } from '@nestjs-modules/mailer';
import { mailConfig } from '../../../config/mail.config';
import { JwtTokenService } from './jwt.token.service';
import { RefreshToken, RefreshTokenSchema } from '../../../schemas/refresh-token.schema';
import {AuthGuard} from '../../../common/guards/auth.guards'
import { ConfigModule, ConfigService } from '@nestjs/config';


@Module({
  imports: 
  [
    ConfigModule,
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: RefreshToken.name, schema: RefreshTokenSchema },
      { name: PasswordReset.name, schema: PasswordResetSchema }
    ]),
    MailerModule.forRoot(mailConfig()),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      inject: [ConfigService],
      useFactory: async (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
        signOptions: { expiresIn: configService.get<string>('JWT_EXPIRES_IN') as any},
      }),
    }),
  ],
  providers: [AuthService,JwtTokenService,AuthGuard],
  controllers: [AuthController],
  exports: [JwtModule,AuthGuard],
})

export class AuthModule {}



