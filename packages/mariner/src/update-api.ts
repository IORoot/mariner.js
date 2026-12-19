/** The HTTP layer over a view's update: it checks the shared token, then hands the batch on. */
import { isLiveBatch, type LiveBatch, type LiveReply } from "@mariner/core";

/** The request header that carries the shared token. */
export const TOKEN_HEADER = "x-mariner-token";

export interface UpdateHandlerOptions {
  /** The token a request must send in `TOKEN_HEADER`. */
  readonly token: string;
  /** Applies a batch to a diagram; a rendered view's `update` is one. */
  readonly update: (batch: LiveBatch) => LiveReply;
}

/**
 * A handler for a POST whose JSON body is a batch. A missing or wrong token gets
 * the same 401, so the reply reveals nothing about the token; a body that isn't
 * a batch gets a 400. Otherwise the reply is the update's reply, as JSON.
 */
export const createUpdateHandler =
  ({ token, update }: UpdateHandlerOptions) =>
  async (request: Request): Promise<Response> => {
    if (request.headers.get(TOKEN_HEADER) !== token) return new Response("unauthorised", { status: 401 });
    let body: unknown;
    try {
      body = await request.json();
    } catch {
      body = undefined;
    }
    if (!isLiveBatch(body)) return new Response("not a batch", { status: 400 });
    return Response.json(update(body));
  };
