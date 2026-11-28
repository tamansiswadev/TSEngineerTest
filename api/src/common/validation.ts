import { BadRequestException, ValidationPipe } from '@nestjs/common';

export function createValidationPipe(): ValidationPipe {
  return new ValidationPipe({
    whitelist: true,
    forbidNonWhitelisted: true,
    transform: true,
    exceptionFactory: (errors) =>
      new BadRequestException({
        statusCode: 400,
        code: 'INVALID_INPUT',
        message: 'Some fields are invalid. Check them and try again.',
        fields: errors.map((e) => e.property),
      }),
  });
}
