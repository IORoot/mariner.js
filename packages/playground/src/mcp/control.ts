/**
 * The MCP server as the Settings tab drives it: started, stopped and given a new
 * token while the dev server runs. Each operation waits for the one before it.
 */
import { replaceSavedToken, savedToken } from "./access.ts";
import type { TabBridge } from "./bridge.ts";
import { type McpServing, startMcpServer } from "./server.ts";

export interface McpStatus {
  readonly state: "on" | "off" | "failed";
  /** Where a client connects, when on. */
  readonly url?: string | undefined;
  /** Why it is not on, when it failed to start. */
  readonly message?: string | undefined;
  /** Whether `MARINER_MCP_TOKEN` sets the token, so it cannot be replaced here. */
  readonly tokenFromEnv: boolean;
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
  close(): Promise<void>;
}

export const mcpControl = ({ root, env, tabs }: McpControlOptions): McpControl => {
  let serving: McpServing | undefined;
  let failure: string | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  const tokenFromEnv = Boolean(env.MARINER_MCP_TOKEN);

  const status = (): McpStatus => ({
    state: serving ? "on" : failure === undefined ? "off" : "failed",
    url: serving?.url,
    message: failure,
    tokenFromEnv,
  });

  const start = async (): Promise<McpStatus> => {
    if (!serving) {
      try {
        serving = await startMcpServer({ root, env, tabs });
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
    close: () => run(stop).then(() => {}),
  };
};
