/** The style renderers, each with its own models. */
import { minimal } from "./styles/minimal/index.ts";
import { sketch } from "./styles/sketch/index.ts";
import { tech } from "./styles/tech/index.ts";
import type { Style } from "./style.ts";

export { createStyleRenderer } from "./drawing.ts";
export type { Style } from "./style.ts";

export const styles: readonly Style[] = [sketch, minimal, tech];
