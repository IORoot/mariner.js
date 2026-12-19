import { expect, test } from "vitest";
import { createPoller, parseConfig } from "../src/index.ts";

const config = parseConfig(`
endpoint: http://mariner.test/update
token: s3cret
targets:
  - id: web01
    host: web01.lan
    port: 9100
`);

/**
 * Two CPUs. Between the scrapes, idle rises by 30 + 30 = 60 and all modes by 100 + 100 = 200, so 70% busy.
 * RAM: 1000 total, 400 available in the first scrape (60% used), 250 in the second (75%).
 * Disks: "/" is 200 with 50 free then 100 free (75%, then 50%); "/data" is 400 with 300 free (25%).
 */
const firstScrape = `# HELP node_cpu_seconds_total Seconds the CPUs spent in each mode.
node_cpu_seconds_total{cpu="0",mode="idle"} 1000
node_cpu_seconds_total{cpu="0",mode="user"} 100
node_cpu_seconds_total{cpu="1",mode="idle"} 1000
node_cpu_seconds_total{cpu="1",mode="user"} 100
node_memory_MemTotal_bytes 1000
node_memory_MemAvailable_bytes 400
node_filesystem_size_bytes{device="/dev/sda1",fstype="ext4",mountpoint="/"} 200
node_filesystem_avail_bytes{device="/dev/sda1",fstype="ext4",mountpoint="/"} 50
node_filesystem_size_bytes{device="/dev/sdb1",fstype="ext4",mountpoint="/data"} 400
node_filesystem_avail_bytes{device="/dev/sdb1",fstype="ext4",mountpoint="/data"} 300
`;
const secondScrape = `node_cpu_seconds_total{cpu="0",mode="idle"} 1030
node_cpu_seconds_total{cpu="0",mode="user"} 170
node_cpu_seconds_total{cpu="1",mode="idle"} 1030
node_cpu_seconds_total{cpu="1",mode="user"} 170
node_memory_MemTotal_bytes 1000
node_memory_MemAvailable_bytes 250
node_filesystem_size_bytes{device="/dev/sda1",fstype="ext4",mountpoint="/"} 200
node_filesystem_avail_bytes{device="/dev/sda1",fstype="ext4",mountpoint="/"} 100
node_filesystem_size_bytes{device="/dev/sdb1",fstype="ext4",mountpoint="/data"} 400
node_filesystem_avail_bytes{device="/dev/sdb1",fstype="ext4",mountpoint="/data"} 300
`;

/** A fake network: the exporter answers each scrape with the next reply, and the update endpoint records each batch. */
const fakeNetwork = (scrapes: (string | "fail")[]) => {
  const posted: { headers: Record<string, string>; batch: unknown }[] = [];
  const fetch = async (url: string | URL, init?: RequestInit): Promise<Response> => {
    if (String(url) === config.endpoint) {
      posted.push({ headers: init?.headers as Record<string, string>, batch: JSON.parse(String(init?.body)) });
      return Response.json({ rejected: [] });
    }
    const next = scrapes.shift();
    if (next === undefined || next === "fail") throw new TypeError("connection refused");
    return new Response(next);
  };
  return { fetch, posted };
};

test("a successful scrape sends up true, with CPU, RAM and each disk as a percentage", async () => {
  const { fetch, posted } = fakeNetwork([firstScrape, secondScrape]);
  const poller = createPoller({ config, fetch: fetch as typeof globalThis.fetch });

  await poller.pollOnce();
  await poller.pollOnce();

  expect(posted.map((post) => post.batch)).toEqual([
    {
      web01: {
        up: { value: true },
        ram: { value: 60, unit: "%" },
        "disk./": { value: 75, unit: "%" },
        "disk./data": { value: 25, unit: "%" },
      },
    },
    {
      web01: {
        up: { value: true },
        cpu: { value: 70, unit: "%" },
        ram: { value: 75, unit: "%" },
        "disk./": { value: 50, unit: "%" },
        "disk./data": { value: 25, unit: "%" },
      },
    },
  ]);
  expect(posted[0]!.headers["x-mariner-token"]).toBe("s3cret");
});

test("a failed scrape sends up false, and the next successful one sends up true again", async () => {
  const { fetch, posted } = fakeNetwork(["fail", firstScrape]);
  const poller = createPoller({ config, fetch: fetch as typeof globalThis.fetch });

  await poller.pollOnce();
  await poller.pollOnce();

  expect(posted[0]!.batch).toEqual({ web01: { up: { value: false } } });
  expect(posted[1]!.batch).toMatchObject({ web01: { up: { value: true } } });
});
