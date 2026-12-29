/**
 * A Live data template: HTML with `{{placeholders}}` where Metrics go. Filling it makes HTML
 * that is still to be made safe, as the template can come from anyone.
 */
import type { LiveValue } from "./map.ts";
import { BW_DOWN, BW_UP, UP } from "./protocol.ts";

/** The section that repeats for each Metric. */
const REPEAT = "metrics";
/** Within the repeated section, the one shown only for a percentage. */
const PERCENT = "percent";
/** What a repeated section calls its own Metric's parts. */
const FIELDS = ["label", "value", "unit", "colour"];
/** A Link's two percentages, by the names they are read by. */
const BANDWIDTH_NAMES: Readonly<Record<string, string>> = { up: BW_UP, down: BW_DOWN };

/** Text as it stands, a placeholder, or a section and what is in it. */
type Piece =
  | string
  | { readonly name: string; readonly part: string | undefined }
  | { readonly section: string; readonly body: readonly Piece[] };

/** What is between a pair of double braces. It can hold no brace, so finding them all takes one pass. */
const TAG = /\{\{([^{}]*)\}\}/g;
const PARTS = ["label", "value", "unit", "colour"];
/** How deep sections may go: a template from a stranger must not run the reader out of stack. */
const MAX_DEPTH = 8;

/** A name may hold dots, slashes and spaces, as a drive's does (`disk./Volumes/Data`): only a part's own word ends it. */
const placeholder = (written: string): Piece => {
  const dot = written.lastIndexOf(".");
  const part = written.slice(dot + 1);
  return dot > 0 && PARTS.includes(part) ? { name: written.slice(0, dot), part } : { name: written, part: undefined };
};

