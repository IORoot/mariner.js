/**
 * The Infra tab: a row for every Node and Link of the Map on screen, with a search box over them.
 * Each row's element lasts as long as the thing it lists, and only the parts that changed are
 * redrawn, so what is going on inside a row survives the next Map. A row's Label is edited in a
 * box beside it.
 */
import { type Edit, type ElementRef, type LiveMetric, type MarinerMap, richText } from "mariner";
import { infraRows, type InfraRow, type LinkRow, type NodeRow } from "./infra-rows.ts";

export interface InfraOptions {
  readonly search: HTMLInputElement;
  readonly nodes: HTMLElement;
  readonly links: HTMLElement;
  /** What heads the Links, hidden when none is listed. */
  readonly heading: HTMLElement;
  /** Every metric received for an id. */
  readonly metrics: (id: string) => readonly LiveMetric[];
  /** Makes an edit, and says whether it could. */
  readonly save: (edit: Edit) => boolean;
}

interface Row {
  readonly element: HTMLLIElement;
  readonly type: HTMLElement;
  readonly id: HTMLElement;
  readonly ends: HTMLElement;
  readonly label: HTMLElement;
  readonly metrics: HTMLElement;
  /** The text `label` was last formatted from. */
  written?: string | undefined;
  /** Where the Label is being typed, in place of `label`. */
  box?: HTMLTextAreaElement | undefined;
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
  // Empty, it takes no room.
  body.append(metrics);
  element.append(body);
  return { element, type, id, ends, label, metrics };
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

export const createInfra = ({ search, nodes, links, heading, metrics, save }: InfraOptions) => {
  /** By kind and id. */
  let rows = new Map<string, Row>();
  let shown: MarinerMap | undefined;
  /** Rows are being moved or removed, which takes the keyboard from a box without the user leaving it. */
  let arranging = false;

  const edit = (row: Row, { kind, id }: ElementRef) => {
    if (row.box) return row.box.focus();
    const opened = row.written ?? "";
    const box = document.createElement("textarea");
    box.className = "infra-box textarea textarea-sm w-full";
    box.setAttribute("aria-label", `Label of ${id}`);
    box.value = opened;

    const close = () => {
      // First, as removing the box blurs it.
      row.box = undefined;
      box.remove();
      row.label.hidden = false;
      draw();
    };
    const commit = () => {
      const label = box.value.trim() ? box.value : "";
      // An untouched box writes nothing, so it can't undo a change made to the Source meanwhile.
      if (box.value === opened || save({ type: kind === "node" ? "label" : "restyle", id, label })) close();
    };
    box.addEventListener("keydown", (event) => {
      // Keys typed here are not for the rows or the diagram.
      event.stopPropagation();
      if (event.isComposing) return;
      if (event.key === "Escape") close();
      else if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        commit();
      }
    });
    box.addEventListener("blur", () => {
      if (!arranging && row.box === box) commit();
    });

    row.box = box;
    row.label.hidden = true;
    row.label.after(box);
    box.focus();
  };

  const draw = () => {
    if (!shown) return;
    const listed = infraRows(shown, search.value);
    const kept = new Map<string, Row>();
    const focused = document.activeElement;
    const update = (row: InfraRow) => {
      const key = `${row.ref.kind}:${row.id}`;
      let drawn = rows.get(key);
      if (!drawn) {
        const made = (drawn = createRow(row.ref.kind));
        // Leaving another box now would close it and move this Label from under the pointer: the
        // click moves the keyboard instead.
        made.label.addEventListener("mousedown", (event) => {
          if (document.activeElement?.classList.contains("infra-box")) event.preventDefault();
        });
        made.label.addEventListener("click", (event) => {
          // A link in a Label is followed, not edited.
          if (!(event.target as Element).closest("a[href]")) edit(made, row.ref);
        });
      }
      kept.set(key, drawn);
      // A box being typed in stays in sight.
      drawn.element.hidden = !row.shown && !drawn.box;
      drawn.element.style.setProperty("--depth", `${row.depth}`);
      write(drawn.id, row.id);
      if (drawn.written !== row.label) {
        drawn.written = row.label;
        drawn.label.replaceChildren(row.label === undefined ? "" : richText(document, row.label, false));
      }
      writeMetrics(drawn.metrics, metrics(row.id));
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
    const nodeRows = listed.nodes.map(node);
    const linkRows = listed.links.map(link);
    arranging = true;
    arrange(nodes, nodeRows);
    arrange(links, linkRows);
    arranging = false;
    // A box whose row moved gets the keyboard back.
    if (focused instanceof HTMLTextAreaElement && focused.isConnected && focused !== document.activeElement) {
      if ([...kept.values()].some((row) => row.box === focused)) focused.focus();
    }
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
    /** Brings the rows up to date with the live values. */
    refresh: draw,
  };
};
