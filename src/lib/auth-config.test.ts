import { betterAuth } from "better-auth";
import { memoryAdapter } from "better-auth/adapters/memory";
import { expect, it } from "vitest";
import { createBaseAuthConfig } from "./auth-config";
import { getTrustedOrigins } from "./auth-origins";

const primary = "https://primary.example";
const additional = "https://secondary.example";
const baseConfig = createBaseAuthConfig();
const auth = betterAuth({
  ...baseConfig,
  baseURL: primary,
  secret: "x".repeat(32),
  database: memoryAdapter({ user: [] }),
  trustedOrigins: getTrustedOrigins(primary, additional),
  // Better Auth skips origin checks by default in tests.
  advanced: { ...baseConfig.advanced, disableOriginCheck: false },
  logger: { disabled: true },
});

const get = (path: string) =>
  auth.handler(new Request(`${primary}/api/auth${path}`));

it("hides the routes that list invitations and their ids", async () => {
  for (const path of [
    "/organization/get-full-organization",
    "/organization/list-invitations",
    "/organization/list-user-invitations",
  ]) {
    expect((await get(path)).status, path).toBe(404);
  }
  // An unauthenticated request to a route that stays on is refused, not missing.
  expect((await get("/organization/list-members")).status).not.toBe(404);
});

it.each([
  [primary, primary, "INVALID_EMAIL_OR_PASSWORD"],
  [additional, additional, "INVALID_EMAIL_OR_PASSWORD"],
  ["https://unknown.example", primary, "INVALID_ORIGIN"],
  [additional, "https://unknown.example", "INVALID_CALLBACK_URL"],
])(
  "validates the sign-in origin %s and callback host %s",
  async (origin, callbackHost, code) => {
    const response = await auth.handler(
      new Request(`${additional}/api/auth/sign-in/email`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Origin: origin,
          Cookie: "theme=dark",
        },
        body: JSON.stringify({
          email: "someone@example.com",
          password: "example-password",
          callbackURL: `${callbackHost}/settings`,
        }),
      }),
    );
    expect(await response.json()).toMatchObject({ code });
  },
);
