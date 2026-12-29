/** How a label is set, and where clicking it leads: what the text may say of either. */
import { readTemplate, writeTemplate } from "./live-template.ts";

export interface LabelLook {
  /** CSS px. */
  readonly size?: number;
  /** A palette name, CSS colour name or hex value, of the text and of the box behind it. */
  readonly color?: string;
  readonly background?: string;
  /** `pixel`, `sans`, `serif`, `mono` or the name of a font on the reader's machine. */
  readonly font?: string;
  /** CSS px between the text and the edge of its box: one to four numbers, in CSS's order (top, right, bottom, left). */
  readonly padding?: readonly number[];
  /** Where the label sits against what it names; absent is wherever the renderer puts it. */
  readonly position?: LabelPosition;
  /** `callout`: a rounded box with a dotted line up to what it names. Absent is `standard`. */
  readonly style?: LabelStyleKind;
  /** CSS px of a callout's line: how far above what it names the box sits. */
  readonly lineLength?: number;
  /** CSS px to shift it from there, right and down being positive. */
  readonly offset?: readonly [x: number, y: number];
  /** A Live data template: how the Metrics under the label are laid out; absent is one after another. */
  readonly template?: string;
  /** An address the label links to. */
  readonly href?: string;
  /** The name of another diagram: clicking the label fires `open` with it. Wins over `href`. */
  readonly opens?: string;
}

export const POSITIONS = ["top", "bottom", "left", "right", "center"] as const;
export type LabelPosition = (typeof POSITIONS)[number];

export const LABEL_STYLES = ["on-shape", "standard", "callout"] as const;
export type LabelStyleKind = (typeof LABEL_STYLES)[number];

export type LookKey = keyof LabelLook;

/** The attribute that writes each. */
export const LOOK_ATTRIBUTES: Readonly<Record<LookKey, string>> = {
  size: "text-size",
  color: "text-color",
  background: "text-bg",
  font: "text-font",
  padding: "text-padding",
  position: "text-position",
  style: "text-style",
  lineLength: "text-line-length",
  offset: "text-offset",
  template: "live-template",
  href: "href",
  opens: "opens",
};

export const FONTS = ["pixel", "sans", "serif", "mono"] as const;

/** Only addresses that can't run anything: http, https, mail, or one relative to the page. */
export const isSafeAddress = (address: string): boolean =>
  // A browser skips control characters and spaces, which would hide a scheme from the test after this.
  !/[\p{Cc} ]/u.test(address.trim()) &&
  (/^(https?:\/\/|mailto:)/i.test(address) || !/^[a-z][a-z\d+.-]*:/i.test(address.trim()));

