import { afterEach, expect, it } from "vitest";
import {
  idToken,
  mocks,
  tokenResponse,
  userId,
} from "./googleOAuth-test-support";
import { getPublicOrigin } from "@/server/mcp/public-origin";
import * as oauth from "./googleOAuth";

afterEach(() => {
  delete mocks.env.AUTH_MODE;
  delete mocks.env.BETTER_AUTH_URL;
  delete mocks.env.OPENSEO_ADDITIONAL_ORIGINS;
});

it.each(["GSC_INTEGRATION", "GA4_INTEGRATION"] as const)(
  "uses the additional host for authorization and code exchange (%s)",
  async (integrationName) => {
    const additionalOrigin = "https://secondary.example.com";
    const integration = oauth[integrationName];
    mocks.env.AUTH_MODE = "password";
    mocks.env.BETTER_AUTH_URL = "https://primary.example.com";
    mocks.env.OPENSEO_ADDITIONAL_ORIGINS = additionalOrigin;
    const headers = {
      "x-forwarded-proto": "https",
      "x-forwarded-host": "secondary.example.com",
    };
    const request = new Request("http://runtime:8080/settings", { headers });
    const authorizeUrl = new URL(
      await oauth.createGoogleAuthorizationUrl({
        integration,
        userId,
        callbackURL: `${additionalOrigin}/settings`,
        publicOrigin: getPublicOrigin(request),
      }),
    );
    const expectedRedirect = `${additionalOrigin}${integration.callbackPath}`;
    expect(authorizeUrl.searchParams.get("redirect_uri")).toBe(
      expectedRedirect,
    );

    mocks.resolveUserContextFromHeaders.mockResolvedValue({ userId });
    mocks.fetch.mockResolvedValueOnce(
      tokenResponse({ access_token: "access-token", id_token: idToken }),
    );
    const callbackUrl = new URL(
      integration.callbackPath,
      "http://runtime:8080",
    );
    callbackUrl.searchParams.set(
      "state",
      authorizeUrl.searchParams.get("state")!,
    );
    callbackUrl.searchParams.set("code", "code-1");

    const response = await oauth.handleGoogleOAuthCallbackRequest(
      new Request(callbackUrl, { headers }),
      integration,
    );

    expect(mocks.fetch).toHaveBeenCalledTimes(1);
    const body = mocks.fetch.mock.lastCall?.[1]?.body;
    expect(body).toBeInstanceOf(URLSearchParams);
    expect(body instanceof URLSearchParams && body.get("redirect_uri")).toBe(
      expectedRedirect,
    );
    expect(response.headers.get("Location")).toBe("/settings");
  },
);
