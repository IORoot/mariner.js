/** The shared gadget drawings (`renderer-three-base`), made with this renderer's kit. */
import { type Brush, equipment, type Gadget, home, type Motion, sharedDrawing } from "@mariner/renderer-three-base";
import type { LowpolySkin } from "../glb.ts";
import { DARK, type Kit, METAL, model } from "./kit.ts";

const HUES = {
  dark: DARK,
  metal: METAL,
  red: "#ef5b6e",
  amber: "#ffb13d",
  blue: "#4aa3ff",
  green: "#3ddc84",
  white: "#ffffff",
};

/** Each motion as a part's kind (see `animate.ts`), and what it is told. */
const KINDS: Readonly<Record<Motion, readonly [string, object?]>> = {
  blink: ["led"],
  spin: ["fan"],
  roll: ["fan", { axis: "z" }],
  bob: ["bob"],
  slide: ["slide"],
  throb: ["throb"],
  sweep: ["sweep"],
};

/** `names` numbers the parts of one model apart. */
const brush = (kit: Kit, names: { next: number }): Brush => ({
  box: (colour, min, max, options) => kit.box(colour, min, max, options),
  cylinder: (colour, centre, radius, length, options) => kit.cylinder(colour, centre, radius, length, options),
  ball: (colour, centre, radius, options) => kit.ball(colour, centre, radius, options),
  ring: (colour, centre, radius, thickness, options) => kit.ring(colour, centre, radius, thickness, options),
  beam: (colour, from, to, thickness) => kit.strut(colour, from, to, thickness),
  slab: (colour, outline, from, to, axis) => kit.prism(colour, outline, from, to, { axis }),
  screen: (colour, centre, width, height) => kit.screen(`s${names.next++}`, colour, centre, width, height),
  move(motion, pivot, draw, options) {
    const [kind, told] = KINDS[motion];
    kit.part(`${kind}:p${names.next++}`, pivot, (part) => draw(brush(part, names)), { ...told, ...options });
  },
});

const skin = (gadget: Gadget): LowpolySkin =>
  model(gadget.size, (kit, colours) => gadget.draw(brush(kit, { next: 0 }), { ...HUES, ...colours }));

const shared = new WeakMap<Gadget, LowpolySkin>();

/** The skin of a type whose Pack gives a drawing for every modelled renderer. Kept, since a skin builds each colouring once. */
export const sharedSkin = (type: string): LowpolySkin | undefined => {
  const gadget = sharedDrawing(type);
  if (!gadget) return undefined;
  let made = shared.get(gadget);
  if (!made) {
    made = skin(gadget);
    shared.set(gadget, made);
  }
  return made;
};

export const gadgetSkins: Readonly<Record<string, LowpolySkin>> = Object.fromEntries(
  Object.entries({ ...home, ...equipment }).map(([type, gadget]) => [type, skin(gadget)]),
);
