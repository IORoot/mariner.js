/** Makes the dev server serve MCP too, and take tabs for it to drive. Nothing of it is in a build. */
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { tabBridge } from "./bridge.ts";
import { startMcpServer } from "./server.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

export const mcp = (): Plugin => ({
  name: "mariner-mcp",
  apply: "serve",
  configureServer(server) {
    const { httpServer, config } = server;
    if (!httpServer) return;
    const tabs = tabBridge({
      address: () => server.resolvedUrls?.local[0] ?? `http://localhost:${config.server.port}/`,
      allowedHosts: config.server.allowedHosts ?? [],
    });
    let decide: (on: boolean) => void;
    const serving = new Promise<boolean>((resolve) => (decide = resolve));
    // With MCP off a tab is left unanswered: it shows no indicator, and has nothing to retry.
    httpServer.on("upgrade", (request, socket, head) => {
      void serving.then((on) => on && tabs.upgrade(request, socket, head));
    });
    // Only once the playground is listening: a restarting server is configured while the old one still has the port.
    httpServer.once("listening", () => {
      const started = startMcpServer({ root: ROOT, env: process.env, tabs });
      httpServer.once("close", () => {
        tabs.close();
        void started.then((mcp) => mcp.close()).catch(() => {});
      });
      started.then(
        ({ url, token }) => {
          decide(true);
          config.logger.info(
            `\n  MCP at ${url}. To connect Claude Code:\n  claude mcp add --transport http mariner ${url} --header "Authorization: Bearer ${token}"\n`,
          );
        },
        (error: unknown) => {
          decide(false);
          config.logger.error(
            `\n  MCP is off, the playground still runs: ${error instanceof Error ? error.message : String(error)}\n`,
          );
        },
      );
    });
  },
});
