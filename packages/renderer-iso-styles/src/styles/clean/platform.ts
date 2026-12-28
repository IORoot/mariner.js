/** A platform: a very pale slab with a bevelled edge, a fine inlaid border and a soft shadow. */
import type { Kit } from "../../kit.ts";
import { mix } from "../../mix.ts";
import { rounded, shadow } from "./parts.ts";

const RIM = "#77808f";

export const platform = (kit: Kit, width: number, depth: number, height: number, colour: string, square: boolean) => {
  const corner = (radius: number) => (square ? 0 : radius);
  shadow(kit, 0.1, 0.1, width - 0.1, depth - 0.1, 1.2, 0.02);
  // Everything stays at or under `height`, where lines and objects sit.
  kit.prism(mix(colour, RIM, 0.22), rounded(0, 0, width, depth, corner(1.4)), 0, height - 0.22);
  kit.prism(
    mix(colour, "#ffffff", 0.55),
    rounded(0.05, 0.05, width - 0.05, depth - 0.05, corner(1.35)),
    height - 0.24,
    height - 0.08,
  );
  kit.prism(colour, rounded(0.22, 0.22, width - 0.22, depth - 0.22, corner(1.2)), height - 0.1, height - 0.04);
  if (width < 6 || depth < 6) return;
  kit.prism(
    mix(colour, RIM, 0.2),
    rounded(0.8, 0.8, width - 0.8, depth - 0.8, corner(0.9)),
    height - 0.08,
    height - 0.025,
  );
  kit.prism(colour, rounded(0.94, 0.94, width - 0.94, depth - 0.94, corner(0.8)), height - 0.06, height - 0.01);
};
