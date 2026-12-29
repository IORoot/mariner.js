/**
 * Mermaid flowcharts, written again as Mariner Source. Reads what says something of the diagram: nodes,
 * subgraphs, links, their shapes, labels and heads. Colours, clicks and direction are passed over.
 */
import { entityTypeNames, flatShapeNames, getEntityType } from "mariner-js";
import { type NewDiagram, newDiagram } from "./saved-diagrams.ts";

/** What people write for a type that has another name. The first of two names as long wins, so these do. */
const SHORT: Readonly<Record<string, string>> = {
  postgres: "postgresql",
  mongo: "mongodb",
  k8s: "kubernetes",
  db: "database",
  lb: "load-balancer",
  browser: "client",
  "api gateway": "gateway",
  // Over "cache", as a Redis cache is a Redis.
  redis: "redis",
  "s3 bucket": "aws-s3",
};

/** Lower case words with a space at each end, so that whole words can be looked for. */
const wordsOf = (text: string) =>
  ` ${
    text
      .toLowerCase()
      .match(/[\p{L}\p{N}.+#]+/gu)
      ?.join(" ") ?? ""
  } `;
const count = (words: string) => words.trim().split(" ").length;

/** Finds the type a label names: the longest name in it, unless it says much else, as a sentence does. */
const createTypeFinder = () => {
  const names = [
    ...Object.entries(SHORT),
    ...entityTypeNames()
      .filter((type) => getEntityType(type)!.words === undefined && !getEntityType(type)!.flat)
      .flatMap((type) =>
        // "Amazon S3" is mostly called S3.
        [type, getEntityType(type)!.name ?? type].map((name) => [name.replace(/^(aws|amazon)\W/i, ""), type] as const),
      ),
  ].map(([name, type]) => ({ words: wordsOf(name), type }));
  names.sort((a, b) => b.words.length - a.words.length);
  return (label: string, holds: boolean): string | undefined => {
    const said = wordsOf(label.split("\\n")[0]!);
    return names.find(({ words, type }) => {
      const { platform = false, holds: may = false } = getEntityType(type)!;
      return (
        (holds ? platform || may : !platform) &&
        (said.includes(words) || said.includes(`${words.trimEnd()}s `)) &&
        count(said) - count(words) <= 2
      );
    })?.type;
  };
};

interface Item {
  readonly id: string;
  label: string | undefined;
  /** The type its shape is, if its label names nothing. */
  shape: string;
  subgraph: boolean;
  parent?: Item;
}

