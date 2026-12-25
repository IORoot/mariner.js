/**
 * The dev server's end of the Settings panel's MCP section: one POST path that
 * takes an action, and answers with the status. Only the playground's own page,
 * on this machine, may use it, so only that page can read the token.
 */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { McpControl } from "./control.ts";
import { type AllowedHosts, ownPage, thisMachine } from "./own-page.ts";

export const SETTINGS_PATH = "/__mariner/mcp";

const ACTIONS = ["status", "start", "stop", "token", "regenerate", "port"] as const;
type Action = (typeof ACTIONS)[number];

export const settingsEndpoint = (control: McpControl, allowedHosts: AllowedHosts) => {
  const reply = (response: ServerResponse, code: number, body: object): void => {
    response.writeHead(code, { "content-type": "application/json" }).end(JSON.stringify(body));
  };

  return async (request: IncomingMessage, response: ServerResponse): Promise<void> => {
    if (request.method !== "POST" || !thisMachine(request) || !ownPage(request, allowedHosts))
      return reply(response, 403, { error: "Only the playground page can change MCP." });

    let action: Action;
    let port: unknown;
    try {
      let text = "";
      for await (const chunk of request) text += chunk;
      const parsed = JSON.parse(text) as { action?: unknown; port?: unknown };
      if (!ACTIONS.includes(parsed.action as Action)) throw new Error();
      action = parsed.action as Action;
      port = parsed.port;
    } catch {
      return reply(response, 400, { error: "Expected an action." });
    }

    try {
      if (action === "token") return reply(response, 200, { status: control.status(), token: await control.token() });
      const status =
        action === "start"
          ? await control.start()
          : action === "stop"
            ? await control.stop()
            : action === "regenerate"
              ? await control.regenerate()
              : action === "port"
                ? await control.setPort(Number(port))
                : control.status();
      return reply(response, 200, { status });
    } catch (error) {
      return reply(response, 409, { error: error instanceof Error ? error.message : String(error) });
    }
  };
};
