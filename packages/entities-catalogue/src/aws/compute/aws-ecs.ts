import { awsProduct } from "../../cloud.ts";
import { hexagon } from "../../shapes.ts";

/** A hexagon with one cut out of it, as one outline: a hairline joins the first points of the two. */
const ring = (outer: number, inner: number) => {
  const [edge, hole] = [hexagon(5, 5.45, outer), hexagon(5, 5.45, inner)];
  return [...edge, edge[0]!, hole[0]!, ...hole.slice(1).reverse(), hole[0]!];
};

/** An open hexagon with a container kept inside it. */
export const awsEcs = awsProduct({
  name: "Amazon ECS",
  category: "compute",
  height: 10,
  draw(b, p) {
    b.slab(p.body, ring(4.5, 3.1), 2.4, 5.2, "z");
    b.slab(p.white, ring(4.1, 3.5), 2.3, 5.3, "z");
    b.move(
      "bob",
      [5, 5.4, 3.8],
      (container) => {
        container.box(p.light, [3.7, 4.1, 2.5], [6.3, 6.7, 5.1], { bevel: 0.1 });
        container.box(p.white, [4.65, 4, 2.4], [5.35, 6.8, 5.2], { bevel: 0 });
      },
      { period: 3 },
    );
  },
  voxels(v) {
    // Filled in with ink: with a real hole it falls to pieces.
    const hexagonal = (size: number) => (x: number, _: number, z: number) =>
      Math.abs(x - 5) <= size && Math.abs(x - 5) + 2 * Math.abs(z - 5) <= size * 2 + 1;
    v.paint("b", [1, 9], [3, 4], [1, 9], hexagonal(4));
    v.paint("a", [2, 8], [3, 4], [2, 8], hexagonal(3));
    v.paint("l", [4, 6], [3, 5], [4, 6]);
  },
});
