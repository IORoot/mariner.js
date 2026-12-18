/**
 * Camera controls: turns mouse, trackpad and touch gestures into new `Camera`
 * values. The tilt is not part of `Camera`, so no gesture can change it.
 *
 * A press on something that can be grabbed drags it instead of panning.
 * Mouse: drag pans, right-drag (or Shift/Ctrl + drag) spins, wheel zooms.
 * Trackpad: two-finger scroll pans, pinch zooms, twist spins (Safari only).
 * Touch: one finger pans; two fingers pan, pinch-zoom and twist to spin.
 */
import { type Camera, DEFAULT_CAMERA } from "@infrastructuremap/core";

/** Screen px per unit at zoom 1. */
export const UNIT_PX = 8;
/** Elevation of the true isometric view (about 35.26°). */
export const TILT = Math.atan(Math.SQRT1_2);
export const DEFAULT_YAW = Math.PI / 4;

const MIN_ZOOM = 0.1;
const MAX_ZOOM = 16;
/** Zoom factor for one mouse wheel step. */
const WHEEL_STEP = 1.2;
const SPIN_DEGREES_PER_PX = 0.5;
/** Movement below this is still a click. */
const DRAG_THRESHOLD_PX = 4;
/** Wheel events closer together than this belong to one gesture. */
const WHEEL_GESTURE_MS = 200;

/** Moves the view so that the ground follows a drag of (dx, dy) screen px. */
export const panBy = (camera: Camera, dx: number, dy: number): Camera => {
  const yaw = DEFAULT_YAW + (camera.yaw * Math.PI) / 180;
  const across = dx / (UNIT_PX * camera.zoom);
  // The tilt foreshortens the ground vertically on screen.
  const along = dy / (UNIT_PX * camera.zoom * Math.sin(TILT));
  return {
    ...camera,
    panX: camera.panX - Math.cos(yaw) * across - Math.sin(yaw) * along,
    panY: camera.panY + Math.sin(yaw) * across - Math.cos(yaw) * along,
  };
};

/** Scales the zoom, keeping the ground at (x, y) px from the canvas centre still. */
export const zoomAt = (camera: Camera, factor: number, x: number, y: number): Camera => {
  const zoom = Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, camera.zoom * factor));
  const applied = zoom / camera.zoom;
  return panBy({ ...camera, zoom }, x * (1 - applied), y * (1 - applied));
};

/** Positive degrees turn the diagram clockwise on screen. Wraps to [-180, 180). */
const spinBy = (camera: Camera, degrees: number): Camera => ({
  ...camera,
  yaw: ((((camera.yaw + degrees + 180) % 360) + 360) % 360) - 180,
});

/** Spins keeping the ground at (x, y) px from the canvas centre still. */
export const spinAt = (camera: Camera, degrees: number, x: number, y: number): Camera =>
  panBy(spinBy(panBy(camera, -x, -y), degrees), x, y);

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
  /** What is under a plain press at these client px, if it can be dragged. */
  grab?(x: number, y: number): Grab | undefined;
}

export const createControls = ({ canvas, getCamera, onChange, grab }: ControlsOptions) => {
  const pointers = new Map<number, Point>();
  let spinning = false;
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

  canvas.addEventListener("pointerdown", (event) => {
    const point = { x: event.clientX, y: event.clientY };
    if (pointers.size === 0) {
      origin = point;
      dragged = false;
      spinning = event.button === 2 || event.shiftKey || event.ctrlKey;
      grabbed = !spinning && event.button === 0 ? grab?.(point.x, point.y) : undefined;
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
    if (pointers.size === 1) {
      pointers.set(event.pointerId, point);
      const dx = point.x - from.x;
      onChange(spinning ? spinBy(getCamera(), -dx * SPIN_DEGREES_PER_PX) : panBy(getCamera(), dx, point.y - from.y));
      return;
    }
    const before = pinch();
    pointers.set(event.pointerId, point);
    const after = pinch();
    const centre = fromCentre(after.x, after.y);
    let camera = panBy(getCamera(), after.x - before.x, after.y - before.y);
    if (before.spread > 0) camera = zoomAt(camera, after.spread / before.spread, centre.x, centre.y);
    // The shortest way round, as the angle jumps at ±180°.
    const twist = ((((after.angle - before.angle + 180) % 360) + 360) % 360) - 180;
    onChange(spinAt(camera, twist, centre.x, centre.y));
  });

  const release = (event: PointerEvent) => {
    // Lost capture follows `pointerup`, by when there is nothing left to let go.
    if (pointers.delete(event.pointerId)) letGo();
  };
  canvas.addEventListener("pointerup", (event) => {
    if (dragged) grabbed?.drop();
    else grabbed?.cancel();
    grabbed = undefined;
    pointers.delete(event.pointerId);
  });
  canvas.addEventListener("pointercancel", release);
  canvas.addEventListener("lostpointercapture", release);

  // A mouse wheel and a trackpad both send `wheel`; only the step size tells
  // them apart. Decided once per gesture so a fast scroll can't flip mid-way.
  let wheelIsMouse = false;
  let lastWheel = -Infinity;
  canvas.addEventListener(
    "wheel",
    (event) => {
      event.preventDefault();
      const { x, y } = fromCentre(event.clientX, event.clientY);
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
        const { x, y } = fromCentre(event.clientX, event.clientY);
        const zoomed = zoomAt(getCamera(), event.scale / gesture.scale, x, y);
        onChange(spinAt(zoomed, event.rotation - gesture.rotation, x, y));
      }
      gesture = { scale: event.scale, rotation: event.rotation };
    });
  }

  const resetButton = canvas.ownerDocument.createElement("button");
  resetButton.type = "button";
  resetButton.textContent = "Reset view";
  resetButton.style.cssText = "position:absolute;top:8px;right:8px;font:12px monospace;cursor:pointer";
  resetButton.addEventListener("click", () => onChange(DEFAULT_CAMERA));

  return {
    resetButton,
    /** True if the last press moved the camera, so it isn't a click. */
    wasDrag: () => dragged,
    isDragging: () => dragged && pointers.size > 0,
  };
};
