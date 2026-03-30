import { Module } from '@nestjs/common';
import { SubscriptionController } from './subscription.controller';
import { SubscriptionService } from './subscription.service';
import {MongooseModule} from '@nestjs/mongoose'
import {Subscription , SubscriptionSchema} from '../../../schemas/subscription.schema'
import {FirmSubscription , FirmSubscriptionSchema} from '../../../schemas/firmSubscription.schema'
import {Firm , FirmSchema} from '../../../schemas/firm.schema'
import {AppSetting , AppSettingSchema} from '../../../schemas/appSetting.schema'
import {User , UserSchema} from '../../../schemas/user.schema'

import {AuthModule} from '../auth/auth.module'

@Module({
  imports: [
      MongooseModule.forFeature([
        { name: Subscription.name, schema: SubscriptionSchema },
        { name: FirmSubscription.name, schema: FirmSubscriptionSchema },
        { name: Firm.name, schema: FirmSchema },
        { name: AppSetting.name, schema: AppSettingSchema },
        {name: User.name, schema: UserSchema}
      ]),
      AuthModule
    ],
  controllers: [SubscriptionController],
  providers: [SubscriptionService],
  exports: [SubscriptionService],
})
export class SubscriptionModule {}
