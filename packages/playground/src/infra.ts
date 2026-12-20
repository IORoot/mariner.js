/**
 * The Infra tab: a row for every Node and Link of the Map on screen, with a search box over them.
 * Each row's element lasts as long as the thing it lists, and only the parts that changed are
 * redrawn, so what is going on inside a row survives the next Map.
 *
 * Each row starts with a picture: a Node's is taken off screen while the tab is
 * on show, and alike Nodes share one; a Link's is a sample of its line.
 */
import { linkColours, type MapNode, type MarinerMap, type RenderOptions, richText } from "mariner";
import { infraRows, type InfraRow, type LinkRow, type NodeRow } from "./infra-rows.ts";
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
  // A row only has the parts its kind shows.
  head.append(...(kind === "node" ? [type, id] : [id]));
  body.append(head, ...(kind === "link" ? [ends] : []), label);
  const picture = part("picture");
  if (kind === "node") {
    const image = document.createElement("img");
    image.alt = "";
    picture.append(image);
  }
  element.append(picture, body);
  return { element, picture, type, id, ends, label };
};

/** Leaves alone what already says so. */
const write = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

/** Makes `list` hold `elements` in this order, moving as few as it can: a moved element loses the keyboard. */
const arrange = (list: HTMLElement, elements: readonly Element[]) => {
  const wanted = new Set(elements);
  for (const child of [...list.children]) if (!wanted.has(child)) child.remove();
  for (const [index, element] of elements.entries()) {
    if (list.children[index] !== element) list.insertBefore(element, list.children[index] ?? null);
  }
};

export const createInfra = ({ search, nodes, links, heading, studio, look, visible }: InfraOptions) => {
  /** By kind and id. */
  let rows = new Map<string, Row>();
  let shown: MarinerMap | undefined;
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

  const draw = () => {
    if (!shown) return;
    const listed = infraRows(shown, search.value);
    const kept = new Map<string, Row>();
    const update = (row: InfraRow) => {
      const key = `${row.ref.kind}:${row.id}`;
      const drawn = rows.get(key) ?? createRow(row.ref.kind);
      kept.set(key, drawn);
      drawn.element.hidden = !row.shown;
      drawn.element.style.setProperty("--depth", `${row.depth}`);
      write(drawn.id, row.id);
      if (drawn.written !== row.label) {
        drawn.written = row.label;
        drawn.label.replaceChildren(row.label === undefined ? "" : richText(document, row.label, false));
      }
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
    /** Takes any pictures that are wanting. Call when the tab comes on show. */
    refresh: draw,
    /** Lists what is in `map`. */
    show(map: MarinerMap) {
      shown = map;
      draw();
    },
  };
};
