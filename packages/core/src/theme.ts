import type { Theme } from "./renderer.ts";

/** What differs from the base theme. */
export type ThemeChanges = Partial<Theme> & Pick<Theme, "name">;

/**
 * A theme like `base` but for `changes`. `palette`, `shades` and `roles` are
 * merged entry by entry, so one colour can be overridden or added on its own.
 * For a wholly different palette, write a `Theme` out in full.
 */
export const extendTheme = (base: Theme, changes: ThemeChanges): Theme => ({
  ...base,
  ...changes,
  palette: { ...base.palette, ...changes.palette },
  shades: { ...base.shades, ...changes.shades },
  roles: { ...base.roles, ...changes.roles },
});
