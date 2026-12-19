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

/** A Link target: eth0 on web01, whose exporter reports the interface's speed in bytes a second. */
const linkConfig = parseConfig(`
endpoint: http://mariner.test/update
token: s3cret
targets:
  - id: wan1
    host: web01.lan
    port: 9100
    interface: eth0
`);
// The host behind a Link has CPU, RAM and disks too, which are not the Link's.
const interfaceScrape = (received: number, transmitted: number, speed: string) => `node_memory_MemTotal_bytes 1000
node_memory_MemAvailable_bytes 400
node_network_receive_bytes_total{device="eth0"} ${received}
node_network_transmit_bytes_total{device="eth0"} ${transmitted}
${speed}
`;

test("a Link sends only up, bw-up and bw-down: percentages of its interface speed, over the time between scrapes", async () => {
  // 1 Gbit/s is 125,000,000 bytes a second. In 10 seconds, 500,000,000 bytes came in (40%) and 125,000,000 went out (10%).
  const speed = 'node_network_speed_bytes{device="eth0"} 125000000';
  const { fetch, posted } = fakeNetwork([interfaceScrape(1000, 2000, speed), interfaceScrape(500_001_000, 125_002_000, speed)]);
  let time = 0;
  const poller = createPoller({ config: linkConfig, fetch: fetch as typeof globalThis.fetch, now: () => time });

  await poller.pollOnce();
  time = 10_000;
  await poller.pollOnce();

  expect(posted.map((post) => post.batch)).toEqual([
    { wan1: { up: { value: true } } },
    { wan1: { up: { value: true }, "bw-down": { value: 40, unit: "%" }, "bw-up": { value: 10, unit: "%" } } },
  ]);
});

test("a Link whose interface has no speed is a config error, and its bandwidth is not guessed", async () => {
  const { fetch, posted } = fakeNetwork([interfaceScrape(1000, 2000, ""), interfaceScrape(500_001_000, 125_002_000, "")]);
  let time = 0;
  const poller = createPoller({ config: linkConfig, fetch: fetch as typeof globalThis.fetch, now: () => time });

  await poller.pollOnce();
  time = 10_000;
  const errors = await poller.pollOnce();

  expect(errors).toEqual(["wan1: interface eth0 has no speed in the scrape"]);
  expect(posted[1]!.batch).toEqual({ wan1: { up: { value: true } } });
});

test("a speed of zero or less is the missing-speed error for that Link alone", async () => {
  const two = parseConfig(`
endpoint: http://mariner.test/update
token: s3cret
targets:
  - { id: wan1, host: web01.lan, port: 9100, interface: eth0 }
  - { id: web01, host: web01.lan, port: 9100 }
`);
  for (const speed of ["0", "-125000"]) {
    const sample = interfaceScrape(1000, 2000, `node_network_speed_bytes{device="eth0"} ${speed}`);
    const { fetch, posted } = fakeNetwork([sample, firstScrape, sample, firstScrape]);
    let time = 0;
    const poller = createPoller({ config: two, fetch: fetch as typeof globalThis.fetch, now: () => time });
    await poller.pollOnce();
    time = 30_000;
    expect(await poller.pollOnce()).toEqual(["wan1: interface eth0 has no speed in the scrape"]);
    expect(posted[1]!.batch).toMatchObject({ wan1: { up: { value: true } }, web01: { ram: { value: 60 } } });
    expect(Object.keys((posted[1]!.batch as Record<string, object>)["wan1"]!)).toEqual(["up"]);
  }
});

test("a refused update and each unknown id in the reply are reported", async () => {
  const answers = [new Response("unauthorised", { status: 401 }), Response.json({ rejected: [{ id: "web01", reason: "unknown id" }] })];
  const fetch = async (url: string | URL) => (String(url) === config.endpoint ? answers.shift()! : new Response(firstScrape));
  const poller = createPoller({ config, fetch: fetch as typeof globalThis.fetch });

  expect(await poller.pollOnce()).toEqual(["update refused: 401 unauthorised"]);
  expect(await poller.pollOnce()).toEqual(["web01: unknown id, so Mariner did not apply its values"]);
});

test("targets are scraped at once, a hung one times out as down, and it is never scraped twice at the same time", async () => {
  const two = parseConfig(`
endpoint: http://mariner.test/update
token: s3cret
timeout: 0.05
targets:
  - { id: slow, host: slow.lan, port: 9100 }
  - { id: web01, host: web01.lan, port: 9100 }
`);
  const asked: string[] = [];
  const posted: unknown[] = [];
  const fetch = async (url: string | URL, init?: RequestInit): Promise<Response> => {
    if (String(url) === two.endpoint) return posted.push(JSON.parse(String(init?.body))), Response.json({ rejected: [] });
    asked.push(new URL(url).hostname);
    if (new URL(url).hostname !== "slow.lan") return new Response("");
    return new Promise((_, reject) => init!.signal!.addEventListener("abort", () => reject(init!.signal!.reason)));
  };
  const poller = createPoller({ config: two, fetch: fetch as typeof globalThis.fetch });

  const first = poller.pollOnce();
  // Both were asked before either answered; a cycle that overlaps the first leaves the hung target alone.
  expect(asked).toEqual(["slow.lan", "web01.lan"]);
  await poller.pollOnce();
  expect(asked.filter((host) => host === "slow.lan")).toHaveLength(1);
  await first;

  expect(posted.at(-1)).toEqual({ slow: { up: { value: false } }, web01: { up: { value: true } } });
});

test("a failed scrape sends up false, and the next successful one sends up true again", async () => {
  const { fetch, posted } = fakeNetwork(["fail", firstScrape]);
  const poller = createPoller({ config, fetch: fetch as typeof globalThis.fetch });

  await poller.pollOnce();
  await poller.pollOnce();

  expect(posted[0]!.batch).toEqual({ web01: { up: { value: false } } });
  expect(posted[1]!.batch).toMatchObject({ web01: { up: { value: true } } });
});

test("a reloaded config adds a new target without restart, and existing targets keep their CPU history", async () => {
  const withWeb02 = parseConfig(`
endpoint: http://mariner.test/update
token: s3cret
targets:
  - id: web01
    host: web01.lan
    port: 9100
  - id: web02
    host: web02.lan
    port: 9100
`);
  const { fetch, posted } = fakeNetwork([firstScrape, secondScrape, firstScrape]);
  const poller = createPoller({ config, fetch: fetch as typeof globalThis.fetch });

  await poller.pollOnce();
  poller.reload(withWeb02);
  await poller.pollOnce();

  expect(posted[1]!.batch).toEqual({
    web01: {
      up: { value: true },
      cpu: { value: 70, unit: "%" },
      ram: { value: 75, unit: "%" },
      "disk./": { value: 50, unit: "%" },
      "disk./data": { value: 25, unit: "%" },
    },
    web02: {
      up: { value: true },
      ram: { value: 60, unit: "%" },
      "disk./": { value: 75, unit: "%" },
      "disk./data": { value: 25, unit: "%" },
    },
  });
});

test("a malformed config names the line at fault, for a YAML syntax error and for a target missing a field", () => {
  expect(() => parseConfig("endpoint: http://mariner.test/update\ntoken: s3cret\ntargets: [\n")).toThrow(/line 4/);
  expect(() =>
    parseConfig(`endpoint: http://mariner.test/update
token: s3cret
targets:
  - id: web01
    host: web01.lan
`),
  ).toThrow(/line 4/);
});
