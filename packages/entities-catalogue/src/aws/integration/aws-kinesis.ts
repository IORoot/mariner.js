import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { inset } from "../../shapes.ts";

/** A band rising and falling twice from left to right, about a height. */
const wave = (y: number): [number, number][] => {
  const edge = (offset: number) =>
    Array.from({ length: 25 }, (_, i): [number, number] => [
      0.4 + (i / 24) * 9.2,
      y + offset + Math.sin((i / 24) * 4 * Math.PI) * 0.9,
    ]);
  return [...edge(-0.8), ...edge(0.8).reverse()];
};

/** Records streaming by, between two waves. */
export const awsKinesis = awsProduct({
  name: "Amazon Kinesis",
  category: "integration",
  height: 10,
  draw(b, p) {
    for (const y of [2.7, 8.1]) {
      b.slab(p.body, wave(y), 3, 4.6, "z");
      b.slab(p.white, inset(wave(y), 0.4), 2.9, 4.7, "z");
    }
    // A step apart and moving by a step, so that the stream never ends.
    b.move(
      "slide",
      [4, 5.4, 3.8],
      (records) => {
        for (const x of [1, 3, 5, 7]) records.ball(p.light, [x, 5.4, 3.8], 0.7, { glow: true });
      },
      { period: 1.8, by: [2, 0, 0] },
    );
  },
  voxels(v) {
    const waves = [".bb...bb..", "bbbb.bbbb.", "b..bbb..bb", "....b....b"];
    picture(v, [0, 5], 3, [...waves, ".l.l.l.l.l", ...waves]);
  },
});
