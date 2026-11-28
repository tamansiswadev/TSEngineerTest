import { hashPassword, verifyPassword } from './password';

describe('password', () => {
  it('verifies the password it hashed', async () => {
    const stored = await hashPassword('rahasia');
    expect(await verifyPassword('rahasia', stored)).toBe(true);
  });

  it('rejects a wrong password', async () => {
    const stored = await hashPassword('rahasia');
    expect(await verifyPassword('salah', stored)).toBe(false);
  });

  it('never stores the password itself', async () => {
    expect(await hashPassword('rahasia')).not.toContain('rahasia');
  });
});
