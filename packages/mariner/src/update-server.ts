/** A reference HTTP server for the update API: it serves the update handler at `/update` and nothing else. */
import { createServer, type IncomingMessage, type Server } from "node:http";
import { createUpdateHandler, type UpdateHandlerOptions } from "./update-api.ts";

const UPDATE_PATH = "/update";

const readBody = async (request: IncomingMessage): Promise<string> => {
  let body = "";
  for await (const chunk of request.setEncoding("utf8")) body += chunk;
  return body;
};

/**
 * A Node HTTP server whose POST `/update` is the batch update and whose DELETE
 * `/update/<id>/<metric>` removes one metric. Give it a diagram's `update`, its
 * `removeMetric`, and a token.
 */
export const createUpdateServer = (options: UpdateHandlerOptions): Server => {
  const handle = createUpdateHandler(options);
  return createServer(async (incoming, outgoing) => {
    const path = incoming.url ?? "";
    const isBatch = path === UPDATE_PATH && incoming.method === "POST";
    const isRemove = path.startsWith(`${UPDATE_PATH}/`) && incoming.method === "DELETE";
    if (!isBatch && !isRemove) {
      if (path === UPDATE_PATH || path.startsWith(`${UPDATE_PATH}/`)) return void outgoing.writeHead(405, { allow: "POST, DELETE" }).end();
      return void outgoing.writeHead(404).end();
    }
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (typeof value === "string") headers.set(name, value);
    }
    const body = await readBody(incoming);
    const method = isRemove ? "DELETE" : "POST";
    const reply = await handle(new Request(`http://localhost${path}`, { method, headers, body }));
    outgoing.writeHead(reply.status, Object.fromEntries(reply.headers));
    outgoing.end(await reply.text());
  });
};
