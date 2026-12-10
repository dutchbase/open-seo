import { mkdtempSync, readFileSync, rmSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { createClient } from "@libsql/client";
import { drizzle } from "drizzle-orm/libsql";
import { afterAll, afterEach, beforeAll, beforeEach, vi } from "vitest";

// Import this fixture before modules that consume its mocks.
export const mocks = {
  getGoogleOAuthClientConfig: vi.fn(),
  hasGoogleOAuthConfig: vi.fn(),
  fetch: vi.fn<typeof fetch>(),
  getAuth: vi.fn(),
  getGoogleAccountId:
    vi.fn<(idToken: string, clientId: string) => Promise<string>>(),
  resolveUserContextFromHeaders: vi.fn(),
  env: {} as Record<string, string>,
};

vi.mock("cloudflare:workers", () => ({ env: mocks.env }));
vi.mock("@/lib/auth", () => ({ getAuth: mocks.getAuth }));
vi.mock("./googleIdToken", () => ({
  getGoogleAccountId: mocks.getGoogleAccountId,
}));
vi.mock("@/middleware/ensure-user/resolve", () => ({
  resolveUserContextFromHeaders: mocks.resolveUserContextFromHeaders,
}));
vi.mock("@/server/features/google/oauth-config", () => ({
  getGoogleOAuthClientConfig: mocks.getGoogleOAuthClientConfig,
  hasGoogleOAuthConfig: mocks.hasGoogleOAuthConfig,
}));

// The state row and the grant upsert both need real SQL (partial unique index,
// delete ... returning), so the module runs against a libsql file.
const directory = mkdtempSync(join(tmpdir(), "google-oauth-"));
export const client = createClient({
  url: `file:${join(directory, "test.db")}`,
});
vi.mock("@/db", () => ({ db: drizzle(client) }));

function migrationStatements(file: string, include: (sql: string) => boolean) {
  return readFileSync(file, "utf8")
    .split("--> statement-breakpoint")
    .filter(include)
    .join("\n");
}

beforeAll(async () => {
  // `account` references `user`; libsql enforces foreign keys by default.
  await client.executeMultiple(
    "CREATE TABLE user (id text PRIMARY KEY); INSERT INTO user VALUES ('user-1'), ('user-2');",
  );
  await client.executeMultiple(
    migrationStatements(
      "drizzle/sqlite/0003_light_sage.sql",
      (sql) =>
        sql.includes("CREATE TABLE `account`") ||
        sql.includes("CREATE TABLE `verification`"),
    ),
  );
  await client.executeMultiple(
    migrationStatements("drizzle/sqlite/0050_famous_crystal.sql", (sql) =>
      sql.includes("CREATE UNIQUE INDEX"),
    ),
  );
});

afterAll(() => {
  client.close();
  rmSync(directory, { recursive: true, force: true, maxRetries: 3 });
});

export const userId = "user-1";
export const idToken = "google-id-token";

export function tokenResponse(body: Record<string, unknown>) {
  return new Response(JSON.stringify(body), { status: 200 });
}

beforeEach(async () => {
  await client.executeMultiple(
    "DELETE FROM account; DELETE FROM verification;",
  );
  mocks.getGoogleOAuthClientConfig.mockResolvedValue({
    clientId: "google-client-id",
    clientSecret: "google-client-secret",
  });
  mocks.hasGoogleOAuthConfig.mockResolvedValue(true);
  mocks.getGoogleAccountId.mockResolvedValue("google-account-1");
  mocks.getAuth.mockReturnValue({
    $context: Promise.resolve({
      options: { account: { encryptOAuthTokens: false } },
      secretConfig: "secret",
    }),
  });
  vi.stubGlobal("fetch", mocks.fetch);
});

afterEach(() => vi.unstubAllGlobals());
