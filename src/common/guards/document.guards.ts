import { CanActivate, ExecutionContext, Injectable,ForbiddenException,} from '@nestjs/common';
@Injectable()

export class DocumentGuard implements CanActivate {
  canActivate(context: ExecutionContext): boolean {
    const req = context.switchToHttp().getRequest();
    const user = req.user;
    const document = req.document;
    // allow list endpoint
    if (!document) return true;

    let allowed = false;

    if (req.method === 'GET') {
      if (user.role === 'lawyer') {
        allowed = document.owner_id === user.id;
      }

      if (user.role === 'firm_admin') {
        allowed = document.firm_id === user.firm_id;
      }

      if (user.role === 'client') {
        allowed = document.sharedUsers?.some(
          u => u.user_id === user.id,
        );
      }
    }

    // 👇 UPDATE
    if (req.method === 'PATCH' || req.method === 'PUT') {
      if (user.role === 'firm_admin') {
        allowed = true;
      }

      if (user.role === 'lawyer') {
        allowed = document.owner_id === user.id;
      }
    }

    // 👇 DELETE
    if (req.method === 'DELETE') {
      if (user.role === 'firm_admin') {
        allowed = true;
      }

      if (user.role === 'lawyer') {
        allowed = document.owner_id === user.id;
      }
    }

    // 👇 SHARE
    if (req.route.path.includes('share')) {
      allowed =
        user.role === 'lawyer' &&
        user.firm_id === document.firm_id;
    }

    if (!allowed) {
      throw new ForbiddenException('Access denied');
    }

    return true;
  }
}