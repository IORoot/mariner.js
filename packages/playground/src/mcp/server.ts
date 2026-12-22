/** The MCP server, on a port of its own that serves nothing else. */
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { resolve as resolvePath } from "node:path";
import { toNodeHandler } from "@modelcontextprotocol/node";
import { createMcpHandler } from "@modelcontextprotocol/server";
import { bearsToken, savedToken } from "./access.ts";
import type { TabBridge } from "./bridge.ts";
import { diagramFolder } from "./files.ts";
import { mcpServer } from "./tools.ts";

const PATH = "/mcp";
export const DEFAULT_PORT = "5180";

export interface McpOptions {
  /** The repo's root: where, by default, the diagrams folder is. */
  readonly root: string;
  /** The `MARINER_MCP_*` settings, and `XDG_CONFIG_HOME`. */
  readonly env: Readonly<Record<string, string | undefined>>;
  /** The connected tabs. */
  readonly tabs: TabBridge;
}

export interface McpServing {
  /** The address a client on this machine connects to. */
  readonly url: string;
  readonly token: string;
  close(): Promise<void>;
}

/** Starts serving. Rejects, with a message for the person, if the port can't be had. */
export const startMcpServer = async ({ root, env, tabs }: McpOptions): Promise<McpServing> => {
  const token = env.MARINER_MCP_TOKEN || (await savedToken(env));
  const host = env.MARINER_MCP_HOST || undefined;
  const port = Number(env.MARINER_MCP_PORT || DEFAULT_PORT);

  const folder = diagramFolder(resolvePath(root, env.MARINER_MCP_DIR || "diagrams"));
  const mcp = toNodeHandler(createMcpHandler(() => mcpServer(folder, tabs)));

  const server = createServer((incoming, outgoing) => {
    const refuse = (status: number, why: string) => {
      outgoing.writeHead(status).end(why);
      incoming.resume();
    };
    if (incoming.url !== PATH) return refuse(404, "not found");
    // Only a browser sends an Origin, and no page is served from this port: every one is foreign.
    if (incoming.headers.origin !== undefined) return refuse(403, "foreign origin");
    if (!bearsToken(incoming.headers.authorization, token)) return refuse(401, "unauthorised");
    // Node types `method` as possibly missing, which a server's request never is.
    void mcp(incoming as Parameters<typeof mcp>[0], outgoing);
  });

  await new Promise<void>((resolve, reject) => {
    const failed = (error: NodeJS.ErrnoException) =>
      reject(
        error.code === "EADDRINUSE"
          ? new Error(`port ${port} is taken: choose a free one in Settings, or set MARINER_MCP_PORT`)
          : error,
      );
    server.once("error", failed);
    // With no host, Node listens on every address.
    server.listen({ port, host }, () => {
      server.off("error", failed);
      resolve();
    });
  });

  const bound = (server.address() as AddressInfo).port;
  const reached =
    host === undefined || host === "0.0.0.0" || host === "::" ? "localhost" : host.includes(":") ? `[${host}]` : host;
  return {
    url: `http://${reached}:${bound}${PATH}`,
    token,
    close: () =>
      new Promise<void>((resolve) => {
        server.close(() => resolve());
        server.closeAllConnections();
      }),
  };
};
