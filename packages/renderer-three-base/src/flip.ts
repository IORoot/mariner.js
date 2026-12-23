/** Tipping the objects so their fronts face up, for the top view (see the flip spec). */
import { type ElementRef, getEntityType, type MarinerMap } from "@mariner/core";
import { Box3, Group, type Object3D } from "three";
import { isPlatform } from "./overlaps.ts";

/**
 * `object` tipped back a quarter turn, so the face it is drawn with (its front) points up. Its lowest corner is
 * put back where the object's was: on the ground, or on the platform it stands on, and on its corner.
 */
export const faceUp = (object: Object3D): Object3D => {
  const pivot = new Group();
  const at = object.position.clone();
  pivot.position.copy(at);
  object.position.set(0, 0, 0);
  pivot.rotation.x = -Math.PI / 2;
  pivot.add(object);
  pivot.updateMatrixWorld(true);
  pivot.position.add(at.clone().sub(new Box3().setFromObject(pivot).min));
  return pivot;
};

/** Tips each object of a built diagram, with the emblems on platforms, leaving the platforms themselves, and types marked `flips: false`, as they are. */
export const faceUpObjects = (built: Object3D, map: MarinerMap): void => {
  const nodes = new Map(map.nodes.map((node) => [node.id, node]));
  for (const child of [...built.children]) {
    const ref = child.userData["ref"] as ElementRef | undefined;
    const node = ref?.kind === "node" ? nodes.get(ref.id) : undefined;
    if (!node || getEntityType(node.type)?.flips === false) continue;
    if (node.childCount !== undefined || isPlatform(map, node)) {
      const emblems: Object3D[] = [];
      child.traverse((part) => void (part.userData["emblem"] && emblems.push(part)));
      for (const emblem of emblems) {
        const { parent } = emblem;
        // Out of its platform first, or it would be measured from the diagram's corner.
        parent!.remove(emblem);
        parent!.add(faceUp(emblem));
      }
      continue;
    }
    built.remove(child);
    built.add(faceUp(child));
  }
};
