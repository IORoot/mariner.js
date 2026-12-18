/** The public bundle. Plain TypeScript and Promises. */
import {
  createView,
  type InfraMap,
  parse,
  registerEntities,
  type Renderer,
  type Theme,
  type View as CoreView,
} from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { createIsoPixelRenderer, gameboy, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { removeErrorBox, showErrorBox } from "./error-box.ts";

export {
  type Edit,
  editSource,
  type EntityPack,
  type EntityType,
  extendTheme,
  type InfraMap,
  type NodeMove,
  parse,
  ParseError,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  type Theme,
  UnknownEntityError,
} from "@infrastructuremap/core";
export { gameboy, pico8, type VoxelSkin, voxSkin } from "@infrastructuremap/renderer-iso-pixel";

registerEntities(basicEntities);

const themes = new Map([pico8, gameboy].map((theme) => [theme.name, theme]));

/** Adds an iso-pixel theme, which the Source's header can then name. */
export const registerTheme = (theme: Theme): void => void themes.set(theme.name, theme);
export const themeNames = (): string[] => [...themes.keys()];

/** A renderer without a performance meter can ignore `meter`. */
type CreateRenderer = (options?: { readonly meter?: boolean }) => Renderer;

const renderers = new Map<string, CreateRenderer>([["iso-pixel", createIsoPixelRenderer]]);

/** Adds a renderer, which the Source's header can then name. */
export const registerRenderer = (name: string, create: CreateRenderer): void => void renderers.set(name, create);
export const rendererNames = (): string[] => [...renderers.keys()];

export interface RenderOptions {
  /** A registered renderer's name. Wins over the Source's header. */
  readonly renderer?: string;
  /** A theme, or a registered theme's name. Wins over the Source's header. */
  readonly theme?: Theme | string;
  /** Whether the performance meter starts shown (default false). `P` toggles it either way. */
  readonly meter?: boolean;
  /**
   * Lets the user edit in the view (default false), fixed when the view is made.
   * Listen for `move` and apply it to the Source with `editSource`.
   */
  readonly editable?: boolean;
}

export interface View extends Omit<CoreView, "setMap" | "setRenderer"> {
  /**
   * `options` replace those the view was drawn with; camera and collapse state
   * stay. Throws, changing nothing, if there is no such renderer or theme.
   */
  setMap(map: InfraMap, options?: RenderOptions): void;
}

/** Throws if the setting, or the header, asks for a theme there isn't. */
const themeFor = ({ header }: InfraMap, { theme: setting }: RenderOptions): Theme => {
  const wanted = setting ?? header?.theme ?? pico8.name;
  const theme = typeof wanted === "string" ? themes.get(wanted) : wanted;
  if (!theme) throw new Error(`Unknown theme "${wanted}"`);
  return theme;
};

/** Throws likewise for the renderer. */
const rendererFor = ({ header }: InfraMap, { renderer: setting }: RenderOptions) => {
  const name = setting ?? header?.renderer ?? "iso-pixel";
  const create = renderers.get(name);
  if (!create) throw new Error(`Unknown renderer "${name}"`);
  return { name, create };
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
    let settings = options;
    const initial = rendererFor(map, settings);
    let { name } = initial;
    const meter = options.meter ?? false;
    renderer = initial.create({ meter });
    const view = createView({ element, renderer, theme: (next) => themeFor(next, settings), map, editable: options.editable ?? false });
    return {
      ...view,
      setMap(next, nextSettings = settings) {
        // Both are looked up before anything changes, so a throw leaves the view as it was.
        themeFor(next, nextSettings);
        const wanted = rendererFor(next, nextSettings);
        settings = nextSettings;
        if (wanted.name !== name) {
          view.setRenderer(wanted.create({ meter }));
          name = wanted.name;
        }
        view.setMap(next);
      },
    };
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
