/**
 * Runs the reference server: `MARINER_TOKEN=... node update-server-cli.ts [diagram.mariner]`.
 * Given a diagram's Source, it names the ids that are not in it; edits to the file are picked up.
 */
import { readFileSync, watchFile } from "node:fs";
import { type MarinerMap, parse, registerEntities } from "@mariner/core";
import { basicEntities } from "@mariner/entities-basic";
import { catalogue } from "@mariner/entities-catalogue";
import { createUpdateServer, diagramTargets } from "./update-server.ts";

const {
  MARINER_TOKEN: token,
  MARINER_PORT: port = "8787",
  MARINER_HOST: host = "127.0.0.1",
  // The playground's dev server, by either of its names.
  MARINER_ORIGINS: origins = "http://localhost:5173,http://127.0.0.1:5173",
} = process.env;
if (!token) throw new Error("set MARINER_TOKEN to the token the poller sends");

const [diagramPath] = process.argv.slice(2);
let targets = {};
if (diagramPath) {
  registerEntities(basicEntities);
  for (const pack of Object.values(catalogue)) registerEntities(pack);
  const read = () => parse(readFileSync(diagramPath, "utf8"));
  let diagram: MarinerMap = await read();
  watchFile(diagramPath, { interval: 1000 }, () =>
    read().then(
      (map) => (diagram = map),
      (error: unknown) =>
        console.error(
          `${diagramPath}: ${error instanceof Error ? error.message : error}; keeping the previous diagram`,
        ),
    ),
  );
  targets = diagramTargets(() => diagram);
}

createUpdateServer({ token, origins: origins.split(","), ...targets }).listen(Number(port), host, () =>
  console.error(`updates at http://${host}:${port}/update, stream at http://${host}:${port}/events for ${origins}`),
);
