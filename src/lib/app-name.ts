declare global {
  var __OPENSEO_APP_NAME__: string | undefined;
}

const DEFAULT_APP_NAME = "OpenSEO";
export let APP_NAME = globalThis.__OPENSEO_APP_NAME__ ?? DEFAULT_APP_NAME;

export function setRuntimeAppName(value: string | undefined) {
  APP_NAME = value?.trim() || DEFAULT_APP_NAME;
}

export function runtimeAppNameScript() {
  // Escape '<' so a configured name cannot terminate the inline script.
  return `globalThis.__OPENSEO_APP_NAME__=${JSON.stringify(APP_NAME).replaceAll("<", "\\u003c")};`;
}
