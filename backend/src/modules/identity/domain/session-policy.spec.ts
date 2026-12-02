import {
  isLockedOut,
  isSessionUsable,
  SESSION_TOUCH_INTERVAL_MS,
  shouldTouchSession,
} from './session-policy.js';

const now = new Date('2026-12-01T10:00:00.000Z');
const minutes = (value: number): number => value * 60_000;
const at = (offsetMs: number): Date => new Date(now.getTime() + offsetMs);

const activeSession = {
  expiresAt: at(minutes(60)),
  lastSeenAt: at(-minutes(5)),
  idleTimeoutSec: 1800,
  revokedAt: null,
};

describe('isSessionUsable', () => {
  it('accepts an active session', () => {
    expect(isSessionUsable(activeSession, now)).toBe(true);
  });

  it('rejects a revoked session', () => {
    expect(
      isSessionUsable({ ...activeSession, revokedAt: at(-1000) }, now),
    ).toBe(false);
  });

  it('rejects a session at its exact expiry time', () => {
    expect(isSessionUsable({ ...activeSession, expiresAt: now }, now)).toBe(
      false,
    );
  });

  it('accepts a session one millisecond before expiry', () => {
    expect(isSessionUsable({ ...activeSession, expiresAt: at(1) }, now)).toBe(
      true,
    );
  });

  it('rejects a session idle for exactly the timeout', () => {
    expect(
      isSessionUsable({ ...activeSession, lastSeenAt: at(-minutes(30)) }, now),
    ).toBe(false);
  });

  it('accepts a session idle for just under the timeout', () => {
    expect(
      isSessionUsable(
        { ...activeSession, lastSeenAt: at(-minutes(30) + 1) },
        now,
      ),
    ).toBe(true);
  });

  it('ignores idle time when the session has no idle timeout', () => {
    expect(
      isSessionUsable(
        {
          ...activeSession,
          idleTimeoutSec: null,
          lastSeenAt: at(-minutes(600)),
        },
        now,
      ),
    ).toBe(true);
  });
});

describe('shouldTouchSession', () => {
  it('does not touch a recently seen session', () => {
    expect(shouldTouchSession(at(-SESSION_TOUCH_INTERVAL_MS + 1), now)).toBe(
      false,
    );
  });

  it('touches a session once the interval has passed', () => {
    expect(shouldTouchSession(at(-SESSION_TOUCH_INTERVAL_MS), now)).toBe(true);
  });
});

describe('isLockedOut', () => {
  it('is not locked without a lock time', () => {
    expect(isLockedOut(null, now)).toBe(false);
  });

  it('is locked before the lock time', () => {
    expect(isLockedOut(at(1), now)).toBe(true);
  });

  it('is unlocked at the lock time', () => {
    expect(isLockedOut(now, now)).toBe(false);
  });
});
