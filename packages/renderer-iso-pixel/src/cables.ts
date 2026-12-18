/** Links as voxel cables lying on the ground and on platforms, climbing between them. */
import type { MapLink, Position, Theme } from "@infrastructuremap/core";
import { BoxGeometry, Color, Group, Mesh, MeshBasicMaterial, Object3D } from "three";

const WIDTHS = { solid: 0.5, dashed: 0.5, thick: 1.25 };
/** Dash and gap length, in units. */
const DASH = 1;
/** Edge of the arrowhead "pixel", as a multiple of the cable's width, and its floor. */
const ARROW = { scale: 1.6, least: 1.5 };
/**
 * Units from the path's end to the arrowhead's centre. Any closer and a node
 * hides an arrow arriving at whichever of its faces points away from the camera.
 */
const ARROW_SETBACK = 2.5;
const DEFAULT_COLOUR = "white";

/**
 * A link's colour as a palette entry: by name, or a hex value snapped to the
 * nearest one. Anything else gets the default.
 */
const paletteColour = ({ palette }: Theme, colour = DEFAULT_COLOUR): string => {
  if (Object.hasOwn(palette, colour)) return palette[colour]!;
  if (!/^#([\da-f]{3}){1,2}$/i.test(colour)) return palette[DEFAULT_COLOUR]!;
  const wanted = new Color(colour);
  const distance = (hex: string) => {
    const { r, g, b } = new Color(hex);
    return (r - wanted.r) ** 2 + (g - wanted.g) ** 2 + (b - wanted.b) ** 2;
  };
  return Object.values(palette).reduce((best, next) => (distance(next) < distance(best) ? next : best));
};

interface Leg {
  readonly from: Position;
  /** Unit direction: one of these is non-zero. */
  readonly dx: number;
  readonly dy: number;
  readonly dz: number;
  readonly length: number;
}

const legs = (path: readonly Position[]): Leg[] =>
  path.slice(1).map((to, index) => {
    const from = path[index]!;
    return {
      from,
      dx: Math.sign(to.x - from.x),
      dy: Math.sign(to.y - from.y),
      dz: Math.sign(to.z - from.z),
      length: Math.abs(to.x - from.x) + Math.abs(to.y - from.y) + Math.abs(to.z - from.z),
    };
  });

/** The point `distance` units along the path. */
const along = (path: Leg[], distance: number) => {
  let left = distance;
  let leg = path[0]!;
  for (leg of path) {
    if (left <= leg.length) break;
    left -= leg.length;
  }
  return { x: leg.from.x + leg.dx * left, y: leg.from.y + leg.dy * left, z: leg.from.z + leg.dz * left };
};

export const cable = ({ id, style, arrows, color, label, path }: MapLink, theme: Theme): Object3D => {
  const group = new Group();
  group.userData.ref = { kind: "link", id };
  const material = new MeshBasicMaterial({ color: paletteColour(theme, color) });
  const width = WIDTHS[style];
  const route = legs(path);
  const total = route.reduce((sum, leg) => sum + leg.length, 0);

  /** A box centred on the ground at (x, y), resting at elevation z. */
  const voxel = (x: number, y: number, z: number, sizeX: number, height: number, sizeY: number) => {
    const mesh = new Mesh(new BoxGeometry(sizeX, height, sizeY), material);
    mesh.position.set(x, z + height / 2, y);
    group.add(mesh);
  };

  /** The stretch of one leg between two distances along it, overlapping half a width so corners close. */
  const run = ({ from, dx, dy, dz }: Leg, start: number, end: number, overlap: number) => {
    const middle = (start + end) / 2;
    const length = end - start + overlap;
    // voxel() rests a box on z, so a vertical stretch is placed by its bottom.
    const z = dz ? from.z + dz * middle - (end - start) / 2 : from.z;
    voxel(from.x + dx * middle, from.y + dy * middle, z, dx ? length : width, dz ? end - start + width : width, dy ? length : width);
  };

  let travelled = 0;
  for (const leg of route) {
    if (style !== "dashed") run(leg, 0, leg.length, width);
    else {
      // Dashes are measured along the whole path, so they carry round corners.
      for (let at = -(travelled % (2 * DASH)); at < leg.length; at += 2 * DASH) {
        const [start, end] = [Math.max(at, 0), Math.min(at + DASH, leg.length)];
        if (end > start) run(leg, start, end, 0);
      }
    }
    travelled += leg.length;
  }

  const size = Math.max(ARROW.least, width * ARROW.scale);
  const arrowAt = (distance: number) => {
    const { x, y, z } = along(route, distance);
    voxel(x, y, z, size, size, size);
  };
  const setback = Math.min(ARROW_SETBACK, total / 3);
  if (arrows !== "none") arrowAt(total - setback);
  if (arrows === "both") arrowAt(setback);

  if (label) {
    // The three-base overlay writes the text where this anchor lands on screen.
    const anchor = new Object3D();
    const { x, y, z } = along(route, total / 2);
    anchor.position.set(x, z + width, y);
    anchor.userData.label = label;
    group.add(anchor);
  }
  return group;
};
