const LOOPBACK_HOSTS = ["localhost", "127.0.0.1", "[::1]"];

export function parseAdditionalOrigins(value?: string) {
  const entries = value?.split(",").map((entry) => entry.trim()) ?? [];
  return entries.filter(Boolean).map((entry) => {
    const url = URL.parse(entry);
    // Check the raw input too: URL parsing can normalize paths and credentials away.
    if (
      !url ||
      !/^https?:\/\/[^/?#@\\\s%*]+\/?$/i.test(entry) ||
      (url.protocol === "http:" && !LOOPBACK_HOSTS.includes(url.hostname))
    ) {
      throw new Error(
        "OPENSEO_ADDITIONAL_ORIGINS must contain comma-separated HTTPS origins or HTTP loopback origins",
      );
    }
    return url.origin;
  });
}

export function getTrustedOrigins(baseUrl: string, additionalOrigins?: string) {
  const trustedOrigins = [
    new URL(baseUrl).origin,
    ...parseAdditionalOrigins(additionalOrigins),
  ];

  if (process.env.NODE_ENV !== "production") {
    trustedOrigins.push(
      "http://open-seo.localhost:1355",
      "http://*.open-seo.localhost:1355",
      "https://open-seo.localhost:1355",
      "https://*.open-seo.localhost:1355",
    );
  }

  return trustedOrigins;
}
