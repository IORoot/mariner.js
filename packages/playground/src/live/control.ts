/**
 * The update server as the dev server runs it: switched on and off from the settings panel,
 * and remembered for the next `pnpm dev`.
 */
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import type { Server } from "node:http";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";
import { createUpdateServer } from "mariner-js/update-server";
import type { LiveSettings, LiveStatus } from "./status.ts";

const DEFAULTS: LiveSettings = { on: false, port: 8787, token: "dev-token" };

export interface LiveControl {
  status(): LiveStatus;
  /** Saves the settings, and starts or stops the server to match them. */
  apply(settings: LiveSettings): Promise<LiveStatus>;
  /** Stops the server, leaving the settings as they are for next time. */
  close(): Promise<void>;
}

export const isSettings = (input: unknown): input is LiveSettings => {
  const { on, port, token } = (input ?? {}) as Partial<LiveSettings>;
  return (
    typeof on === "boolean" &&
    typeof port === "number" &&
    Number.isInteger(port) &&
    port > 0 &&
    port < 65536 &&
    typeof token === "string" &&
    token.trim() !== ""
  );
};

/** Outside the repo, whose files the dev server serves. */
const settingsFile = ({ XDG_CONFIG_HOME: config }: Readonly<Record<string, string | undefined>>) =>
  join(config && isAbsolute(config) ? config : join(homedir(), ".config"), "mariner", "live.json");

export const createLiveControl = async ({
  env,
  origins,
}: {
  readonly env: Readonly<Record<string, string | undefined>>;
  /** The playground's addresses, which may read what the server streams. */
  readonly origins: readonly string[];
}): Promise<LiveControl> => {
  const path = settingsFile(env);
  // Set where only one port is published, as in Docker: the panel can't then move off it.
  const fixed = env.MARINER_PORT ? { port: Number(env.MARINER_PORT) } : {};
  let settings = DEFAULTS;
  try {
    const saved: unknown = JSON.parse(await readFile(path, "utf8"));
    if (isSettings(saved)) settings = saved;
  } catch {
    // No file yet, or one that can't be read: the defaults do.
  }
  settings = { ...settings, ...fixed };
  let server: Server | undefined;
  let lastReceived: number | undefined;
  let error: string | undefined;

  const stop = async () => {
    const running = server;
    server = undefined;
    if (!running) return;
    // A page's stream stays open for good, so `close` alone would never finish.
    running.closeAllConnections();
    await new Promise((resolve) => running.close(resolve));
  };
  const start = async () => {
    await stop();
    error = undefined;
    const made = createUpdateServer({
      token: settings.token,
      origins,
      // It holds no diagram, so it accepts every id, and a page ignores those it doesn't have.
      update: () => {
        lastReceived = Date.now();
        return { rejected: [] };
      },
    });
    try {
      await new Promise<void>((resolve, reject) => {
        made.once("error", reject);
        made.listen(settings.port, env.MARINER_HOST || "127.0.0.1", resolve);
      });
      server = made;
    } catch (failure) {
      error =
        (failure as NodeJS.ErrnoException).code === "EADDRINUSE" ? `port ${settings.port} is in use` : String(failure);
    }
  };
  const status = (): LiveStatus => ({
    ...settings,
    running: server !== undefined,
    ...(lastReceived !== undefined && { lastReceived }),
    ...(error !== undefined && { error }),
  });
  /** One change at a time: two at once would leave a server nothing can stop. */
  let queue: Promise<unknown> = Promise.resolve();
  const inTurn = <T>(work: () => Promise<T>): Promise<T> => {
    const done = queue.then(work);
    queue = done.catch(() => {});
    return done;
  };

  if (settings.on) await start();
  return {
    status,
    apply: (next) =>
      inTurn(async () => {
        settings = { on: next.on, port: next.port, token: next.token, ...fixed };
        if (settings.on) await start();
        else {
          await stop();
          error = undefined;
        }
        await mkdir(dirname(path), { recursive: true, mode: 0o700 });
        await writeFile(path, `${JSON.stringify(settings)}\n`, { mode: 0o600 });
        await chmod(path, 0o600);
        return status();
      }),
    close: () => inTurn(stop),
  };
};
