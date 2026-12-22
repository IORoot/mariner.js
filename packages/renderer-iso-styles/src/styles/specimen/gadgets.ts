/** The newer objects, each an engraved miniature under this style's glass. */
import { equipment, type Gadget, home } from "@mariner/renderer-three-base";
import { brush } from "../../devices.ts";
import { placed } from "../../kit.ts";
import type { Model } from "../../style.ts";
import { mix } from "../../themes.ts";
import { chance, LEAD, PAPER, specimen } from "./case.ts";

/** `clear` puts it under clear glass, for a real product. */
export const miniature = (gadget: Gadget, options: { clear?: boolean } = {}): Model =>
  specimen((kit, { x0, x1, z0, z1, y, top, pale, mid, dark, accent, light }) => {
    const [width, height, depth] = gadget.size;
    const scale = Math.min((x1 - x0) / width, (z1 - z0) / depth, (top - y) / height);
    const at = placed(kit, scale, [(x0 + x1 - width * scale) / 2, y, (z0 + z1 - depth * scale) / 2]);
    // Every colour gone over in graphite, so that it sits with the other specimens.
    const faded = (colour: string) => mix(colour, "#8d857b", 0.45);
    gadget.draw(brush(at, [1, 1, 1]), {
      body: mid,
      accent,
      light: faded(light),
      dark,
      metal: pale,
      red: faded("#c9766a"),
      amber: faded("#d79c66"),
      blue: faded("#92c4d2"),
      green: faded("#93bb98"),
      white: PAPER,
    });
    // The finds laid out beside it.
    for (let i = 0; i < 9; i++) {
      const side = i % 2 ? x0 + chance(i) * 0.6 : x1 - chance(i) * 0.6;
      kit.sphere(
        i % 3 ? mix(mid, LEAD, 0.3) : pale,
        [side, y + 0.12, z0 + chance(i + 20) * (z1 - z0)],
        0.1 + chance(i + 4) * 0.14,
        { edges: false, detail: 0 },
      );
    }
  }, options);

/** By type name. */
export const gadgets: Readonly<Record<string, Model>> = Object.fromEntries(
  Object.entries({ ...home, ...equipment }).map(([type, gadget]) => [type, miniature(gadget)]),
);
