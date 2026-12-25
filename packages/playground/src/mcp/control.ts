/**
 * The MCP server as the Settings panel drives it: started, stopped and given a new
 * token while the dev server runs. Each operation waits for the one before it.
 */
import { replaceSavedToken, savedPort, savedToken, savePort } from "./access.ts";
import type { TabBridge } from "./bridge.ts";
import { DEFAULT_PORT, type McpServing, startMcpServer } from "./server.ts";

export interface McpStatus {
  readonly state: "on" | "off" | "failed";
  /** Where a client connects, when on. */
  readonly url?: string | undefined;
  /** Why it is not on, when it failed to start. */
  readonly message?: string | undefined;
  /** Whether `MARINER_MCP_TOKEN` sets the token, so it cannot be replaced here. */
  readonly tokenFromEnv: boolean;
  /** The port it is on, or would start on. */
  readonly port: number;
  /** Whether `MARINER_MCP_PORT` sets the port, so it cannot be changed here. */
  readonly portFromEnv: boolean;
}

export interface McpControlOptions {
  /** The repo's root, as for the server. */
  readonly root: string;
  readonly env: Readonly<Record<string, string | undefined>>;
  /** The tab bridge: stopping the server disconnects every tab. */
  readonly tabs: TabBridge;
}

export interface McpControl {
  /** Whether the server is on. Only then may tabs connect. */
  isOn(): boolean;
  status(): McpStatus;
  start(): Promise<McpStatus>;
  stop(): Promise<McpStatus>;
  /** The token now in use, or that would be used on the next start. */
  token(): Promise<string>;
  /** Makes a new token, and restarts the server if it is on, so the old token stops working. */
  regenerate(): Promise<McpStatus>;
  /** Saves the port, and restarts on it if the server is on or had failed to start. */
  setPort(port: number): Promise<McpStatus>;
  close(): Promise<void>;
}

export const mcpControl = ({ root, env, tabs }: McpControlOptions): McpControl => {
  let serving: McpServing | undefined;
  let failure: string | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  const tokenFromEnv = Boolean(env.MARINER_MCP_TOKEN);

  const portFromEnv = Boolean(env.MARINER_MCP_PORT);
  let port = Number(env.MARINER_MCP_PORT || DEFAULT_PORT);

  const status = (): McpStatus => ({
    state: serving ? "on" : failure === undefined ? "off" : "failed",
    url: serving?.url,
    message: failure,
    tokenFromEnv,
    port,
    portFromEnv,
  });

  const start = async (): Promise<McpStatus> => {
    if (!serving) {
      try {
        if (!portFromEnv) port = Number((await savedPort(env)) ?? DEFAULT_PORT);
        serving = await startMcpServer({ root, env: { ...env, MARINER_MCP_PORT: String(port) }, tabs });
        failure = undefined;
      } catch (error) {
        failure = error instanceof Error ? error.message : String(error);
      }
    }
    return status();
  };

  const stop = async (): Promise<McpStatus> => {
    const was = serving;
    serving = undefined;
    failure = undefined;
    tabs.close();
    await was?.close();
    return status();
  };

  const regenerate = async (): Promise<McpStatus> => {
    if (tokenFromEnv) throw new Error("MARINER_MCP_TOKEN sets the token, so it cannot be replaced here.");
    const wasOn = serving !== undefined;
    await replaceSavedToken(env);
    if (wasOn) {
      await stop();
      return start();
    }
    return status();
  };

  const setPort = async (next: number): Promise<McpStatus> => {
    if (portFromEnv) throw new Error("MARINER_MCP_PORT sets the port, so it cannot be changed here.");
    if (!Number.isInteger(next) || next < 1 || next > 65535) throw new Error("A port is a number from 1 to 65535.");
    const restart = serving !== undefined || failure !== undefined;
    await savePort(env, next);
    port = next;
    if (!restart) return status();
    await stop();
    return start();
  };

  /** Runs one operation after the others, so repeated clicks cannot interleave. */
  const run = <T>(task: () => Promise<T>): Promise<T> => {
    const next = queue.then(task);
    queue = next.then(
      () => {},
      () => {},
    );
    return next;
  };

  return {
    isOn: () => serving !== undefined,
    status,
    start: () => run(start),
    stop: () => run(stop),
    token: () => run(async () => env.MARINER_MCP_TOKEN || savedToken(env)),
    regenerate: () => run(regenerate),
    setPort: (next) => run(() => setPort(next)),
    close: () => run(stop).then(() => {}),
  };
};
