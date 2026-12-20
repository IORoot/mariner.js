/** The style renderers, each with its own models. */
import { anime } from "./styles/anime/index.ts";
import { biodome } from "./styles/biodome/index.ts";
import { clean } from "./styles/clean/index.ts";
import { duotone, duotoneCobalt } from "./styles/duotone/index.ts";
import { minimal } from "./styles/minimal/index.ts";
import { scifi } from "./styles/scifi/index.ts";
import { pencil, sketch } from "./styles/sketch/index.ts";
import { specimen } from "./styles/specimen/index.ts";
import { standard } from "./styles/standard/index.ts";
import { storybook } from "./styles/storybook/index.ts";
import { tech } from "./styles/tech/index.ts";
import type { Style } from "./style.ts";

export { createStyleRenderer } from "./drawing.ts";
export type { Style } from "./style.ts";

export const styles: readonly Style[] = [
  sketch,
  pencil,
  minimal,
  tech,
  storybook,
  specimen,
  anime,
  clean,
  duotone,
  duotoneCobalt,
  scifi,
  biodome,
  standard,
];
