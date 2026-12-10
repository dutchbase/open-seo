import { afterEach, expect, test } from "vitest";
import { APP_NAME, runtimeAppNameScript, setRuntimeAppName } from "./app-name";

afterEach(() => setRuntimeAppName(undefined));

test("uses the deployment name and escapes it for the browser bootstrap", () => {
  setRuntimeAppName('  <Demo> & "Partners"  ');

  expect(APP_NAME).toBe('<Demo> & "Partners"');
  expect(runtimeAppNameScript()).toBe(
    'globalThis.__OPENSEO_APP_NAME__="\\u003cDemo> & \\"Partners\\"";',
  );
});

test("uses OpenSEO when the deployment name is blank or unset", () => {
  setRuntimeAppName("Demo SEO");
  setRuntimeAppName("  ");
  expect(APP_NAME).toBe("OpenSEO");

  setRuntimeAppName(undefined);
  expect(APP_NAME).toBe("OpenSEO");
});
