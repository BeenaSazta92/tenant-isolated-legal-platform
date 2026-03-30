import { Prop, Schema, SchemaFactory } from '@nestjs/mongoose';
import { Document, Types } from 'mongoose';

export type RefreshTokenDocument = RefreshToken & Document;

@Schema({ timestamps: true })
export class RefreshToken {
  @Prop({ type: Types.ObjectId, ref: 'User', required: true })
  userId: Types.ObjectId;

  @Prop({ required: true })
  refresh_token: string;

  @Prop()
  device_id?: string;

  @Prop()
  ip_address?: string;

  @Prop({ default: false })
  revoked: boolean;

  @Prop({ required: true })
  expires_at: Date;

  @Prop()
  revoked_at: Date;
}

export const RefreshTokenSchema = SchemaFactory.createForClass(RefreshToken);

// TTL index: Mongo auto-deletes expired documents
//RefreshTokenSchema.index({ expires_at: 1 }, { expireAfterSeconds: 0 });