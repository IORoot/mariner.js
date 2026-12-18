/** The `iso-pixel` renderer. For now: a flat-shaded, outlined box per node, and cables. */
import type { MapNode, Renderer, Theme } from "@infrastructuremap/core";
import { createThreeRenderer } from "@infrastructuremap/renderer-three-base";
import { BoxGeometry, Color, EdgesGeometry, Group, LineBasicMaterial, LineSegments, Mesh, MeshBasicMaterial } from "three";
import { cable } from "./cables.ts";

export const pico8: Theme = { name: "pico8", background: "#1d2b53" };

const BODY_COLOURS = ["#29adff", "#00e436", "#ffa300", "#ff77a8", "#ffec27", "#83769c"];
const OUTLINE = "#000000";

/** A stable colour per entity type. */
const bodyColour = (type: string) => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return BODY_COLOURS[hash % BODY_COLOURS.length]!;
};

const box = ({ id, type, position, size }: MapNode) => {
  const colour = new Color(bodyColour(type));
  const face = (shade: number) => new MeshBasicMaterial({ color: colour.clone().multiplyScalar(shade) });
  const [right, top, left] = [face(0.35), face(1), face(0.6)];

  const geometry = new BoxGeometry(size.width, size.height, size.depth);
  // BoxGeometry face order: +x, -x, +y, -y, +z, -z.
  const mesh = new Mesh(geometry, [right, right, top, top, left, left]);
  mesh.add(new LineSegments(new EdgesGeometry(geometry), new LineBasicMaterial({ color: OUTLINE })));
  mesh.position.set(position.x + size.width / 2, position.z + size.height / 2, position.y + size.depth / 2);
  mesh.userData.ref = { kind: "node", id };
  return mesh;
};

export const createIsoPixelRenderer = (): Renderer =>
  createThreeRenderer({
    build(map) {
      const group = new Group();
      for (const node of map.nodes) group.add(box(node));
      for (const link of map.links) group.add(cable(link));
      return group;
    },
  });
