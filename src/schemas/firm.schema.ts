// src/schemas/firm.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type FirmDocument = Firm & Document;

@Schema({ timestamps: true })
export class Firm {
  @Prop({ required: true })
  name: string;

  @Prop({ type: Types.ObjectId, ref: 'FirmSubscription'})
  current_subscription_id: Types.ObjectId;

  @Prop({ default: 'active' })
  status: boolean;
}

export const FirmSchema = SchemaFactory.createForClass(Firm);

// Optional virtual for cleaner access
FirmSchema.virtual('currentSubscription', {
  ref: 'FirmSubscription',
  localField: 'current_subscription_id',
  foreignField: '_id',
  justOne: true,
});

FirmSchema.set('toJSON', { virtuals: true });
FirmSchema.set('toObject', { virtuals: true });