/** The HTTP layer over a view's update: it checks the shared token, then hands the batch on. */
import { isLiveBatch, type LiveBatch, type LiveReply } from "@mariner/core";

/** The request header that carries the shared token. */
export const TOKEN_HEADER = "x-mariner-token";

/** The most a batch's body may be, in bytes. */
export const MAX_BODY_BYTES = 1024 * 1024;

/** Whether `token`, as a request sent it, is the one that lets it write. */
export const authorised = (sent: string | null | undefined, token: string): boolean => sent === token;

/** A body's text, or undefined once it passes `MAX_BODY_BYTES`: no more of it is read. Throws if the sender goes away. */
export const readBody = async (chunks: AsyncIterable<Uint8Array>): Promise<string | undefined> => {
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";
  for await (const chunk of chunks) {
    size += chunk.byteLength;
    if (size > MAX_BODY_BYTES) return undefined;
    text += decoder.decode(chunk, { stream: true });
  }
  return text + decoder.decode();
};

export interface UpdateHandlerOptions {
  /** The token a request must send in `TOKEN_HEADER`. */
  readonly token: string;
  /** Applies a batch to a diagram; a rendered view's `update` is one. */
  readonly update: (batch: LiveBatch) => LiveReply;
  /** Deletes one metric from one id; a rendered view's `removeMetric` is one. */
  readonly remove: (id: string, metric: string) => LiveReply;
}

/** The path of a single metric's delete: `/update/<id>/<metric>`, each part percent-encoded. */
const REMOVE_PREFIX = "/update/";

/**
 * A handler for a POST whose JSON body is a batch, and a DELETE of one metric at
 * `/update/<id>/<metric>`. A missing or wrong token gets the same 401, so the reply
 * reveals nothing about the token, and its body is not read; a body over
 * `MAX_BODY_BYTES` gets a 413, and one that isn't a batch a 400. Otherwise
 * the reply is the update's reply, as JSON.
 */
export const createUpdateHandler =
  ({ token, update, remove }: UpdateHandlerOptions) =>
  async (request: Request): Promise<Response> => {
    if (!authorised(request.headers.get(TOKEN_HEADER), token)) return new Response("unauthorised", { status: 401 });
    const { pathname } = new URL(request.url);
    if (request.method === "DELETE") {
      const [id, metric, extra] = pathname.startsWith(REMOVE_PREFIX) ? pathname.slice(REMOVE_PREFIX.length).split("/") : [];
      if (id === undefined || metric === undefined || extra !== undefined) return new Response("not a metric", { status: 400 });
      try {
        return Response.json(remove(decodeURIComponent(id), decodeURIComponent(metric)));
      } catch {
        return new Response("not a metric", { status: 400 });
      }
    }
    let body: unknown;
    try {
      const text = request.body ? await readBody(request.body as unknown as AsyncIterable<Uint8Array>) : "";
      if (text === undefined) return new Response("too large", { status: 413 });
      body = JSON.parse(text);
    } catch {
      body = undefined;
    }
    if (!isLiveBatch(body)) return new Response("not a batch", { status: 400 });
    return Response.json(update(body));
  };
