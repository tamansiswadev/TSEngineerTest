import { createParamDecorator, ExecutionContext, SetMetadata } from '@nestjs/common';
import type { Request } from 'express';
import type { Role } from '../generated/prisma/enums';

export interface SessionUser {
  id: string;
  name: string;
  email: string;
  role: Role;
}

export type AuthedRequest = Request & { user?: SessionUser };

/** The logged-in user. Only valid behind SessionGuard. */
export const CurrentUser = createParamDecorator((_: unknown, ctx: ExecutionContext): SessionUser => {
  return ctx.switchToHttp().getRequest<AuthedRequest>().user!;
});

export const ROLES_KEY = 'roles';
/** Restricts a route to these roles. Checked by SessionGuard. */
export const Roles = (...roles: Role[]) => SetMetadata(ROLES_KEY, roles);
