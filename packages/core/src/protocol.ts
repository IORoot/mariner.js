/**
 * What Mariner and whatever sends it values must agree on. It imports nothing,
 * so a sender such as the poller can use it without the rest of the library.
 */

/** The request header that carries the shared token. */
export const TOKEN_HEADER = "x-mariner-token";

/** How often the poller sends values, by default, in milliseconds; the stale timeout is twice this. */
export const DEFAULT_POLL_INTERVAL = 30_000;

/** The metric that drives an Object's dot. */
export const UP = "up";

/** The metrics that give a Link its bandwidth: the percentage in use each way. */
export const BW_UP = "bw-up";
export const BW_DOWN = "bw-down";
