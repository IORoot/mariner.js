/** A stand-in for node_exporter on 127.0.0.1:9100, for trying live data: its CPU is always 42% busy. */
import { createServer } from "node:http";

const started = Date.now();
createServer((_request, response) => {
  const seconds = (Date.now() - started) / 1000;
  response.end(`node_cpu_seconds_total{cpu="0",mode="idle"} ${seconds * 0.58}
node_cpu_seconds_total{cpu="0",mode="user"} ${seconds * 0.42}
`);
}).listen(9100, "127.0.0.1", () => console.error("fake exporter at http://127.0.0.1:9100/metrics"));
