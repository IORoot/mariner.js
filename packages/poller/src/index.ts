/**
 * The poller: scrapes each target's exporter, turns the counters into values, and posts one batch
 * per cycle to Mariner's update endpoint. It is the only thing that knows about machines.
 */
import type { LiveBatch } from "@mariner/core";
import YAML from "yaml";

/** The header that carries the shared token; it must match the one Mariner's update server reads. */
const TOKEN_HEADER = "x-mariner-token";

export interface Target {
  /** The diagram ID the values are sent under. */
  readonly id: string;
  readonly host: string;
  readonly port: number;
}

export interface PollerConfig {
  /** Mariner's update URL. */
  readonly endpoint: string;
  readonly token: string;
  readonly targets: readonly Target[];
}

/** Reads the YAML config. Shape errors throw; the line-numbered reporting comes later. */
export const parseConfig = (text: string): PollerConfig => {
  const config = YAML.parse(text) as PollerConfig;
  if (typeof config?.endpoint !== "string" || typeof config.token !== "string" || !Array.isArray(config.targets)) {
    throw new Error("config needs endpoint, token and targets");
  }
  return config;
};

/** Seconds each CPU mode has accumulated, summed over every CPU. */
type CpuCounters = Readonly<Record<string, number>>;

const SAMPLE = /^node_cpu_seconds_total\{([^}]*)\}\s+(\S+)/;
const LABEL = /(\w+)="([^"]*)"/g;

/** The CPU counters in a node_exporter scrape; undefined if it has none. */
const cpuCounters = (exposition: string): CpuCounters | undefined => {
  const modes: Record<string, number> = {};
  for (const line of exposition.split("\n")) {
    const match = SAMPLE.exec(line);
    if (!match) continue;
    const labels = Object.fromEntries([...match[1]!.matchAll(LABEL)].map(([, key, value]) => [key, value]));
    if (labels.mode === undefined) continue;
    modes[labels.mode] = (modes[labels.mode] ?? 0) + Number(match[2]);
  }
  return Object.keys(modes).length > 0 ? modes : undefined;
};

/** The percentage of time busy between two readings, to one decimal place; undefined if the counters did not move forward. */
const busyPercent = (before: CpuCounters, after: CpuCounters): number | undefined => {
  const idle = (after.idle ?? 0) - (before.idle ?? 0);
  const total = Object.keys(after).reduce((sum, mode) => sum + (after[mode]! - (before[mode] ?? 0)), 0);
  if (total <= 0 || idle < 0) return undefined;
  return Math.round((1000 * (total - idle)) / total) / 10;
};

export interface PollerOptions {
  readonly config: PollerConfig;
  /** How the poller reaches exporters and Mariner; injectable so a test can stand in for both. */
  readonly fetch: typeof globalThis.fetch;
}

export interface Poller {
  /** Scrapes every target, then posts one batch to the update endpoint. */
  pollOnce(): Promise<void>;
}

export const createPoller = ({ config, fetch }: PollerOptions): Poller => {
  /** Each target's counters from its last good scrape, to turn into a percentage with the next. */
  const previous = new Map<string, CpuCounters>();

  const scrape = async (target: Target): Promise<string | undefined> => {
    try {
      const response = await fetch(`http://${target.host}:${target.port}/metrics`);
      return response.ok ? await response.text() : undefined;
    } catch {
      return undefined;
    }
  };

  return {
    async pollOnce() {
      const batch: Record<string, Record<string, LiveBatch[string][string]>> = {};
      for (const target of config.targets) {
        const exposition = await scrape(target);
        if (exposition === undefined) {
          previous.delete(target.id);
          batch[target.id] = { up: { value: false } };
          continue;
        }
        const counters = cpuCounters(exposition);
        const before = previous.get(target.id);
        const busy = counters && before ? busyPercent(before, counters) : undefined;
        batch[target.id] = { up: { value: true }, ...(busy !== undefined && { cpu: { value: busy, unit: "%" } }) };
        if (counters) previous.set(target.id, counters);
      }
      await fetch(config.endpoint, {
        method: "POST",
        headers: { "content-type": "application/json", [TOKEN_HEADER]: config.token },
        body: JSON.stringify(batch satisfies LiveBatch),
      });
    },
  };
};
