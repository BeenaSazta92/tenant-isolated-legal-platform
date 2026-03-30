import { Injectable, NestMiddleware, ForbiddenException } from '@nestjs/common';

@Injectable()
export class TenantMiddleware implements NestMiddleware {
  use(req: any, res: any, next: () => void) {
    const user = req.user;
    console.log(user,'inside middleware');
    if (user) {
      req.tenantId = user.firm_id;
    }
    if (!user.firm_id) {
      throw new ForbiddenException(
        'No firm assigned, you are not authorized to perform this action',
      );
    }
    if (user.firm && user.firm.status === 'suspended') {
      throw new ForbiddenException('Firm is suspended');
    }
    req.tenantId = user.firm_id;
    req.userRole = user.role;
    next();
  }
}
