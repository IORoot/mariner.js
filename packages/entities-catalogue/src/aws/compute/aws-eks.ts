import { awsProduct } from "../../cloud.ts";
import { inset } from "../../shapes.ts";

const K: [number, number][] = [
  [0.9, 1],
  [3.4, 1],
  [3.4, 4],
  [6, 1],
  [9.3, 1],
  [5.4, 5.45],
  [9.3, 9.9],
  [6, 9.9],
  [3.4, 6.9],
  [3.4, 9.9],
  [0.9, 9.9],
];

/** The K of Kubernetes, a pod held in its arms. */
export const awsEks = awsProduct({
  name: "Amazon EKS",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.slab(p.body, K, 2.6, 5.2, "z");
    b.slab(p.white, inset(K, 0.5), 2.5, 5.3, "z");
    b.move("throb", [8.1, 5.45, 4.2], (pod) => pod.box(p.light, [7.3, 4.65, 3.4], [8.9, 6.25, 5], { glow: true }), {
      period: 1.8,
    });
  },
  voxels(v) {
    const rows = [
      "bb...bbb",
      "bb..bbb.",
      "bb.bbb..",
      "bbbbb...",
      "bbbb..ll",
      "bbbbb...",
      "bb.bbb..",
      "bb..bbb.",
      "bb...bbb",
    ];
    rows.forEach((row, up) => {
      for (const key of ["b", "l"] as const) v.paint(key, [1, 8], [3, 4], up + 1, (x) => row[x - 1] === key);
    });
  },
});
