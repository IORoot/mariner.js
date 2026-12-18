/** The public bundle. Plain TypeScript and Promises. */
import { createView, parse, registerEntities, type Renderer, type View } from "@infrastructuremap/core";
import { basicEntities } from "@infrastructuremap/entities-basic";
import { createIsoPixelRenderer, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { removeErrorBox, showErrorBox } from "./error-box.ts";

export {
  type EntityPack,
  type EntityType,
  type InfraMap,
  parse,
  ParseError,
  registerEntities,
  registerIcons,
  setIconUrlLoading,
  UnknownEntityError,
  type View,
} from "@infrastructuremap/core";
export { type VoxelSkin, voxSkin } from "@infrastructuremap/renderer-iso-pixel";

registerEntities(basicEntities);

/**
 * Draws Source into `element`, which needs a size. Never rejects: if the diagram
 * can't be drawn, `element` shows an error box and the result is `undefined`.
 * Use `parse` to get the error itself.
 */
export const render = async (source: string, element: HTMLElement): Promise<View | undefined> => {
  let renderer: Renderer | undefined;
  try {
    const map = await parse(source);
    removeErrorBox(element);
    renderer = createIsoPixelRenderer();
    return createView({ element, renderer, theme: pico8, map });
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
