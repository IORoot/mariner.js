/**
 * What an editable view shows for drawing lines: a dot on each side of the node
 * under the pointer to drag a line out of, and on a selected line its ends,
 * corners and stretches to reshape it by. HTML and SVG over the canvas.
 *
 * In Branch mode (`setBranching`) hovering a line shows its unit scale, and a
 * press on a unit starts a branch there. The next press ends the connection on a
 * node, on a unit of another line (a merge), or on a loose end.
 */
import {
  across,
  axisOf,
  bump,
  type ElementRef,
  type Ends,
  type MarinerMap,
  type LinkShape,
  type Location,
  type MapLink,
  type MapNode,
  moveCorner,
  moveStretch,
  NODE_SIDES,
  type NewLink,
  type NodeSide,
  type Point,
  type Position,
  type Reach,
  removeCorner,
  sideOf,
  sidePoint,
  simplify,
  squared,
  unitNearest,
  unitPointsIn,
} from "@mariner/core";
import { type Camera, Vector3 } from "three";
import { isPlatform } from "./overlaps.ts";

/** The look of a handle: a dark dot with a white rim. */
const DOT = { fill: "#222", stroke: "#fff", "stroke-width": 2 };

/** Screen px within which a platform's side dot takes a dropped end. */
const SNAP = 12;
/** How far the pointer may stray from a node's dots, in px, before they go. */
const LEASH = 40;
/** Ms within which a second click on a corner takes it out. */
const TWICE = 500;
const ANYWHERE: Reach = { x: [-1e6, 1e6], y: [-1e6, 1e6] };
const NAMESPACE = "http://www.w3.org/2000/svg";

export interface LineHandlesOptions {
  readonly document: Document;
  readonly camera: Camera;
  /** The canvas's size in CSS px. */
  size(): { width: number; height: number };
  /** The canvas's top left corner in client px. */
  origin(): { left: number; top: number };
  locate(clientX: number, clientY: number): Location | undefined;
  connect(link: NewLink): void;
  reshape(shape: LinkShape): void;
}

interface End {
  readonly to: string | Point;
  readonly side?: NodeSide;
  /** Where on the ground that is. */
  readonly at: Point;
}

const rectOf = ({ position, size }: MapNode) => ({ ...position, width: size.width, depth: size.depth });

/**
 * A selected line as the handles see it: its corners, and the node each end is on. An end that is on
 * another line (a branch's start, a merge's end) or loose has no node, and is still handled.
 */
export interface HandledLine {
  readonly link: MapLink;
  readonly corners: readonly Point[];
  readonly fromNode?: MapNode | undefined;
  readonly fromSide?: NodeSide | undefined;
  readonly toNode?: MapNode | undefined;
  readonly toSide?: NodeSide | undefined;
}

export const handledLine = (map: MarinerMap, selection: ElementRef | null): HandledLine | undefined => {
  const link = selection?.kind === "link" ? map.links.find((l) => l.id === selection.id) : undefined;
  if (!link) return;
  const corners = simplify(link.path);
  if (corners.length < 2) return;
  const fromNode = map.nodes.find((node) => node.id === link.from);
  const toNode = map.nodes.find((node) => node.id === link.to);
  return {
    link,
    corners,
    fromNode,
    fromSide: fromNode && (link.fromSide ?? sideOf(rectOf(fromNode), corners[0]!)),
    toNode,
    toSide: toNode && (link.toSide ?? sideOf(rectOf(toNode), corners.at(-1)!)),
  };
};

