/** The public bundle. Plain TypeScript and Promises. */
import {
  createView,
  type InfraMap,
  parse,
  registerEntities,
  type Renderer,
  type Theme,
  type View,
} from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { createIsoPixelRenderer, gameboy, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { removeErrorBox, showErrorBox } from "./error-box.ts";

export {
  type EntityPack,
  type EntityType,
  extendTheme,
  type InfraMap,
  parse,
  ParseError,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  type Theme,
  UnknownEntityError,
  type View,
} from "@infrastructuremap/core";
export { gameboy, pico8, type VoxelSkin, voxSkin } from "@infrastructuremap/renderer-iso-pixel";

registerEntities(basicEntities);

const themes = new Map([pico8, gameboy].map((theme) => [theme.name, theme]));

/** Adds an iso-pixel theme, which the Source's header can then name. */
export const registerTheme = (theme: Theme): void => void themes.set(theme.name, theme);

export interface RenderOptions {
  /** A theme, or a registered theme's name. Wins over the Source's header. */
  readonly theme?: Theme | string;
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
}

/** Throws if the header, or the setting, asks for something there isn't. */
const themeFor = ({ header }: InfraMap, setting: Theme | string | undefined): Theme => {
  const renderer = header?.renderer;
  if (renderer !== undefined && renderer !== "iso-pixel") throw new Error(`Unknown renderer "${renderer}"`);
  const wanted = setting ?? header?.theme ?? pico8.name;
  const theme = typeof wanted === "string" ? themes.get(wanted) : wanted;
  if (!theme) throw new Error(`Unknown theme "${wanted}"`);
  return theme;
};

/**
 * Draws Source into `element`, which needs a size. Never rejects: if the diagram
 * can't be drawn, `element` shows an error box and the result is `undefined`.
 * Use `parse` to get the error itself.
 */
export const render = async (
  source: string,
  element: HTMLElement,
  options: RenderOptions = {},
): Promise<View | undefined> => {
  let renderer: Renderer | undefined;
  try {
    const map = await parse(source);
    removeErrorBox(element);
    renderer = createIsoPixelRenderer({ meter: options.meter ?? false });
    return createView({ element, renderer, theme: (next) => themeFor(next, options.theme), map });
  } catch (error) {
    try {
      renderer?.dispose();
    } catch {
      // A half-mounted renderer may not dispose cleanly; the box still has to show.
    }
    showErrorBox(element, error instanceof Error ? error.message : String(error));
    return undefined;
  }
};
