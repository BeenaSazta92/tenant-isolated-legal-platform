// firm.controller.ts
import { Controller, Post,Get, Patch, Delete, Param, Body, UseGuards } from '@nestjs/common';
import { AuthGuard } from '../../../common/guards/auth.guards';
import { RolesGuard } from '../../../common/guards/roles.guards';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { CreateFirmDto } from './dto/firm.dto';
import {UpdateFirmDto} from './dto/updateFirm.dto';
import { FirmService } from './firm.service';
import { API_VERSION } from '../../../common/constants/api_version';

@Controller({
  path: 'firm',
  version: API_VERSION.V1,
})

@UseGuards(AuthGuard, RolesGuard)
@Roles(Role.SYSTEM_ADMIN)

export class FirmController {
  constructor(private readonly firmService: FirmService) {}

  @Get()
  async index() {
    return this.firmService.findAll();
  }

  @Post()
  async store(@Body() dto: CreateFirmDto) {
    return this.firmService.create(dto);
  }

  @Get(':id')
  async show(@Param('id') id: string) {
    return this.firmService.findOne(id);
  }

  @Patch(':id')
  async update(@Param('id') id: string, @Body() dto: UpdateFirmDto) {
    return this.firmService.update(id, dto);
  }

  @Delete(':id')
  async destroy(@Param('id') id: string) {
    return this.firmService.remove(id);
  }
}