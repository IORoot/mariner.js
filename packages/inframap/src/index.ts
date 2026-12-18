/** The public bundle. Plain TypeScript and Promises. */
import { createView, parse, type Renderer, type View } from "@infrastructuremap/core";
import { isoPixelSkins } from "@infrastructuremap/entities-basic";
import { createIsoPixelRenderer, pico8 } from "@infrastructuremap/renderer-iso-pixel";
import { removeErrorBox, showErrorBox } from "./error-box.ts";

export { type InfraMap, parse, ParseError, type View } from "@infrastructuremap/core";

/**
 * Draws Source into `element`, which needs a size. Never rejects: if the diagram
 * can't be drawn, `element` shows an error box and the result is `undefined`.
 * Use `parse` to get the error itself. The performance meter (toggled with `P`)
 * starts hidden unless `meter` is set.
 */
export const render = async (
  source: string,
  element: HTMLElement,
  { meter = false }: { readonly meter?: boolean } = {},
): Promise<View | undefined> => {
  let renderer: Renderer | undefined;
  try {
    const map = await parse(source);
    removeErrorBox(element);
    renderer = createIsoPixelRenderer({ skins: isoPixelSkins, meter });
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
