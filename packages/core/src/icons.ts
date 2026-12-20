/**
 * Where icons come from. Renderers only ever get a URL to load as an image:
 * SVG is never put into the page as markup, so scripts in it can't run.
 */
const icons = new Map<string, string>();
let urlLoading = true;

/** Adds named SVG icons, as their source text. A later one replaces an earlier one of the same name. */
export const registerIcons = (added: Readonly<Record<string, string>>): void => {
  for (const [name, svg] of Object.entries(added))
    icons.set(name, `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`);
};

/** Every registered icon's name, in the order they arrived. */
export const iconNames = (): string[] => [...icons.keys()];

/** Pages embedding untrusted Source can stop it loading icons from paths and URLs. Allowed by default. */
export const setIconUrlLoading = (allowed: boolean): void => {
  urlLoading = allowed;
};

/**
 * The image URL for an icon as written in the Source: a registered name, else a
 * path or URL (anything with a ".", "/" or ":" in it). Or why there is none.
 */
export const resolveIcon = (source: string): { readonly url: string } | { readonly problem: string } => {
  const registered = icons.get(source);
  if (registered) return { url: registered };
  if (!/[./:]/.test(source)) return { problem: `No icon is registered as "${source}"` };
  if (!urlLoading) return { problem: `Loading icons from URLs is turned off, so "${source}" is not shown` };
  return { url: source };
};
