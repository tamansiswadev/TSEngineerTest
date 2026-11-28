import request from 'supertest';
import { createTestApp, loginAs, type TestContext } from '../helpers/test-app';
import { SEED_USERS } from '../../prisma/seed';

describe('auth', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx?.close();
  });

  it('logs in and returns the user', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.sari.email);
    const res = await request(ctx.app.getHttpServer()).get('/api/v1/auth/me').set('Cookie', cookie);
    expect(res.status).toBe(200);
    expect(res.body.user).toMatchObject({ email: SEED_USERS.sari.email, role: 'NURSE' });
  });

  it('rejects a wrong password', async () => {
    const res = await request(ctx.app.getHttpServer())
      .post('/api/v1/auth/login')
      .send({ email: SEED_USERS.sari.email, password: 'salah' });
    expect(res.status).toBe(401);
    expect(res.body.code).toBe('BAD_CREDENTIALS');
  });

  it('stores only the hash of the session token', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.budi.email);
    const token = cookie[0].split(';')[0].split('=')[1];
    const sessions = await ctx.prisma.session.findMany();
    expect(sessions.some((s) => s.tokenHash === token)).toBe(false);
  });

  it('rejects requests after logout', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.tono.email);
    await request(ctx.app.getHttpServer()).post('/api/v1/auth/logout').set('Cookie', cookie).expect(204);
    await request(ctx.app.getHttpServer()).get('/api/v1/auth/me').set('Cookie', cookie).expect(401);
  });
});
