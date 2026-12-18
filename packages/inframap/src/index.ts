/** The public bundle. Plain TypeScript and Promises. */
import {
  createView,
  type Edit,
  type InfraMap,
  parse,
  registerEntities,
  type Renderer,
  type RendererEvents,
  type Theme,
  type View as CoreView,
} from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { createIsoPixelRenderer, gameboy, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { createEditUi } from "./edit-ui.ts";
import { removeErrorBox, showErrorBox } from "./error-box.ts";
import { createPropertiesPanel, type PropertiesPanel } from "./properties-panel.ts";

export {
  type Edit,
  EditError,
  editSource,
  type EntityPack,
  type EntityType,
  extendTheme,
  type InfraMap,
  type LinkOperator,
  type Location,
  type NodeMove,
  parse,
  ParseError,
  previousFor,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  type Theme,
  UnknownEntityError,
} from "@infrastructuremap/core";
export { gameboy, pico8, type VoxelSkin, voxSkin } from "@infrastructuremap/renderer-iso-pixel";

export { run, type RunOptions } from "./run.ts";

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
   * Lets the user edit in the view (default false), fixed when the view is made:
   * nodes can be added, dragged, linked and deleted, and a selected one has a
   * properties panel. Listen for `edit`, apply it to the Source with
   * `editSource`, and `setMap` what that parses to, giving `parse`
   * `previousFor` as `previous`.
   */
  readonly editable?: boolean;
}

export interface ViewEvents extends RendererEvents {
  /**
   * Every change the user makes in an editable view, moves included. A listener
   * that throws, as `editSource` does for an id that is taken, has the message
   * shown in the properties panel if the change came from there.
   */
  edit: Edit;
}

export interface View extends Omit<CoreView, "setMap" | "setRenderer" | "on"> {
  /** Returns a function that removes the listener. */
  on<E extends keyof ViewEvents>(event: E, listener: (payload: ViewEvents[E]) => void): () => void;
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
    const editable = options.editable ?? false;
    const view = createView({ element, renderer, theme: (next) => themeFor(next, settings), map, editable });
    let shown = map;
    const edits = new Set<(edit: Edit) => void>();
    const emit = (edit: Edit) => {
      for (const listener of edits) listener(edit);
    };
    /** So that a renamed node stays selected. */
    let renaming: { readonly id: string; readonly to: string } | undefined;
    let ui: ReturnType<typeof createEditUi> | undefined;
    let panel: PropertiesPanel | undefined;
    const showPanel = () => {
      const { selection } = view.getViewState();
      panel?.show(shown, themeFor(shown, settings), selection?.kind === "node" ? selection.id : undefined);
    };
    if (editable) {
      view.on("move", (move) => emit({ type: "move", ...move }));
      ui = createEditUi(element, { view, emit, theme: () => themeFor(shown, settings) });
      panel = createPropertiesPanel(element, (edit) => {
        if (edit.type === "rename") renaming = edit;
        try {
          emit(edit);
        } catch (error) {
          renaming = undefined;
          throw error;
        }
      });
      view.on("click", showPanel);
    }

    return {
      ...view,
      on(event, listener) {
        if (event !== "edit") return view.on(event as keyof RendererEvents, listener as never);
        const added = listener as (edit: Edit) => void;
        edits.add(added);
        return () => void edits.delete(added);
      },
      setSelection(selection) {
        view.setSelection(selection);
        ui?.update();
        showPanel();
      },
      dispose() {
        ui?.dispose();
        panel?.dispose();
        view.dispose();
      },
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
        shown = next;
        const has = (id: string) => next.nodes.some((node) => node.id === id);
        if (renaming && has(renaming.to) && !has(renaming.id)) {
          view.setSelection({ kind: "node", id: renaming.to });
          renaming = undefined;
        }
        ui?.update();
        showPanel();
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
