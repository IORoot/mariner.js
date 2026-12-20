/**
 * The Infra tab: a row for every Node and Link of the Map on screen, with a search box over them.
 * Each row's element lasts as long as the thing it lists, and only the parts that changed are
 * redrawn, so what is going on inside a row survives the next Map. Clicking a row selects and
 * double-clicking goes to it; a row's Label is left to itself. Which rows are marked as selected is
 * told to the tab, not kept by it.
 *
 * Each row starts with a picture: a Node's is taken off screen while the tab is
 * on show, and alike Nodes share one; a Link's is a sample of its line.
 */
import {
  type ElementRef,
  linkColours,
  type LiveMetric,
  type MapNode,
  type MarinerMap,
  type RenderOptions,
  richText,
} from "mariner";
import { clickedRows, infraRows, type InfraRow, type LinkRow, type NodeRow, rowKey } from "./infra-rows.ts";
import { lineSample } from "./line-sample.ts";
import type { Studio } from "./studio.ts";

export interface InfraOptions {
  readonly search: HTMLInputElement;
  readonly nodes: HTMLElement;
  readonly links: HTMLElement;
  /** What heads the Links, hidden when none is listed. */
  readonly heading: HTMLElement;
  /** Takes the Nodes' pictures. */
  readonly studio: Studio;
  /** What the diagram is drawn with, which the pictures follow. */
  look(): RenderOptions;
  /** Whether the tab is on show: pictures are only taken while it is. */
  visible(): boolean;
  /** Every metric received for an id. */
  readonly metrics: (id: string) => readonly LiveMetric[];
  /** What is selected now, however it was. */
  selected(): readonly ElementRef[];
  /** A click asks for exactly these to be selected. */
  pick(refs: readonly ElementRef[]): void;
  /** A double-click asks to see this one. */
  focus(ref: ElementRef): void;
}

interface Row {
  readonly element: HTMLLIElement;
  readonly picture: HTMLElement;
  /** What `picture` is to show: the key of a Node's picture, or of the sample drawn for a Link. */
  wanted?: string;
  readonly type: HTMLElement;
  readonly id: HTMLElement;
  readonly ends: HTMLElement;
  readonly label: HTMLElement;
  readonly metrics: HTMLElement;
  /** The text `label` was last formatted from. */
  written?: string | undefined;
}

const part = (name: string, tag = "div") => {
  const element = document.createElement(tag);
  element.className = `infra-${name}`;
  return element;
};

const createRow = (kind: "node" | "link"): Row => {
  const element = document.createElement("li");
  element.className = "infra-row";
  element.dataset["kind"] = kind;
  const [body, head] = [part("body"), part("head")];
  const [type, id] = [part("type", "span"), part("id", "span")];
  const [ends, label] = [part("ends"), part("label")];
  const metrics = part("metrics");
  // A row only has the parts its kind shows.
  head.append(...(kind === "node" ? [type, id] : [id]));
  body.append(head, ...(kind === "link" ? [ends] : []), label);
  const picture = part("picture");
  if (kind === "node") {
    const image = document.createElement("img");
    image.alt = "";
    picture.append(image);
  }
  // Empty, it takes no room.
  body.append(metrics);
  element.append(picture, body);
  return { element, picture, type, id, ends, label, metrics };
};

/** Leaves alone what already says so. */
const write = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

/** Each metric as `name value unit`, in the colour the diagram would give it. */
const writeMetrics = (element: HTMLElement, metrics: readonly LiveMetric[]) =>
  element.replaceChildren(
    ...metrics.map(({ name, value, unit, colour }) => {
      const metric = part("metric", "span");
      metric.textContent = `${name} ${value}${unit === undefined ? "" : ` ${unit}`}`;
      metric.style.color = colour ?? "";
      return metric;
    }),
  );

/** Makes `list` hold `elements` in this order, moving as few as it can: a moved element loses the keyboard. */
const arrange = (list: HTMLElement, elements: readonly Element[]) => {
  const wanted = new Set(elements);
  for (const child of [...list.children]) if (!wanted.has(child)) child.remove();
  for (const [index, element] of elements.entries()) {
    if (list.children[index] !== element) list.insertBefore(element, list.children[index] ?? null);
  }
};

/** What in a row has clicks of its own. */
const OWN_CLICKS = ".infra-label, a, input, textarea";

