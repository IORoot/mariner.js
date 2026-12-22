import { awsProduct } from "../../cloud.ts";
import { picture } from "../../google-cloud/picture.ts";
import { archway, inset, puff } from "../../shapes.ts";

const ARCH = archway(5, 1, 5.4, 4.5, 2.7);

/** A great open arch, the internet coming in as a cloud. */
export const awsInternetGateway = awsProduct({
  name: "Internet Gateway",
  category: "network",
  height: 10,
  draw(b, p) {
    b.slab(p.body, ARCH, 1.8, 4.6, "z");
    b.slab(p.white, inset(ARCH, 0.45), 1.7, 4.7, "z");
    b.move(
      "bob",
      [5, 3.2, 4.6],
      (cloud) => {
        cloud.slab(p.light, puff([2.1, 2.3], 5.8, 3.9), 4.4, 5.8, "z");
      },
      { period: 3.4 },
    );
  },
  voxels(v) {
    picture(v, [0, 3], 3, [
      "...bbbb...",
      ".bbbbbbbb.",
      "bbbbbbbbbb",
      "bbb....bbb",
      "bb......bb",
      "bb......bb",
      "bb......bb",
      "bb......bb",
      "bb......bb",
    ]);
    picture(v, [3, 5], 3, ["..l.", "llll", "llll"]);
  },
});
