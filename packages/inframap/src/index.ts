/** The public bundle. Plain TypeScript and Promises. */
import { createView, parse, type View } from "@infrastructuremap/core";
import { createIsoPixelRenderer, pico8 } from "@infrastructuremap/renderer-iso-pixel";

export { type InfraMap, parse, ParseError, type View } from "@infrastructuremap/core";

/** Draws Source into `element`, which needs a size. Rejects with a `ParseError`. */
export const render = async (source: string, element: HTMLElement): Promise<View> => {
  const map = await parse(source);
  return createView({ element, renderer: createIsoPixelRenderer(), theme: pico8, map });
};
