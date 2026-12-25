/**
 * Camera controls: turns mouse, trackpad and touch gestures into new `Camera`
 * values. Orbit, roll and zoom all act about the selected element, or with
 * nothing selected, what is under the pointer.
 *
 * A press on something that can be grabbed drags it instead of panning.
 * Mouse: drag pans (as does Cmd + middle drag), right or middle drag (or Cmd + drag) orbits (sideways spins,
 * up and down tips), Ctrl + drag up or down rolls, Shift + drag draws a box that selects the nodes in it,
 * wheel zooms.
 * Trackpad: two-finger scroll pans, pinch zooms, twist spins (Safari only).
 * Touch: one finger pans; two fingers pan, pinch-zoom and twist to spin.
 */
import { type Camera, DEFAULT_YAW, TILT, UNIT_PX } from "@mariner/core";

const DEFAULT_PITCH = (TILT * 180) / Math.PI;
/** Lower than this and the ground, with its flat cables, is seen edge on. */
const MIN_PITCH = 10;
const MAX_PITCH = 90;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 64;
/** Zoom factor for one mouse wheel step. */
const WHEEL_STEP = 1.2;
const SPIN_DEGREES_PER_PX = 0.5;
/** Movement below this is still a click. */
const DRAG_THRESHOLD_PX = 4;
/** Wheel events closer together than this belong to one gesture. */
const WHEEL_GESTURE_MS = 200;

/** A point or direction in scene axes: x is Map x, y is up, z is Map y. */
export interface Vec {
  readonly x: number;
  readonly y: number;
  readonly z: number;
}

const dot = (a: Vec, b: Vec) => a.x * b.x + a.y * b.y + a.z * b.z;
const mix = (a: Vec, b: Vec, s: number, t: number): Vec => ({
  x: a.x * s + b.x * t,
  y: a.y * s + b.y * t,
  z: a.z * s + b.z * t,
});
const radians = (degrees: number) => (degrees * Math.PI) / 180;

/** The camera's screen axes, and the direction from its target to it. */
export const basis = ({ yaw, pitch = DEFAULT_PITCH, roll = 0 }: Camera) => {
  const [y, p, r] = [DEFAULT_YAW + radians(yaw), radians(pitch), radians(roll)];
  const back = { x: Math.cos(p) * Math.sin(y), y: Math.sin(p), z: Math.cos(p) * Math.cos(y) };
  const level = { x: Math.cos(y), y: 0, z: -Math.sin(y) };
  const rise = { x: -Math.sin(p) * Math.sin(y), y: Math.cos(p), z: -Math.sin(p) * Math.cos(y) };
  return {
    back,
    right: mix(level, rise, Math.cos(r), Math.sin(r)),
    up: mix(level, rise, -Math.sin(r), Math.cos(r)),
  };
};

/** Where `point` (from the diagram's centre) shows, in units right of and above the canvas centre. */
export const onScreen = (camera: Camera, point: Vec) => {
  const { right, up } = basis(camera);
  const from = { x: point.x - camera.panX, y: point.y, z: point.z - camera.panY };
  return { x: dot(from, right), y: dot(from, up) };
};

/** The two ground coordinates for which `right` and `up` come to `a` and `b`. */
const solve = ({ right, up }: { right: Vec; up: Vec }, a: number, b: number) => {
  const across = right.x * up.z - right.z * up.x;
  return { x: (a * up.z - right.z * b) / across, z: (right.x * b - a * up.x) / across };
};

/** The camera panned so that `point` shows at (x, y) units from the canvas centre. */
const holding = (camera: Camera, point: Vec, { x, y }: { x: number; y: number }): Camera => {
  const axes = basis(camera);
  const target = solve(axes, dot(point, axes.right) - x, dot(point, axes.up) - y);
  return { ...camera, panX: target.x, panY: target.z };
};

/** Moves the view so that what was at its centre follows a drag of (dx, dy) screen px. */
export const panBy = (camera: Camera, dx: number, dy: number): Camera => {
  const scale = UNIT_PX * camera.zoom;
  return holding(camera, { x: camera.panX, y: 0, z: camera.panY }, { x: dx / scale, y: -dy / scale });
};

