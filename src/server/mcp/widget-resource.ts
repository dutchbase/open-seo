import type { McpServer } from "@modelcontextprotocol/server";
import { runtimeAppNameScript } from "@/lib/app-name";
import { MCP_WIDGET_URI } from "@/shared/mcp-contracts";

export async function renderWidgetHtml(nonce?: string) {
  const { default: html } = await import("virtual:openseo-mcp-widget");
  const scriptTag = nonce ? `<script nonce="${nonce}">` : "<script>";
  return html.replace(
    "<script>",
    () => `${scriptTag}${runtimeAppNameScript()}`,
  );
}

export function registerWidgetResource(server: McpServer) {
  const meta = {
    ui: {
      prefersBorder: true,
      csp: { connectDomains: [], resourceDomains: [] },
    },
    "openai/widgetDescription":
      "OpenSEO Search Console performance and Google search results. Users can connect Search Console in OpenSEO, inspect results, and send a selection back to the conversation.",
  };
  server.registerResource(
    "OpenSEO research",
    MCP_WIDGET_URI,
    { mimeType: "text/html;profile=mcp-app", _meta: meta },
    async () => {
      return {
        contents: [
          {
            uri: MCP_WIDGET_URI,
            mimeType: "text/html;profile=mcp-app",
            text: await renderWidgetHtml(),
            _meta: meta,
          },
        ],
      };
    },
  );
}
