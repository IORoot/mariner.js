/**
 * The tab's end of the bridge to the dev server: does what it is asked, and
 * shows that it can be asked. Only the dev server's page has it.
 */
import { type SourceHolder, writeSource } from "./source.ts";
import { type FromTab, TAB_PATH, type TabCommands, type ToTab } from "./tab-protocol.ts";

/** How soon to try again after losing the server. */
const RETRY_MS = 1000;
const FLASH_MS = 900;

/** `changed` is called by a command that changed something, for the person to see whose doing it was. */
export type TabHandlers = {
  [Name in keyof TabCommands]: (
    args: Parameters<TabCommands[Name]>[0],
    changed: () => void,
  ) => ReturnType<TabCommands[Name]> | Promise<ReturnType<TabCommands[Name]>>;
};

/** Reading and writing the Source in `editor`. Its `read` must not be a promise: see `writeSource`. */
export const sourceCommands = (editor: Pick<SourceHolder, "write"> & { read(): string }): Pick<TabHandlers, "read" | "write"> => ({
  read: () => ({ source: editor.read() }),
  async write({ revision, change }, changed) {
    // The editor keeps `\n` only, and the revision given back must be of what it holds.
    const lines = (text: string) => text.replace(/\r\n?/g, "\n");
    const normal =
      "source" in change
        ? { source: lines(change.source) }
        : { passage: lines(change.passage), replacement: lines(change.replacement) };
    const written = await writeSource(editor, revision, normal);
    changed();
    return { revision: written };
  },
});

/** Connects, and keeps connected until `indicator`, shown only while connected, is clicked. */
export const connectTab = (indicator: HTMLElement, handlers: TabHandlers): void => {
  let socket: WebSocket;
  let stopped = false;
  let focused = document.hasFocus() ? Date.now() : 0;

  const send = (message: FromTab) => {
    if (socket.readyState === WebSocket.OPEN) socket.send(JSON.stringify(message));
  };
  const flash = () => {
    indicator.classList.add("btn-primary");
    indicator.animate([{ transform: "scale(1.25)" }, { transform: "scale(1)" }], FLASH_MS / 2);
    setTimeout(() => indicator.classList.remove("btn-primary"), FLASH_MS);
  };

  const answer = async ({ id, command, args }: ToTab) => {
    try {
      // The server sends each command with its own arguments, which the types can't follow.
      const run = handlers[command] as (args: unknown, changed: () => void) => unknown;
      send({ id, result: await run(args, flash) });
    } catch (error) {
      send({ id, error: error instanceof Error ? error.message : String(error) });
    }
  };

  const connect = () => {
    socket = new WebSocket(`${location.protocol === "https:" ? "wss:" : "ws:"}//${location.host}${TAB_PATH}`);
    socket.addEventListener("open", () => {
      indicator.hidden = false;
      send({ focused });
    });
    socket.addEventListener("message", ({ data }) => {
      // A command already on its way when the person disconnected is not done.
      if (!stopped) void answer(JSON.parse(String(data)) as ToTab);
    });
    socket.addEventListener("close", () => {
      indicator.hidden = true;
      if (!stopped) setTimeout(connect, RETRY_MS);
    });
  };

  window.addEventListener("focus", () => {
    focused = Date.now();
    send({ focused });
  });
  indicator.addEventListener("click", () => {
    stopped = true;
    indicator.hidden = true;
    socket.close();
  });
  connect();
};