/** The ground, from the diagram's centre, at (x, y) screen px from the canvas centre. */
export const groundAt = (camera: Camera, x: number, y: number): Vec => {
  const axes = basis(camera);
  const scale = UNIT_PX * camera.zoom;
  const at = solve(
    axes,
    x / scale + camera.panX * axes.right.x + camera.panY * axes.right.z,
    -y / scale + camera.panX * axes.up.x + camera.panY * axes.up.z,
  );
  return { x: at.x, y: 0, z: at.z };
};

/** Scales the zoom, keeping what is at (x, y) px from the canvas centre still. */
export const zoomAt = (camera: Camera, factor: number, x: number, y: number): Camera => {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, camera.zoom * factor));
  const applied = zoom / camera.zoom;
  return panBy({ ...camera, zoom }, x * (1 - applied), y * (1 - applied));
};

/** Wraps to [-180, 180). */
const wrap = (degrees: number) => ((((degrees + 180) % 360) + 360) % 360) - 180;

export interface Turn {
  /** Positive turns the diagram clockwise on screen. */
  readonly yaw?: number;
  /** Positive looks from higher up. */
  readonly pitch?: number;
  readonly roll?: number;
}

/** Turns the view, keeping `pivot` (from the diagram's centre) where it shows. */
export const orbit = (camera: Camera, { yaw = 0, pitch = 0, roll = 0 }: Turn, pivot: Vec): Camera => {
  const { pitch: from = DEFAULT_PITCH, roll: rolled = 0, ...rest } = camera;
  const tipped = Math.min(MAX_PITCH, Math.max(MIN_PITCH, from + pitch));
  const leaning = wrap(rolled + roll);
  const next: Camera = {
    ...rest,
    yaw: wrap(camera.yaw + yaw),
    // Left out when they are the default, so that an untipped view reads as before.
    ...(Math.abs(tipped - DEFAULT_PITCH) > 0.05 && { pitch: tipped }),
    ...(Math.abs(leaning) > 0.05 && { roll: leaning }),
  };
  return holding(next, pivot, onScreen(camera, pivot));
};

/** Spins keeping the ground at (x, y) px from the canvas centre still. */
export const spinAt = (camera: Camera, degrees: number, x: number, y: number): Camera =>
  orbit(camera, { yaw: degrees }, groundAt(camera, x, y));

interface Point {
  readonly x: number;
  readonly y: number;
}

/** Safari's trackpad pinch and twist event, absent from the DOM typings. */
type GestureEvent = MouseEvent & { readonly scale: number; readonly rotation: number };

/** How far a drag of (dx, dy) screen px goes over the ground, in units. */
export const groundDrag = (camera: Camera, dx: number, dy: number): { x: number; y: number } => {
  const panned = panBy(camera, dx, dy);
  return { x: camera.panX - panned.panX, y: camera.panY - panned.panY };
};

/** Something being dragged: (dx, dy) is from where it was pressed, in screen px. */
export interface Grab {
  move(dx: number, dy: number): void;
  drop(): void;
  cancel(): void;
}

export interface ControlsOptions {
  readonly canvas: HTMLCanvasElement;
  getCamera(): Camera;
  /** The user moved the camera. */
  onChange(camera: Camera): void;
  /** Where "Reset view" goes. */
  getHome(): Camera;
  /** What is under a plain press at these client px, if it can be dragged. */
  grab?(x: number, y: number): Grab | undefined;
  /** What is under these client px, from the diagram's centre; the ground if absent. */
  pivot?(x: number, y: number): Vec | undefined;
  /** The selected element's middle, from the diagram's centre: it takes the pointer's place. */
  focus?(): Vec | undefined;
  /** A Shift + drag box, as the two opposite corners in client px. */
  lasso(from: Point, to: Point): void;
}

