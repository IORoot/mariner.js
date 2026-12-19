/**
 * The poller: scrapes each target's exporter, turns the counters into values, and posts one batch
 * per cycle to Mariner's update endpoint. It is the only thing that knows about machines.
 */
import type { LiveBatch, LiveReply } from "@mariner/core";
import { isMap, isSeq, parseDocument, type Node } from "yaml";

/** The header that carries the shared token; it must match the one Mariner's update server reads. */
const TOKEN_HEADER = "x-mariner-token";

export interface Target {
  /** The diagram ID the values are sent under. */
  readonly id: string;
  readonly host: string;
  readonly port: number;
  /** For a Link: the network device whose traffic gives its `bw-up` and `bw-down`, as the exporter names it. */
  readonly interface?: string;
}

export interface PollerConfig {
  /** Mariner's update URL. */
  readonly endpoint: string;
  readonly token: string;
  readonly targets: readonly Target[];
  /** Seconds to wait for a scrape or a post before giving up on it (default 10). */
  readonly timeout?: number;
}

const DEFAULT_TIMEOUT_S = 10;

/** A config that cannot be used. Its message starts with the line at fault. */
export class ConfigError extends Error {}

/** Reads the YAML config, or throws a ConfigError naming the line of the first problem. */
export const parseConfig = (text: string): PollerConfig => {
  const doc = parseDocument(text);
  const syntax = doc.errors[0];
  if (syntax) throw new ConfigError(`line ${syntax.linePos?.[0].line ?? 1}: ${syntax.message}`);
  const root = doc.contents;
  if (!isMap(root)) throw new ConfigError("line 1: config needs endpoint, token and targets");
  const lineOf = (node: Node | null | undefined): number => {
    const offset = node?.range?.[0] ?? 0;
    return text.slice(0, offset).split("\n").length;
  };
  const config = doc.toJS() as Partial<PollerConfig>;
  if (typeof config.endpoint !== "string" || typeof config.token !== "string") {
    throw new ConfigError(`line ${lineOf(root)}: config needs endpoint and token`);
  }
  if (config.timeout !== undefined && !(typeof config.timeout === "number" && config.timeout > 0)) {
    throw new ConfigError(`line ${lineOf(doc.get("timeout", true) as Node)}: timeout is a number of seconds`);
  }
  const targets = doc.get("targets", true);
  if (!isSeq(targets)) throw new ConfigError(`line ${lineOf(root)}: config needs a targets list`);
  (config.targets ?? []).forEach((target, index) => {
    const fields = target as Partial<Target> | null;
    if (typeof fields?.id !== "string" || typeof fields.host !== "string" || typeof fields.port !== "number") {
      throw new ConfigError(`line ${lineOf(targets.items[index] as Node)}: a target needs id, host and port`);
    }
  });
  return config as PollerConfig;
};

/** One line of a Prometheus-format scrape: a metric name, its labels, and its value. */
interface Sample {
  readonly name: string;
  readonly labels: Readonly<Record<string, string>>;
  readonly value: number;
}

const SAMPLE = /^(\w+)(?:\{([^}]*)\})?\s+(\S+)/;
const LABEL = /(\w+)="([^"]*)"/g;

const samplesOf = (exposition: string): Sample[] =>
  exposition.split("\n").flatMap((line) => {
    const match = SAMPLE.exec(line);
    if (!match) return [];
    const labels = Object.fromEntries([...(match[2] ?? "").matchAll(LABEL)].map(([, key, value]) => [key, value]));
    return [{ name: match[1]!, labels, value: Number(match[3]) }];
  });

/** Seconds each CPU mode has accumulated, summed over every CPU. */
type CpuCounters = Readonly<Record<string, number>>;

/** The CPU counters in a node_exporter scrape; undefined if it has none. */
const cpuCounters = (samples: readonly Sample[]): CpuCounters | undefined => {
  const modes: Record<string, number> = {};
  for (const { name, labels, value } of samples) {
    if (name !== "node_cpu_seconds_total" || labels.mode === undefined) continue;
    modes[labels.mode] = (modes[labels.mode] ?? 0) + value;
  }
  return Object.keys(modes).length > 0 ? modes : undefined;
};

