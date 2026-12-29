/** Makes the dev server run the update server too, when the settings panel asks. Nothing of it is in a build. */
import type { IncomingMessage, ServerResponse } from "node:http";
import type { AddressInfo } from "node:net";
import type { Plugin } from "vite";
import { trustedAddress } from "../mcp/own-page.ts";
import { createLiveControl, isSettings, type LiveControl } from "./control.ts";
import { LIVE_PATH } from "./status.ts";

const LOCAL_HOSTS = ["localhost", "127.0.0.1", "[::1]"];
const LOOPBACK = ["::1", "127.0.0.1", "::ffff:127.0.0.1"];

/**
 * The answer carries the token, so it goes only to this machine, asking by a local name (another
 * name could be a site's own, pointed here). A change must also come from the playground itself,
 * or any page open in the browser could switch the server on.
 */
export const mayControl = (
  {
    method,
    headers,
    socket,
  }: Pick<IncomingMessage, "method" | "headers"> & { socket: { remoteAddress?: string | undefined } },
  secure = false,
): boolean => {
  const host = headers.host ?? "";
  const near = LOOPBACK.includes(socket.remoteAddress ?? "") || trustedAddress(socket.remoteAddress);
  if (!near || !LOCAL_HOSTS.includes(host.replace(/:\d+$/, ""))) return false;
  return method === "GET" || headers.origin === `${secure ? "https" : "http"}://${host}`;
};

/** The settings are a few dozen bytes; anything longer is not them. */
const MAX_BODY = 4096;

const bodyOf = async (request: IncomingMessage): Promise<unknown> => {
  let text = "";
  for await (const chunk of request) {
    text += chunk;
    if (text.length > MAX_BODY) return undefined;
  }
  try {
    return JSON.parse(text);
  } catch {
    return undefined;
  }
};

export const live = (): Plugin => ({
  name: "mariner-live",
  apply: "serve",
  configureServer(server) {
    const { httpServer, config } = server;
    if (!httpServer) return;
    const secure = config.server.https !== undefined;
    let ready: (control: LiveControl) => void;
    const control = new Promise<LiveControl>((resolve) => (ready = resolve));
    // Once listening, since the port it got says which origins are the playground's.
    httpServer.once("listening", () => {
      const { port } = httpServer.address() as AddressInfo;
      const origins = LOCAL_HOSTS.map((host) => `${secure ? "https" : "http"}://${host}:${port}`);
      void createLiveControl({ env: process.env, origins }).then((made) => {
        ready(made);
        const { error } = made.status();
        if (error) config.logger.error(`\n  Live data is off: ${error}\n`);
        httpServer.once("close", () => void made.close());
      });
    });
    const answer = async (request: IncomingMessage, response: ServerResponse) => {
      if (!mayControl(request, secure)) return void response.writeHead(403).end();
      const made = await control;
      let status = made.status();
      if (request.method === "POST") {
        const settings = await bodyOf(request);
        if (!isSettings(settings)) return void response.writeHead(400).end();
        status = await made.apply(settings);
      } else if (request.method !== "GET") return void response.writeHead(405, { allow: "GET, POST" }).end();
      response.writeHead(200, { "content-type": "application/json", "cache-control": "no-store" });
      response.end(JSON.stringify(status));
    };
    server.middlewares.use(LIVE_PATH, (request, response) => {
      answer(request, response).catch((error: unknown) => {
        config.logger.error(`live data: ${error instanceof Error ? error.message : String(error)}`);
        if (!response.headersSent) response.writeHead(500);
        response.end();
      });
    });
  },
});