export const createLineHandles = ({ document, camera, size, origin, locate, connect, reshape }: LineHandlesOptions) => {
  const svg = document.createElementNS(NAMESPACE, "svg");
  svg.style.cssText = "position:absolute;inset:0;width:100%;height:100%;overflow:hidden;pointer-events:none;z-index:3";
  const window = document.defaultView!;

  const life = new AbortController();

  let map: MarinerMap | undefined;
  let selection: ElementRef | null = null;
  /** The node whose side dots show. */
  let dotted: string | undefined;
  /** A drag under way: the path it would make, and the node it would end on. */
  let preview: { readonly points: readonly Point[]; readonly over?: string | undefined } | undefined;
  let ending: (() => void) | undefined;
  /** The corner last clicked, which a button or the Delete key takes out. */
  let picked: { readonly index: number; readonly at: number } | undefined;
  /** Branch mode: a press on the snapped unit starts a branch from it. */
  let branching = false;
  /** Branch mode: the line under the pointer, and the unit of it nearest the pointer. */
  let snap: { readonly id: string; readonly units: number; readonly at: Position } | undefined;
  /** A connection started in Branch mode: the ref it leaves from (a node or a `line@units`), and where. The next press ends it. */
  let started: { readonly from: string; readonly fromSide?: NodeSide; readonly at: Position } | undefined;

  const nodeOf = (id: string | undefined) => map?.nodes.find((node) => node.id === id);

  /** The height of what a line lies on at this point. */
  const floor = ({ x, y }: Point) =>
    Math.max(
      0,
      ...map!.nodes
        .filter(
          (n) =>
            isPlatform(map!, n) &&
            x >= n.position.x &&
            x <= n.position.x + n.size.width &&
            y >= n.position.y &&
            y <= n.position.y + n.size.depth,
        )
        .map((n) => n.position.z + n.size.height),
    );

  /** Map coordinates to CSS px from the canvas's top left corner. */
  const project = (point: Point, z = floor(point)): Point => {
    const projected = new Vector3(point.x, z, point.y).project(camera);
    const { width, height } = size();
    return { x: ((projected.x + 1) / 2) * width, y: ((1 - projected.y) / 2) * height };
  };

  const fromClient = (clientX: number, clientY: number): Point => {
    const { left, top } = origin();
    return { x: clientX - left, y: clientY - top };
  };

  const distance = (a: Point, b: Point) => Math.hypot(a.x - b.x, a.y - b.y);

  const sideDots = (node: MapNode) =>
    NODE_SIDES.map((side) => {
      const at = sidePoint(rectOf(node), side);
      // At an object's foot, where its lines run; on a platform's surface.
      const z = node.position.z + (isPlatform(map!, node) ? node.size.height : 0);
      return { side, at, z, screen: project(at, z) };
    });

  /** Whether line `id` comes before line `than` in the text, so that a reference to it can be written there. */
  const precedes = (id: string, than: string) =>
    map!.links.findIndex((link) => link.id === id) < map!.links.findIndex((link) => link.id === than);

  /**
   * What an end dropped here would attach to. With `branch` a line under the pointer is a unit of it, which
   * a branch or merge can start or end on: `except` is a line it may not use, and `before` a connection
   * whose text must come after the line's (`before` absent: any line will do, as in Branch mode).
   */
  const endAt = (
    clientX: number,
    clientY: number,
    branch?: { readonly except?: string | undefined; readonly before?: string | undefined },
  ): End | undefined => {
    const pointer = fromClient(clientX, clientY);
    const spot = locate(clientX, clientY);
    const node = nodeOf(spot?.node);
    // An object under the pointer comes before a platform's dot, which it may be hiding.
    if (spot && node && !isPlatform(map!, node)) {
      const side = sideOf(rectOf(node), spot);
      return { to: node.id, side, at: sidePoint(rectOf(node), side) };
    }
    for (const platform of map!.nodes.filter((n) => isPlatform(map!, n))) {
      const dot = sideDots(platform).find(({ screen }) => distance(screen, pointer) <= SNAP);
      if (dot) return { to: platform.id, side: dot.side, at: dot.at };
    }
    const line = branch && lineAt(clientX, clientY);
    if (line && line !== branch.except && (branch.before === undefined || precedes(line, branch.before))) {
      const { units, at } = snapTo(line, pointer)!;
      return { to: `${line}@${units}`, at: { x: at.x, y: at.y } };
    }
    if (!spot) return;
    const at = { x: Math.round(spot.x), y: Math.round(spot.y) };
    return { to: at, at };
  };

  const element = <K extends keyof SVGElementTagNameMap>(tag: K, attributes: Record<string, string | number>) => {
    const made = document.createElementNS(NAMESPACE, tag);
    for (const [name, value] of Object.entries(attributes)) made.setAttribute(name, `${value}`);
    svg.append(made);
    return made;
  };

  const polyline = (points: readonly Point[], attributes: Record<string, string | number>) =>
    element("polyline", { points: points.map(({ x, y }) => `${x},${y}`).join(" "), fill: "none", ...attributes });

  const grip = (made: SVGElement, title: string, cursor: string, press: (down: PointerEvent) => void) => {
    made.style.cssText = `pointer-events:all;cursor:${cursor};touch-action:none`;
    const hint = document.createElementNS(NAMESPACE, "title");
    hint.textContent = title;
    made.append(hint);
    made.addEventListener("pointerdown", (down) => {
      const event = down as PointerEvent;
      if (event.button !== 0) return;
      event.preventDefault();
      event.stopPropagation();
      press(event);
    });
  };

  /** Follows a press until it lifts; `end` hears whether to keep what it did. */
  const track = (down: PointerEvent, move: (event: PointerEvent) => void, end: () => void, click?: () => void) => {
    ending?.();
    const gesture = new AbortController();
    const { signal } = gesture;
    let moved = false;
    const finish = (keep: boolean) => {
      gesture.abort();
      ending = undefined;
      const had = preview;
      preview = undefined;
      if (keep && moved) end();
      else if (keep) click?.();
      if (had) place();
    };
    ending = () => finish(false);
    window.addEventListener(
      "pointermove",
      (event) => {
        if (event.pointerId !== down.pointerId) return;
        moved ||= Math.hypot(event.clientX - down.clientX, event.clientY - down.clientY) > 3;
        if (!moved) return;
        move(event);
        place();
      },
      { signal },
    );
    window.addEventListener("pointerup", (event) => event.pointerId === down.pointerId && finish(true), { signal });
    window.addEventListener("pointercancel", () => finish(false), { signal });
    window.addEventListener("keydown", (event) => event.key === "Escape" && finish(false), { signal });
  };

  const drawFrom = (node: MapNode, side: NodeSide, down: PointerEvent) => {
    const start = sidePoint(rectOf(node), side);
    let target: End | undefined;
    track(
      down,
      ({ clientX, clientY }) => {
        target = endAt(clientX, clientY);
        if (!target) return;
        const over = typeof target.to === "string" ? target.to : undefined;
        preview = { points: squared([start, target.at], axisOf(side), target.side && axisOf(target.side)), over };
      },
      () => {
        // A loose end back on the node it came from is no line at all.
        if (!target || target.to === node.id || distance(start, target.at) < 2) return;
        connect({ from: node.id, fromSide: side, to: target.to, ...(target.side && { toSide: target.side }) });
      },
    );
  };

  type Line = HandledLine;

  const selected = (): Line | undefined => map && handledLine(map, selection);

  const lengthways = (side: NodeSide) => (axisOf(side) === "x" ? "y" : "x");

  /**
   * Where each end of the line can be slid to. An end on a node slides along its side; an end on a line
   * or loose stays where it is, as the text can only name a unit of a line or a point it was given.
   */
  const reachOf = ({ link, corners, fromNode, fromSide, toNode, toSide }: Line): Ends => {
    const along = (node: MapNode, side: NodeSide, end: Point): Reach => {
      const { x, y } = node.position;
      return axisOf(side) === "x"
        ? { x: [end.x, end.x], y: [y, y + node.size.depth] }
        : { x: [x, x + node.size.width], y: [end.y, end.y] };
    };
    const fixed = (end: Point): Reach => ({ x: [end.x, end.x], y: [end.y, end.y] });
    return {
      from: fromNode && fromSide ? along(fromNode, fromSide, corners[0]!) : fixed(corners[0]!),
      to:
        toNode && toSide
          ? along(toNode, toSide, corners.at(-1)!)
          : link.to === undefined
            ? ANYWHERE
            : fixed(corners.at(-1)!),
    };
  };

  /** Writes a line that runs through `corners`, ends and all. */
  const shape = ({ link, fromNode, fromSide, toNode, toSide }: Line, corners: readonly Point[]) => {
    const whole = corners.map(({ x, y }) => ({ x: Math.round(x), y: Math.round(y) }));
    const [first, last] = [whole[0]!, whole.at(-1)!];
    const offset = (node: MapNode, side: NodeSide, end: Point) => {
      const axis = lengthways(side);
      const length = axis === "x" ? node.size.width : node.size.depth;
      return Math.max(0, Math.min(length, end[axis] - node.position[axis]));
    };
    // A straight line still needs a corner written, or it would be routed afresh.
    const via =
      whole.length > 2
        ? whole.slice(1, -1)
        : [{ x: Math.round((first.x + last.x) / 2), y: Math.round((first.y + last.y) / 2) }];
    reshape({
      id: link.id,
      // The sides are written too, or a new corner could make the line pick others.
      ...(fromNode && fromSide && { fromSide, fromAt: offset(fromNode, fromSide, first) }),
      // A loose end gets its point; one on a node or a line keeps what the text says.
      ...(toNode && toSide ? { toSide, toAt: offset(toNode, toSide, last) } : link.to === undefined && { to: last }),
      via,
    });
  };

  const remove = (line: Line, k: number) => {
    picked = undefined;
    const left = removeCorner(line.corners, k);
    // With no corners left there is nothing to keep: back to the automatic route.
    if (left.length > 2) shape(line, left);
    else reshape({ id: line.link.id, via: [] });
  };

  /** One map unit along each axis, as it looks on screen. */
  const unitsAt = (point: Point) => {
    const z = floor(point);
    const from = project(point, z);
    const step = (to: Point) => {
      const at = project(to, z);
      return { x: at.x - from.x, y: at.y - from.y };
    };
    return { x: step({ x: point.x + 1, y: point.y }), y: step({ x: point.x, y: point.y + 1 }) };
  };

  /** Drags a stretch, or the dot that adds corners to it, sideways. */
  const dragStretch = (line: Line, i: number, how: typeof moveStretch, down: PointerEvent) => {
    const [a, b] = [line.corners[i]!, line.corners[i + 1]!];
    const unit = unitsAt(a)[across(a, b)];
    const squaredLength = unit.x ** 2 + unit.y ** 2;
    let next: Point[] | undefined;
    track(
      down,
      ({ clientX, clientY }) => {
        // Looking straight along an axis, it can't be dragged along.
        if (squaredLength < 1) return;
        const by = Math.round(((clientX - down.clientX) * unit.x + (clientY - down.clientY) * unit.y) / squaredLength);
        next = by ? how(line.corners, i, by, reachOf(line)) : undefined;
        preview = { points: next ?? line.corners };
      },
      () => next && shape(line, next),
    );
  };

  /** Drags a corner anywhere on the ground; a click that goes nowhere picks it. */
  const dragCorner = (line: Line, k: number, down: PointerEvent) => {
    const corner = line.corners[k]!;
    const unit = unitsAt(corner);
    const area = unit.x.x * unit.y.y - unit.x.y * unit.y.x;
    let next: Point[] | undefined;
    track(
      down,
      ({ clientX, clientY }) => {
        // Seen edge on, the ground can't be dragged over.
        if (Math.abs(area) < 1) return;
        const [dx, dy] = [clientX - down.clientX, clientY - down.clientY];
        const to = {
          x: corner.x + Math.round((dx * unit.y.y - dy * unit.y.x) / area),
          y: corner.y + Math.round((dy * unit.x.x - dx * unit.x.y) / area),
        };
        next = moveCorner(line.corners, k, to, reachOf(line));
        preview = { points: next };
      },
      () => next && shape(line, next),
      () => {
        if (picked?.index === k && down.timeStamp - picked.at < TWICE) return remove(line, k);
        picked = { index: k, at: down.timeStamp };
        place();
      },
    );
  };

  const dragEnd = (line: Line, which: "from" | "to", down: PointerEvent) => {
    const { link, corners, fromSide, toSide } = line;
    let target: End | undefined;
    track(
      down,
      ({ clientX, clientY }) => {
        // As Branch mode picks a start: a node, or a unit of a line the text has already given.
        const found = endAt(clientX, clientY, { before: link.id });
        // A line starts from a node: only its far end can be left loose.
        target = which === "from" && typeof found?.to !== "string" ? undefined : found;
        if (!target) return;
        const over = typeof target.to === "string" ? target.to : undefined;
        const [start, goal] = which === "from" ? [target.at, corners.at(-1)!] : [corners[0]!, target.at];
        const first = which === "from" ? target.side : fromSide;
        const last = which === "to" ? target.side : toSide;
        preview = {
          points: squared([start, ...(link.via ?? []), goal], first && axisOf(first), last && axisOf(last)),
          over,
        };
      },
      () => {
        if (!target) return;
        const side = target.side && { [`${which}Side`]: target.side };
        reshape({ id: link.id, [which]: target.to, ...side });
      },
    );
  };

  /** The id of the line drawn within a few px of these client px. */
  const lineAt = (clientX: number, clientY: number): string | undefined => {
    const pointer = fromClient(clientX, clientY);
    return map?.links.find((link) =>
      link.path.slice(1).some((to, i) => {
        const from = link.path[i]!;
        const [a, b] = [project(from, from.z), project(to, to.z)];
        const length = (b.x - a.x) ** 2 + (b.y - a.y) ** 2;
        const along = length
          ? Math.max(0, Math.min(1, ((pointer.x - a.x) * (b.x - a.x) + (pointer.y - a.y) * (b.y - a.y)) / length))
          : 0;
        return distance(pointer, { x: a.x + (b.x - a.x) * along, y: a.y + (b.y - a.y) * along }) <= 6;
      }),
    )?.id;
  };

  /** Branch mode: the unit of line `id` nearest the pointer, which a branch would start from. */
  const snapTo = (id: string, pointer: Point) => {
    const link = map?.links.find((one) => one.id === id);
    if (!link) return undefined;
    const units = unitNearest(link.path, (at) => project(at, at.z), pointer);
    return { id, units, at: unitPointsIn(link.path)[units]! };
  };

  /** Branch mode's hover: the snapped unit of the line under the pointer, or a node's side dots, or, with a branch started, where it would end. */
  const hoverBranch = (clientX: number, clientY: number, under: ElementRef | null) => {
    if (started) {
      const target = endAt(clientX, clientY, { except: /^(.+)@\d+$/.exec(started.from)?.[1] });
      preview = target && {
        points: squared(
          [started.at, target.at],
          started.fromSide && axisOf(started.fromSide),
          target.side && axisOf(target.side),
        ),
        over: typeof target.to === "string" ? target.to : undefined,
      };
      place();
      return;
    }
    const id = lineAt(clientX, clientY);
    const next = id ? snapTo(id, fromClient(clientX, clientY)) : undefined;
    const node = !next && under?.kind === "node" ? under.id : undefined;
    if (next?.id === snap?.id && next?.units === snap?.units && node === dotted) return;
    snap = next;
    dotted = node;
    place();
  };

  /** Branch mode's drawing: the units of the hovered line, the unit a press takes, and a branch under way. */
  const placeBranch = () => {
    const line = snap && map?.links.find((link) => link.id === snap!.id);
    if (line) {
      unitPointsIn(line.path).forEach((at, units) => {
        const screen = project(at, at.z);
        const major = units % 5 === 0;
        element("circle", {
          cx: screen.x,
          cy: screen.y,
          r: major ? 2.5 : 1.5,
          fill: "#fff",
          stroke: "#222",
          "stroke-width": 0.5,
        });
        if (major) {
          const label = element("text", {
            x: screen.x + 4,
            y: screen.y - 4,
            fill: "#fff",
            stroke: "#222",
            "stroke-width": 0.4,
            "font-size": 10,
          });
          label.textContent = `${units}`;
        }
      });
    }
    const hovered = snap;
    if (hovered) {
      const screen = project(hovered.at, hovered.at.z);
      grip(
        element("circle", { cx: screen.x, cy: screen.y, r: 6, ...DOT, fill: "#29adff" }),
        "Click to start a branch here",
        "crosshair",
        () => startBranch(`${hovered.id}@${hovered.units}`, hovered.at),
      );
    }
    const node = nodeOf(dotted);
    if (node && !started) {
      for (const { side, z, at, screen } of sideDots(node)) {
        const made = element("circle", { cx: screen.x, cy: screen.y, r: 5, ...DOT, fill: "#29adff" });
        grip(made, "Click to start a branch from this side", "crosshair", () =>
          startBranch(node.id, { ...at, z }, side),
        );
      }
    }
    if (started) {
      const screen = project(started.at, started.at.z);
      element("circle", { cx: screen.x, cy: screen.y, r: 5, ...DOT, fill: "#29adff" });
    }
    if (preview) {
      polyline(
        preview.points.map((point) => project(point)),
        { stroke: "#fff", "stroke-width": 2, "stroke-dasharray": "6 4" },
      );
    }
  };

  /** Branch mode: forgets the connection under way, and any preview of it. */
  const dropBranch = () => {
    started = undefined;
    preview = undefined;
  };

  /** Branch mode: a connection under way, from a node's side or a line's unit; the next press ends it. */
  const startBranch = (from: string, at: Position, fromSide?: NodeSide) => {
    started = { from, at, ...(fromSide && { fromSide }) };
    preview = undefined;
    place();
  };

  /** Call after every draw: the camera or the Map may have moved. */
  const place = () => {
    svg.replaceChildren();
    if (!map) return;
    if (branching) return placeBranch();

    const line = selected();
    if (line) {
      const points = line.corners.map((corner) => project(corner));
      for (let i = 0; i + 1 < points.length; i++) {
        const [a, b] = [points[i]!, points[i + 1]!];
        const stretch = element("line", {
          x1: a.x,
          y1: a.y,
          x2: b.x,
          y2: b.y,
          stroke: "transparent",
          "stroke-width": 12,
        });
        grip(stretch, "Drag to move this stretch", "move", (down) => dragStretch(line, i, moveStretch, down));
      }
      // Off centre, so that the middle of a stretch is free to drag it by.
      for (let i = 0; i + 1 < points.length; i++) {
        const [a, b] = [points[i]!, points[i + 1]!];
        if (distance(a, b) < 48) continue;
        const adder = element("circle", {
          cx: a.x + (b.x - a.x) / 4,
          cy: a.y + (b.y - a.y) / 4,
          r: 4,
          ...DOT,
          "stroke-width": 1.5,
        });
        grip(adder, "Drag to add corners", "copy", (down) => dragStretch(line, i, bump, down));
      }
      points.slice(1, -1).forEach((at, index) => {
        const k = index + 1;
        const chosen = picked?.index === k;
        element("rect", {
          x: at.x - 5,
          y: at.y - 5,
          width: 10,
          height: 10,
          ...DOT,
          ...(chosen && { fill: "#29adff" }),
        });
        const hit = element("circle", { cx: at.x, cy: at.y, r: 10, fill: "transparent" });
        grip(hit, "Drag to move this corner; double-click to remove it", "move", (down) => dragCorner(line, k, down));
      });
      for (const [which, at] of [
        ["from", points[0]!],
        ["to", points.at(-1)!],
      ] as const) {
        const end = element("circle", { cx: at.x, cy: at.y, r: 7, ...DOT, fill: "#fff", stroke: "#222" });
        grip(end, "Drag to move this end", "grab", (down) => dragEnd(line, which, down));
      }
      if (picked && picked.index < points.length - 1 && !preview) {
        const { x, y } = points[picked.index]!;
        const k = picked.index;
        const button = element("circle", {
          cx: x + 18,
          cy: y - 18,
          r: 9,
          fill: "#ff004d",
          stroke: "#fff",
          "stroke-width": 1.5,
        });
        grip(button, "Remove this corner", "pointer", () => remove(line, k));
        element("path", { d: `M${x + 15} ${y - 21}l6 6m0 -6l-6 6`, stroke: "#fff", "stroke-width": 2 });
      }
    }

    const over = preview?.over;
    const node = nodeOf(over ?? dotted ?? (selection?.kind === "node" ? selection.id : undefined));
    if (node && !(line && !preview)) {
      for (const { side, screen } of sideDots(node)) {
        const made = element("circle", { cx: screen.x, cy: screen.y, r: 5, ...DOT, fill: "#29adff" });
        grip(made, "Drag to draw a line", "crosshair", (down) => drawFrom(node, side, down));
      }
    }
    if (preview) {
      polyline(
        preview.points.map((point) => project(point)),
        { stroke: "#fff", "stroke-width": 2, "stroke-dasharray": "6 4" },
      );
    }
  };

  window.addEventListener(
    "keydown",
    (event) => {
      if (!picked || (event.key !== "Delete" && event.key !== "Backspace")) return;
      if ((event.target as Element).closest?.("input, select, textarea, [contenteditable]")) return;
      const line = selected();
      if (!line) return;
      // The corner goes, not the whole line.
      event.preventDefault();
      event.stopImmediatePropagation();
      remove(line, picked.index);
    },
    { capture: true, signal: life.signal },
  );

  // Branch mode: a press after a start ends the connection on what it lands on, a node, a line's unit or a loose end.
  window.addEventListener(
    "pointerdown",
    (event) => {
      if (!branching || !started || svg.contains(event.target as Node)) return;
      const { from, fromSide } = started;
      const target = endAt(event.clientX, event.clientY, { except: /^(.+)@\d+$/.exec(from)?.[1] });
      dropBranch();
      // A connection back on the node it leaves from is no line at all.
      if (target && target.to !== from)
        connect({
          from,
          ...(fromSide && { fromSide }),
          to: target.to,
          ...(target.side && { toSide: target.side }),
        });
      place();
    },
    { capture: true, signal: life.signal },
  );
  window.addEventListener(
    "keydown",
    (event) => {
      if (event.key !== "Escape" || !started) return;
      dropBranch();
      place();
    },
    { signal: life.signal },
  );

  return {
    element: svg,
    place,
    show(next: MarinerMap | undefined, chosen: ElementRef | null) {
      map = next;
      selection = chosen;
      preview = undefined;
      picked = undefined;
      if (!nodeOf(dotted)) dotted = undefined;
      place();
    },
    /** The pointer is on the diagram at these client px, over `under`. */
    hover(clientX: number, clientY: number, under: ElementRef | null) {
      if (ending || !map) return;
      if (branching) return hoverBranch(clientX, clientY, under);
      let next = dotted;
      if (under?.kind === "node") next = under.id;
      else {
        const node = nodeOf(dotted);
        const pointer = fromClient(clientX, clientY);
        if (under || (node && !sideDots(node).some(({ screen }) => distance(screen, pointer) <= LEASH)))
          next = undefined;
      }
      if (next === dotted) return;
      dotted = next;
      place();
    },
    /** Branch mode on or off: a line's units or a node's sides show while hovered, and a press on one starts a connection. */
    setBranching(on: boolean) {
      branching = on;
      snap = undefined;
      dotted = undefined;
      started = undefined;
      preview = undefined;
      place();
    },
    lineAt,
    dispose() {
      ending?.();
      life.abort();
      svg.remove();
    },
  };
};
