// @vitest-environment jsdom
import { afterEach, describe, expect, it } from "vitest";
import { SIGNUP_SOURCE_COOKIE } from "@shared/signupSource";
import { captureSignupSource } from "./signupSource";

afterEach(() => {
  document.cookie = `${SIGNUP_SOURCE_COOKIE}=; Path=/; Max-Age=0`;
  window.history.replaceState({}, "", "/");
});

describe("signup source capture", () => {
  it("keeps the first normalized tag after navigating away or opening another tagged URL", () => {
    window.history.replaceState({}, "", "/?src=IG-bio_1");
    captureSignupSource();
    expect(document.cookie).toBe(`${SIGNUP_SOURCE_COOKIE}=ig-bio_1`);

    window.history.replaceState({}, "", "/");
    captureSignupSource();
    window.history.replaceState({}, "", "/?src=threads");
    captureSignupSource();
    expect(document.cookie).toBe(`${SIGNUP_SOURCE_COOKIE}=ig-bio_1`);
  });

  it.each(["", "?src=", "?src=ig%20bio", "?src=ig%0A", `?src=${"a".repeat(33)}`])(
    "does not set a source cookie for %s",
    query => {
      window.history.replaceState({}, "", `/${query}`);
      captureSignupSource();
      expect(document.cookie).not.toContain(SIGNUP_SOURCE_COOKIE);
    },
  );
});
