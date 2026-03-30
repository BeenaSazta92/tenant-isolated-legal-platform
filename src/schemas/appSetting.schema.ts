// src/schemas/appSetting.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type AppSettingDocument = AppSetting & Document;

@Schema({ timestamps: true })
export class AppSetting {
  @Prop({ required: true })
  key: string;

  @Prop({ type: Types.ObjectId, ref: 'Subscription' })
  value?: Types.ObjectId;
}

export const AppSettingSchema = SchemaFactory.createForClass(AppSetting);