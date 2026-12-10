import { expect, it, vi } from "vitest";
import { getAuth } from "./auth";

vi.mock("cloudflare:workers", () => ({
  env: {
    AUTH_MODE: "password",
    BETTER_AUTH_URL: "https://primary.example",
    BETTER_AUTH_SECRET: "x".repeat(32),
    OPENSEO_ADDITIONAL_ORIGINS: "https://secondary.example",
  },
}));

it("keeps auth error redirects on the host that received the request", async () => {
  const request = new Request(
    "https://secondary.example/api/auth/error?error=state_mismatch",
  );

  const response = await getAuth().handler(request);

  expect(response.status).toBe(302);
  expect(new URL(response.headers.get("Location")!, request.url).href).toBe(
    "https://secondary.example/auth-error?error=state_mismatch",
  );
});
