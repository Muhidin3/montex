export const PASSWORD_MIN_LENGTH = 10;
export const PASSWORD_MAX_LENGTH = 128;

export type PasswordPolicyViolation =
  'TOO_SHORT' | 'TOO_LONG' | 'SAME_AS_EMAIL' | 'SAME_AS_CURRENT';

export interface PasswordPolicyInput {
  newPassword: string;
  currentPassword: string;
  email: string | null;
}

const graphemeSegmenter = new Intl.Segmenter(undefined, {
  granularity: 'grapheme',
});

function countCharacters(value: string): number {
  return Array.from(graphemeSegmenter.segment(value)).length;
}

export function findPasswordPolicyViolation(
  input: PasswordPolicyInput,
): PasswordPolicyViolation | null {
  const length = countCharacters(input.newPassword);
  if (length < PASSWORD_MIN_LENGTH) {
    return 'TOO_SHORT';
  }
  if (length > PASSWORD_MAX_LENGTH) {
    return 'TOO_LONG';
  }
  if (
    input.email !== null &&
    input.newPassword.trim().toLowerCase() === input.email.toLowerCase()
  ) {
    return 'SAME_AS_EMAIL';
  }
  if (input.newPassword === input.currentPassword) {
    return 'SAME_AS_CURRENT';
  }
  return null;
}
