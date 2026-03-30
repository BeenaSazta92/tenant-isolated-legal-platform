import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document } from 'mongoose';
export type SubscriptionDocument = Subscription & Document;

@Schema({ timestamps: true })
export class Subscription {
  @Prop({ required: true })
  name: string;

  @Prop({
    default : 1,
    required:true
  })
  max_admins: number;

  @Prop({
    default : 1,
    required:true
  })
  max_lawyers: number;

  @Prop()
  max_clients: number;

  @Prop({
    default : 1,
    required:true
  })
  max_documents_per_user: number;
}

export const SubscriptionSchema = SchemaFactory.createForClass(Subscription);