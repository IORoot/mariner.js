/** Makes the dev server serve MCP too, and take tabs for it to drive. Nothing of it is in a build. */
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { tabBridge } from "./bridge.ts";
import { mcpControl } from "./control.ts";
import { SETTINGS_PATH, settingsEndpoint } from "./settings-endpoint.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

export const mcp = (): Plugin => ({
  name: "mariner-mcp",
  apply: "serve",
  configureServer(server) {
    const { httpServer, config } = server;
    if (!httpServer) return;
    const allowedHosts = config.server.allowedHosts ?? [];
    const tabs = tabBridge({
      address: () => server.resolvedUrls?.local[0] ?? `http://localhost:${config.server.port}/`,
      allowedHosts,
    });
    const control = mcpControl({ root: ROOT, env: process.env, tabs });
    // With MCP off a tab is left unanswered: it shows no indicator, and has nothing to retry.
    httpServer.on("upgrade", (request, socket, head) => {
      if (control.isOn()) tabs.upgrade(request, socket, head);
    });
    const endpoint = settingsEndpoint(control, allowedHosts);
    server.middlewares.use((request, response, next) => {
      if (request.url === SETTINGS_PATH) void endpoint(request, response);
      else next();
    });
    // Only once the playground is listening: a restarting server is configured while the old one still has the port.
    httpServer.once("listening", () => {
      void control.start().then(async (status) => {
        if (status.state !== "on") {
          config.logger.error(`\n  MCP is off, the playground still runs: ${status.message}\n`);
          return;
        }
        const token = await control.token();
        config.logger.info(
          `\n  MCP at ${status.url}. To connect Claude Code:\n  claude mcp add --transport http mariner ${status.url} --header "Authorization: Bearer ${token}"\n`,
        );
      });
      httpServer.once("close", () => {
        tabs.close();
        void control.close().catch(() => {});
      });
    });
  },
});
