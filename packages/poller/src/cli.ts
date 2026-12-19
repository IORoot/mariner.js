/** Runs the poller as a service: `node cli.ts <config.yaml>` polls every target on a fixed interval, reloading the config when its file changes. */
import { readFile } from "node:fs/promises";
import { ConfigError, createPoller, parseConfig } from "./index.ts";

/** How often every target is polled; per-target rates come with the config slices that need them. */
const POLL_INTERVAL_MS = 30_000;

const [configPath] = process.argv.slice(2);
if (!configPath) throw new Error("usage: cli.ts <config.yaml>");

let configText = await readFile(configPath, "utf8");
const poller = createPoller({ config: parseConfig(configText), fetch: globalThis.fetch });

/** Re-reads the file each cycle. A changed file that fails to parse is reported, and the last good config keeps running. */
const reloadIfChanged = async () => {
  const text = await readFile(configPath, "utf8");
  if (text === configText) return;
  try {
    poller.reload(parseConfig(text));
    configText = text;
    console.error(`config reloaded from ${configPath}`);
  } catch (error) {
    if (error instanceof ConfigError) console.error(`config error in ${configPath}, ${error.message}; keeping the previous config`);
    else throw error;
  }
};

const pollSafely = () =>
  reloadIfChanged()
    .then(() => poller.pollOnce())
    .then(
      (configErrors) => configErrors.forEach((message) => console.error(`config error: ${message}`)),
      (error: unknown) => console.error(error),
    );
await pollSafely();
setInterval(pollSafely, POLL_INTERVAL_MS);
