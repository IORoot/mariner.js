/**
 * MagicaVoxel `.vox` files as voxel skins. Only the voxels of a single model are
 * read; the file's own colours are replaced by colour roles, so themes apply.
 */
import type { VoxelSkin } from "./voxels.ts";

/** Keys for a skin's colours start here, well clear of ".". */
const FIRST_KEY = 0x100;

/** The contents of each chunk inside `MAIN`, in file order. */
const chunks = (data: Uint8Array): { id: string; content: DataView }[] => {
  const view = new DataView(data.buffer, data.byteOffset, data.byteLength);
  const text = (at: number) => String.fromCharCode(...data.subarray(at, at + 4));
  if (data.length < 20 || text(0) !== "VOX " || text(8) !== "MAIN") throw new Error("Not a .vox file");

  const found = [];
  // Past the header and MAIN's own header and (empty) content.
  for (let at = 20 + view.getUint32(12, true); at + 12 <= data.length; ) {
    const length = view.getUint32(at + 4, true);
    found.push({ id: text(at), content: new DataView(data.buffer, data.byteOffset + at + 12, length) });
    at += 12 + length + view.getUint32(at + 8, true);
  }
  return found;
};

/**
 * A skin from the bytes of a `.vox` file. `roles` gives the colour role of each
 * palette slot the model uses, numbered 1–255 as in MagicaVoxel's palette.
 *
 * MagicaVoxel's z is up and its front is the side facing -y: the model's front
 * becomes the entity's front, without mirroring. One voxel is one unit, so the
 * model's size should be the entity type's.
 */
export const voxSkin = (data: ArrayBuffer | Uint8Array, roles: Readonly<Record<number, string>>): VoxelSkin => {
  const all = chunks(data instanceof Uint8Array ? data : new Uint8Array(data));
  const sizes = all.filter((chunk) => chunk.id === "SIZE");
  const voxels = all.find((chunk) => chunk.id === "XYZI")?.content;
  if (sizes.length > 1) throw new Error("The .vox file holds several models: merge them into one");
  if (!sizes[0] || !voxels) throw new Error("The .vox file holds no model");

  const [width, depth, height] = [0, 4, 8].map((at) => sizes[0]!.content.getUint32(at, true)) as [
    number,
    number,
    number,
  ];
  const layers = Array.from({ length: height }, () =>
    Array.from({ length: depth }, () => Array<string>(width).fill(".")),
  );
  const colours: Record<string, string> = {};
  for (let at = 4; at < 4 + 4 * voxels.getUint32(0, true); at += 4) {
    const [x, y, z, slot] = [0, 1, 2, 3].map((byte) => voxels.getUint8(at + byte)) as [number, number, number, number];
    const role = roles[slot];
    if (role === undefined) throw new Error(`The .vox model uses palette slot ${slot}, which has no colour role`);
    const key = String.fromCharCode(FIRST_KEY + slot);
    colours[key] = role;
    // Skin rows run back to front.
    layers[z]![depth - 1 - y]![x] = key;
  }
  return { colours, layers: layers.map((layer) => layer.map((row) => row.join(""))) };
};
