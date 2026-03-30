import { Module } from '@nestjs/common';
import { FirmController } from './firm.controller';
import { FirmService } from './firm.service';
import {MongooseModule} from '@nestjs/mongoose'
import {Firm ,FirmSchema} from '../../../schemas/firm.schema'
import {AuthModule} from '../auth/auth.module'
import { SubscriptionModule } from '../subscription/subscription.module'; 
import { AppSetting, AppSettingSchema } from '../../../schemas/appSetting.schema';
import {User , UserSchema} from '../../../schemas/user.schema'


@Module({
  imports: [
    MongooseModule.forFeature([
      { name: Firm.name, schema: FirmSchema },
      { name: AppSetting.name, schema: AppSettingSchema },
      {name: User.name, schema: UserSchema}
    ]),
    SubscriptionModule,
    AuthModule
  ],
  controllers: [FirmController],
  providers: [FirmService]
})
export class FirmModule {}
