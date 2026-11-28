import { Test } from '@nestjs/testing';
import type { INestApplication } from '@nestjs/common';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import { PrismaPg } from '@prisma/adapter-pg';
import { execSync } from 'node:child_process';
import request from 'supertest';
import { configureApp } from '../../src/app.setup';
import { PrismaClient } from '../../src/generated/prisma/client';
import { seed, SEED_PASSWORD } from '../../prisma/seed';

export interface TestContext {
  app: INestApplication;
  prisma: PrismaClient;
  close: () => Promise<void>;
}

/** A real Postgres in a container, migrated and seeded, with the Nest app on top. Needs Docker. */
export async function createTestApp(): Promise<TestContext> {
  const container: StartedPostgreSqlContainer = await new PostgreSqlContainer('postgres:18.6')
    .withStartupTimeout(90_000)
    .start();
  const url = container.getConnectionUri();
  execSync('npx prisma migrate deploy', { env: { ...process.env, DATABASE_URL: url }, stdio: 'ignore' });
  process.env.DATABASE_URL = url;

  const prisma = new PrismaClient({ adapter: new PrismaPg({ connectionString: url }) });
  await seed(prisma);

  // Imported only now: ConfigModule.forRoot reads the environment when app.module is first
  // evaluated, so a static import would connect the app to the dev database in .env.
  const { AppModule } = await import('../../src/app.module');
  const moduleRef = await Test.createTestingModule({ imports: [AppModule] }).compile();
  const app = moduleRef.createNestApplication();
  configureApp(app);
  await app.init();

  return {
    app,
    prisma,
    close: async () => {
      await app.close();
      await prisma.$disconnect();
      await container.stop();
    },
  };
}

/** Logs in and returns the session cookie. Throws if login fails, so a test never sends `Cookie: undefined`. */
export async function loginAs(app: INestApplication, email: string, password = SEED_PASSWORD): Promise<string[]> {
  const res = await request(app.getHttpServer()).post('/api/v1/auth/login').send({ email, password });
  const cookie = res.headers['set-cookie'] as unknown as string[] | undefined;
  if (res.status !== 200 || !cookie) throw new Error(`Login ${email} failed: ${res.status} ${JSON.stringify(res.body)}`);
  return cookie;
}

/** A 1×1 PNG, for screenshot uploads. */
export const PNG_1PX = Buffer.from(
  'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNkYPhfDwAChwGA60e6kgAAAABJRU5ErkJggg==',
  'base64',
);

/**
 * Creates an agent token through POST /admin/agent-tokens, as IT staff.
 * Expects the response shape in docs/API.md: `{ token, record: { id, ... } }`.
 */
export async function createAgentToken(
  app: INestApplication,
  scopes: string[] = ['reports:read', 'reports:triage', 'reports:comment', 'reports:fix'],
  expiresInDays = 30,
): Promise<{ token: string; id: string }> {
  const it = await loginAs(app, 'tono@tamanhospital.test');
  const res = await request(app.getHttpServer())
    .post('/api/v1/admin/agent-tokens')
    .set('Cookie', it)
    .send({ name: 'AI agent', scopes, expiresInDays });
  if (res.status !== 201) throw new Error(`Token create failed: ${res.status} ${JSON.stringify(res.body)}`);
  return { token: res.body.token, id: res.body.record.id };
}

/**
 * Sends a report as multipart form data. The draft endpoint takes JSON, so this fails until
 * POST /reports accepts a file. Change it if you pick another format.
 */
export function submitReport(
  app: INestApplication,
  cookie: string[],
  opts: { description?: string; impact?: string; screenshot?: Buffer; filename?: string; headers?: Record<string, string> } = {},
) {
  const req = request(app.getHttpServer())
    .post('/api/v1/reports')
    .set('Cookie', cookie)
    .field('description', opts.description ?? 'Ward board does not refresh after a transfer')
    .field('pageUrl', 'http://localhost:3000/ward')
    .field('impact', opts.impact ?? 'SLOWS_WORK')
    .field('buildId', 'test-build')
    .field('consoleErrors', JSON.stringify(['Failed to load stock levels: 404']));
  for (const [k, v] of Object.entries(opts.headers ?? {})) req.set(k, v);
  if (opts.screenshot) req.attach('screenshot', opts.screenshot, opts.filename ?? 'screenshot.png');
  return req;
}
