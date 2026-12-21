/**
 * What a link looks like once its operator and its own properties are both counted:
 * the properties win where they are written, and the operator's `arrows` and `style`
 * say the rest. Renderers read a link through this, so none of them repeats the rule.
 */
import {
  type ArrowSize,
  DEFAULT_ARROW_SIZE,
  DEFAULT_THICKNESS,
  type LineStyle,
  THICKNESS_WORDS,
  type Thickness,
} from "./renderer.ts";
import type { MapLink } from "./map.ts";

export interface LinkLook {
  /** Whether the end at the start of the line carries an arrowhead. */
  readonly start: boolean;
  /** Whether the end at the far end of the line carries an arrowhead. */
  readonly end: boolean;
  /** Arrowhead size, in units. */
  readonly arrowSize: ArrowSize;
  readonly line: LineStyle;
  /** Line width, in units. */
  readonly thickness: Thickness;
}

export const linkLook = (link: MapLink): LinkLook => {
  const heads = link.arrowheads ?? (link.arrows === "both" ? "both" : link.arrows === "forward" ? "end" : "none");
  return {
    start: heads === "start" || heads === "both",
    end: heads === "end" || heads === "both",
    arrowSize: link.arrowSize ?? DEFAULT_ARROW_SIZE,
    line: link.line ?? (link.style === "dashed" ? "dashed" : "solid"),
    thickness: link.thickness ?? (link.style === "thick" ? THICKNESS_WORDS.thick : DEFAULT_THICKNESS),
  };
};

/**
 * A width that is `normal` on a default line, scaled to the line's own thickness: a
 * renderer writes its normal width once and gets the rest from `thickness`.
 */
export const atThickness = (normal: number, thickness: number): number => (normal * thickness) / DEFAULT_THICKNESS;
