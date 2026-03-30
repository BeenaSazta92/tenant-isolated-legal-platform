import { Module } from '@nestjs/common';
import { UsersController } from './users.controller';
import { UsersService } from './users.service';
import {AuthModule} from '../auth/auth.module';
import {User ,UserSchema} from '../../../schemas/user.schema'
import {Firm, FirmSchema} from '../../../schemas/firm.schema'

import {MongooseModule} from '@nestjs/mongoose'

@Module({
  imports: [
    MongooseModule.forFeature([
      { name: User.name, schema: UserSchema },
      { name: Firm.name, schema: FirmSchema },
    ]),
    AuthModule
  ],
  providers: [UsersService],
  controllers: [UsersController]
})
export class UsersModule {}
