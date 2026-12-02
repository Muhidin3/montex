# Authentication and audit

Implements ARCHITECTURE §7.8 (audit log) and §13 (password-only login, D30).

## Endpoints

All under `/api/v1/auth`. Every other endpoint requires a valid session unless it is marked `@Public()` (currently only `/health` and `/auth/login`).

| Method | Path | Body | Success | Allowed while a password change is required |
|---|---|---|---|---|
| POST | `/login` | `{ email, password }` | 200, user summary, sets `sid` cookie | public |
| GET | `/me` | — | 200, profile with active roles and non-retired permissions | yes |
| POST | `/change-password` | `{ currentPassword, newPassword }` | 204 | yes |
| POST | `/logout` | — | 204, clears `sid` | yes |
| POST | `/logout-all` | — | 204, revokes every session of the user | no |

## Cookies

| Cookie | Content | Lifetime |
|---|---|---|
| `sid` | Random 256-bit session token. Only its SHA-256 hash is stored in `sessions`. | Until the session's absolute expiry |
| `did` | Device id issued by the server on the first request from a browser and recorded in every audit entry | 400 days |

Both are `HttpOnly`, `SameSite=Lax`, `Path=/`, and `Secure` when `COOKIE_SECURE=true` (required in production).

## Rules

| Rule | Default | Setting |
|---|---|---|
| Session absolute lifetime | 8 hours | `SESSION_ABSOLUTE_TIMEOUT_MINUTES` |
| Session idle timeout (all sessions) | 30 minutes | `SESSION_IDLE_TIMEOUT_MINUTES` |
| Lockout after failed logins | 5 attempts | `AUTH_MAX_FAILED_LOGINS` |
| Lockout duration | 15 minutes | `AUTH_LOCKOUT_MINUTES` |
| Password length | 10–128 characters | `password-policy.ts` |

- Passwords are hashed with Argon2id (19 MiB, 2 passes) using Node's built-in `crypto.argon2`. Production requires Node.js 24.7 or later.
- Unknown email, wrong password, deactivated account, and locked account all return the same `401 INVALID_CREDENTIALS`, and take similar time, so the response does not reveal whether an account exists. The real reason is recorded in the audit log.
- A user with `must_change_password` can only call the endpoints marked "yes" above; everything else returns `403 PASSWORD_CHANGE_REQUIRED`.
- Changing the password revokes all of the user's other sessions.
- `last_seen_at` is written at most once a minute per session.
- Client IP comes from `X-Forwarded-For` only through trusted proxies (`TRUST_PROXY`, default `loopback` for Nginx on the same host).

## Error body

Every error response is `{ code, message, details? }`. The web app translates `code` through its message files.

| Code | Status |
|---|---|
| `VALIDATION_FAILED` | 400, `details` lists `{ path, message }` |
| `BAD_REQUEST` | 400 (for example malformed JSON) |
| `INVALID_CURRENT_PASSWORD` | 400 |
| `PASSWORD_POLICY_VIOLATION` | 400, `details.rule` is `TOO_SHORT`, `TOO_LONG`, `SAME_AS_EMAIL`, or `SAME_AS_CURRENT` |
| `INVALID_CREDENTIALS` | 401 |
| `UNAUTHENTICATED` | 401 |
| `PASSWORD_CHANGE_REQUIRED` | 403 |
| `NOT_FOUND` | 404 |
| `INTERNAL_ERROR` | 500 |

## Writing audit entries

Use `AuditService.record(tx, entry)` inside the same `prisma.$transaction` as the change it describes. Pass the `RequestContext` from the `@ReqContext()` parameter decorator so the entry carries request id, IP, user agent, device id, method, and URL; pass `null` for work that has no request (jobs, syncs).

Never put password hashes, tokens, salary amounts, or personal documents in `before`, `after`, or `metadata`.

| Action | When |
|---|---|
| `identity.session.login` | Successful login |
| `identity.session.login_failed` | Failed login; `metadata.reason` is `UNKNOWN_ACCOUNT`, `DEACTIVATED`, `LOCKED`, or `WRONG_PASSWORD` |
| `identity.user.locked` | The failure that triggered a lockout |
| `identity.session.logout` | Logout |
| `identity.session.logout_all` | Logout from all devices; `metadata.revokedSessions` |
| `identity.user.password_change` | Password changed; `metadata.revokedSessions` |
| `identity.user.password_change_failed` | Wrong current password |
