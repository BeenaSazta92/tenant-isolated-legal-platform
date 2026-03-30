// src/api/v1/document/document.module.ts
import { Module } from '@nestjs/common';
import { MongooseModule } from '@nestjs/mongoose';
import { DocumentService } from './document.service';
import { DocumentController } from './document.controller';
import { Documents, DocumentsSchema } from '../../../schemas/document.schema';
import { DocumentShare, DocumentShareSchema } from '../../../schemas/documentShare.schema';
import { User, UserSchema } from '../../../schemas/user.schema'; 
import { ConfigModule } from '@nestjs/config';
import {AuthModule} from '../auth/auth.module'


@Module({
  imports: [
    ConfigModule,
    MongooseModule.forFeature([
      { name: Documents.name, schema: DocumentsSchema },
      { name: DocumentShare.name, schema: DocumentShareSchema },
      { name: User.name, schema: UserSchema },
    ]),
    AuthModule,
  ],
  controllers: [DocumentController],
  providers: [DocumentService],
})
export class DocumentModule {}