// src/schemas/document-share.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type DocumentShareDocument = DocumentShare & Document;

@Schema()
export class DocumentShare {
  @Prop({ type: Types.ObjectId, ref: 'Firm' })
  firm_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Documents' })
  document_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User' })
  shared_with_user_id : Types.ObjectId;

  @Prop({ enum: ['VIEW', 'EDIT'], default: 'VIEW' })
  permission: string;

}

export const DocumentShareSchema = SchemaFactory.createForClass(DocumentShare);