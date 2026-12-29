import { type MapLink, type MapNode, type MarinerMap, registerIcons, type Theme, type ViewState } from "@mariner/core";
import { Group, type Object3D } from "three";
import { expect, test } from "vitest";
import { createThreeRenderer } from "../src/index.ts";

const of = (kind: string, id: string) => {
  const object = new Group();
  object.userData.ref = { kind, id };
  return object;
};

test("the scene is built again only for what it shows, and a Link alone for its live values", () => {
  const drawn: string[] = [];
  let scene = new Group();
  const link = ({ id }: Pick<MapLink, "id">): Object3D => {
    drawn.push(id);
    return of("link", id);
  };
  const renderer = createThreeRenderer(
    {
      build({ nodes, links }) {
        drawn.push("all");
        scene = new Group().add(...nodes.map(({ id }) => of("node", id)), ...links.map(({ id }) => of("link", id)));
        return scene;
      },
      link,
    },
    { animate: false },
  );
  const theme = { name: "t", background: "#000000", palette: {}, roles: {} } as unknown as Theme;
  const view = { camera: renderer.getCamera(), selection: null, collapsed: [] } as unknown as ViewState;
  const node = (id: string, x: number): MapNode => ({
    id,
    type: "server",
    position: { x, y: 0, z: 0 },
    size: { width: 4, depth: 4, height: 4 },
  });
  const line = (id: string): MapLink => ({ id, from: "a", to: "b", style: "solid", arrows: "none", path: [] });
  const map: MarinerMap = { version: 1, nodes: [node("a", 0), node("b", 9)], links: [line("one"), line("two")] };
  const [a, b] = map.nodes as [MapNode, MapNode];
  const [one, two] = map.links as [MapLink, MapLink];
  const redraws = (next: MarinerMap) => {
    drawn.length = 0;
    renderer.update(next, view, theme);
    return drawn.join();
  };

  expect(redraws(map)).toBe("all");
  expect(redraws(structuredClone(map))).toBe("");
  // Labels show a node's values, and lines their own.
  const live = { cpu: { value: 42 } };
  expect(redraws({ ...map, nodes: [{ ...a, live }, b] })).toBe("");
  const busy = { ...map, links: [{ ...one, bandwidth: { up: 80 } }, two] };
  expect(redraws(busy)).toBe("one");
  // In its old place: crowded labels go by the order.
  expect(scene.children.map(({ userData }) => userData.ref.id)).toEqual(["a", "b", "one", "two"]);
  expect(redraws(busy)).toBe("");
  expect(redraws(map)).toBe("one");
  expect(redraws({ ...map, nodes: [{ ...a, live, colors: { body: "red" } }, b] })).toBe("all");
  expect(redraws(map)).toBe("all");
  // The same Map, drawn otherwise.
  registerIcons({ "redraw-test": "<svg/>" });
  expect(redraws(map)).toBe("all");
  renderer.dispose();
});
