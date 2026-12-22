import { azureProduct } from "../../cloud.ts";

/** A front door standing open, a visitor going in. */
export const azureFrontDoor = azureProduct({
  name: "Azure Front Door",
  height: 10,
  draw(b, p) {
    b.box(p.accent, [2.6, 1.2, 1.8], [8, 9, 2.6], { bevel: 0 });
    for (const x of [1.7, 7.8]) b.box(p.white, [x, 1, 1.6], [x + 1.1, 9, 3.6], { bevel: 0.08 });
    b.box(p.white, [1.3, 8.8, 1.4], [9.3, 9.95, 3.9], { bevel: 0.08 });
    // Open to the left, where its inner face shows: `along` it from the hinge, `out` from its middle.
    const door = (colour: string, along: [number, number], out: number, y: [number, number]) => {
      const at = (u: number, w: number): [number, number] => [2.5 - u * 0.3 + w * 0.95, 3.6 + u * 0.95 + w * 0.3];
      const [from, to] = along;
      b.slab(colour, [at(from, -out), at(to, -out), at(to, out), at(from, out)], ...y, "y");
    };
    door(p.body, [0, 3.4], 0.28, [1.1, 8.7]);
    door(p.light, [0.6, 2.8], 0.36, [5.6, 8]);
    door(p.accent, [0.6, 2.8], 0.36, [1.8, 4]);
    b.ball(p.amber, [2.1, 4.8, 6.6], 0.4);
    b.move("slide", [5.3, 3.4, 6], (visitor) => visitor.ball(p.light, [5.3, 3.4, 6], 1, { glow: true }), {
      period: 2.6,
      by: [0, 0, -2.6],
    });
  },
  voxels(v) {
    v.paint("a", [3, 7], 2, [1, 8]);
    v.paint("l", 2, [2, 3], [1, 9]).paint("l", 8, [2, 3], [1, 9]).paint("l", [2, 8], [2, 3], 9);
    v.paint("b", 2, [4, 6], [1, 8]).paint("l", 2, 5, [5, 7]);
  },
});
