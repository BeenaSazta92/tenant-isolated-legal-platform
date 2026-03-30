import { Controller, Post, Get, Put, Delete, Body, UseGuards,Param, BadRequestException, Patch} from '@nestjs/common';
import { AuthGuard } from '../../../common/guards/auth.guards';
import { RolesGuard } from '../../../common/guards/roles.guards';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { CreateSubscriptionDto } from './dto/subscription.dto';
import {UpdateSubscriptionDto} from './dto/updateSubscription.dto'
import { SubscriptionService } from './subscription.service';
import { API_VERSION } from '../../../common/constants/api_version';
import {Types } from 'mongoose';

@Controller({
  path:'subscription',
  version : API_VERSION.V1
})

@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.SYSTEM_ADMIN)

export class SubscriptionController {
  constructor(private readonly service: SubscriptionService) {}

  @Get()
  index() {
    return this.service.findAll();
  }
  @Post()
  create(@Body() dto: CreateSubscriptionDto) {
    return this.service.create(dto);
  }

  @Get('default')
  getDefault() {
    return this.service.getDefault();
  }

  @Get(':id')
  show(@Param('id') id: string) {
    return this.service.findOne(id);
  }

  @Patch(':id')
  update(@Param('id') id: string, @Body() dto: UpdateSubscriptionDto) {
    return this.service.update(id, dto);
  }

  @Delete(':id')
  remove(@Param('id') id: string) {
    return this.service.remove(id);
  }

  @Post(':id/set-default')
  setAsDefault(@Param('id') id: string) {
    if (!Types.ObjectId.isValid(id)) {
      throw new BadRequestException('Invalid subscription ID');
    }
    return this.service.changeDefault(new Types.ObjectId(id));
  }
}
