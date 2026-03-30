import { Controller, Post,Get, Put, Delete, Param, Body, UseGuards, Req } from '@nestjs/common';
import { AuthGuard } from '../../../common/guards/auth.guards';
import { RolesGuard } from '../../../common/guards/roles.guards';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';
import { API_VERSION } from '../../../common/constants/api_version';
import {CreateUserDto} from './dto/createUser.dto'
import { UsersService } from './users.service';
import { UserDocument } from '../../../schemas/user.schema';
import type { AuthenticatedRequest } from '../../../common/types/authenticated-request';

@Controller({
  path: 'users',
  version: API_VERSION.V1,
})

@UseGuards(AuthGuard, RolesGuard)
export class UsersController {
  constructor(private readonly usersService: UsersService) {}

  @Roles(Role.SYSTEM_ADMIN,Role.ADMIN)
  @Get()
  async getAll(@Req() req: AuthenticatedRequest) {
    const currentUser = req.user as UserDocument;
    const users = await this.usersService.getFirmUsers(currentUser);
    return { message: 'Users retrieved successfully', users };
  }

  @Roles(Role.SYSTEM_ADMIN,Role.ADMIN)
  @Post()
  async create(@Body() dto: CreateUserDto, @Req() req: AuthenticatedRequest) {
    const currentUser = req.user as UserDocument;
    return await this.usersService.create(dto, currentUser);
  }

  @Get('me')
  async me(@Req() req: AuthenticatedRequest) {
    return this.usersService.getProfile(req.user._id.toString());
  }

}