import {
  findPasswordPolicyViolation,
  PASSWORD_MAX_LENGTH,
  PASSWORD_MIN_LENGTH,
} from './password-policy.js';

const base = {
  currentPassword: 'old-password-123',
  email: 'store.manager@example.com',
};

describe('findPasswordPolicyViolation', () => {
  it('accepts a password at the minimum length', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: 'a'.repeat(PASSWORD_MIN_LENGTH),
      }),
    ).toBeNull();
  });

  it('rejects a password one character too short', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: 'a'.repeat(PASSWORD_MIN_LENGTH - 1),
      }),
    ).toBe('TOO_SHORT');
  });

  it('rejects an empty password', () => {
    expect(findPasswordPolicyViolation({ ...base, newPassword: '' })).toBe(
      'TOO_SHORT',
    );
  });

  it('accepts a password at the maximum length', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: 'a'.repeat(PASSWORD_MAX_LENGTH),
      }),
    ).toBeNull();
  });

  it('rejects a password over the maximum length', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: 'a'.repeat(PASSWORD_MAX_LENGTH + 1),
      }),
    ).toBe('TOO_LONG');
  });

  it('counts Amharic characters as single characters', () => {
    expect(
      findPasswordPolicyViolation({ ...base, newPassword: 'ሰላምሰላምሰላም' }),
    ).toBe('TOO_SHORT');
    expect(
      findPasswordPolicyViolation({ ...base, newPassword: 'ሰላምሰላምሰላምሰ' }),
    ).toBeNull();
  });

  it('rejects the email as the password regardless of case', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: 'Store.Manager@Example.com',
      }),
    ).toBe('SAME_AS_EMAIL');
  });

  it('allows any password when there is no email', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        email: null,
        newPassword: 'store.manager@example.com',
      }),
    ).toBeNull();
  });

  it('rejects reusing the current password', () => {
    expect(
      findPasswordPolicyViolation({
        ...base,
        newPassword: base.currentPassword,
      }),
    ).toBe('SAME_AS_CURRENT');
  });
});
