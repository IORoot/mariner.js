/**
 * The poller: scrapes each target's exporter, turns the counters into values, and posts one batch
 * per cycle to Mariner's update endpoint. It is the only thing that knows about machines.
 */
import type { LiveBatch } from "@mariner/core";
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
}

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
  /** Scrapes every target, then posts one batch to the update endpoint. Resolves to the config errors found, each naming its target. */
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

  const scrape = async (target: Target): Promise<string | undefined> => {
    try {
      const response = await fetch(`http://${target.host}:${target.port}/metrics`);
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined;
    }
  };

  return {
    reload(next) {
      config = next;
    },
    async pollOnce() {
      const batch: Record<string, Record<string, LiveBatch[string][string]>> = {};
      const configErrors: string[] = [];
      for (const target of config.targets) {
        const exposition = await scrape(target);
        if (exposition === undefined) {
          previous.delete(target.id);
          previousInterface.delete(target.id);
          batch[target.id] = { up: { value: false } };
          continue;
        }
        const samples = samplesOf(exposition);
        const counters = cpuCounters(samples);
        const before = previous.get(target.id);
        const busy = counters && before ? busyPercent(before, counters) : undefined;
        const ram = ramPercent(samples);
        const percents: Record<string, number> = {
          ...(busy !== undefined && { cpu: busy }),
          ...(ram !== undefined && { ram }),
          ...diskPercents(samples),
        };
        if (target.interface !== undefined) {
          const reading = interfaceOf(samples, target.interface, now());
          const previousReading = previousInterface.get(target.id);
          if (reading === undefined) {
            configErrors.push(`${target.id}: interface ${target.interface} is not in the scrape`);
          } else if (reading.speed === undefined) {
            configErrors.push(`${target.id}: interface ${target.interface} has no speed in the scrape`);
          } else if (previousReading) {
            Object.assign(percents, bandwidthPercents(previousReading, reading, reading.speed));
          }
          if (reading) previousInterface.set(target.id, reading);
        }
        batch[target.id] = {
          up: { value: true },
          ...Object.fromEntries(Object.entries(percents).map(([name, value]) => [name, { value, unit: "%" }])),
        };
        if (counters) previous.set(target.id, counters);
      }
      await fetch(config.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", [TOKEN_HEADER]: config.token },
        body: JSON.stringify(batch satisfies LiveBatch),
      });
      return configErrors;
    },
  };
};
