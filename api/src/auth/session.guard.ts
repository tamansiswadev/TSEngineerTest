import { CanActivate, ExecutionContext, Injectable } from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import type { Role } from '../generated/prisma/enums';
import { forbidden, unauthenticated } from '../common/errors';
import { AuthService } from './auth.service';
import { ROLES_KEY, type AuthedRequest } from './session-user';

@Injectable()
export class SessionGuard implements CanActivate {
  constructor(
    private readonly auth: AuthService,
    private readonly reflector: Reflector,
  ) {}

  async canActivate(ctx: ExecutionContext): Promise<boolean> {
    const req = ctx.switchToHttp().getRequest<AuthedRequest>();
    const token: unknown = req.cookies?.[AuthService.COOKIE];
    if (typeof token !== 'string' || token.length === 0) throw unauthenticated();

    const user = await this.auth.userForToken(token);
    if (!user) throw unauthenticated();
    req.user = user;

    const roles = this.reflector.getAllAndOverride<Role[] | undefined>(ROLES_KEY, [ctx.getHandler(), ctx.getClass()]);
    if (roles && !roles.includes(user.role)) throw forbidden();
    return true;
  }
}
