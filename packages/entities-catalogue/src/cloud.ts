/**
 * What makes a provider's products a family: each is a sculpture of its symbol
 * on the provider's own stand, whose shape and edge say whose it is before its
 * colours do. The sculpture alone tells one product from the next.
 *
 * - Azure: round-cornered and blue, with a lit, ice-blue rim.
 * - AWS: square and ink dark, on a line of orange. The sculpture is in the
 *   colour AWS gives the product's category.
 * - Google Cloud: a pale blue hexagon with four coloured studs on its front edge.
 *
 * The colours are the providers' own, moved a shade where iso-pixel's nearest was
 * another hue. What moves is a glowing spark in `light`, or the symbol itself.
 *
 * Every stand is `SIDE` square and 1 high. A sculpture stands on it from y = 1
 * (voxels from z = 1) and behind z = 7: the front of the deck is kept clear for
 * an Icon, so an author who wants the official one always has the same place.
 */
import type { voxels } from "@mariner/entities-basic";
import type { Brush, Paint } from "@mariner/renderer-three-base/brush";
import { type Product, product, rounded } from "./product.ts";

type Grid = ReturnType<typeof voxels>;

export interface CloudProduct extends Pick<Product, "name" | "draw" | "voxels"> {
  /** Of the sculpture and stand together. */
  readonly height: number;
}

interface Stand extends Pick<Product, "draw" | "voxels"> {
  readonly colours: Product["colours"];
}

const SIDE = 10;

const standing = ({ colours, ...stand }: Stand, { name, height, draw, voxels }: CloudProduct) =>
  product({
    name,
    size: { width: SIDE, depth: SIDE, height },
    colours,
    iconSlots: [{ name: "deck", face: "top", u: 3, v: 0, width: 4, height: 3, inset: height - 1 }],
    draw(b, p) {
      stand.draw(b, p);
      draw(b, p);
    },
    voxels(v) {
      stand.voxels(v);
      voxels(v);
    },
  });

const AZURE: Stand = {
  colours: { body: "#0089d6", accent: "#002b55", light: "#c3f1ff" },
  draw(b: Brush, p: Paint) {
    const plate = (inset: number) => rounded([inset, inset], [SIDE - inset, SIDE - inset], 2.6 - inset);
    b.slab(p.accent, plate(0.3), 0, 0.3, "y");
    b.slab(p.light, plate(0.02), 0.3, 0.6, "y");
    b.slab(p.body, plate(0.15), 0.6, 1, "y");
  },
  voxels(v: Grid) {
    const fromEdge = (n: number) => Math.min(n, SIDE - 1 - n);
    v.paint("b", [0, 9], [0, 9], 0, (x, y) => fromEdge(x) + fromEdge(y) > 1);
    v.paint(
      "l",
      [0, 9],
      [0, 9],
      0,
      (x, y) =>
        fromEdge(x) + fromEdge(y) === 2 || (fromEdge(x) + fromEdge(y) > 2 && Math.min(fromEdge(x), fromEdge(y)) === 0),
    );
  },
};

/** AWS's own colour for each category of product. */
const AWS_CATEGORIES = {
  compute: "#ee7b00",
  storage: "#7aa116",
  database: "#d02fbf",
  network: "#8a63e0",
  security: "#dd344c",
  integration: "#ee3d94",
  monitoring: "#ee3d94",
  ai: "#01a88d",
};

const AWS: Omit<Stand, "colours"> = {
  draw(b: Brush, p: Paint) {
    b.box(p.light, [0.02, 0, 0.02], [9.98, 0.3, 9.98], { bevel: 0 });
    b.box(p.accent, [0.15, 0.3, 0.15], [9.85, 1, 9.85], { bevel: 0.05 });
  },
  voxels(v: Grid) {
    v.paint("a", [0, 9], [0, 9], 0);
    v.paint("l", [0, 9], [0, 9], 0, (x, y) => (x === 0 || x === 9) && (y === 0 || y === 9));
  },
};

/** Flat sides to the front and back, corners to the left and right. */
const HEXAGON = (inset: number): [number, number][] => [
  [2.6 + inset * 0.6, inset],
  [7.4 - inset * 0.6, inset],
  [10 - inset, 5],
  [7.4 - inset * 0.6, 10 - inset],
  [2.6 + inset * 0.6, 10 - inset],
  [inset, 5],
];

const GOOGLE_CLOUD: Stand = {
  colours: { body: "#4285f4", accent: "#d2e3fc", light: "#fbbc04" },
  draw(b: Brush, p: Paint) {
    b.slab(p.body, HEXAGON(0.25), 0, 0.25, "y");
    b.slab(p.accent, HEXAGON(0.05), 0.25, 1, "y");
    for (const [i, colour] of [p.blue, p.red, p.amber, p.green].entries())
      b.box(colour, [3.05 + i, 0.38, 9.8], [3.85 + i, 0.9, 10], { bevel: 0 });
  },
  voxels(v: Grid) {
    v.paint("a", [0, 9], [0, 9], 0, (x, y) => Math.abs(x - 4.5) + Math.abs(y - 4.5) / 2 < 5);
  },
};

export const azureProduct = (made: CloudProduct) => standing(AZURE, made);

export const awsProduct = ({
  category,
  ...made
}: CloudProduct & { readonly category: keyof typeof AWS_CATEGORIES }) => {
  const colours = { body: AWS_CATEGORIES[category], accent: "#232f3e", light: "#ff9900" };
  return standing({ ...AWS, colours }, made);
};

export const googleCloudProduct = (made: CloudProduct) => standing(GOOGLE_CLOUD, made);
