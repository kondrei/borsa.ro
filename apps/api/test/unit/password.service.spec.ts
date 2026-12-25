import { describe, expect, it } from 'vitest';
import { PasswordService } from '../../src/modules/auth/password.service.js';

describe('PasswordService', () => {
  const passwordService = new PasswordService();

  it('hashes passwords with Argon2id and verifies matching plaintext', async () => {
    const hash = await passwordService.hash('Maramures2026!Strong');

    expect(hash.startsWith('$argon2id$')).toBe(true);
    expect(await passwordService.verify(hash, 'Maramures2026!Strong')).toBe(true);
    expect(await passwordService.verify(hash, 'WrongPassword123!')).toBe(false);
  });

  it('returns false for malformed password hashes instead of throwing', async () => {
    expect(await passwordService.verify('not-a-valid-hash', 'anything')).toBe(false);
  });
});
