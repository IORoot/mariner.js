/**
 * The Infra tab: a row for every Node and Link of the Map on screen, with a search box over them.
 * Each row's element lasts as long as the thing it lists, and only the parts that changed are
 * redrawn, so what is going on inside a row survives the next Map.
 */
import { type MarinerMap, richText } from "mariner";
import { infraRows, type InfraRow, type LinkRow, type NodeRow } from "./infra-rows.ts";

export interface InfraOptions {
  readonly search: HTMLInputElement;
  readonly nodes: HTMLElement;
  readonly links: HTMLElement;
  /** What heads the Links, hidden when none is listed. */
  readonly heading: HTMLElement;
}

interface Row {
  readonly element: HTMLLIElement;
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
  element.append(body);
  return { element, type, id, ends, label };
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

export const createInfra = ({ search, nodes, links, heading }: InfraOptions) => {
  /** By kind and id. */
  let rows = new Map<string, Row>();
  let shown: MarinerMap | undefined;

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
    const node = (row: NodeRow) => {
      const drawn = update(row);
      write(drawn.type, row.type);
      return drawn.element;
    };
    const link = (row: LinkRow) => {
      const drawn = update(row);
      write(drawn.ends, `${row.from} → ${row.to}`);
      return drawn.element;
    };
    arrange(nodes, listed.nodes.map(node));
    arrange(links, listed.links.map(link));
    heading.hidden = !listed.links.some((row) => row.shown);
    rows = kept;
  };

  search.addEventListener("input", draw);

  return {
    /** Lists what is in `map`. */
    show(map: MarinerMap) {
      shown = map;
      draw();
    },
  };
};