export const createControls = ({
  canvas,
  getCamera,
  getHome,
  onChange,
  grab,
  pivot,
  focus,
  lasso,
}: ControlsOptions) => {
  const pointers = new Map<number, Point>();
  /** What a drag does, decided when it starts. */
  let mode: "pan" | "orbit" | "roll" | "lasso" = "pan";
  /** The box a lasso drag shows, while it is drawn. */
  let box: HTMLElement | undefined;
  const drawBox = (from: Point, to: Point) => {
    if (!box) {
      box = canvas.ownerDocument.createElement("div");
      box.dataset.mariner = "lasso";
      box.style.cssText =
        "position:fixed;pointer-events:none;border:1px dashed #6b8cff;background:rgba(107,140,255,0.12)";
      canvas.ownerDocument.body.append(box);
    }
    Object.assign(box.style, {
      left: `${Math.min(from.x, to.x)}px`,
      top: `${Math.min(from.y, to.y)}px`,
      width: `${Math.abs(to.x - from.x)}px`,
      height: `${Math.abs(to.y - from.y)}px`,
    });
  };
  const hideBox = () => box?.remove();
  let about: Vec = { x: 0, y: 0, z: 0 };
  let dragged = false;
  let grabbed: Grab | undefined;
  const letGo = () => {
    grabbed?.cancel();
    grabbed = undefined;
  };
  let origin: Point = { x: 0, y: 0 };

  const fromCentre = (clientX: number, clientY: number): Point => {
    const bounds = canvas.getBoundingClientRect();
    return { x: clientX - bounds.left - bounds.width / 2, y: clientY - bounds.top - bounds.height / 2 };
  };

  /** Where zoom and twist hold still, in px from the canvas centre: the selection, else `pointer`. */
  const anchor = (pointer: Point): Point => {
    const selected = focus?.();
    if (!selected) return pointer;
    const camera = getCamera();
    const { x, y } = onScreen(camera, selected);
    const scale = UNIT_PX * camera.zoom;
    return { x: x * scale, y: -y * scale };
  };

  /** Midpoint, spread and angle of the first two touches. */
  const pinch = () => {
    const [a, b] = [...pointers.values()] as [Point, Point];
    return {
      x: (a.x + b.x) / 2,
      y: (a.y + b.y) / 2,
      spread: Math.hypot(b.x - a.x, b.y - a.y),
      angle: (Math.atan2(b.y - a.y, b.x - a.x) * 180) / Math.PI,
    };
  };

  canvas.style.touchAction = "none";
  canvas.addEventListener("contextmenu", (event) => event.preventDefault());
  canvas.addEventListener("mousedown", (event) => event.button === 1 && event.preventDefault());

  canvas.addEventListener("pointerdown", (event) => {
    const point = { x: event.clientX, y: event.clientY };
    // A first finger or a mouse press means nothing else is down: a release was never heard.
    if (event.isPrimary && pointers.size) {
      letGo();
      pointers.clear();
    }
    host.addEventListener("pointerup", up);
    host.addEventListener("pointercancel", cancel);
    if (pointers.size === 0) {
      origin = point;
      dragged = false;
      mode = event.ctrlKey
        ? "roll"
        : event.button === 1
          ? event.metaKey
            ? "pan"
            : "orbit"
          : event.button === 2 || event.metaKey
            ? "orbit"
            : event.shiftKey
              ? "lasso"
              : "pan";
      const { x, y } = fromCentre(point.x, point.y);
      about = (mode !== "pan" && (focus?.() ?? pivot?.(point.x, point.y))) || groundAt(getCamera(), x, y);
      grabbed = mode === "pan" && event.button === 0 ? grab?.(point.x, point.y) : undefined;
    } else {
      dragged = true;
      letGo();
    }
    pointers.set(event.pointerId, point);
    canvas.setPointerCapture(event.pointerId);
  });

  canvas.addEventListener("pointermove", (event) => {
    const last = pointers.get(event.pointerId);
    if (!last) return;
    const point = { x: event.clientX, y: event.clientY };
    if (!dragged && Math.hypot(point.x - origin.x, point.y - origin.y) < DRAG_THRESHOLD_PX) return;
    // The first move past the threshold covers the whole distance from the press.
    const from = dragged ? last : origin;
    dragged = true;

    if (grabbed) {
      pointers.set(event.pointerId, point);
      grabbed.move(point.x - origin.x, point.y - origin.y);
      return;
    }
    if (mode === "lasso") {
      pointers.set(event.pointerId, point);
      drawBox(origin, point);
      return;
    }
    if (pointers.size === 1) {
      pointers.set(event.pointerId, point);
      const [dx, dy] = [point.x - from.x, point.y - from.y];
      if (mode === "pan") onChange(panBy(getCamera(), dx, dy));
      else {
        const turn =
          mode === "roll"
            ? { roll: dy * SPIN_DEGREES_PER_PX }
            : { yaw: -dx * SPIN_DEGREES_PER_PX, pitch: dy * SPIN_DEGREES_PER_PX };
        onChange(orbit(getCamera(), turn, about));
      }
      return;
    }
    const before = pinch();
    pointers.set(event.pointerId, point);
    const after = pinch();
    const centre = anchor(fromCentre(after.x, after.y));
    let camera = panBy(getCamera(), after.x - before.x, after.y - before.y);
    if (before.spread > 0) camera = zoomAt(camera, after.spread / before.spread, centre.x, centre.y);
    // The shortest way round, as the angle jumps at ±180°.
    const twist = ((((after.angle - before.angle + 180) % 360) + 360) % 360) - 180;
    onChange(spinAt(camera, twist, centre.x, centre.y));
  });

  // Chrome can drop the capture just before `pointerup`, so the release is heard on the window, and
  // losing the capture is not the end of a gesture.
  const host = canvas.ownerDocument.defaultView!;
  const unlisten = () => {
    if (pointers.size) return;
    host.removeEventListener("pointerup", up);
    host.removeEventListener("pointercancel", cancel);
  };
  const cancel = (event: PointerEvent) => {
    if (!pointers.delete(event.pointerId)) return;
    hideBox();
    letGo();
    unlisten();
  };
  const up = (event: PointerEvent) => {
    if (!pointers.has(event.pointerId)) return;
    // Where it was released, which the last `pointermove` may be short of.
    if (dragged) {
      grabbed?.move(event.clientX - origin.x, event.clientY - origin.y);
      grabbed?.drop();
    } else grabbed?.cancel();
    grabbed = undefined;
    if (mode === "lasso" && dragged && pointers.size === 1) lasso(origin, { x: event.clientX, y: event.clientY });
    if (mode === "lasso") hideBox();
    pointers.delete(event.pointerId);
    unlisten();
  };

  // A mouse wheel and a trackpad both send `wheel`; only the step size tells
  // them apart. Decided once per gesture so a fast scroll can't flip mid-way.
  let wheelIsMouse = false;
  let lastWheel = -Infinity;
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const { x, y } = anchor(fromCentre(event.clientX, event.clientY));
      // Trackpad pinch arrives as Ctrl + wheel.
      if (event.ctrlKey || event.metaKey) {
        const delta = Math.max(-25, Math.min(25, event.deltaY));
        onChange(zoomAt(getCamera(), Math.exp(-delta / 100), x, y));
        return;
      }
      if (event.timeStamp - lastWheel > WHEEL_GESTURE_MS) {
        const legacy = (event as { wheelDeltaY?: number }).wheelDeltaY ?? 0;
        wheelIsMouse = event.deltaMode !== 0 || (event.deltaX === 0 && legacy !== 0 && legacy % 120 === 0);
      }
      lastWheel = event.timeStamp;
      onChange(
        wheelIsMouse
          ? zoomAt(getCamera(), WHEEL_STEP ** -Math.sign(event.deltaY), x, y)
          : panBy(getCamera(), -event.deltaX, -event.deltaY),
      );
    },
    { passive: false },
  );

  let gesture = { scale: 1, rotation: 0 };
  for (const type of ["gesturestart", "gesturechange"]) {
    canvas.addEventListener(type, (raw) => {
      raw.preventDefault();
      const event = raw as GestureEvent;
      // iOS sends these alongside pointer events, which already handle touch.
      if (type === "gesturechange" && pointers.size === 0) {
        const { x, y } = anchor(fromCentre(event.clientX, event.clientY));
        const zoomed = zoomAt(getCamera(), event.scale / gesture.scale, x, y);
        onChange(spinAt(zoomed, event.rotation - gesture.rotation, x, y));
      }
      gesture = { scale: event.scale, rotation: event.rotation };
    });
  }

  const resetButton = canvas.ownerDocument.createElement("button");
  resetButton.type = "button";
  resetButton.textContent = "Reset view";
  resetButton.dataset.mariner = "reset";
  resetButton.style.cssText = "position:absolute;top:8px;right:8px;font:12px monospace;cursor:pointer";
  resetButton.addEventListener("click", () => onChange(getHome()));

  return {
    resetButton,
    /** True if the last press moved the camera, so it isn't a click. */
    wasDrag: () => dragged,
    isDragging: () => dragged && pointers.size > 0,
  };
};
