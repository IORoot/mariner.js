/**
 * The tab's end of the bridge to the dev server: does what it is asked, and
 * shows that it can be asked. Only the dev server's page has it.
 */
import type { ArrangeMethod, Camera, View } from "mariner-js";
import { viewedAs } from "../viewpoint.ts";
import { revisionOf, type SourceHolder, writeSource } from "./source.ts";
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
export const sourceCommands = (
  editor: Pick<SourceHolder, "write"> & { read(): string },
): Pick<TabHandlers, "read" | "write"> => ({
  read: () => ({ source: editor.read() }),
  async write({ revision, rewrite }, changed) {
    // The editor keeps `\n` only, and the revision given back must be of what it holds.
    const lines = (text: string) => text.replace(/\r\n?/g, "\n");
    const normal =
      "source" in rewrite
        ? { source: lines(rewrite.source) }
        : { passage: lines(rewrite.passage), replacement: lines(rewrite.replacement) };
    const written = await writeSource(editor, revision, normal);
    changed();
    return { revision: written };
  },
});

/** The playground's own controls, so that the toolbar stays in step. */
export interface Diagram {
  /** Draws any Source not yet on screen; says why if it can't be. */
  settle(): Promise<string | undefined>;
  view(): View | undefined;
  /** Call after changing the view's camera or collapsed Platforms, which it doesn't announce. */
  viewed(): void;
  look(camera: Camera): void;
  pick(renderer: string): void;
  relayout(): void;
  arrange(method: ArrangeMethod, ids: readonly string[], spacing?: number): Promise<void>;
  source(): string;
}

const base64 = (blob: Blob) =>
  new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result).split(",")[1]!);
    reader.onerror = () => reject(new Error("Could not read the picture"));
    reader.readAsDataURL(blob);
  });

/** Looking at the diagram. Each draws what is pending first, so that it is not undone by it. */
export const diagramCommands = (
  diagram: Diagram,
): Pick<TabHandlers, "picture" | "camera" | "renderer" | "relayout" | "arrange" | "select" | "focus" | "collapse"> => {
  const drawn = async () => {
    const problem = await diagram.settle();
    const view = diagram.view();
    if (!view) throw new Error(`There is no diagram. ${problem ?? ""}`);
    return { view, problem };
  };
  return {
    async picture() {
      const { view, problem } = await drawn();
      return { png: await base64(await view.exportPng()), ...(problem !== undefined && { problem }) };
    },
    async camera({ angle, ...set }, changed) {
      const { view } = await drawn();
      const now = view.getViewState().camera;
      if (angle || Object.keys(set).length) {
        diagram.look({ ...(angle ? viewedAs(angle, now) : now), ...set });
        changed();
      }
      return { camera: view.getViewState().camera };
    },
    async renderer({ renderer }, changed) {
      await diagram.settle();
      diagram.pick(renderer);
      await diagram.settle();
      changed();
      return {};
    },
    async relayout(_, changed) {
      diagram.relayout();
      const problem = await diagram.settle();
      if (problem !== undefined) throw new Error(`Not laid out afresh. ${problem}`);
      changed();
      return {};
    },
    async arrange({ method, ids, spacing }, changed) {
      await diagram.arrange(method, ids, spacing);
      const revision = revisionOf(diagram.source());
      await diagram.settle();
      changed();
      return { revision };
    },
    async select({ id }, changed) {
      const { view } = await drawn();
      view.select(id || undefined);
      changed();
      return {};
    },
    async focus({ id }, changed) {
      const { view } = await drawn();
      view.focus(id);
      diagram.viewed();
      changed();
      return { camera: view.getViewState().camera };
    },
    async collapse({ ids, collapsed }, changed) {
      const { view } = await drawn();
      view.setCollapsed(ids, collapsed);
      diagram.viewed();
      changed();
      return { collapsed: view.getViewState().collapsed };
    },
  };
};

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
