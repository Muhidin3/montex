export const SESSION_TOUCH_INTERVAL_MS = 60_000;

export interface SessionTimes {
  expiresAt: Date;
  lastSeenAt: Date;
  idleTimeoutSec: number | null;
  revokedAt: Date | null;
}

export function isSessionUsable(session: SessionTimes, now: Date): boolean {
  if (session.revokedAt !== null) {
    return false;
  }
  if (now.getTime() >= session.expiresAt.getTime()) {
    return false;
  }
  if (session.idleTimeoutSec === null) {
    return true;
  }
  const idleDeadline =
    session.lastSeenAt.getTime() + session.idleTimeoutSec * 1000;
  return now.getTime() < idleDeadline;
}

export function shouldTouchSession(lastSeenAt: Date, now: Date): boolean {
  return now.getTime() - lastSeenAt.getTime() >= SESSION_TOUCH_INTERVAL_MS;
}

export function isLockedOut(lockedUntil: Date | null, now: Date): boolean {
  return lockedUntil !== null && lockedUntil.getTime() > now.getTime();
}
