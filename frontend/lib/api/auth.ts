export type LoginFailure =
  | "INVALID_CREDENTIALS"
  | "TOO_MANY_ATTEMPTS"
  | "NETWORK"
  | "UNEXPECTED";

export type LoginOutcome = { ok: true } | { ok: false; failure: LoginFailure };

export interface LoginCredentials {
  email: string;
  password: string;
}

const HTTP_UNAUTHORIZED = 401;
const HTTP_TOO_MANY_REQUESTS = 429;

export async function login(
  credentials: LoginCredentials,
): Promise<LoginOutcome> {
  let response: Response;
  try {
    response = await fetch("/api/v1/auth/login", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      credentials: "same-origin",
      body: JSON.stringify(credentials),
    });
  } catch {
    return { ok: false, failure: "NETWORK" };
  }

  if (response.ok) {
    return { ok: true };
  }
  if (response.status === HTTP_UNAUTHORIZED) {
    return { ok: false, failure: "INVALID_CREDENTIALS" };
  }
  if (response.status === HTTP_TOO_MANY_REQUESTS) {
    return { ok: false, failure: "TOO_MANY_ATTEMPTS" };
  }
  return { ok: false, failure: "UNEXPECTED" };
}

export type LogoutOutcome = { ok: true } | { ok: false; failure: "NETWORK" | "UNEXPECTED" };

export async function logout(): Promise<LogoutOutcome> {
  let response: Response;
  try {
    response = await fetch("/api/v1/auth/logout", {
      method: "POST",
      credentials: "same-origin",
    });
  } catch {
    return { ok: false, failure: "NETWORK" };
  }
  if (response.ok || response.status === HTTP_UNAUTHORIZED) {
    return { ok: true };
  }
  return { ok: false, failure: "UNEXPECTED" };
}
