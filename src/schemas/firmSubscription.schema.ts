// src/schemas/firm-subscription.schema.ts
import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';
import { Firm } from './firm.schema';
import { Subscription } from './subscription.schema';

export type FirmSubscriptionDocument = FirmSubscription & Document;

@Schema({ timestamps: true })
export class FirmSubscription {
  @Prop({ type: Types.ObjectId, ref: 'Firm',required: true })
  firm_id: Types.ObjectId;

  @Prop({ type: Types.ObjectId, ref: 'Subscription',required: true })
  subscription_id: Types.ObjectId;

  @Prop()
  name: string;

  @Prop()
  max_admins: number;

  @Prop()
  max_lawyers: number;

  @Prop()
  max_clients: number;

  @Prop()
  max_documents_per_user: number;

  @Prop({ default: false })
  is_default_assigned: boolean;

  @Prop()
  startedAt: Date;

  @Prop()
  endedAt: Date;
}

export const FirmSubscriptionSchema = SchemaFactory.createForClass(FirmSubscription);
