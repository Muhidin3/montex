import "server-only";

export function apiInternalOrigin(): string {
  const configured = process.env.API_INTERNAL_ORIGIN;
  if (configured === undefined || configured.trim() === "") {
    throw new Error("API_INTERNAL_ORIGIN must be set to the API origin reachable from the web server");
  }
  const url = new URL(configured);
  if (url.protocol !== "http:" && url.protocol !== "https:") {
    throw new Error("API_INTERNAL_ORIGIN must use http or https");
  }
  return url.origin;
}