/** A percentage to one decimal place. */
const percent = (part: number, whole: number): number => Math.round((1000 * part) / whole) / 10;

/** The percentage of time busy between two readings; undefined if the counters did not move forward. */
const busyPercent = (before: CpuCounters, after: CpuCounters): number | undefined => {
  const idle = (after.idle ?? 0) - (before.idle ?? 0);
  const total = Object.keys(after).reduce((sum, mode) => sum + (after[mode]! - (before[mode] ?? 0)), 0);
  if (total <= 0 || idle < 0) return undefined;
  return percent(total - idle, total);
};

/** A network device's byte counters at one scrape, and its speed in bytes a second if the exporter reports one. */
interface InterfaceReading {
  readonly at: number;
  readonly received: number;
  readonly transmitted: number;
  readonly speed?: number;
}

/** The counters for one network device in a node_exporter scrape; undefined if the scrape has no counters for it. */
const interfaceOf = (samples: readonly Sample[], device: string, at: number): InterfaceReading | undefined => {
  const on = (name: string) => samples.find((sample) => sample.name === name && sample.labels.device === device)?.value;
  const received = on("node_network_receive_bytes_total");
  const transmitted = on("node_network_transmit_bytes_total");
  if (received === undefined || transmitted === undefined) return undefined;
  const speed = on("node_network_speed_bytes");
  return { at, received, transmitted, ...(speed !== undefined && { speed }) };
};

/** The percentage of an interface's speed used each way between two readings; undefined if no time has passed or a counter went back. */
const bandwidthPercents = (before: InterfaceReading, after: InterfaceReading, speed: number): Record<string, number> | undefined => {
  const seconds = (after.at - before.at) / 1000;
  const received = after.received - before.received;
  const transmitted = after.transmitted - before.transmitted;
  if (seconds <= 0 || received < 0 || transmitted < 0) return undefined;
  const capacity = seconds * speed;
  return { "bw-down": percent(received, capacity), "bw-up": percent(transmitted, capacity) };
};

/** The value of an unlabelled metric, if the scrape has it. */
const valueOf = (samples: readonly Sample[], name: string): number | undefined =>
  samples.find((sample) => sample.name === name)?.value;

/** The percentage of memory in use, from node_exporter's total and available bytes. */
const ramPercent = (samples: readonly Sample[]): number | undefined => {
  const total = valueOf(samples, "node_memory_MemTotal_bytes");
  const available = valueOf(samples, "node_memory_MemAvailable_bytes");
  return total && available !== undefined ? percent(total - available, total) : undefined;
};

/** The percentage used of each filesystem, keyed by its mount point; a mount point needs both size and free bytes. */
const diskPercents = (samples: readonly Sample[]): Record<string, number> => {
  const sizes = new Map<string, number>();
  const frees = new Map<string, number>();
  for (const { name, labels, value } of samples) {
    if (labels.mountpoint === undefined) continue;
    if (name === "node_filesystem_size_bytes") sizes.set(labels.mountpoint, value);
    if (name === "node_filesystem_avail_bytes") frees.set(labels.mountpoint, value);
  }
  const disks: Record<string, number> = {};
  for (const [mountpoint, size] of sizes) {
    const free = frees.get(mountpoint);
    if (free !== undefined && size > 0) disks[`disk.${mountpoint}`] = percent(size - free, size);
  }
  return disks;
};

export interface PollerOptions {
  readonly config: PollerConfig;
  /** How the poller reaches exporters and Mariner; injectable so a test can stand in for both. */
  readonly fetch: typeof globalThis.fetch;
  /** The clock, in milliseconds since the epoch; a Link's rate needs the time between scrapes. */
  readonly now?: () => number;
}

export interface Poller {
  /**
   * Scrapes every target at once, then posts one batch to the update endpoint. A target still being
   * polled is left out. Resolves to what went wrong: config errors, a refused update and unknown ids.
   */
  pollOnce(): Promise<string[]>;
  /** Replaces the config. Targets are read from it on the next poll; each target's state is kept. */
  reload(config: PollerConfig): void;
}

