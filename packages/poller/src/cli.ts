/** Runs the poller as a service: `node cli.ts <config.yaml>` polls every target on a fixed interval. */
import { readFile } from "node:fs/promises";
import { createPoller, parseConfig } from "./index.ts";

/** How often every target is polled; per-target rates come with the config slices that need them. */
const POLL_INTERVAL_MS = 30_000;

const [configPath] = process.argv.slice(2);
if (!configPath) throw new Error("usage: cli.ts <config.yaml>");

const poller = createPoller({ config: parseConfig(await readFile(configPath, "utf8")), fetch: globalThis.fetch });
const pollSafely = () =>
  poller.pollOnce().then(
    (configErrors) => configErrors.forEach((message) => console.error(`config error: ${message}`)),
    (error: unknown) => console.error(error),
  );
await pollSafely();
setInterval(pollSafely, POLL_INTERVAL_MS);
