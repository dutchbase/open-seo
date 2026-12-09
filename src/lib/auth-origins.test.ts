import { afterEach, expect, it, vi } from "vitest";
import { getTrustedOrigins, parseAdditionalOrigins } from "./auth-origins";

afterEach(() => vi.unstubAllEnvs());

it("normalizes a comma-separated list of HTTPS and HTTP loopback origins", () => {
  expect(
    parseAdditionalOrigins(
      " https://SEO.example.com:443/, http://localhost:3001, http://[::1]:3001 ",
    ),
  ).toEqual([
    "https://seo.example.com",
    "http://localhost:3001",
    "http://[::1]:3001",
  ]);
});

it.each([
  "seo.example.com",
  "http://seo.example.com",
  "https://*.example.com",
  "https://seo.example.com/path",
  "https://seo.example.com/?q=test",
  "https://seo.example.com/#fragment",
  "https://user@seo.example.com",
])("rejects an invalid additional origin (%s)", (value) => {
  expect(() => parseAdditionalOrigins(value)).toThrow(
    "OPENSEO_ADDITIONAL_ORIGINS",
  );
});

it.each([
  ["", ["https://primary.example"]],
  [
    "https://secondary.example",
    ["https://primary.example", "https://secondary.example"],
  ],
])(
  "builds the Better Auth allowlist with additional origins %j",
  (value, origins) => {
    vi.stubEnv("NODE_ENV", "production");
    expect(getTrustedOrigins("https://primary.example/", value)).toEqual(
      origins,
    );
  },
);
