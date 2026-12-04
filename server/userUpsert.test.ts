import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { drizzle } from "drizzle-orm/mysql2";

vi.mock("drizzle-orm/mysql2", () => ({ drizzle: vi.fn() }));
vi.mock("mysql2/promise", () => ({ createPool: vi.fn(() => ({})) }));

const onDuplicateKeyUpdate = vi.fn();
const values = vi.fn(() => ({ onDuplicateKeyUpdate }));
const insert = vi.fn(() => ({ values }));

beforeEach(() => {
  vi.resetModules();
  vi.clearAllMocks();
  vi.stubEnv("DATABASE_URL", "mysql://test:test@localhost/test");
  vi.mocked(drizzle).mockReturnValue({ insert } as never);
});
afterEach(() => vi.unstubAllEnvs());

describe("user upsert attribution", () => {
  it("writes the source only on insert, never updating an existing user's source", async () => {
    const { upsertUser } = await import("./db.js");
    const { users } = await import("../drizzle/schema.js");
    const lastSignedIn = new Date();
    await upsertUser({ openId: "google:surfer", lastSignedIn, signupSource: "ig" });
    expect(insert).toHaveBeenCalledWith(users);
    expect(values).toHaveBeenCalledWith({ openId: "google:surfer", lastSignedIn, signupSource: "ig" });
    expect(onDuplicateKeyUpdate).toHaveBeenCalledWith({ set: { lastSignedIn } });
  });
});
