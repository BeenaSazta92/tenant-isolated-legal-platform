import type { Request } from 'express';
import type { UserDocument } from '../../schemas/user.schema';

export interface AuthenticatedRequest extends Request {
  user: UserDocument;  // tells TypeScript that req.user exists
}