import {Controller, Get, Post, Body, Param, UseGuards, Query, UseInterceptors, UploadedFile} from '@nestjs/common';
import { DocumentService } from './document.service';
import { AuthUser } from '../../../common/decorators/auth-user.decorator';
import { AuthGuard } from '../../../common/guards/auth.guards';
import { RolesGuard } from '../../../common/guards/roles.guards';
import { FileInterceptor } from '@nestjs/platform-express';
import { fileFilter } from '../../../common/utils/file_filter';
import { ConfigService } from '@nestjs/config';
import { getStorage } from '../../../common/storage/helper.storage';
import {CreateDocumentDto} from './dto/create-document.dto';
import { API_VERSION } from '../../../common/constants/api_version';
import { Roles } from '../../../common/decorators/roles.decorator';
import { Role } from '../../../common/enums/role.enum';

@Controller({
  path: 'documents',
  version: API_VERSION.V1,
})

@UseGuards(AuthGuard, RolesGuard)

export class DocumentController {
  constructor(
    private readonly service: DocumentService,
    private configService: ConfigService
  ) {}

  @Roles(Role.ADMIN,Role.LAWYER,Role.CLIENT)
  @Get()
  index(@AuthUser() user) {
    return this.service.findAll(user);
  }

  @Roles(Role.LAWYER)
  @Post()
  @UseInterceptors(FileInterceptor('file', {
  storage: getStorage(new ConfigService()),
      fileFilter,
  }))
  create(
    @UploadedFile() file: Express.Multer.File,
    @Body() dto: CreateDocumentDto,
    @AuthUser() user: any,
  ) {
    return this.service.create(dto, file, user);
  }


  @Roles(Role.CLIENT)
  @Get('shared-with-me')
  async sharedWithMe(
    @AuthUser() user: any,
    @Query('page') page: number = 1,
    @Query('limit') limit: number = 25
  ) {
    const documents = await this.service.sharedWithMe(user, page, limit);
    return {
      message: 'Shared documents retrieved successfully',
      documents,
    };
  }

  /********
   * can check only in registered firm .... access can be only restricted to client only if required
   */
  @Roles(Role.ADMIN,Role.LAWYER,Role.CLIENT)
  @Get('search')
  async search(@Query('filter') query: string, @AuthUser() user: any,
  ) {
    return this.service.searchDocuments(user, query);
  }

  @Roles(Role.ADMIN,Role.LAWYER,Role.CLIENT)
  @Get(':id')
  async show(@Param('id') id: string, @AuthUser() user: any) {
    const doc = await this.service.findSingleDocById(id,user);
    return doc;
  }

  @Roles(Role.LAWYER)
  @Post(':id/share')
  async share(
    @Param('id') id: string,
    @Body('shared_with_user_id') sharedWithUserId: string,
    @Body('permission') permission: 'VIEW' | 'EDIT',
    @AuthUser() user: any,
  ) {
    return await this.service.share(id, sharedWithUserId, permission, user);
  }



}