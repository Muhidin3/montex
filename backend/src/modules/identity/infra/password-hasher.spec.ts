import { decodePasswordHash, PasswordHasher } from './password-hasher.js';

describe('PasswordHasher', () => {
  const hasher = new PasswordHasher();

  it('produces an argon2id PHC string with the configured cost', async () => {
    const encoded = await hasher.hash('correct horse battery');
    expect(encoded).toMatch(
      /^\$argon2id\$v=19\$m=19456,t=2,p=1\$[A-Za-z0-9+/]{22}\$[A-Za-z0-9+/]{43}$/,
    );
  });

  it('verifies the correct password', async () => {
    const encoded = await hasher.hash('correct horse battery');
    await expect(hasher.verify('correct horse battery', encoded)).resolves.toBe(
      true,
    );
  });

  it('rejects a different password', async () => {
    const encoded = await hasher.hash('correct horse battery');
    await expect(hasher.verify('correct horse batterY', encoded)).resolves.toBe(
      false,
    );
  });

  it('uses a unique salt for every hash', async () => {
    const [first, second] = await Promise.all([
      hasher.hash('same password'),
      hasher.hash('same password'),
    ]);
    expect(first).not.toBe(second);
  });

  it('verifies non-ASCII passwords', async () => {
    const encoded = await hasher.hash('ሰላም-የይለፍ-ቃል');
    await expect(hasher.verify('ሰላም-የይለፍ-ቃል', encoded)).resolves.toBe(true);
  });

  it('completes a dummy verification without throwing', async () => {
    await expect(
      hasher.verifyAgainstDummy('anything'),
    ).resolves.toBeUndefined();
  });

  it('rejects an unsupported hash format', () => {
    expect(() => decodePasswordHash('$2b$10$abcdefghijklmnopqrstuv')).toThrow(
      'Unsupported password hash format',
    );
  });

  it('rejects a hash with an out-of-range cost', () => {
    expect(() =>
      decodePasswordHash(
        '$argon2id$v=19$m=4194304,t=2,p=1$c2FsdHNhbHRzYWx0c2FsdA$aGFzaGhhc2hoYXNoaGFzaGhhc2hoYXNoaGFzaGhhc2g',
      ),
    ).toThrow('outside the allowed range');
  });
});
