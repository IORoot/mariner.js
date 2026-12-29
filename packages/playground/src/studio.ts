/**
 * Pictures of Nodes for Library and Infra, and of whole Maps for Saved diagrams and the welcome
 * modal's templates. One offscreen View takes them all in sequence: browsers allow few WebGL canvases.
 */
import {
  type Camera,
  getEntityType,
  isWordsType,
  type MapLink,
  type MapNode,
  type MarinerMap,
  render,
  type RenderOptions,
  type View,
} from "mariner-js";

/** A picture's size in CSS px, and what of it the model may fill. */
const PICTURE = { width: 128, height: 104, fit: 0.86 };
/** A whole diagram's picture, larger: its tiles fill a good part of the screen. */
const MAP_PICTURE = { ...PICTURE, width: 384, height: 312 };
/** The length of a connection's line in units, as the Library draws it. */
export const LINE_LENGTH = 8;
/** The box of a picture of flat text: just large enough for the words that a new one has. */
const WORDS_BOX = { width: 5, depth: 2, height: 1 };
/** CSS px per unit at zoom 1. */
const UNIT_PX = 8;

type Angle = Pick<Camera, "yaw" | "pitch" | "roll">;

/** Frames a box, in an isometric view unless told another angle. */
const framing = ({ width, depth, height }: MapNode["size"], viewport = PICTURE, angle: Angle = { yaw: 0 }): Camera => {
  const spin = ((angle.yaw + 45) * Math.PI) / 180;
  const tilt = angle.pitch === undefined ? Math.atan(Math.SQRT1_2) : (angle.pitch * Math.PI) / 180;
  const [cos, sin] = [Math.abs(Math.cos(spin)), Math.abs(Math.sin(spin))];
  // The box is this wide and tall on screen, in units.
  const across = width * cos + depth * sin;
  const down = (width * sin + depth * cos) * Math.sin(tilt) + height * Math.cos(tilt);
  const zoom = (viewport.fit * Math.min(viewport.width / across, viewport.height / down)) / UNIT_PX;
  // Aimed at the middle of the box rather than the ground under it, which only shows from the isometric angle.
  const pan = angle.pitch === undefined && angle.yaw === 0 ? -height / 2 : 0;
  return { panX: pan, panY: pan, zoom, ...angle };
};

/** Frames a complete Map without inheriting an old camera, except for its angle if that is given. */
export const frameMap = (map: MarinerMap, element: HTMLElement, angle?: Angle): Camera => {
  if (!map.nodes.length) return { panX: 0, panY: 0, zoom: 1, yaw: 0 };
  const left = Math.min(...map.nodes.map((node) => node.position.x));
  const top = Math.min(...map.nodes.map((node) => node.position.y));
  const right = Math.max(...map.nodes.map((node) => node.position.x + node.size.width));
  const bottom = Math.max(...map.nodes.map((node) => node.position.y + node.size.depth));
  const height = Math.max(...map.nodes.map((node) => node.position.z + node.size.height));
  return framing(
    { width: right - left, depth: bottom - top, height },
    {
      width: element.clientWidth,
      height: element.clientHeight,
      fit: 0.8,
    },
    angle,
  );
};

export const createStudio = () => {
  const stage = document.createElement("div");
  stage.style.cssText = "position:fixed;left:-10000px";
  let view: View | undefined;
  let queue: Promise<unknown> = Promise.resolve();
  let shots = 0;

  const shoot = async (node: MapNode, options: RenderOptions) => {
    const type = getEntityType(node.type);
    const drawn = isWordsType(type) ? { ...node, label: type.words, size: WORDS_BOX } : node;
    // A new id each time, so that the view doesn't move the last one into its place.
    const map: MarinerMap = {
      version: 1,
      nodes: [{ ...drawn, id: `shot-${++shots}`, position: { x: 0, y: 0, z: 0 } }],
      links: [],
    };
    return shootMap(map, options, PICTURE, framing(drawn.size));
  };

  const shootMap = async (map: MarinerMap, options: RenderOptions, size: typeof PICTURE, camera?: Camera) => {
    // The view draws at whatever size the stage is when it is given something to draw.
    Object.assign(stage.style, { width: `${size.width}px`, height: `${size.height}px` });
    const settings = { ...options, labels: false, animate: false };
    if (!view) {
      document.body.append(stage);
      view = await render("server studio", stage, settings);
      if (!view) throw new Error("There is no view to take pictures with");
    }
    view.setMap(map, settings);
    view.setCamera(camera ?? frameMap(map, stage));
    const picture = await view.exportPng();
    // It would be blank, and might be saved.
    if (stage.querySelector("canvas")?.getContext("webgl2")?.isContextLost())
      throw new Error("The browser took back the canvas pictures are drawn on");
    return picture;
  };

  /** Takes a picture after those already asked for. None if it is no longer `wanted` when its turn comes. */
  const inTurn = (wanted: () => boolean, take: () => Promise<Blob>): Promise<Blob | undefined> => {
    const shot = queue.then(() => (wanted() ? take() : undefined));
    queue = shot.catch(() => {});
    return shot;
  };

  return {
    /** A PNG of a complete Map, drawn as `options` say, if still `wanted` in its turn. */
    takeMap: (map: MarinerMap, options: RenderOptions, wanted: () => boolean) =>
      inTurn(wanted, () => shootMap(map, options, MAP_PICTURE)),
    /** A PNG of `node` alone, drawn as `options` say, if still `wanted` in its turn. */
    take: (node: MapNode, options: RenderOptions, wanted: () => boolean) => inTurn(wanted, () => shoot(node, options)),
    /** A PNG of a line alone, `LINE_LENGTH` units long and centred on the origin, if still `wanted` in its turn. */
    takeLine: (line: MapLink, options: RenderOptions, wanted: () => boolean) =>
      inTurn(wanted, () =>
        shootMap(
          { version: 1, nodes: [], links: [line] },
          options,
          PICTURE,
          framing({ width: LINE_LENGTH, depth: 0, height: 0 }),
        ),
      ),
  };
};

export type Studio = ReturnType<typeof createStudio>;
