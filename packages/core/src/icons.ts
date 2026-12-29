/**
 * Where icons come from. Renderers only ever get a URL to load as an image:
 * SVG is never put into the page as markup, so scripts in it can't run.
 */
import { revise } from "./revision.ts";

const icons = new Map<string, string>();
/** `true` allows every address, `false` none, and a list only those origins. */
let urlLoading: boolean | readonly string[] = true;

/** Adds named SVG icons, as their source text. A later one replaces an earlier one of the same name. */
export const registerIcons = (added: Readonly<Record<string, string>>): void => {
  for (const [name, svg] of Object.entries(added))
    icons.set(name, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
  revise();
};

/** Every registered icon's name, in the order they arrived. */
export const iconNames = (): string[] => [...icons.keys()];

/**
 * Pages embedding untrusted Source can stop it loading icons from paths and URLs,
 * or name the origins they may load from. Allowed by default. `true` and `false`
 * keep that meaning.
 */
export const setIconUrlLoading = (allowed: boolean | readonly string[]): void => {
  urlLoading = allowed;
  revise();
};

/** The page the address is resolved against, so `//example.com/x.svg` is that site. */
const pageHref = (): string =>
  typeof location !== "undefined" && location.href ? location.href : "https://localhost/";

const originOf = (address: string): string | undefined => {
  try {
    return new URL(address, pageHref()).origin;
  } catch {
    return undefined;
  }
};

const allowedOrigins = (listed: readonly string[]): string[] =>
  listed.flatMap((entry) => {
    const origin = originOf(entry);
    return origin && origin !== "null" ? [origin] : [];
  });

const namesAllowed = (origins: readonly string[]): string =>
  origins.length === 0
    ? "nowhere"
    : origins.length === 1
      ? origins[0]!
      : `${origins.slice(0, -1).join(", ")} or ${origins.at(-1)}`;

/** Image data written in the Source is not loaded from a site. */
const isImageData = (source: string): boolean => /^data:image\//i.test(source);

/**
 * The image URL for an icon as written in the Source: a registered name, else a
 * path or URL (anything with a ".", "/" or ":" in it). Or why there is none.
 */
export const resolveIcon = (source: string): { readonly url: string } | { readonly problem: string } => {
  const registered = icons.get(source);
  if (registered) return { url: registered };
  if (!/[./:]/.test(source)) return { problem: `No icon is registered as "${source}"` };
  if (urlLoading === true) return { url: source };
  if (urlLoading === false) return { problem: `Loading icons from URLs is turned off, so "${source}" is not shown` };
  if (isImageData(source)) return { url: source };
  const origins = allowedOrigins(urlLoading);
  const origin = originOf(source);
  if (origin && origins.includes(origin)) return { url: source };
  return { problem: `Icons may load from ${namesAllowed(origins)}, so "${source}" is not shown` };
};
