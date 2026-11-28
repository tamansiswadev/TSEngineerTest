import { Injectable, UnauthorizedException } from '@nestjs/common';
import { createHash, randomBytes } from 'node:crypto';
import { PrismaService } from '../prisma/prisma.service';
import { verifyPassword } from './password';
import type { SessionUser } from './session-user';

const SESSION_DAYS = 7;

export const sha256 = (value: string) => createHash('sha256').update(value).digest('hex');

@Injectable()
export class AuthService {
  static readonly COOKIE = 'simrs_sid';
  static readonly MAX_AGE_MS = SESSION_DAYS * 24 * 3600_000;

  constructor(private readonly prisma: PrismaService) {}

  async login(email: string, password: string): Promise<{ token: string; user: SessionUser }> {
    const user = await this.prisma.user.findUnique({ where: { email: email.trim().toLowerCase() } });
    if (!user || !(await verifyPassword(password, user.passwordHash))) {
      throw new UnauthorizedException({ statusCode: 401, code: 'BAD_CREDENTIALS', message: 'Wrong email or password.' });
    }
    const token = randomBytes(32).toString('base64url');
    await this.prisma.session.create({
      data: { tokenHash: sha256(token), userId: user.id, expiresAt: new Date(Date.now() + AuthService.MAX_AGE_MS) },
    });
    return { token, user: { id: user.id, name: user.name, email: user.email, role: user.role } };
  }

  async userForToken(token: string): Promise<SessionUser | null> {
    const session = await this.prisma.session.findUnique({
      where: { tokenHash: sha256(token) },
      include: { user: { select: { id: true, name: true, email: true, role: true } } },
    });
    if (!session || session.expiresAt <= new Date()) return null;
    return session.user;
  }

  async logout(token: string): Promise<void> {
    await this.prisma.session.deleteMany({ where: { tokenHash: sha256(token) } });
  }
}