export const createInfra = (options: InfraOptions) => {
  const { search, nodes, links, heading, studio, look, visible, metrics, selected, pick, focus } = options;
  /** By kind and id. */
  let rows = new Map<string, Row>();
  let shown: MarinerMap | undefined;
  /** The rows the search leaves listed, in the order shown. */
  let listedRefs: ElementRef[] = [];
  /** The row last clicked without Shift, which a Shift-click ranges from. */
  let anchor: ElementRef | undefined;
  /** The keys of the rows marked as selected. */
  let marked = new Set<string>();

  /** Each picture's address by what it is of and how it is drawn, kept while a row wants it. */
  const pictures = new Map<string, Promise<string | undefined>>();
  let wanted = new Set<string>();

  const take = (key: string, node: MapNode, options: RenderOptions) => {
    const none = () => void pictures.delete(key);
    const taking = studio
      .take(node, options, () => wanted.has(key))
      .then((shot) => (shot ? URL.createObjectURL(shot) : none()))
      .catch((error: unknown) => {
        console.warn("Couldn't picture a Node", error);
        return none();
      });
    pictures.set(key, taking);
    return taking;
  };

  /** Fills in the Nodes' pictures, each row keeping its old one until the new one is taken. */
  const photograph = (drawn: readonly (readonly [Row, NodeRow])[]) => {
    const options = look();
    const keys = new Set<string>();
    wanted = keys;
    const taking = drawn.map(([row, { picture }]) => {
      const key = JSON.stringify([options, picture]);
      keys.add(key);
      row.wanted = key;
      return (pictures.get(key) ?? take(key, picture, options)).then((url) => {
        const image = row.picture.firstElementChild as HTMLImageElement;
        if (url && row.wanted === key && image.getAttribute("src") !== url) image.src = url;
      });
    });
    // Once every row has its own, those no row wants are let go.
    void Promise.all(taking).then(() => {
      for (const [key, picture] of pictures) {
        if (wanted.has(key)) continue;
        pictures.delete(key);
        void picture.then((url) => url && URL.revokeObjectURL(url));
      }
    });
  };

  const showMark = ({ element }: Row, key: string) => element.setAttribute("aria-current", `${marked.has(key)}`);

  const listen = (element: HTMLElement, ref: ElementRef) => {
    const own = (event: Event) => (event.target as Element).closest(OWN_CLICKS) !== null;
    // Shift-click would otherwise select the text in between.
    element.addEventListener("mousedown", (event) => {
      if (event.shiftKey && !own(event)) event.preventDefault();
    });
    element.addEventListener("click", (event) => {
      if (own(event)) return;
      const mods = { toggle: event.metaKey || event.ctrlKey, range: event.shiftKey };
      const next = clickedRows(selected(), listedRefs, anchor, ref, mods);
      if (!mods.range) anchor = ref;
      pick(next);
    });
    element.addEventListener("dblclick", (event) => {
      if (!own(event)) focus(ref);
    });
  };

  const draw = () => {
    if (!shown) return;
    const listed = infraRows(shown, search.value);
    listedRefs = [...listed.nodes, ...listed.links].filter((row) => row.shown).map((row) => row.ref);
    const kept = new Map<string, Row>();
    const update = (row: InfraRow) => {
      const key = rowKey(row.ref);
      let drawn = rows.get(key);
      if (!drawn) {
        drawn = createRow(row.ref.kind);
        listen(drawn.element, row.ref);
      }
      kept.set(key, drawn);
      showMark(drawn, key);
      drawn.element.hidden = !row.shown;
      drawn.element.style.setProperty("--depth", `${row.depth}`);
      write(drawn.id, row.id);
      if (drawn.written !== row.label) {
        drawn.written = row.label;
        drawn.label.replaceChildren(row.label === undefined ? "" : richText(document, row.label, false));
      }
      writeMetrics(drawn.metrics, metrics(row.id));
      return drawn;
    };
    const pictured: [Row, NodeRow][] = [];
    const node = (row: NodeRow) => {
      const drawn = update(row);
      pictured.push([drawn, row]);
      write(drawn.type, row.type);
      return drawn.element;
    };
    const link = (row: LinkRow) => {
      const drawn = update(row);
      write(drawn.ends, `${row.from} → ${row.to}`);
      const colours = linkColours(shown!, row.line, look());
      const sample = [row.line.style, row.line.arrows, colours.line, colours.background].join(" ");
      if (drawn.wanted !== sample) {
        drawn.wanted = sample;
        drawn.picture.replaceChildren(lineSample(row.line, colours.line));
        drawn.picture.style.background = colours.background;
      }
      return drawn.element;
    };
    arrange(nodes, listed.nodes.map(node));
    arrange(links, listed.links.map(link));
    heading.hidden = !listed.links.some((row) => row.shown);
    rows = kept;
    if (visible()) photograph(pictured);
  };

  search.addEventListener("input", draw);

  return {
    /** Brings the rows up to date with the live values, and takes any pictures that are wanting. */
    refresh: draw,
    /** Lists what is in `map`. */
    show(map: MarinerMap) {
      shown = map;
      draw();
    },
    /** Marks the rows of what is selected, filtered out or not. */
    mark(refs: readonly ElementRef[]) {
      marked = new Set(refs.map(rowKey));
      for (const [key, row] of rows) showMark(row, key);
    },
  };
};
