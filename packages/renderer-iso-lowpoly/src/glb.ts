/** `.glb` files as iso-lowpoly skins, and the shape every iso-lowpoly skin takes. */
import type { Size } from "@mariner/core";
import { Box3, Group, type Material, type Mesh, type MeshStandardMaterial, type Object3D, Vector3 } from "three";
import { GLTFLoader } from "three/addons/loaders/GLTFLoader.js";
import { clone } from "three/addons/utils/SkeletonUtils.js";

/**
 * Draws an entity of this size, from the origin to (`width`, `height`, `depth`)
 * in three.js axes, its front facing +z. `colours` holds the CSS hex of each of
 * the entity type's colour roles. Every call returns a new object, whose
 * materials and geometries the renderer may dispose of.
 */
export type LowpolySkin = (size: Size, colours: Readonly<Record<string, string>>) => Object3D;

/**
 * A skin from the bytes of a `.glb` file (y up, front facing +z, as glTF has it).
 * The model is scaled evenly to fit the entity's footprint and height and stood
 * on the middle of it. A material named after a colour role takes that colour;
 * any other keeps its own.
 */
export const glbSkin = async (data: ArrayBuffer | Uint8Array): Promise<LowpolySkin> => {
  // A copy, so that the buffer starts where the file does.
  const bytes = new Uint8Array(data);
  if (String.fromCharCode(...bytes.subarray(0, 4)) !== "glTF") throw new Error("Not a .glb file");
  const { scene } = await new GLTFLoader().parseAsync(bytes.buffer, "");

  // The loader strips characters such as ":" from names; parts are found by name.
  scene.traverse((object) => {
    if (object.userData.name) object.name = object.userData.name as string;
  });
  const bounds = new Box3().setFromObject(scene, true);
  if (bounds.isEmpty()) throw new Error("The .glb file holds no model");
  const extent = bounds.getSize(new Vector3());
  const centre = bounds.getCenter(new Vector3());

  return ({ width, depth, height }, colours) => {
    const model = clone(scene);
    const painted = new Map<Material, Material>();
    model.traverse((object) => {
      const mesh = object as Mesh<Mesh["geometry"], Material>;
      if (!mesh.isMesh) return;
      // Each node has its own colours, so its own materials.
      let material = painted.get(mesh.material);
      if (!material) {
        material = mesh.material.clone();
        painted.set(mesh.material, material);
        if (Object.hasOwn(colours, material.name))
          (material as MeshStandardMaterial).color.set(colours[material.name]!);
      }
      mesh.material = material;
    });

    const scale = Math.min(width / extent.x, height / extent.y, depth / extent.z);
    model.scale.multiplyScalar(scale);
    model.position
      .multiplyScalar(scale)
      .add(new Vector3(width / 2 - centre.x * scale, -bounds.min.y * scale, depth / 2 - centre.z * scale));
    // The renderer places what it is given, so the fit goes on a child.
    return new Group().add(model);
  };
};
