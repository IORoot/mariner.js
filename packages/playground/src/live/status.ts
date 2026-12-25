/** What the settings panel and the dev server say to each other about the update server. */

/** Where the dev server takes and answers the settings. */
export const LIVE_PATH = "/__live";

export interface LiveSettings {
  readonly on: boolean;
  readonly port: number;
  /** What the poller must send to write values. */
  readonly token: string;
}

export interface LiveStatus extends LiveSettings {
  /** False while switched on only if it could not start. */
  readonly running: boolean;
  /** When an update was last accepted, in milliseconds since the epoch. */
  readonly lastReceived?: number;
  readonly error?: string;
}
