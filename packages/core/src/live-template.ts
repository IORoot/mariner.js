/**
 * A Live data template: HTML with `{{placeholders}}` where Metrics go. Filling it makes HTML
 * that is still to be made safe, as the template can come from anyone.
 */
import type { LiveValue } from "./map.ts";
import { BW_DOWN, BW_UP, UP } from "./protocol.ts";

/**
 * A section, `{{#name}}…{{/name}}`, or a placeholder, `{{name}}` or `{{name.part}}`. A name may hold
 * dots, slashes and spaces, as a drive's does (`disk./Volumes/Data`): only a part's own word ends it.
 */
const PART =
  /\{\{#\s*([^{}]+?)\s*\}\}([\s\S]*?)\{\{\/\s*\1\s*\}\}|\{\{\s*([^#/{}\s][^{}]*?)(?:\.(label|value|unit|colour))?\s*\}\}/g;
/** The section that repeats for each Metric. */
const REPEAT = "metrics";
/** Within the repeated section, the one shown only for a percentage. */
const PERCENT = "percent";
/** What a repeated section calls its own Metric's parts. */
const FIELDS = ["label", "value", "unit", "colour"];
/** A Link's two percentages, by the names they are read by. */
const BANDWIDTH_NAMES: Readonly<Record<string, string>> = { up: BW_UP, down: BW_DOWN };

/** The Metrics a template names, and whether it also lists whatever else is ticked. */
export const templateMetrics = (template: string): { named: Set<string>; repeats: boolean } => {
  const named = new Set<string>();
  let repeats = false;
  const add = (name: string) => {
    named.add(name);
    const bandwidth = BANDWIDTH_NAMES[name];
    if (bandwidth) named.add(bandwidth);
  };
  const read = (text: string, repeated: boolean) => {
    for (const [, section, body, name, part] of text.matchAll(PART)) {
      if (section === REPEAT) repeats = true;
      else if (section && !(repeated && section === PERCENT)) add(section);
      if (section) read(body!, repeated || section === REPEAT);
      else if (!(repeated && !part && FIELDS.includes(name!))) add(name!);
    }
  };
  read(template, false);
  return { named, repeats };
};

const escapeHtml = (text: string) => text.replace(/[&<>"']/g, (character) => `&#${character.charCodeAt(0)};`);

/** Whether text written after `before` lands inside a tag or a `<style>`, where a span would break it. */
const bare = (before: string) => /<[a-z/][^<>]*$/i.test(before) || /<style[\s>](?![\s\S]*<\/style)/i.test(before);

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

  const fill = (text: string, before: string, item?: readonly [string, LiveValue]): string =>
    text.replace(PART, (_, section: string, body: string, name: string, part: string, at: number) => {
      const preceding = before + text.slice(0, at);
      if (section === REPEAT) return listed.map((entry) => fill(body, preceding, entry)).join("");
      if (item && section === PERCENT)
        return item[1].unit === "%" && typeof item[1].value === "number" ? fill(body, preceding, item) : "";
      if (section) return metric(section) ? fill(body, preceding, item) : "";
      // Within the repeated section, `{{value}}` and the like are of the Metric it is on.
      if (item && !part && FIELDS.includes(name)) {
        const [own, held] = item;
        const label = Object.keys(BANDWIDTH_NAMES).find((key) => BANDWIDTH_NAMES[key] === own) ?? own;
        return partOf(label, held, name, bare(preceding));
      }
      const held = metric(name);
      return held ? partOf(name, held, part, bare(preceding)) : "";
    });

  return fill(template, "");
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
