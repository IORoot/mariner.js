/**
 * The dev server's end of the tabs: each connects a WebSocket on the
 * playground's own origin, so it needs no token, and only a page of that origin,
 * on this machine, is let in.
 */
import type { IncomingMessage } from "node:http";
import { isIP } from "node:net";
import type { Duplex } from "node:stream";
import { type WebSocket, WebSocketServer } from "ws";
import { type FromTab, TAB_PATH, type TabCommands } from "./tab-protocol.ts";

export interface TabBridge {
  /** For the dev server's `upgrade` event. Leaves every other path alone. */
  readonly upgrade: (request: IncomingMessage, socket: Duplex, head: Buffer) => void;
  /** Asks the tab focused most recently. Throws, with a message for whoever asked, if there is none or it is silent. */
  ask<Name extends keyof TabCommands>(
    command: Name,
    args: Parameters<TabCommands[Name]>[0],
  ): Promise<ReturnType<TabCommands[Name]>>;
  close(): void;
}

export interface TabBridgeOptions {
  /** Where the playground is, for a person to open. */
  address(): string;
  /** Milliseconds a tab has to answer. */
  readonly timeout?: number;
  /** Vite's `server.allowedHosts`: names, besides this machine's and IP addresses, that the playground is reached by. */
  readonly allowedHosts?: true | readonly string[];
}

interface Tab {
  focused: number;
  /** The commands it has yet to answer. */
  readonly waiting: Map<number, (answer: FromTab | Error) => void>;
}

export const tabBridge = ({ address, timeout = 10_000, allowedHosts = [] }: TabBridgeOptions): TabBridge => {
  const sockets = new WebSocketServer({ noServer: true });
  /** In the order they connected. */
  const tabs = new Map<WebSocket, Tab>();
  let asked = 0;

  /** As Vite does for pages: any other name may be another site's, pointed at this machine. */
  const ownName = (name: string) =>
    allowedHosts === true ||
    name === "localhost" ||
    name.endsWith(".localhost") ||
    isIP(name.replace(/^\[|\]$/g, "")) !== 0 ||
    allowedHosts.some((allowed) => (allowed.startsWith(".") ? `.${name}`.endsWith(allowed) : name === allowed));

  /**
   * Anything but a browser can say it is any page, so where it connects from is
   * checked too: a loopback address, or the very one it connected to.
   */
  const thisMachine = ({ socket: { remoteAddress, localAddress } }: IncomingMessage) =>
    remoteAddress !== undefined && (/^(::1$|(::ffff:)?127\.)/.test(remoteAddress) || remoteAddress === localAddress);

  /** A browser always says which page opens a WebSocket, so none saying is refused too. */
  const ownPage = ({ headers: { origin, host } }: IncomingMessage) => {
    const from = origin && URL.canParse(origin) ? new URL(origin) : undefined;
    return from !== undefined && from.host === host && ownName(from.hostname);
  };

  const connected = (socket: WebSocket) => {
    const tab: Tab = { focused: 0, waiting: new Map() };
    tabs.set(socket, tab);
    socket.on("message", (data) => {
      let message: FromTab;
      try {
        message = JSON.parse(String(data)) as FromTab;
      } catch {
        return;
      }
      if (typeof message !== "object" || message === null) return;
      if ("focused" in message) tab.focused = message.focused;
      else tab.waiting.get(message.id)?.(message);
    });
    // An error is followed by a close.
    socket.on("error", () => {});
    socket.on("close", () => {
      tabs.delete(socket);
      for (const answered of tab.waiting.values()) answered(new Error("The tab closed before answering."));
    });
  };

  return {
    upgrade(request, socket, head) {
      if (request.url !== TAB_PATH) return;
      if (!thisMachine(request) || !ownPage(request))
        return void socket.on("error", () => {}).end("HTTP/1.1 403 Forbidden\r\nConnection: close\r\n\r\n");
      sockets.handleUpgrade(request, socket, head, connected);
    },

    async ask(command, args) {
      const open = `Open ${address()} in a browser, or reload it, then try again.`;
      // The sort is stable and the newest comes first, so it wins a tie.
      const [first] = [...tabs].reverse().sort(([, a], [, b]) => b.focused - a.focused);
      if (!first) throw new Error(`No tab is connected. ${open}`);
      const [socket, tab] = first;
      const id = ++asked;
      return new Promise((resolve, reject) => {
        const answered = (answer: FromTab | Error) => {
          clearTimeout(timer);
          tab.waiting.delete(id);
          if (answer instanceof Error) reject(new Error(`${answer.message} ${open}`));
          else if ("error" in answer) reject(new Error(answer.error));
          else if ("result" in answer) resolve(answer.result as ReturnType<TabCommands[typeof command]>);
        };
        const timer = setTimeout(
          () =>
            answered(new Error(`The tab did not answer in time, so it may or may not have done this: read it to see.`)),
          timeout,
        );
        tab.waiting.set(id, answered);
        socket.send(JSON.stringify({ id, command, args }));
      });
    },

    close() {
      for (const socket of tabs.keys()) socket.terminate();
    },
  };
};
