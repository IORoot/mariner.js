import { googleCloudProduct } from "../../cloud.ts";
import { picture } from "../../picture.ts";

const [LEFT, BRICK, COURSE, MORTAR] = [0.8, 2.8, 1.95, 0.3];

/** Where the bricks of each course start and end, counted in bricks. */
const COURSES = [
  [0, 1, 2, 3],
  [0, 0.5, 1.5, 2.5, 3],
  [0, 1, 2],
  [0, 0.5, 1.5],
];

/** A brick wall still going up, the next brick on its way in: no cloud, unlike Azure's. */
export const gcpCloudFirewall = googleCloudProduct({
  name: "Cloud Firewall",
  height: 9,
  draw(b, p) {
    const at = (bricks: number) => LEFT + bricks * BRICK;
    for (const [row, joints] of COURSES.entries()) {
      const y = 1 + row * COURSE;
      const end = at(joints.at(-1)!);
      const top = y + COURSE - MORTAR;
      b.box(p.white, [LEFT + 0.15, row ? y - MORTAR : y, 2.2], [end - 0.15, top - 0.1, 4.6], { bevel: 0 });
      for (const [i, joint] of joints.slice(0, -1).entries()) {
        const to = at(joints[i + 1]!);
        const right = to === end ? to : to - MORTAR;
        b.box(p.body, [at(joint), y, 2], [right, top, 4.8], { bevel: 0 });
      }
    }
    b.move(
      "bob",
      [8, 6.1, 3.4],
      (brick) => brick.box(p.light, [at(2) + 0.1, 5.3, 2], [at(3), 5.3 + COURSE - MORTAR, 4.8], { bevel: 0.1 }),
      { period: 2.6 },
    );
  },
  voxels(v) {
    picture(v, [0, 4], 3, [
      "babbb.....",
      "aaaaa..lll",
      "bbbabbblll",
      "aaaaaaa...",
      "babbbabbba",
      "aaaaaaaaaa",
      "bbbabbbabb",
      "bbbabbbabb",
    ]);
  },
});
