/** Whether a request comes from the playground's own page, on this machine, as the tab bridge and the settings endpoint require. */
import type { IncomingMessage } from "node:http";
import { isIP } from "node:net";

/** Vite's `server.allowedHosts`: names, besides this machine's and IP addresses, that the playground is reached by. */
export type AllowedHosts = true | readonly string[];

/** As Vite does for pages: any other name may be another site's, pointed at this machine. */
const ownName = (name: string, allowedHosts: AllowedHosts) =>
  allowedHosts === true ||
  name === "localhost" ||
  name.endsWith(".localhost") ||
  isIP(name.replace(/^\[|\]$/g, "")) !== 0 ||
  allowedHosts.some((allowed) => (allowed.startsWith(".") ? `.${name}`.endsWith(allowed) : name === allowed));

/** A browser always says which page sent a request that changes something, so none saying is refused too. */
export const ownPage = ({ headers: { origin, host } }: IncomingMessage, allowedHosts: AllowedHosts = []): boolean => {
  const from = origin && URL.canParse(origin) ? new URL(origin) : undefined;
  return from !== undefined && from.host === host && ownName(from.hostname, allowedHosts);
};

/** The one other address `MARINER_TRUSTED_ADDRESS` has treated as this machine: a Docker network's gateway. */
export const trustedAddress = (remoteAddress: string | undefined): boolean =>
  Boolean(process.env.MARINER_TRUSTED_ADDRESS) &&
  remoteAddress?.replace(/^::ffff:/, "") === process.env.MARINER_TRUSTED_ADDRESS;

/**
 * Anything but a browser can say it is any page, so where it connects from is
 * checked too: a loopback address, or the very one it connected to.
 */
export const thisMachine = ({ socket: { remoteAddress, localAddress } }: IncomingMessage) =>
  remoteAddress !== undefined &&
  (/^(::1$|(::ffff:)?127\.)/.test(remoteAddress) || remoteAddress === localAddress || trustedAddress(remoteAddress));
