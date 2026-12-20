/** The Iso and Top buttons: two ways to look at the diagram. */
import type { Camera } from "mariner-js";

/** Panning and zoom stay; the angle is set, with Map x across the screen from the top. */
export const viewedAs = (from: "iso" | "top", { panX, panY, zoom }: Camera): Camera =>
  from === "top" ? { panX, panY, zoom, yaw: -45, pitch: 90 } : { panX, panY, zoom, yaw: 0 };

/** Marks the button matching the camera; neither, once it is tipped or rolled some other way. */
export const showCamera = ({ pitch, roll }: Camera) => {
  const on = { iso: pitch === undefined && !roll, top: pitch === 90 && !roll };
  for (const [from, active] of Object.entries(on)) {
    const button = document.getElementById(`view-${from}`)!;
    button.classList.toggle("btn-active", active);
    button.setAttribute("aria-pressed", `${active}`);
  }
};