const TEXT = String.raw`\s*(?:"([^"]*)"|(.*?))\s*`;
/** Each shape's brackets, those that begin with another's first. */
const BRACKETS = (
  [
    ["(((", ")))", "flat-double-circle"],
    ["((", "))", "flat-circle"],
    ["([", "])", "flat-stadium"],
    ["[(", ")]", "flat-cylinder"],
    ["[[", "]]", "flat-framed-rectangle"],
    ["[/", "/]", "flat-lean-right"],
    ["[/", "\\]", "flat-trapezoid-bottom"],
    ["[\\", "\\]", "flat-lean-left"],
    ["[\\", "/]", "flat-trapezoid-top"],
    ["{{", "}}", "flat-hexagon"],
    ["(", ")", "flat-rounded-rectangle"],
    ["[", "]", "flat-rectangle"],
    ["{", "}", "flat-diamond"],
    [">", "]", "flat-odd"],
  ] as const
).map(([open, close, shape]) => {
  const literal = (text: string) => text.replace(/[()[\]{}/\\]/g, "\\$&");
  // Slanted sides close in two ways, so the first closing bracket ends the text or it would run on to a later node's.
  const text = /^\[[/\\]/.test(open) ? TEXT.replace(".*?", String.raw`[^\]]*?`) : TEXT;
  return { pattern: new RegExp(literal(open) + text + literal(close), "suy"), shape };
});
/** The names `@{ shape: ... }` has for each, but for one that is the type's own without its `flat-`. */
const SHAPE_NAMES: Readonly<Record<string, string>> = {
  "flat-bow-tie-rectangle": "bow-rect stored-data",
  "flat-circle": "circ",
  "flat-crossed-circle": "cross-circ summary",
  "flat-curly-brace": "brace brace-l comment",
  "flat-curly-brace-right": "brace-r",
  "flat-curly-braces": "braces",
  "flat-curved-trapezoid": "curv-trap display",
  "flat-cylinder": "cyl database db",
  "flat-data-store": "datastore",
  "flat-diamond": "diam decision question",
  "flat-divided-rectangle": "div-rect div-proc divided-process",
  "flat-document": "doc",
  "flat-double-circle": "dbl-circ",
  "flat-filled-circle": "f-circ junction",
  "flat-filled-rectangle": "fork join",
  "flat-flag": "paper-tape",
  "flat-flipped-triangle": "flip-tri manual-file",
  "flat-folder": "directory",
  "flat-framed-circle": "fr-circ stop",
  "flat-framed-rectangle": "fr-rect subproc subprocess subroutine",
  "flat-half-rounded-rectangle": "delay",
  "flat-hexagon": "hex prepare",
  "flat-horizontal-cylinder": "h-cyl das",
  "flat-hourglass": "collate",
  "flat-lean-left": "lean-l out-in",
  "flat-lean-right": "lean-r in-out",
  "flat-lightning-bolt": "bolt com-link",
  "flat-lined-cylinder": "lin-cyl disk",
  "flat-lined-document": "lin-doc",
  "flat-lined-rectangle": "lin-rect lin-proc lined-process shaded-process",
  "flat-notched-pentagon": "notch-pent loop-limit",
  "flat-notched-rectangle": "notch-rect card",
  "flat-rectangle": "rect proc process",
  "flat-rounded-rectangle": "rounded event",
  "flat-sloped-rectangle": "sl-rect manual-input",
  "flat-small-circle": "sm-circ start",
  "flat-stacked-document": "docs documents st-doc",
  "flat-stacked-rectangle": "st-rect processes procs",
  "flat-stadium": "pill terminal",
  "flat-tagged-document": "tag-doc",
  "flat-tagged-rectangle": "tag-rect tag-proc tagged-process",
  "flat-trapezoid-bottom": "trap-b priority trapezoid",
  "flat-trapezoid-top": "trap-t inv-trapezoid manual",
  "flat-triangle": "tri extract",
  "flat-window-pane": "win-pane internal-storage",
  text: "text",
};
const shapeNamed = (name: string): string | undefined => {
  const other = Object.entries(SHAPE_NAMES).find(([, names]) => names.split(" ").includes(name))?.[0];
  return other ?? (flatShapeNames.includes(`flat-${name}`) ? `flat-${name}` : undefined);
};
/** What says little enough by itself that a label may say what the node is. */
const PLAIN = ["flat-rectangle", "flat-rounded-rectangle", "flat-cylinder"];

/** About as much room as a letter and a line take, in Units; the words also keep half of one from each side. */
const LETTER = { width: 1, height: 2 };
/** The most Units across that a shape is made. */
const WIDEST = 64;

/** The size that a shape needs for these words to fit on it, if its own is too small. An estimate: fonts differ. */
const sizeFor = (type: string, words: string): string | undefined => {
  const { size: own, flat } = getEntityType(type)!;
  const fits = (size: typeof own) => {
    const room = flat ? flat(size).words : size;
    if (!room) return true;
    const across = Math.floor((room.width - 1) / LETTER.width);
    let lines = 0;
    for (const line of words.split("\\n")) {
      let left = 0;
      for (const { length } of line.split(" ")) {
        if (left < length + 1) {
          // A word too long for a line is broken, but is better not.
          if (length > across && size.width < WIDEST) return false;
          lines++;
          left = across;
        }
        left -= length + 1;
      }
    }
    return lines * LETTER.height <= room.depth;
  };
  let size = own;
  while (!fits(size) && size.width < WIDEST) {
    const width = size.width + 2;
    size = { ...size, width, depth: Math.round((own.depth * width) / own.width) };
  }
  return size === own ? undefined : `${size.width}x${size.depth}`;
};

const BLANK = /(?:[\s;]|%%\{.*?\}%%|%%[^\n]*)+/suy;
const FRONT_MATTER = /\s*---[ \t]*\n(.*?)\n[ \t]*---[ \t]*(?=\n|$)/suy;
const KIND = /(?:flowchart(?:-elk)?|graph)(?:[ \t]+(?:TB|TD|BT|RL|LR|[<>^v]))?[ \t]*(?=[\n;]|%%|$)/uy;
const PASSED_OVER =
  /(?:(?:classDef|class|style|linkStyle|click)[ \t](?:"[^"]*"|[^\n;])*|direction[ \t]+(?:TB|TD|BT|RL|LR)\b|acc(?:Title|Descr)[ \t]*(?::[^\n]*|\{[^}]*\}))/uy;
const SUBGRAPH = /subgraph(?=[\s;])[ \t]*((?:"[^"]*"|[^\n;])*)/uy;
const END = /end(?=[\s;]|$)/uy;
const STATEMENT_END = /[ \t]*(?=[\n;]|%%|$)/uy;
/** Stops where a link begins, which needs no space before it. */
const NODE = /[ \t]*((?:[\p{L}\p{N}_!#$'*+?/\\]|-(?![-.>])|=(?!=)|\.(?!-))+)/uy;
const DATA = /@\{([^}]*)\}/uy;
const CLASS = /:::[\w-]+/uy;
const AND = /[ \t]*&/uy;
const LINK =
  /[ \t]*(?:([\w-]+)@)?([<xo]?)(?:(--+[>xo]|---+|==+[>xo]|===+|-\.+-[>xo]?|~~~+)|(--|==|-\.)[ \t]*(?:"([^"]*)"|([^\n]*?))[ \t]*(--+[->xo]|==+[=>xo]|\.+-[>xo]?))/uy;
const LINK_LABEL = /[ \t]*\|\s*(?:"([^"]*)"|([^|]*?))\s*\|/uy;

const HEADS: Readonly<Record<string, string>> = { x: "cross", o: "circle" };

/** A label as Mariner writes one: in one line, with no double quotes. */
const labelOf = (written: string) =>
  written
    .replace(/^`(.*)`$/s, "$1")
    .replace(/\bfa[a-z]?:fa-[\w-]+\s*/g, "")
    .replaceAll("#quot;", "'")
    .replace(/#(\w+);/g, (_, code: string) => `&${/^\d/.test(code) ? "#" : ""}${code};`)
    .replaceAll('"', "'")
    .replace(/\s*(?:<br\s*\/?>|\n)\s*/gi, "\\n")
    .trim();

/** The operator and attributes that draw a line with these ends: each is `<`, `>`, `x`, `o` or nothing. */
const lineOf = (body: string, start: string, end: string) => {
  const operator = body.startsWith("=") ? "==>" : body.startsWith("-.") ? "-.->" : "-->";
  if (!start && !end) return operator === "-->" ? ["---", ""] : [operator, " [arrowheads: none]"];
  const attributes = [
    ...(start ? [`arrowheads: ${end ? "both" : "start"}`] : []),
    ...(HEADS[start] ? [`start-head: ${HEADS[start]}`] : []),
    ...(HEADS[end] ? [`end-head: ${HEADS[end]}`] : []),
  ];
  return [operator, attributes.length ? ` [${attributes.join(", ")}]` : ""];
};

/** The diagram a Mermaid flowchart describes. Throws, saying why and where, if it can't be read. */
export const diagramFromMermaid = (text: string, name?: string): NewDiagram => {
  let at = 0;
  const take = (pattern: RegExp) => {
    pattern.lastIndex = at;
    const match = pattern.exec(text);
    if (match) at = pattern.lastIndex;
    return match;
  };
  const fail = (): never => {
    const line = text.slice(0, at).split("\n").length;
    const rest = text.slice(at).split("\n")[0]!.trim().slice(0, 40);
    throw new Error(`Line ${line}: couldn't read ${rest ? `"${rest}"` : "the end of the line"}`);
  };

  const title = /^title:[ \t]*(.*\S)/m.exec(take(FRONT_MATTER)?.[1] ?? "")?.[1]?.replace(/^(["'])(.*)\1$/, "$2");
  take(BLANK);
  if (!take(KIND)) {
    const kind = /\S*/.exec(text.slice(at))![0];
    throw new Error(
      kind
        ? `Only Mermaid flowcharts can be imported, which start with "flowchart" or "graph": this starts with "${kind.slice(0, 40)}"`
        : "There is no Mermaid diagram to import",
    );
  }

  const items = new Map<string, Item>();
  const links: string[] = [];
  /** Links' own names, which later statements can say things of. */
  const linkNames = new Set<string>();
  const open: { item: Item; members: Set<Item> }[] = [];

  const taken = new Set<string>();
  /** The item of this name, made if there is none, and in the subgraph being read. */
  const mention = (written: string) => {
    let item = items.get(written);
    if (!item) {
      const plain = written.replace(/\W+/g, "-").replace(/^-|-$/g, "");
      const base = /^[A-Za-z_]/.test(plain) ? plain : `n${plain}`;
      let id = base;
      for (let n = 2; taken.has(id); n++) id = `${base}-${n}`;
      taken.add(id);
      item = { id, label: id === written ? undefined : labelOf(written), shape: "flat-rectangle", subgraph: false };
      items.set(written, item);
    }
    open.at(-1)?.members.add(item);
    return item;
  };

  const readNode = (): Item | undefined => {
    const written = take(NODE)?.[1];
    if (written === undefined) return fail();
    const isLink = linkNames.has(written);
    const item = isLink ? undefined : mention(written);
    for (const { pattern, shape } of BRACKETS) {
      const match = take(pattern);
      if (!match) continue;
      if (item) Object.assign(item, { label: labelOf(match[1] ?? match[2]!), shape });
      break;
    }
    const data = take(DATA)?.[1];
    if (data !== undefined && item) {
      const label = /\blabel:\s*(?:"([^"]*)"|([^,\n]*))/.exec(data);
      if (label) item.label = labelOf(label[1] ?? label[2]!);
      item.shape = shapeNamed(/\bshape:\s*"?([\w-]+)/.exec(data)?.[1] ?? "") ?? item.shape;
    }
    take(CLASS);
    return item;
  };
  const readNodes = () => {
    const nodes = [readNode()];
    while (take(AND)) nodes.push(readNode());
    return nodes.filter((node) => node !== undefined);
  };

  for (take(BLANK); at < text.length; take(BLANK)) {
    if (take(PASSED_OVER)) continue;
    const heading = take(SUBGRAPH)?.[1]?.trim();
    if (heading !== undefined) {
      const [, id, label] = /^([^\s"[]+)\s*\[\s*"?(.*?)"?\s*\]$/.exec(heading) ?? [];
      const words = heading.replace(/^"(.*)"$/, "$1");
      const item = mention(id ?? (words || `subgraph ${items.size + 1}`));
      item.subgraph = true;
      if (label !== undefined) item.label = labelOf(label);
      open.push({ item, members: new Set() });
      continue;
    }
    if (open.length && take(END)) {
      const { item, members } = open.pop()!;
      const within = (outer: Item) => {
        for (let up: Item | undefined = item; up; up = up.parent) if (up === outer) return true;
        return false;
      };
      for (const member of members) if (!member.parent && !within(member)) member.parent = item;
      continue;
    }
    let from = readNodes();
    for (let link = take(LINK); link; link = take(LINK)) {
      const [, linkName, start = "", whole, opening, quoted, plain, closing] = link;
      if (linkName) linkNames.add(linkName);
      const beside = take(LINK_LABEL);
      const label = labelOf(quoted ?? plain ?? beside?.[1] ?? beside?.[2] ?? "");
      const to = readNodes();
      const body = whole ?? opening!;
      if (!body.startsWith("~")) {
        const [operator, attributes] = lineOf(body, start, /[>xo]$/.exec(whole ?? closing!)?.[0] ?? "");
        for (const a of from)
          for (const b of to) links.push(`${a.id} ${operator} ${b.id}${label && ` : "${label}"`}${attributes}`);
      }
      from = to;
    }
    if (!take(STATEMENT_END)) fail();
  }
  if (open.length) throw new Error(`The subgraph "${open.at(-1)!.item.label ?? open.at(-1)!.item.id}" has no "end"`);

  const typeNamed = createTypeFinder();
  const nodesIn = (parent: Item | undefined, indent: string): string[] =>
    [...items.values()]
      .filter((item) => item.parent === parent)
      .flatMap((item) => {
        const { id, label, shape, subgraph } = item;
        const named = subgraph || PLAIN.includes(shape) ? typeNamed(label ?? id, subgraph) : undefined;
        const size = named || subgraph ? undefined : sizeFor(shape, label ?? id);
        const line = `${indent}${named ?? (subgraph ? "zone" : shape)} ${id}${label ? ` "${label}"` : ""}${size ? ` [size: ${size}]` : ""}`;
        return subgraph ? [`${line} {`, ...nodesIn(item, `${indent}  `), `${indent}}`] : [line];
      });
  return newDiagram(title ?? name, [...nodesIn(undefined, ""), ...links, ""].join("\n"));
};
