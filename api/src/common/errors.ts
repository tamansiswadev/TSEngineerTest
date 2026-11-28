import { ForbiddenException, NotFoundException, UnauthorizedException } from '@nestjs/common';

/** Every error body is `{ statusCode, code, message }`. `message` is safe to show to users. */
export const unauthenticated = () =>
  new UnauthorizedException({ statusCode: 401, code: 'UNAUTHENTICATED', message: 'Your session has ended. Please log in again.' });

export const forbidden = () =>
  new ForbiddenException({ statusCode: 403, code: 'FORBIDDEN', message: 'You do not have access to this.' });

export const notFound = (what: string) =>
  new NotFoundException({ statusCode: 404, code: 'NOT_FOUND', message: `${what} not found.` });
