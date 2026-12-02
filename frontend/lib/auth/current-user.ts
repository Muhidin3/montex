import "server-only";
import { cookies } from "next/headers";
import { getLocale } from "next-intl/server";
import { cache } from "react";
import { redirect } from "@/i18n/navigation";
import { apiInternalOrigin } from "@/lib/server/api-origin";

export interface CurrentUser {
  id: string;
  displayName: string;
  email: string | null;
  mustChangePassword: boolean;
  roles: { code: string; name: string }[];
  permissions: string[];
}

const SESSION_COOKIE = "sid";
const DEVICE_COOKIE = "did";
const HTTP_UNAUTHORIZED = 401;

function isRole(value: unknown): value is CurrentUser["roles"][number] {
  return (
    typeof value === "object" &&
    value !== null &&
    "code" in value &&
    typeof value.code === "string" &&
    "name" in value &&
    typeof value.name === "string"
  );
}

function isCurrentUser(value: unknown): value is CurrentUser {
  return (
    typeof value === "object" &&
    value !== null &&
    "id" in value &&
    typeof value.id === "string" &&
    "displayName" in value &&
    typeof value.displayName === "string" &&
    "email" in value &&
    (typeof value.email === "string" || value.email === null) &&
    "mustChangePassword" in value &&
    typeof value.mustChangePassword === "boolean" &&
    "roles" in value &&
    Array.isArray(value.roles) &&
    value.roles.every(isRole) &&
    "permissions" in value &&
    Array.isArray(value.permissions) &&
    value.permissions.every((permission: unknown) => typeof permission === "string")
  );
}

async function redirectToLogin(): Promise<never> {
  const locale = await getLocale();
  return redirect({ href: "/login", locale });
}

export const getCurrentUser = cache(async (): Promise<CurrentUser> => {
  const jar = await cookies();
  const session = jar.get(SESSION_COOKIE);
  if (session === undefined) {
    return redirectToLogin();
  }

  const forwarded = [SESSION_COOKIE, DEVICE_COOKIE]
    .map((name) => jar.get(name))
    .filter((cookie) => cookie !== undefined)
    .map((cookie) => `${cookie.name}=${cookie.value}`)
    .join("; ");

  const response = await fetch(`${apiInternalOrigin()}/api/v1/auth/me`, {
    headers: { cookie: forwarded, accept: "application/json" },
    cache: "no-store",
  });

  if (response.status === HTTP_UNAUTHORIZED) {
    return redirectToLogin();
  }
  if (!response.ok) {
    throw new Error(`Loading the current user failed with status ${response.status}`);
  }

  const body: unknown = await response.json();
  if (!isCurrentUser(body)) {
    throw new Error("The current user response has an unexpected shape");
  }
  return {
    id: body.id,
    displayName: body.displayName,
    email: body.email,
    mustChangePassword: body.mustChangePassword,
    roles: body.roles.map((role) => ({ code: role.code, name: role.name })),
    permissions: body.permissions,
  };
});
