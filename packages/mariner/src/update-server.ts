/**
 * A reference HTTP server for the update API: it takes updates at `/update` and
 * streams each one it accepts to the pages connected at `/events`. It keeps no
 * values, so a page shows them from the next update after it connects.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import type { LiveReply } from "@mariner/core";
import { createUpdateHandler, type UpdateHandlerOptions } from "./update-api.ts";

const UPDATE_PATH = "/update";
const EVENTS_PATH = "/events";

export interface UpdateServerOptions extends Pick<UpdateHandlerOptions, "token">, Partial<Pick<UpdateHandlerOptions, "update" | "remove">> {
  /** The page origins, such as `http://localhost:5173`, that may read the stream (default none). */
  readonly origins?: readonly string[];
}

const acceptAll = (): LiveReply => ({ rejected: [] });

const readBody = async (request: IncomingMessage): Promise<string> => {
  let body = "";
  for await (const chunk of request.setEncoding("utf8")) body += chunk;
  return body;
};

/**
 * A Node HTTP server whose POST `/update` is the batch update, whose DELETE
 * `/update/<id>/<metric>` removes one metric, and whose GET `/events` is a
 * Server-Sent Events stream of both, for `connectUpdates`. With no `update` or
 * `remove` it accepts everything and leaves unknown ids to the pages; given a
 * diagram's `update` and `removeMetric`, it passes on what they apply. Listen on
 * `127.0.0.1` unless other machines must reach it.
 */
export const createUpdateServer = ({ token, origins = [], update = acceptAll, remove = acceptAll }: UpdateServerOptions): Server => {
  const pages = new Set<ServerResponse>();
  const publish = (event: "update" | "remove", data: unknown) => {
    for (const page of pages) page.write(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`);
  };
  // The handler calls these only for a request with the right token, so a refused one sends nothing.
  const handle = createUpdateHandler({
    token,
    update: (batch) => {
      const reply = update(batch);
      const rejected = new Set(reply.rejected.map(({ id }) => id));
      publish("update", Object.fromEntries(Object.entries(batch).filter(([id]) => !rejected.has(id))));
      return reply;
    },
    remove: (id, metric) => {
      const reply = remove(id, metric);
      if (reply.rejected.length === 0) publish("remove", { id, metric });
      return reply;
    },
  });
  /** An EventSource on another origin always sends its own, so a page that isn't listed gets nothing. */
  const stream = ({ headers: { origin } }: IncomingMessage, outgoing: ServerResponse) => {
    if (origin === undefined || !origins.includes(origin)) return void outgoing.writeHead(403).end();
    outgoing.writeHead(200, {
      "content-type": "text/event-stream",
      "cache-control": "no-cache",
      "access-control-allow-origin": origin,
      vary: "origin",
    });
    outgoing.write("retry: 1000\n\n");
    pages.add(outgoing);
    outgoing.on("close", () => pages.delete(outgoing));
  };
  return createServer(async (incoming, outgoing) => {
    const path = incoming.url ?? "";
    if (path === EVENTS_PATH && incoming.method === "GET") return stream(incoming, outgoing);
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