/** A name, or a hex value with or without opacity. */
export const COLOUR = /^([\w-]+|#([\da-f]{3,4}|[\da-f]{6}|[\da-f]{8}))$/i;

/** Numbers parted by commas or spaces, each with or without `px`. */
const lengths = (value: string): number[] =>
  value
    .trim()
    .split(/\s*,\s*|\s+/)
    .map((part) => Number(part.replace(/px$/i, "") || NaN));

const isPadding = (value: string) => {
  const sides = lengths(value);
  return sides.length <= 4 && sides.every((side) => Number.isInteger(side) && side >= 0 && side <= 40);
};

/** A font's name as the Source can write it: a letter first, then letters, digits, spaces, underscores and hyphens. */
export const isFontName = (value: string): boolean => /^[A-Za-z][\w -]*$/.test(value);

const RULES: Readonly<Record<LookKey, readonly [valid: (value: string) => boolean, expected: string]>> = {
  size: [(value) => /^(\d+|\d*\.\d+)$/.test(value) && Number(value) > 0, "a number above 0"],
  color: [(value) => COLOUR.test(value), "a colour name or hex value"],
  background: [(value) => COLOUR.test(value), "a colour name or hex value"],
  font: [isFontName, `${FONTS.join(", ")} or a font's name`],
  padding: [isPadding, "one to four whole numbers from 0 to 40, such as 4 or 4,8 or 8,3,6,1"],
  position: [(value) => (POSITIONS as readonly string[]).includes(value), POSITIONS.join(", ")],
  style: [(value) => (LABEL_STYLES as readonly string[]).includes(value), LABEL_STYLES.join(", ")],
  lineLength: [(value) => /^\d+$/.test(value) && Number(value) <= 400, "a whole number from 0 to 400"],
  offset: [
    (value) => lengths(value).length === 2 && lengths(value).every(Number.isFinite),
    "two numbers, x,y, such as 0,-12",
  ],
  template: [(value) => /^"[^"\r\n]*"$/.test(value), "HTML in double quotes"],
  // Nothing that would end the value early or swallow what follows it.
  href: [
    (value) => isSafeAddress(value) && !/[\]"\s]|%%|,[A-Za-z_]/.test(value),
    "an http, https, mailto or relative address",
  ],
  opens: [
    (value) => /^("[^"\r\n]*[^"\s][^"\r\n]*"|[\w][\w -]*)$/.test(value),
    'a diagram\'s name, such as "Shop code"',
  ],
};

/** What is wrong with `value` as this attribute, or nothing. */
export const lookProblem = (key: LookKey, value: string): string | undefined => {
  const [valid, expected] = RULES[key];
  return valid(value) ? undefined : `"${LOOK_ATTRIBUTES[key]}" takes ${expected}`;
};

/** A value as the Source has it: a diagram's name may hold anything, so it goes in quotes. */
export const writtenLook = (key: LookKey, value: string): string => {
  // A template is taken as typed, and written escaped.
  if (key === "template") return value.trim() ? writeTemplate(value.trim()) : "";
  return key === "opens" && value.trim() && !value.startsWith('"') ? `"${value.trim()}"` : value;
};

export const lookKey = (attribute: string): LookKey | undefined =>
  (Object.keys(LOOK_ATTRIBUTES) as LookKey[]).find((key) => LOOK_ATTRIBUTES[key] === attribute);

/** The look in the attributes as written, or nothing if they say none. */
export const lookOf = (written: Readonly<Record<string, string>>): LabelLook | undefined => {
  const entries = Object.entries(written).map(([attribute, value]) => {
    const key = lookKey(attribute)!;
    return [
      key,
      key === "size" || key === "lineLength"
        ? Number(value)
        : key === "padding" || key === "offset"
          ? lengths(value)
          : key === "opens"
            ? value.replaceAll('"', "")
            : key === "template"
              ? readTemplate(value)
              : value,
    ] as const;
  });
  return entries.length ? (Object.fromEntries(entries) as LabelLook) : undefined;
};

/** A label is written on one line: `\n` in it starts another. */
export const readLabel = (written: string): string => written.replaceAll("\\n", "\n");
export const writeLabel = (label: string): string => label.replace(/\r?\n/g, "\\n");

/** Where a label leads, which is its own and no part of how it looks. */
export type LeadKey = "href" | "opens";
export const leads = (key: string | undefined): key is LeadKey => key === "href" || key === "opens";

/** What the header can set for every label at once: all but where one leads. */
export type SharedLookKey = Exclude<LookKey, LeadKey>;

/** The fonts to offer for a label: the built-in ones, and the one it has if that is another. */
export const fontChoices = ({ font }: LabelLook): string[] => [...new Set([...FONTS, ...(font ? [font] : [])])];

/** An offset as written, with one of its two numbers changed to `typed`; empty once both are nothing. */
export const moveOffset = ({ offset = [0, 0] }: LabelLook, axis: "x" | "y", typed: string): string => {
  const [x, y] = axis === "x" ? [Number(typed.trim()), offset[1]] : [offset[0], Number(typed.trim())];
  return x || y ? `${x},${y}` : "";
};
