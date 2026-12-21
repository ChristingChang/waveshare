export const SIGNUP_SOURCE_COOKIE = "signup_source";

export function normalizeSignupSource(value: unknown): string | undefined {
  if (typeof value !== "string" || !value || value.length > 32 || /[^A-Za-z0-9_-]/.test(value)) {
    return;
  }
  return value.toLowerCase();
}
