import type { InfraMap, Size } from "./map.ts";
import type { Document } from "./syntax.ts";

const FOOTPRINT: Size = { width: 4, depth: 4, height: 3 };
const GAP = 2;

/** Placeholder layout: a near-square grid, filled row by row in Source order. */
export const layout = (document: Document): InfraMap => {
  const columns = Math.ceil(Math.sqrt(document.nodes.length));

  return {
    version: 1,
    nodes: document.nodes.map(({ id, type, label }, index) => ({
      id: id.text,
      type: type.text,
      ...(label && { label: label.text }),
      position: {
        x: (index % columns) * (FOOTPRINT.width + GAP),
        y: Math.floor(index / columns) * (FOOTPRINT.depth + GAP),
        z: 0,
      },
      size: FOOTPRINT,
    })),
    links: [],
  };
};
