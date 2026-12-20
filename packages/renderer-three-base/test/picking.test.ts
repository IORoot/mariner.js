import { parse, registerEntities } from "@mariner/core";
import { BoxGeometry, EdgesGeometry, Group, LineSegments, Mesh, OrthographicCamera, Vector2, Vector3 } from "three";
import { expect, test } from "vitest";
import { pickRef } from "../src/picking.ts";
import { tooltipLines } from "../src/tooltip.ts";

const entity = { size: { width: 4, depth: 4, height: 4 }, colourRoles: ["body"] };
registerEntities({ types: { server: entity, database: entity } });

const box = (id: string, x: number, z: number) => {
  const geometry = new BoxGeometry(2, 2, 2);
  const mesh = new Mesh(geometry);
  // Outlines, as renderers draw them: these must not widen what can be hit.
  mesh.add(new LineSegments(new EdgesGeometry(geometry)));
  mesh.position.set(x, 1, z);
  mesh.userData.ref = { kind: "node", id };
  return mesh;
};

test("picks what is under the pointer at any spin and zoom", () => {
  const content = new Group().add(box("a", 0, 0), box("b", 8, 0), box("c", 0, 8));
  content.updateMatrixWorld();
  for (const [yaw, zoom] of [
    [45, 1],
    [115, 0.2],
    [-160, 6],
  ] as const) {
    const half = 40 / zoom;
    const camera = new OrthographicCamera(-half, half, half, -half, 0, 4000);
    const [spin, tilt] = [(yaw * Math.PI) / 180, Math.atan(Math.SQRT1_2)];
    camera.position
      .set(Math.cos(tilt) * Math.sin(spin), Math.sin(tilt), Math.cos(tilt) * Math.cos(spin))
      .multiplyScalar(1000);
    camera.lookAt(0, 0, 0);
    camera.updateMatrixWorld();
    const at = (x: number, y: number, z: number) => {
      const { x: u, y: v } = new Vector3(x, y, z).project(camera);
      return pickRef(content, camera, new Vector2(u, v))?.id ?? null;
    };
    expect([at(0, 1, 0), at(8, 1, 0), at(0, 1, 8)]).toEqual(["a", "b", "c"]);
    // Just above the top of a box is empty space, however near its outline.
    expect(at(8, 3.3, 0)).toBeNull();
  }
});

test("the tooltip gives a node's type, id, label and links", async () => {
  const map = await parse(
    'server web "Web"\nserver api\ndatabase db "Postgres"\nweb --> api : HTTPS\ndb --> web\nweb <--> db\nweb --- web',
  );
  expect(tooltipLines(map, "web")).toEqual(["server web", "Web", "-> api : HTTPS", "<- db", "<-> db", "-- web"]);
  expect(tooltipLines(map, "api")).toEqual(["server api", "<- web : HTTPS"]);
});
