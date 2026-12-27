import { parse } from "mariner-js";
import { expect, test } from "vitest";
import { templates } from "../src/templates.ts";

test("every template parses, with unique IDs, finite positions, named Link ends, and every leaf Object connected", async () => {
  expect(templates.map(({ id }) => id)).toEqual([
    "home-network",
    "nomad",
    "kubernetes",
    "docker",
    "homelab",
    "small-web-business",
    "medium-business",
    "large-business",
    "web-server",
    "three-tier-web",
    "microservices",
    "serverless-api",
    "ci-cd",
    "site-to-site-vpn",
    "data-centre-rack",
    "aws-web-app",
    "azure-web-app",
    "gcp-web-app",
    "lamp-stack",
    "shop-code",
    "office-building",
  ]);

  for (const { id, source } of templates) {
    const whole = await parse(source);
    // A Level at a time: an Object need only be connected on one of its Layers.
    for (const { layers } of whole.levels ?? [{ layers: [whole] }]) {
      const map = { nodes: layers[0]!.nodes, links: layers.flatMap(({ links }) => links) };
      const nodeIds = map.nodes.map((node) => node.id);
      const linkIds = map.links.map((link) => link.id);
      expect(new Set(nodeIds).size, `${id} node IDs`).toBe(nodeIds.length);
      for (const layer of layers)
        expect(new Set(layer.links.map((link) => link.id)).size, `${id} link IDs`).toBe(layer.links.length);
      expect(
        nodeIds.filter((nodeId) => linkIds.includes(nodeId)),
        `${id} shared node and link IDs`,
      ).toEqual([]);

      for (const node of map.nodes) {
        expect(Number.isFinite(node.position.x), `${id} ${node.id} x`).toBe(true);
        expect(Number.isFinite(node.position.y), `${id} ${node.id} y`).toBe(true);
        expect(Number.isFinite(node.position.z), `${id} ${node.id} z`).toBe(true);
      }

      // A label that opens another diagram has one to open.
      const names = templates.map(({ name }) => name);
      for (const { look } of map.nodes) if (look?.opens) expect(names, id).toContain(look.opens);

      const parents = new Set(map.nodes.flatMap((node) => (node.parent ? [node.parent] : [])));
      const ends = new Set(map.links.flatMap((link) => [link.from, link.to].filter((end) => end !== undefined)));
      for (const link of map.links) {
        expect(link.from, `${id} ${link.id} from`).toBeTruthy();
        expect(link.to, `${id} ${link.id} to`).toBeTruthy();
        expect(nodeIds, `${id} ${link.id} from node`).toContain(link.from);
        expect(nodeIds, `${id} ${link.id} to node`).toContain(link.to);
      }
      for (const node of map.nodes) {
        if (!parents.has(node.id)) expect(ends.has(node.id), `${id} ${node.id} is connected`).toBe(true);
      }
    }
  }
});
