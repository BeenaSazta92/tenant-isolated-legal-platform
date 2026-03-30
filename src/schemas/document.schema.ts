// src/schemas/document.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type DocDocument = Documents & Document;

@Schema()
export class Documents {
  @Prop({ type: Types.ObjectId, ref: 'Firm',required:true })
  firm_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'User', required:true })
  owner_id: Types.ObjectId;

  @Prop()
  title: string;

  @Prop()
  description: string;

  @Prop()
  file_path: string;

  @Prop({type: Number,default:0})
  shared_count: number;
}

export const DocumentsSchema = SchemaFactory.createForClass(Documents);