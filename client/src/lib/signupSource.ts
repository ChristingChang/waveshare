import { parse } from "cookie";
import { normalizeSignupSource, SIGNUP_SOURCE_COOKIE } from "@shared/signupSource";

export function captureSignupSource() {
  const source = normalizeSignupSource(new URLSearchParams(window.location.search).get("src"));
  if (!source || normalizeSignupSource(parse(document.cookie)[SIGNUP_SOURCE_COOKIE])) return;

  const secure = window.location.protocol === "https:" ? "; Secure" : "";
  document.cookie = `${SIGNUP_SOURCE_COOKIE}=${source}; Path=/; SameSite=Lax${secure}`;
}
