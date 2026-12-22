import { googleCloudProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";
import { picture } from "../../picture.ts";
import { drum, drumVoxels } from "./drum.ts";

/** Two tongues, the left one short. */
const FLAME: [number, number][] = [
  [3.8, 2.7],
  [2.4, 3.5],
  [1.8, 4.9],
  [2, 6.3],
  [2.8, 7.7],
  [3.6, 6.7],
  [4.3, 8.4],
  [5.7, 9.9],
  [6.1, 8.3],
  [7.4, 6.8],
  [8.1, 5.1],
  [7.7, 3.6],
  [6.3, 2.7],
];

const HEART: [number, number][] = [
  [4.3, 2.9],
  [3.5, 3.8],
  [3.6, 5],
  [4.5, 5.8],
  [5.2, 7.2],
  [6, 5.8],
  [6.4, 4.6],
  [6.2, 3.6],
  [5.6, 2.9],
];

/** A fire burning on a database. The chevrons of its own symbol were tried: seen from a corner they don't read. */
export const gcpFirestore = googleCloudProduct({
  name: "Firestore",
  height: 10,
  draw(b, p) {
    drum(b, p);
    b.slab(p.body, FLAME, 2.9, 4.4, "z");
    b.slab(p.white, inset(FLAME, 0.4), 2.8, 4.5, "z");
    b.move("throb", [5, 3, 3.65], (heart) => heart.slab(p.light, HEART, 2.6, 4.7, "z"), { period: 1.4 });
  },
  voxels(v) {
    drumVoxels(v);
    picture(v, [1, 4], 2, ["...bb...", "...bbb..", "b.bbbbb.", "bbbblbbb", "bbbllbbb", "bbllllbb", ".bllllb."], 3);
  },
});
