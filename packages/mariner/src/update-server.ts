/**
 * A reference HTTP server for the update API: it takes updates at `/update` and
 * streams each one it accepts to the pages connected at `/events`. It keeps no
 * values, so a page shows them from the next update after it connects.
 */
import { createServer, type IncomingMessage, type Server, type ServerResponse } from "node:http";
import { type LiveReply, type MarinerMap, splitBatch } from "@mariner/core";
import { TOKEN_HEADER } from "@mariner/core/protocol";
import { authorised, createUpdateHandler, readBody, type UpdateHandlerOptions } from "./update-api.ts";

const UPDATE_PATH = "/update";
const EVENTS_PATH = "/events";

export interface UpdateServerOptions
  extends Pick<UpdateHandlerOptions, "token">,
    Partial<Pick<UpdateHandlerOptions, "update" | "remove">> {
  /** The page origins, such as `http://localhost:5173`, that may read the stream (default none). */
  readonly origins?: readonly string[];
}

const acceptAll = (): LiveReply => ({ rejected: [] });

/**
 * The `update` and `remove` of a server that knows its diagram but draws nothing:
 * they name the ids it doesn't have. `map` may be a function, for a diagram that changes.
 */
export const diagramTargets = (
  map: MarinerMap | (() => MarinerMap),
): Pick<UpdateHandlerOptions, "update" | "remove"> => {
  const ids = () => {
    const { nodes, links } = typeof map === "function" ? map() : map;
    return new Set([...nodes, ...links].map(({ id }) => id));
  };
  return {
    update: (batch) => splitBatch(ids(), batch).reply,
    remove: (id) => splitBatch(ids(), { [id]: {} }).reply,
  };
};

/**
 * A Node HTTP server whose POST `/update` is the batch update, whose DELETE
 * `/update/<id>/<metric>` removes one metric, and whose GET `/events` is a
 * Server-Sent Events stream of both, for `connectUpdates`. With no `update` or
 * `remove` it accepts everything and leaves unknown ids to the pages; given a
 * diagram's `update` and `removeMetric`, it passes on what they apply. Listen on
 * `127.0.0.1` unless other machines must reach it.
 */
export const createUpdateServer = ({
  token,
  origins = [],
  update = acceptAll,
  remove = acceptAll,
}: UpdateServerOptions): Server => {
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
  const serve = async (incoming: IncomingMessage, outgoing: ServerResponse) => {
    const path = incoming.url ?? "";
    if (path === EVENTS_PATH && incoming.method === "GET") return stream(incoming, outgoing);
    const isBatch = path === UPDATE_PATH && incoming.method === "POST";
    const isRemove = path.startsWith(`${UPDATE_PATH}/`) && incoming.method === "DELETE";
    if (!isBatch && !isRemove) {
      if (path === UPDATE_PATH || path.startsWith(`${UPDATE_PATH}/`))
        return void outgoing.writeHead(405, { allow: "POST, DELETE" }).end();
      return void outgoing.writeHead(404).end();
    }
    /** Answers, and throws away what is left of the body: closing on a sender mid-write would lose it the answer. */
    const refuse = (status: number, why: string) => {
      outgoing.writeHead(status).end(why);
      incoming.resume();
    };
    const headers = new Headers();
    for (const [name, value] of Object.entries(incoming.headers)) {
      if (typeof value === "string") headers.set(name, value);
    }
    // Before a byte of the body is read, so that only a holder of the token can make the server hold anything.
    if (!authorised(headers.get(TOKEN_HEADER), token)) return refuse(401, "unauthorised");
    // `destroyOnReturn: false` leaves the socket to answer on when the body is over the limit.
    const body = isRemove ? "" : await readBody(incoming.iterator({ destroyOnReturn: false }));
    if (body === undefined) return refuse(413, "too large");
    const init = isRemove ? { method: "DELETE", headers } : { method: "POST", headers, body };
    const reply = await handle(new Request(`http://localhost${path}`, init));
    outgoing.writeHead(reply.status, Object.fromEntries(reply.headers));
    outgoing.end(await reply.text());
  };
  return createServer((incoming, outgoing) => {
    // A client that goes away mid-request, or an update that throws, must not take the server down.
    serve(incoming, outgoing).catch((error: unknown) => {
      if (incoming.destroyed || outgoing.headersSent) return void outgoing.destroy();
      console.error(error);
      outgoing.writeHead(500).end();
    });
  });
};
