/**
 * The page's side of live data under `pnpm dev`: the settings that switch the update server on
 * and off, and the connection to it while it runs.
 */
import { connectUpdates, type View } from "mariner-js";
import { LIVE_PATH, type LiveSettings, type LiveStatus } from "./live/status.ts";

/** How often the server is asked how it is, which also keeps two tabs in step. */
const POLL_MS = 3_000;
// shortcut: a poller slower than this makes the Live button come and go; take its interval if one does.
const RECENT_MS = 60_000;

export interface LiveDataElements {
  readonly section: HTMLElement;
  readonly on: HTMLInputElement;
  readonly port: HTMLInputElement;
  readonly token: HTMLInputElement;
  readonly state: HTMLElement;
  /** Shown while updates are arriving. */
  readonly indicator: HTMLElement;
}

export const createLiveData = ({ section, on, port, token, state, indicator }: LiveDataElements) => {
  let view: View | undefined;
  let status: LiveStatus | undefined;
  let disconnect: (() => void) | undefined;
  /** The stream the page is on, if any. */
  let connected: string | undefined;

  const connect = () => {
    const url = view && status?.running ? `http://127.0.0.1:${status.port}/events` : undefined;
    if (url === connected) return;
    disconnect?.();
    disconnect = url === undefined ? undefined : connectUpdates(view!, url);
    connected = url;
  };
  const describe = ({ on, running, lastReceived, error }: LiveStatus) => {
    if (error) return `Not running: ${error}.`;
    if (!on || !running) return "Off.";
    return lastReceived === undefined
      ? "Running. Nothing received yet."
      : `Running. Last received ${new Date(lastReceived).toLocaleTimeString()}.`;
  };
  const show = (next: LiveStatus) => {
    status = next;
    section.hidden = false;
    on.checked = next.on;
    for (const input of [port, token]) input.disabled = next.on;
    if (document.activeElement !== port) port.value = String(next.port);
    if (document.activeElement !== token) token.value = next.token;
    state.textContent = describe(next);
    indicator.hidden = !next.running || Date.now() - (next.lastReceived ?? 0) > RECENT_MS;
    connect();
  };
  const ask = async (settings?: LiveSettings) => {
    try {
      const response = await fetch(
        LIVE_PATH,
        settings && {
          method: "POST",
          headers: { "content-type": "application/json" },
          body: JSON.stringify(settings),
        },
      );
      if (response.ok) show((await response.json()) as LiveStatus);
      else if (settings) state.textContent = "Those settings were refused: check the port and token.";
    } catch {
      state.textContent = "The dev server is not answering.";
      indicator.hidden = true;
    }
  };

  on.addEventListener("change", () => {
    void ask({ on: on.checked, port: Number(port.value), token: token.value });
  });
  void ask();
  setInterval(() => void ask(), POLL_MS);

  return {
    /** The diagram the values go to. */
    attach(next: View) {
      view = next;
      connect();
    },
  };
};
