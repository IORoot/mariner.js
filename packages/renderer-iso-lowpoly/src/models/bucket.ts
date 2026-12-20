/** A pail of objects: banded, open-topped, its handle up, contents floating inside. */
import { DARK, METAL, model, shade } from "./kit.ts";

export const bucket = model([10, 13, 10], (kit, { body, accent, light }) => {
  const sides = 20;
  // Out, over the rim and back down inside.
  kit.lathe(
    body,
    [5, 0, 5],
    [
      [0, 0],
      [3.1, 0],
      [3.3, 0.3],
      [4.65, 8.6],
      [4.2, 8.6],
    ],
    { sides },
  );
  kit.lathe(
    shade(body, -0.45),
    [5, 0, 5],
    [
      [4.2, 8.6],
      [3.6, 5.6],
      [0, 5.6],
    ],
    { sides },
  );
  kit.ring(METAL, [5, 8.65, 5], 4.6, 0.4);
  kit.ring(accent, [5, 1.3, 5], 3.45, 0.22);
  kit.ring(accent, [5, 6.2, 5], 4.3, 0.22);
  kit.cylinder(METAL, [5, 3.7, 8.6], 0.9, 0.5, { axis: "z", sides: 10 });
  // The handle stands towards the back, clear of an icon on what is inside.
  kit.ring(METAL, [5, 8.8, 2], 3.7, 0.28, { axis: "z", arc: Math.PI });
  kit.cylinder(accent, [5, 12.5, 2], 0.5, 2.2, { axis: "x", sides: 8 });
  [
    [3, 7, light],
    [6.9, 6.6, METAL],
    [5, 7.8, shade(body, 0.4)],
  ].forEach(([x, z, colour], i) => {
    const [cx, cz] = [x as number, z as number];
    kit.part(
      `bob:object${i}`,
      [cx, 8.4, cz],
      (cube) => cube.box(colour as string, [cx - 0.75, 7.6, cz - 0.75], [cx + 0.75, 9.1, cz + 0.75], { bevel: 0.25 }),
      { amplitude: 0.5 },
    );
  });
});
