/** A link as an armoured hose lying on the deck: inked down both sides, clamped at its corners and ends. */
import { atThickness, linkLook, type MapLink } from "@mariner/core";
import { cable, type OuterLook, bodyPath } from "@mariner/renderer-three-base";
import type { Object3D } from "three";
import { build, type Finish, inkLines } from "../../kit.ts";
import { CREAM, INK, RED, STEEL } from "./parts.ts";

/** The inked sides are the outer part, in `outer`; the clamps keep their own look. */
export const hoses = (link: MapLink, colour: string, finish: Finish, outer: OuterLook | undefined): Object3D => {
  const group = cable(link, colour);
  const path = bodyPath(link);
  const { start: headAtStart, end: headAtEnd } = linkLook(link);
  const half = atThickness(0.18, linkLook(link).thickness);
  const segments: number[] = [];
  const legs = path.slice(1).map((b, i) => [path[i]!, b] as const);
  if (linkLook(link).line !== "dashed") {
    for (const [a, b] of legs) {
      const [dx, dy] = [Math.sign(b.x - a.x), Math.sign(b.y - a.y)];
      if (!dx && !dy) continue;
      // The outer line reaches round a corner and the inner one stops short.
      for (const s of [half, -half])
        segments.push(a.x - dy * s, a.z + 0.03, a.y + dx * s, b.x - dy * s, b.z + 0.03, b.y + dx * s);
    }
  }
  const clamps = build(finish, (kit) => {
    link.path.forEach(({ x, y, z }, i) => {
      const [before, after] = [link.path[i - 1], link.path[i + 1]];
      const end = !before || !after;
      // An arrowed end has its head instead of a clamp.
      if ((!before && headAtStart) || (!after && headAtEnd)) return;
      // Clamps only where the hose ends or turns.
      if (!end && ((before.x === x && after.x === x) || (before.y === y && after.y === y))) return;
      const size = end ? half + 0.45 : half + 0.14;
      kit.box(end ? CREAM : STEEL, [x - size, z, y - size], [x + size, z + (end ? 0.6 : 0.3), y + size], { bevel: 0 });
      if (end)
        kit.box(RED, [x - 0.18, z + 0.6, y - 0.18], [x + 0.18, z + 0.75, y + 0.18], {
          bevel: 0,
          edges: false,
          surface: "glow",
        });
    });
  });
  const extras: Object3D[] = [clamps];
  if (outer && segments.length)
    extras.push(inkLines(segments, { colour: outer.colour, opacity: outer.opacity, width: 1.1 }));
  // Not faces for a selection to repaint.
  for (const extra of extras) extra.traverse((part) => (part.userData.pulse = true));
  group.add(...extras);
  return group;
};
