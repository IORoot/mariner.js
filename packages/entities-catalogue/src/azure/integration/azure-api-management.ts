import { azureProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { chevron, inset } from "../../shapes.ts";

const [X, Y] = [5, 5.5];

/** Eight teeth, narrowing outwards. Each point is how far along from its tooth, in teeth, and how far out. */
const GEAR = Array.from({ length: 8 }, (_, tooth) =>
  (
    [
      [-0.3, 3.4],
      [-0.19, 4.45],
      [0.19, 4.45],
      [0.3, 3.4],
    ] as const
  ).map(([along, radius]): [number, number] => {
    const angle = ((tooth + along) * Math.PI) / 4;
    return [X + Math.cos(angle) * radius, Y + Math.sin(angle) * radius];
  }),
).flat();

/** A gear turning round the angle brackets of code. */
export const azureApiManagement = azureProduct({
  name: "Azure API Management",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [3.2, 1, 2.2], [6.8, 2.4, 4], { bevel: 0.1 });
    b.move(
      "roll",
      [X, Y, 3.5],
      (gear) => {
        gear.slab(p.light, GEAR, 2.8, 4.2, "z");
        gear.slab(p.body, inset(GEAR, 0.3), 2.7, 4.3, "z");
      },
      { period: 12 },
    );
    b.cylinder(p.accent, [X, Y, 3.6], 3, 1.8, { axis: "z" });
    const bracket = chevron(7.75, 3.75, 7.25, 1.15, 1);
    for (const outline of [bracket, bracket.map(([x, y]): [number, number] => [2 * X - x, y])])
      b.slab(p.white, outline, 4.4, 4.9, "z");
    b.move("throb", [X, Y, 4.7], (call) => call.ball(p.light, [X, Y, 4.7], 0.55, { glow: true }), { period: 1.4 });
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "....bb....",
      ".b.bbbb.b.",
      ".bbbbbbbb.",
      "..blbblb..",
      "bblbbbblbb",
      "..blbblb..",
      ".bbbbbbbb.",
      ".b.bbbb.b.",
      "....bb....",
    ]);
  },
});
