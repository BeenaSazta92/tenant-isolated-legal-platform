import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { AppService } from './app.service';
import { MongooseModule } from '@nestjs/mongoose';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { AuthModule } from './api/v1/auth/auth.module';
import { UsersModule } from './api/v1/users/users.module';
import { FirmModule } from './api/v1/firm/firm.module';
import { SubscriptionModule } from './api/v1/subscription/subscription.module';
import { DocumentModule } from './api/v1/document/document.module';
import  DatabaseConfig  from './config/database.config';


@Module({
  imports: [
    ConfigModule.forRoot(
      {
        isGlobal:true,
        envFilePath: '.env',
        load:[DatabaseConfig],
      }
    ),
    MongooseModule.forRootAsync({
      useFactory: (configService: ConfigService) => ({
        uri: configService.get<string>('database.uri'),
      }),
      inject: [ConfigService],
    }),
    AuthModule,
    UsersModule,
    FirmModule,
    SubscriptionModule,
    DocumentModule,
  ],
  controllers: [AppController],
  providers: [AppService],
})
export class AppModule {}
