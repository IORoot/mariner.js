/** Runs the reference server: `MARINER_TOKEN=... node update-server-cli.ts`. */
import { createUpdateServer } from "./update-server.ts";

const {
  MARINER_TOKEN: token,
  MARINER_PORT: port = "8787",
  MARINER_HOST: host = "127.0.0.1",
  // The playground's dev server, by either of its names.
  MARINER_ORIGINS: origins = "http://localhost:5173,http://127.0.0.1:5173",
} = process.env;
if (!token) throw new Error("set MARINER_TOKEN to the token the poller sends");

createUpdateServer({ token, origins: origins.split(",") }).listen(Number(port), host, () =>
  console.error(`updates at http://${host}:${port}/update, stream at http://${host}:${port}/events for ${origins}`),
);
