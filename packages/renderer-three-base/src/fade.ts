/**
 * Opacity, for every renderer at once: each draws solid colours, and what is
 * drawn for a faded node or line is made see-through afterwards. So is whatever
 * a pick or a plain selection leaves out, until something else is selected.
 */
import { type Highlight, type MarinerMap, splitAlpha, type Theme } from "@mariner/core";
import { Color, type Material, type Mesh, type Object3D, ShaderMaterial } from "three";

/** What to change of what was drawn for a node or line. */
export interface Finish {
  readonly opacity: number;
  /** Of what moves along a line. */
  readonly traffic?: { readonly color?: string | undefined; readonly opacity: number };
}

/** The Map as a drawing is to see it, with solid colours, and apart from it the finish of whatever needs one, by `kind:id`. */
export const separateFinishes = (map: MarinerMap) => {
  const finishes = new Map<string, Finish>();
  for (const { id, opacity } of map.nodes)
    if (opacity !== undefined && opacity < 1) finishes.set(`node:${id}`, { opacity });
  const links = map.links.map((link) => {
    const [color, opacity] = link.color ? splitAlpha(link.color) : [undefined, 1];
    const { trafficStyle } = link;
    if (opacity < 1 || trafficStyle) {
      const [moving, own] = trafficStyle?.color ? splitAlpha(trafficStyle.color) : [undefined, undefined];
      // Traffic is as solid as its line unless the text says otherwise, in so many words or in its colour.
      const solidity = trafficStyle?.opacity ?? (own !== undefined && own < 1 ? own : opacity);
      finishes.set(`link:${link.id}`, { opacity, traffic: { color: moving, opacity: solidity } });
    }
    return color === link.color ? link : { ...link, color: color! };
  });
  return { map: { ...map, links }, finishes };
};

const see = (material: Material, opacity: number) => {
  if (material instanceof ShaderMaterial) {
    // A shader has no opacity to set, so it is scaled where it ends, and by how much is kept for `shaderOpacity`.
    const by = opacity.toFixed(3);
    material.fragmentShader = material.fragmentShader.replace(/}\s*$/, `gl_FragColor.a *= ${by};\n}`);
    material.userData.scaled = shaderOpacity(material) * Number(by);
  } else {
    material.opacity *= opacity;
    // Or what is cut out below a threshold, as icons are, would vanish altogether.
    material.alphaTest *= opacity;
  }
  material.transparent = true;
  material.needsUpdate = true;
  return material;
};

/** What `see` has scaled a shader's opacity by. */
export const shaderOpacity = ({ userData }: Material): number => (userData.scaled as number | undefined) ?? 1;

/** How far the lighter of traffic's two colours is towards white. */
const TINT = 0.6;

/** What the finish of a part that isn't a node or line by itself is: an overlap, as faint as the fainter of the two. */
const finishOf = ({ userData }: Object3D, finishes: ReadonlyMap<string, Finish>): Finish | undefined => {
  const ref = userData.ref as { kind: string; id: string } | undefined;
  if (ref) return finishes.get(`${ref.kind}:${ref.id}`);
  const between = (userData.between as readonly string[] | undefined)?.map(
    (id) => finishes.get(`node:${id}`)?.opacity ?? 1,
  );
  const opacity = between && Math.min(...between);
  return opacity !== undefined && opacity < 1 ? { opacity } : undefined;
};

/** Finishes what was drawn for each of `finishes`, leaving alone whatever shares its materials. */
export const finish = (
  objects: readonly Object3D[],
  finishes: ReadonlyMap<string, Finish>,
  { palette }: Theme,
): void => {
  for (const object of objects) {
    const wanted = finishOf(object, finishes);
    if (!wanted) continue;
    const made = new Map<Material, Material>();
    const faint = (material: Material) => {
      let copy = made.get(material);
      if (!copy) {
        copy = see(material.clone(), wanted.opacity);
        made.set(material, copy);
      }
      return copy;
    };
    object.traverse((part) => {
      const mesh = part as Mesh;
      if (!mesh.material) return;
      if (part.userData.traffic) {
        // Moved through its own material, which nothing else shares: so changed, not copied.
        const material = mesh.material as ShaderMaterial;
        const { color, opacity } = wanted.traffic!;
        if (color) {
          const paint = palette[color] ?? color;
          (material.uniforms.colour!.value as Color).set(paint);
          // Gradients and comets have a second colour: a tint of the chosen one.
          (material.uniforms.second!.value as Color).set(paint).lerp(new Color(1, 1, 1), TINT);
        }
        if (opacity < 1) see(material, opacity);
      } else if (wanted.opacity < 1) {
        // An icon gets its picture later, through its own material, which a copy would never see.
        if (part.userData.decal) see(mesh.material as Material, wanted.opacity);
        else mesh.material = Array.isArray(mesh.material) ? mesh.material.map(faint) : faint(mesh.material);
      }
    });
  }
};

/** How much is left of what a pick leaves out. */
export const FADED = 0.2;

/** An overlap goes with its two platforms; what is no node or line, such as a light, always stays. */
const isLit = ({ userData }: Object3D, { nodes, links }: Highlight): boolean => {
  const ref = userData.ref as { kind: string; id: string } | undefined;
  if (ref) return (ref.kind === "node" ? nodes : links).has(ref.id);
  const between = userData.between as readonly string[] | undefined;
  return !between || between.every((id) => nodes.has(id));
};

/** Fades whatever of `drawn` isn't lit to `opacity`. Returns a function that puts it all back as it was. */
export const fadeUnlit = (drawn: Object3D, lit: Highlight, opacity: number): (() => void) => {
  const copies = new Map<Material, Material>();
  const faint = (material: Material) => {
    let copy = copies.get(material);
    if (!copy) {
      copy = see(material.clone(), opacity);
      copies.set(material, copy);
    }
    return copy;
  };
  const restore: (() => void)[] = [];
  /** For a material that is still to be changed through itself, so can't be copied. */
  const inPlace = (material: Material) => {
    const { opacity: saved, alphaTest, transparent } = material;
    const shader = material instanceof ShaderMaterial ? material.fragmentShader : undefined;
    const { scaled } = material.userData;
    see(material, opacity);
    restore.push(() => {
      Object.assign(material, { opacity: saved, alphaTest, transparent, needsUpdate: true });
      material.userData.scaled = scaled;
      if (shader !== undefined) (material as ShaderMaterial).fragmentShader = shader;
    });
  };
  for (const object of drawn.children) {
    if (isLit(object, lit)) continue;
    object.traverse((part) => {
      const mesh = part as Mesh;
      const own = mesh.material;
      if (!own) return;
      // Traffic is moved, and an icon gets its picture later, through its own material.
      if (part.userData.traffic || part.userData.decal) inPlace(own as Material);
      else {
        mesh.material = Array.isArray(own) ? own.map(faint) : faint(own);
        restore.push(() => (mesh.material = own));
      }
    });
  }
  return () => {
    for (const undo of restore) undo();
    for (const copy of copies.values()) copy.dispose();
  };
};