/** Reads a template in one pass. A `{{#name}}` or `{{/name}}` with no partner is left as text. */
const parseTemplate = (template: string): readonly Piece[] => {
  const tags = [...template.matchAll(TAG)].map((found) => ({
    raw: found[0],
    inner: found[1]!.trim(),
    at: found.index,
  }));
  // Pairs each closing tag with the last opening one of its name; those opened between them stay text.
  const paired = new Set<number>();
  const open: { name: string; index: number }[] = [];
  const named = new Map<string, number[]>();
  tags.forEach(({ inner }, index) => {
    const name = inner.slice(1).trim();
    if (inner.startsWith("#") && open.length < MAX_DEPTH) {
      named.set(name, [...(named.get(name) ?? []), open.length]);
      open.push({ name, index });
    } else if (inner.startsWith("/")) {
      const depth = named.get(name)?.at(-1);
      if (depth === undefined) return;
      paired.add(open[depth]!.index).add(index);
      while (open.length > depth) named.get(open.pop()!.name)!.pop();
    }
  });

  const root: Piece[] = [];
  const into = [root];
  let done = 0;
  tags.forEach(({ raw, inner, at }, index) => {
    const pieces = into.at(-1)!;
    pieces.push(template.slice(done, at));
    done = at + raw.length;
    if (paired.has(index)) {
      if (inner.startsWith("/")) into.pop();
      else {
        const body: Piece[] = [];
        pieces.push({ section: inner.slice(1).trim(), body });
        into.push(body);
      }
    } else pieces.push(!inner || /^[#/]/.test(inner) ? raw : placeholder(inner));
  });
  into.at(-1)!.push(template.slice(done));
  return root;
};

/** The Metrics a template names, and whether it also lists whatever else is ticked. */
export const templateMetrics = (template: string): { named: Set<string>; repeats: boolean } => {
  const named = new Set<string>();
  let repeats = false;
  const add = (name: string) => {
    named.add(name);
    const bandwidth = BANDWIDTH_NAMES[name];
    if (bandwidth) named.add(bandwidth);
  };
  const read = (pieces: readonly Piece[], repeated: boolean) => {
    for (const piece of pieces) {
      if (typeof piece === "string") continue;
      if ("section" in piece) {
        if (piece.section === REPEAT) repeats = true;
        else if (!(repeated && piece.section === PERCENT)) add(piece.section);
        read(piece.body, repeated || piece.section === REPEAT);
      } else if (!(repeated && !piece.part && FIELDS.includes(piece.name))) add(piece.name);
    }
  };
  read(parseTemplate(template), false);
  return { named, repeats };
};

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

export const fillTemplate = (template: string, live: Readonly<Record<string, LiveValue>>): string => {
  const metric = (name: string) => live[name] ?? live[BANDWIDTH_NAMES[name] ?? ""];
  const listed = Object.entries(live).filter(
    ([name, { value, unticked }]) => !unticked && !(name === UP && typeof value === "boolean"),
  );

  const partOf = (name: string, held: LiveValue, part: string | undefined, plain: boolean): string => {
    const value = escapeHtml(String(held.value));
    const unit = escapeHtml(held.unit ?? "");
    const colour = escapeHtml(held.colour ?? "");
    if (part === "label") return escapeHtml(name);
    if (part === "colour") return colour;
    const text = part === "unit" ? unit : part === "value" ? value : part ? "" : `${value}${unit && ` ${unit}`}`;
    return plain || !colour || !text ? text : `<span style="color:${colour}">${text}</span>`;
  };

  // Whether what comes next lands inside a tag or a `<style>`, where a span would break it.
  let [inTag, inStyle] = [false, false];
  const read = (text: string) => {
    const [from, to] = [text.lastIndexOf("<"), text.lastIndexOf(">")];
    if (from > to) inTag = /[a-z/]/i.test(text.charAt(from + 1));
    else if (to >= 0) inTag = false;
    const lower = text.toLowerCase();
    const [opened, closed] = [lower.lastIndexOf("<style"), lower.lastIndexOf("</style")];
    if (opened !== closed) inStyle = opened > closed;
    return text;
  };

  const fill = (pieces: readonly Piece[], item?: readonly [string, LiveValue]): string =>
    pieces
      .map((piece) => {
        if (typeof piece === "string") return read(piece);
        if ("section" in piece) {
          const { section, body } = piece;
          // Not within itself, which would multiply what is written by the Metrics at every level.
          if (section === REPEAT) return item ? "" : listed.map((entry) => fill(body, entry)).join("");
          if (item && section === PERCENT)
            return item[1].unit === "%" && typeof item[1].value === "number" ? fill(body, item) : "";
          return metric(section) ? fill(body, item) : "";
        }
        const { name, part } = piece;
        const plain = inTag || inStyle;
        // Within the repeated section, `{{value}}` and the like are of the Metric it is on.
        if (item && !part && FIELDS.includes(name)) {
          const [own, held] = item;
          const label = Object.keys(BANDWIDTH_NAMES).find((key) => BANDWIDTH_NAMES[key] === own) ?? own;
          return partOf(label, held, name, plain);
        }
        const held = metric(name);
        return held ? partOf(name, held, part, plain) : "";
      })
      .join("");

  return fill(parseTemplate(template));
};

/** A template as the Source's quoted string holds it: on one line, with nothing that would end it. */
export const writeTemplate = (template: string): string =>
  `"${template.replaceAll("\\", "\\\\").replace(/\r?\n/g, "\\n").replaceAll('"', "\\q")}"`;

const ESCAPED: Readonly<Record<string, string>> = { n: "\n", q: '"', "\\": "\\" };
export const readTemplate = (written: string): string =>
  written.slice(1, -1).replace(/\\([nq\\])/g, (_, code: string) => ESCAPED[code]!);

const BARS = `<table style='margin:0 auto'>
{{#metrics}}<tr>
  <td>{{label}}</td>
  <td>{{#percent}}<div style='width:60px;height:6px;overflow:hidden;background:#ddd;border-radius:3px'><div style='width:{{value}}%;height:6px;background:{{colour}}'></div></div>{{/percent}}</td>
  <td style='text-align:right'>{{value}} {{unit}}</td>
</tr>{{/metrics}}
</table>`;

/** What lays out live values where no template is written. */
export const DEFAULT_TEMPLATE = BARS;

/** Ready-made templates to start from. They repeat over the ticked Metrics, so they suit anything that has some. */
export const TEMPLATE_PRESETS: readonly { readonly name: string; readonly template: string }[] = [
  {
    name: "Table",
    template: `<style>td{padding:0 4px} .v{text-align:right}</style>
<table>
{{#metrics}}<tr><td>{{label}}</td><td class='v'>{{value}} {{unit}}</td></tr>{{/metrics}}
</table>`,
  },
  { name: "Bars", template: BARS },
  {
    name: "Chips",
    template: `<div style='display:flex;gap:4px;margin-top:2px'>
{{#metrics}}<span style='border:1px solid #ccc;border-radius:8px;padding:0 6px'>{{label}} {{value}} {{unit}}</span>{{/metrics}}
</div>`,
  },
  {
    name: "Inline",
    template: `<div>{{#metrics}}<span style='margin:0 3px'>{{label}} {{value}} {{unit}}</span>{{/metrics}}</div>`,
  },
];
