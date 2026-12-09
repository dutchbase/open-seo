import { env } from "cloudflare:workers";
import { getAuthMode } from "@/lib/auth-mode";
import { parseAdditionalOrigins } from "@/lib/auth-origins";
import { hasOperatorSecret } from "@/server/standalone/operator-auth";

function firstHeaderValue(value: string | null) {
  return value?.split(",")[0]?.trim() || null;
}

function getForwardedProtocol(request: Request) {
  const protocol = firstHeaderValue(request.headers.get("x-forwarded-proto"));
  return protocol === "http" || protocol === "https" ? protocol : null;
}

export function getPublicOrigin(request: Request) {
  // Standalone Nginx forwards the client Host header. Use it only when its
  // origin is configured. The legacy no-auth image can have a stray
  // BETTER_AUTH_URL, so distinguish it from standalone by the operator secret.
  const mode = getAuthMode(env.AUTH_MODE);
  const configured = env.BETTER_AUTH_URL?.trim();
  if (
    mode === "password" ||
    (mode === "local_noauth" && configured && hasOperatorSecret())
  ) {
    const configuredOrigin = new URL(configured ?? "").origin;
    const additionalOrigins = parseAdditionalOrigins(
      env.OPENSEO_ADDITIONAL_ORIGINS,
    );
    if (additionalOrigins.length === 0) return configuredOrigin;

    const requestOrigin = getRequestOrigin(request);
    return additionalOrigins.includes(requestOrigin)
      ? requestOrigin
      : configuredOrigin;
  }

  return getRequestOrigin(request);
}

function getRequestOrigin(request: Request) {
  const url = new URL(request.url);
  if (url.protocol === "https:") {
    return url.origin;
  }

  const protocol = getForwardedProtocol(request);
  const host = firstHeaderValue(request.headers.get("x-forwarded-host"));

  if (!protocol || !host) {
    return url.origin;
  }

  try {
    return new URL(`${protocol}://${host}`).origin;
  } catch {
    return url.origin;
  }
}

export function requestWithPublicOrigin(request: Request) {
  const url = new URL(request.url);
  const publicOrigin = getPublicOrigin(request);

  if (url.origin === publicOrigin) {
    return request;
  }

  // Concatenate rather than resolve the path against the origin: a path like
  // `//evil.example/mcp` would otherwise replace the host.
  return new Request(
    `${publicOrigin}${url.pathname}${url.search}${url.hash}`,
    request,
  );
}
