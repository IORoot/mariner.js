/**
 * Pictures of single Nodes, for the Library and Infra tabs. One view, off the
 * screen, takes them all, one after another: browsers allow few WebGL canvases.
 */
import { type Camera, type MapNode, type MarinerMap, render, type RenderOptions, type View } from "mariner-js";

/** A picture's size in CSS px, and what of it the model may fill. */
const PICTURE = { width: 128, height: 104, fit: 0.86 };
/** CSS px per unit at zoom 1. */
const UNIT_PX = 8;

/** Frames a Node of this size to fill the picture. */
const framing = ({ width, depth, height }: MapNode["size"]): Camera => {
  // An isometric box is this wide and tall on screen, in units.
  const across = (width + depth) * Math.SQRT1_2;
  const down = (width + depth) * 0.41 + height * 0.82;
  const zoom = (PICTURE.fit * Math.min(PICTURE.width / across, PICTURE.height / down)) / UNIT_PX;
  // Aimed at the middle of the box rather than the ground under it.
  return { panX: -height / 2, panY: -height / 2, zoom, yaw: 0 };
};

export const createStudio = () => {
  const stage = document.createElement("div");
  stage.style.cssText = `position:fixed;left:-10000px;width:${PICTURE.width}px;height:${PICTURE.height}px`;
  let view: View | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  let shots = 0;

  const shoot = async (node: MapNode, options: RenderOptions) => {
    // A new id each time, so that the view doesn't move the last one into its place.
    const map: MarinerMap = {
      version: 1,
      nodes: [{ ...node, id: `shot-${++shots}`, position: { x: 0, y: 0, z: 0 } }],
      links: [],
    };
    const settings = { ...options, labels: false, animate: false };
    if (!view) {
      document.body.append(stage);
      view = await render("server studio", stage, settings);
      if (!view) throw new Error("There is no view to take pictures with");
    }
    view.setMap(map, settings);
    view.setCamera(framing(node.size));
    return view.exportPng();
  };

  return {
    /** A PNG of `node` alone, drawn as `options` say. None if it is no longer `wanted` when its turn comes. */
    take(node: MapNode, options: RenderOptions, wanted: () => boolean = () => true): Promise<Blob | undefined> {
      const shot = queue.then(() => (wanted() ? shoot(node, options) : undefined));
      queue = shot.catch(() => {});
      return shot;
    },
  };
};

export type Studio = ReturnType<typeof createStudio>;