export const createPoller = ({ config: initial, fetch, now = () => Date.now() }: PollerOptions): Poller => {
  let config = initial;
  /** Each target's counters from its last good scrape, to turn into a percentage with the next. */
  const previous = new Map<string, CpuCounters>();
  /** Each Link's interface counters from its last good scrape. */
  const previousInterface = new Map<string, InterfaceReading>();

  /** The targets whose scrape, or its post, has not finished: they are not scraped again until it has. */
  const busy = new Set<string>();
  const signal = () => AbortSignal.timeout(1000 * (config.timeout ?? DEFAULT_TIMEOUT_S));

  const scrape = async (target: Target): Promise<string | undefined> => {
    try {
      const response = await fetch(`http://${target.host}:${target.port}/metrics`, { signal: signal() });
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined;
    }
  };

  /** A Link's bandwidth percentages; a problem with its interface goes on `problems`. */
  const linkPercents = (target: Target, device: string, samples: readonly Sample[], problems: string[]): Record<string, number> => {
    const reading = interfaceOf(samples, device, now());
    if (reading === undefined) {
      problems.push(`${target.id}: interface ${device} is not in the scrape`);
      return {};
    }
    const before = previousInterface.get(target.id);
    previousInterface.set(target.id, reading);
    // An exporter reports zero or less for a speed it doesn't know.
    if (reading.speed === undefined || !(reading.speed > 0)) {
      problems.push(`${target.id}: interface ${device} has no speed in the scrape`);
      return {};
    }
    return (before && bandwidthPercents(before, reading, reading.speed)) ?? {};
  };

  const hostPercents = (target: Target, samples: readonly Sample[]): Record<string, number> => {
    const counters = cpuCounters(samples);
    const before = previous.get(target.id);
    const cpu = counters && before ? busyPercent(before, counters) : undefined;
    const ram = ramPercent(samples);
    if (counters) previous.set(target.id, counters);
    return { ...(cpu !== undefined && { cpu }), ...(ram !== undefined && { ram }), ...diskPercents(samples) };
  };

  const poll = async (target: Target, problems: string[]): Promise<LiveBatch[string]> => {
    const exposition = await scrape(target);
    if (exposition === undefined) {
      previous.delete(target.id);
      previousInterface.delete(target.id);
      return { up: { value: false } };
    }
    const samples = samplesOf(exposition);
    const percents = target.interface === undefined ? hostPercents(target, samples) : linkPercents(target, target.interface, samples, problems);
    // A value that isn't a number would become `null` in JSON and get the whole batch refused.
    const sent = Object.entries(percents).filter(([, value]) => Number.isFinite(value));
    return { up: { value: true }, ...Object.fromEntries(sent.map(([name, value]) => [name, { value, unit: "%" }])) };
  };

  /** Posts the batch, and puts on `problems` what Mariner did not take. */
  const post = async (batch: LiveBatch, problems: string[]) => {
    try {
      const response = await fetch(config.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", [TOKEN_HEADER]: config.token },
        body: JSON.stringify(batch),
        signal: signal(),
      });
      if (!response.ok) return void problems.push(`update refused: ${response.status} ${await response.text()}`);
      const { rejected } = (await response.json()) as LiveReply;
      for (const { id, reason } of rejected) problems.push(`${id}: ${reason}, so Mariner did not apply its values`);
    } catch (error) {
      problems.push(`could not send to ${config.endpoint}: ${error instanceof Error ? error.message : String(error)}`);
    }
  };

  return {
    reload(next) {
      config = next;
    },
    async pollOnce() {
      const targets = config.targets.filter(({ id }) => !busy.has(id));
      if (targets.length === 0) return [];
      for (const { id } of targets) busy.add(id);
      try {
        const problems: string[] = [];
        const polled = await Promise.all(targets.map(async (target) => [target.id, await poll(target, problems)] as const));
        await post(Object.fromEntries(polled), problems);
        return problems;
      } finally {
        for (const { id } of targets) busy.delete(id);
      }
    },
  };
};
