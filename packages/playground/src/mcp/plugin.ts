/** Makes the dev server serve MCP too. Nothing of it is in a build. */
import { fileURLToPath } from "node:url";
import type { Plugin } from "vite";
import { startMcpServer } from "./server.ts";

const ROOT = fileURLToPath(new URL("../../../../", import.meta.url));

export const mcp = (): Plugin => ({
  name: "mariner-mcp",
  apply: "serve",
  configureServer(server) {
    // Only once the playground is listening: a restarting server is configured while the old one still has the port.
    server.httpServer?.once("listening", () => {
      const started = startMcpServer({ root: ROOT, env: process.env });
      server.httpServer?.once("close", () => void started.then((serving) => serving.close()).catch(() => {}));
      started.then(
        ({ url, token }) =>
          server.config.logger.info(
            `\n  MCP at ${url}. To connect Claude Code:\n  claude mcp add --transport http mariner ${url} --header "Authorization: Bearer ${token}"\n`,
          ),
        (error: unknown) =>
          server.config.logger.error(`\n  MCP is off, the playground still runs: ${error instanceof Error ? error.message : String(error)}\n`),
      );
    });
  },
});
