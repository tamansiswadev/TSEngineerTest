import request from 'supertest';
import { createTestApp, loginAs, type TestContext } from '../helpers/test-app';
import { SEED_USERS } from '../../prisma/seed';

describe('reports (draft)', () => {
  let ctx: TestContext;
  beforeAll(async () => {
    ctx = await createTestApp();
  });
  afterAll(async () => {
    await ctx?.close();
  });

  it('creates a report for the logged-in user', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.sari.email);
    const res = await request(ctx.app.getHttpServer())
      .post('/api/v1/reports')
      .set('Cookie', cookie)
      .send({ description: 'Ward board is empty', pageUrl: 'http://localhost:3000/ward' })
      .expect(201);
    expect(res.body.status).toBe('NEW');
  });

  it('lists reports', async () => {
    const cookie = await loginAs(ctx.app, SEED_USERS.sari.email);
    const res = await request(ctx.app.getHttpServer()).get('/api/v1/reports').set('Cookie', cookie).expect(200);
    expect(res.body.length).toBeGreaterThan(0);
  });

  it('requires login', async () => {
    await request(ctx.app.getHttpServer()).get('/api/v1/reports').expect(401);
  });
});
