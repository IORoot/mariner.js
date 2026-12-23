/**
 * The Infra tab: a table of the Nodes of the Map on screen and one of its Links, with a search box
 * and a menu of columns over them. There is a column for each metric any row has had. Each row's
 * element lasts as long as the thing it lists, and only the parts that changed are redrawn, so what
 * is going on inside a row survives the next Map. Clicking a row selects and double-clicking goes to
 * it; a plain click on its ID or Label edits it in a box instead. Which rows are marked as selected
 * is told to the tab, not kept by it. A box whose Node or Link a redraw takes away stays, with its
 * text, in a row that can no longer save.
 *
 * Each row starts with a picture: a Node's is taken off screen while the tab is
 * on show, and alike Nodes share one; a Link's is a sample of its line.
 */
import {
  ago,
  type Edit,
  type ElementRef,
  linkColours,
  type LiveMetric,
  type MapNode,
  type MarinerMap,
  type RenderOptions,
  richText,
} from "mariner-js";
import {
  type Cell,
  type Column,
  columnsOf,
  isOn,
  latest,
  METRIC,
  nextSort,
  type Sort,
  sorted,
  type TableName,
} from "./infra-columns.ts";
import { clickedRows, type InfraRow, infraRows, type LinkRow, type NodeRow, rowKey, sameThing } from "./infra-rows.ts";
import { lineSample } from "./line-sample.ts";
import type { Studio } from "./studio.ts";

export interface InfraOptions {
  readonly search: HTMLInputElement;
  /** The menu that switches columns on and off. */
  readonly columns: HTMLDetailsElement;
  readonly nodes: HTMLTableElement;
  readonly links: HTMLTableElement;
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
  /** Makes an edit, and says whether it could. */
  readonly save: (edit: Edit) => boolean;
}

interface Row {
  readonly element: HTMLTableRowElement;
  readonly picture: HTMLTableCellElement;
  /** What `picture` is to show: the key of a Node's picture, or of the sample drawn for a Link. */
  wanted?: string;
  /** A cell for each column it has been shown with, by the column's key. */
  readonly cells: Map<string, HTMLTableCellElement>;
  readonly id: HTMLElement;
  readonly label: HTMLElement;
  /** The text `label` was last formatted from. */
  written?: string | undefined;
  /** Where the Label or the ID is being typed, in place of its field. */
  box?: HTMLInputElement | HTMLTextAreaElement | undefined;
  /** What the box was opened on: the Map then, and what in it. */
  boxFor?: { readonly map: MarinerMap; readonly ref: ElementRef } | undefined;
  /** Set once a redraw has taken away what the box was for: why it can no longer save, under it. */
  refusal?: HTMLElement | undefined;
}

/** How often the ages are rewritten while the tab is on show. */
const TICK_MS = 1000;

const COLUMNS_KEY = "mariner:infra-columns";
const SORT_KEY = "mariner:infra-sort";
const TABLES: readonly TableName[] = ["nodes", "links"];
const HEADINGS: Readonly<Record<TableName, string>> = { nodes: "Nodes", links: "Connections" };

const part = <K extends keyof HTMLElementTagNameMap>(name: string, tag: K) => {
  const element = document.createElement(tag);
  element.className = `infra-${name}`;
  return element;
};

/** What was kept under `key`, or nothing if it can't be read. */
const kept = <T extends object>(key: string): T => {
  try {
    return (JSON.parse(localStorage.getItem(key) ?? "null") ?? {}) as T;
  } catch {
    return {} as T;
  }
};

const createRow = (kind: "node" | "link"): Row => {
  const element = document.createElement("tr");
  element.className = "infra-row";
  element.dataset["kind"] = kind;
  const picture = part("picture", "td");
  if (kind === "node") {
    const image = document.createElement("img");
    image.alt = "";
    picture.append(image);
  }
  const cell = (key: string, value: HTMLElement) => {
    const made = part("editable", "td");
    made.dataset["column"] = key;
    made.append(value);
    return made;
  };
  const id = part("id", "span");
  const label = part("label", "div");
  const cells = new Map([
    ["id", cell("id", id)],
    ["label", cell("label", label)],
  ]);
  return { element, picture, cells, id, label };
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

/** What in a row always has clicks of its own. A plain click on its Label does too. */
const OWN_CLICKS = "a, button, input, textarea";

/** Whether a click is for selecting, wherever in the row it lands. */
const selecting = ({ metaKey, ctrlKey, shiftKey }: MouseEvent) => metaKey || ctrlKey || shiftKey;

export const createInfra = (options: InfraOptions) => {
  const {
    search,
    columns: menu,
    nodes,
    links,
    heading,
    studio,
    look,
    visible,
    metrics,
    selected,
    pick,
    focus,
    save,
  } = options;
  /** By kind and id. */
  let rows = new Map<string, Row>();
  let shown: MarinerMap | undefined;
  /** Rows no longer listing anything, kept for the text in their boxes. */
  let lost: Row[] = [];
  /** The rows the search leaves listed, in the order shown. */
  let listedRefs: ElementRef[] = [];
  /** The row last clicked without Shift, which a Shift-click ranges from. */
  let anchor: ElementRef | undefined;
  /** The keys of the rows marked as selected. */
  let marked = new Set<string>();
  /** Rows are being moved or removed, which takes the keyboard from a box without the user leaving it. */
  let arranging = false;
  /** The columns switched on or off by hand, by table and key. */
  const chosen = kept<Record<string, boolean>>(COLUMNS_KEY);
  const sorts = kept<Partial<Record<TableName, Sort>>>(SORT_KEY);
  /** The order each table's rows were last put in, by key, held while a box is open. */
  const orders: Record<TableName, string[]> = { nodes: [], links: [] };
  const tables = { nodes, links };
  const heads = {} as Record<TableName, HTMLTableRowElement>;
  const bodies = {} as Record<TableName, HTMLTableSectionElement>;
  for (const name of TABLES) {
    heads[name] = document.createElement("tr");
    bodies[name] = document.createElement("tbody");
    const head = document.createElement("thead");
    head.append(heads[name]);
    tables[name].replaceChildren(head, bodies[name]);
  }

  /** Each picture's address by what it is of and how it is drawn, kept while a row wants it. */
  const pictures = new Map<string, Promise<string | undefined>>();
  let wanted = new Set<string>();

  const take = (key: string, node: MapNode, options: RenderOptions) => {
    const none = () => void pictures.delete(key);
    const taking = studio
      .take(node, options, () => visible() && wanted.has(key))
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
    const own = (event: MouseEvent) =>
      (event.target as Element).closest(selecting(event) ? OWN_CLICKS : `.infra-editable, ${OWN_CLICKS}`) !== null;
    // Shift-click would otherwise select the text in between.
    element.addEventListener("mousedown", (event) => {
      if (event.shiftKey && !own(event)) event.preventDefault();
    });
    element.addEventListener("click", (event) => {
      if (own(event) || element.dataset["lost"]) return;
      const mods = { toggle: event.metaKey || event.ctrlKey, range: event.shiftKey };
      const next = clickedRows(selected(), listedRefs, anchor, ref, mods);
      if (!mods.range) anchor = ref;
      pick(next);
    });
    element.addEventListener("dblclick", (event) => {
      if (!own(event) && !element.dataset["lost"]) focus(ref);
    });
  };

  /** Opens a box on a Node's ID or on the Label, in place of its field. `typed` is what to show, if not what it was. */
  const edit = (row: Row, { kind, id }: ElementRef, field: "id" | "label" = "label", typed?: string) => {
    if (row.box) return row.box.focus();
    const onId = field === "id";
    const shownField = onId ? row.id : row.label;
    const opened = onId ? id : (row.written ?? "");
    const box = onId ? document.createElement("input") : document.createElement("textarea");
    box.className = onId ? "infra-box font-mono" : "infra-box";
    box.setAttribute("aria-label", `${onId ? "ID" : "Label"} of ${id}`);
    box.value = typed ?? opened;

    const close = () => {
      // First, as removing the box blurs it.
      row.box = undefined;
      row.refusal?.remove();
      box.remove();
      shownField.hidden = false;
      draw();
    };
    const commit = () => {
      if (onId) {
        const to = box.value.trim();
        if (to === opened) return close();
        const typing = box.value;
        // The rename takes this row's ID away, so the box closes first; a refused rename brings it back with the text.
        close();
        if (!save({ type: "rename", id, to })) {
          const again = rows.get(rowKey({ kind, id }));
          if (again) edit(again, { kind, id }, "id", typing);
        }
        return;
      }
      const label = box.value.trim() ? box.value : "";
      // An untouched box writes nothing, so it can't undo a change made to the Source meanwhile.
      // One that has lost what it was for keeps the typing, and only Esc closes it.
      if (row.refusal) {
        if (box.value === opened) close();
      } else if (box.value === opened || save({ type: kind === "node" ? "label" : "restyle", id, label })) close();
    };
    const onKey = (event: KeyboardEvent) => {
      // Keys typed here are not for the rows or the diagram.
      event.stopPropagation();
      if (event.isComposing) return;
      if (event.key === "Escape") close();
      else if (event.key === "Enter" && (onId || !event.shiftKey)) {
        event.preventDefault();
        commit();
      }
    };
    box.addEventListener("keydown", onKey as EventListener);
    box.addEventListener("blur", () => {
      if (!arranging && row.box === box) commit();
    });

    row.box = box;
    row.boxFor = { map: shown!, ref: { kind, id } };
    shownField.hidden = true;
    shownField.after(box);
    box.focus();
  };

  /** Says in the row why its box can't be saved. */
  const lose = (row: Row) => {
    const { kind, id } = row.boxFor!.ref;
    row.refusal = part("refusal", "div");
    row.refusal.setAttribute("role", "alert");
    row.refusal.textContent = `Not saved: ${kind === "node" ? "Node" : "Link"} "${id}" was removed, renamed or changed. Copy your text, then press Esc.`;
    row.cells.get("label")!.append(row.refusal);
    row.element.hidden = false;
    // Its clicks would pick whatever has the id now.
    row.element.dataset["lost"] = "true";
    row.element.setAttribute("aria-current", "false");
  };

  /** A column's header: its name, which sorts by it, and which way it is sorted. */
  const header = (name: TableName, { key, title }: Column) => {
    const cell = document.createElement("th");
    cell.dataset["column"] = key;
    const sort = sorts[name]?.key === key ? sorts[name] : undefined;
    cell.ariaSort = sort ? (sort.down ? "descending" : "ascending") : "none";
    const button = part("sort", "button");
    button.type = "button";
    button.textContent = `${title}${sort ? (sort.down ? " ▼" : " ▲") : ""}`;
    button.title = `Sort by ${title}`;
    button.addEventListener("click", () => {
      const next = nextSort(sorts[name], key);
      if (next) sorts[name] = next;
      else delete sorts[name];
      localStorage.setItem(SORT_KEY, JSON.stringify(sorts));
      draw();
      heads[name].querySelector<HTMLButtonElement>(`[data-column="${CSS.escape(key)}"] button`)?.focus();
    });
    cell.append(button);
    return cell;
  };

  /** What the menu and each table's headers were last made from, so that a poll leaves them alone. */
  let listedColumns = "";
  const drawnHeads: Record<TableName, string> = { nodes: "", links: "" };

  const showMenu = (all: Readonly<Record<TableName, readonly Column[]>>) => {
    const listed = JSON.stringify(all);
    if (listed === listedColumns) return;
    listedColumns = listed;
    const items = TABLES.flatMap((name) => {
      const title = document.createElement("li");
      title.className = "menu-title";
      title.textContent = HEADINGS[name];
      return [
        title,
        ...all[name]
          .filter(({ key }) => key !== "id")
          .map(({ key, title }) => {
            const chosenAs = `${name}:${key}`;
            const check = document.createElement("input");
            check.type = "checkbox";
            check.className = "checkbox checkbox-xs";
            check.checked = isOn(key, chosen[chosenAs] === undefined ? {} : { [key]: chosen[chosenAs] });
            check.addEventListener("change", () => {
              chosen[chosenAs] = check.checked;
              localStorage.setItem(COLUMNS_KEY, JSON.stringify(chosen));
              draw();
            });
            const label = document.createElement("label");
            label.append(check, title);
            const item = document.createElement("li");
            item.append(label);
            return item;
          }),
      ];
    });
    menu.querySelector("ul")!.replaceChildren(...items);
  };

  const draw = () => {
    if (!shown) return;
    const listed = infraRows(shown, search.value);
    const current = new Map<string, Row>();
    const focused = document.activeElement;
    const newlyLost: Row[] = [];
    for (const [key, row] of rows) {
      if (row.box && !sameThing(row.boxFor!.map, shown, row.boxFor!.ref)) {
        lose(row);
        // Out of the way of whatever has its id now.
        rows.delete(key);
        newlyLost.push(row);
      }
    }
    lost = [...lost.filter((row) => row.box), ...newlyLost];
    const editing = [...rows.values()].some((row) => row.box);

    const values = new Map<string, ReadonlyMap<string, LiveMetric>>(
      [...listed.nodes, ...listed.links].map(({ id }) => [
        id,
        new Map(metrics(id).map((metric) => [metric.name, metric])),
      ]),
    );
    const columnsFor = (name: TableName) =>
      columnsOf(
        name,
        listed[name].flatMap(({ id }) => [...values.get(id)!.keys()]),
      );
    const all = { nodes: columnsFor("nodes"), links: columnsFor("links") };
    showMenu(all);

    const make = (row: InfraRow) => {
      const made = createRow(row.ref.kind);
      listen(made.element, row.ref);
      for (const field of ["id", "label"] as const) {
        const cell = made.cells.get(field)!;
        // Leaving another box now would close it and move this cell from under the pointer: the
        // click moves the keyboard instead.
        cell.addEventListener("mousedown", (event) => {
          if (!selecting(event) && document.activeElement?.classList.contains("infra-box")) event.preventDefault();
        });
        cell.addEventListener("click", (event) => {
          // A link in a Label is followed, not edited.
          if (!selecting(event) && !(event.target as Element).closest("a[href], textarea, input"))
            edit(made, row.ref, field);
        });
      }
      return made;
    };

    /** A row's Checked or Updated time: the latest of any of its metrics. */
    const ageOf = (row: InfraRow, key: string) =>
      latest([...values.get(row.id)!.values()].map((metric) => (key === "checked" ? metric.at : metric.changedAt)));

    /** What a cell sorts by: a time for the ages, so that their order holds as the words change. */
    const cellValue = (row: InfraRow, key: string): Cell => {
      if (key.startsWith(METRIC)) return values.get(row.id)!.get(key.slice(METRIC.length))?.value;
      if (key === "checked" || key === "updated") return ageOf(row, key);
      const { inside, from, to } = row as Partial<NodeRow & LinkRow>;
      return { id: row.id, label: row.label, inside, from, to }[key];
    };

    const update = (name: TableName, row: InfraRow, on: readonly Column[]) => {
      const key = rowKey(row.ref);
      const drawn = rows.get(key) ?? make(row);
      current.set(key, drawn);
      // Lessons point at a row by its kind and id; the picture is in sight however far the row runs.
      drawn.picture.dataset["lesson"] = `infra-${row.ref.kind}:${row.id}`;
      showMark(drawn, key);
      // A box being typed in stays in sight.
      drawn.element.hidden = !row.shown && !drawn.box;
      write(drawn.id, row.id);
      if (drawn.written !== row.label) {
        drawn.written = row.label;
        drawn.label.replaceChildren(row.label === undefined ? "" : richText(document, row.label, false));
      }
      const cells = on.map(({ key: column }) => {
        let cell = drawn.cells.get(column);
        if (!cell) {
          cell = part(column.startsWith(METRIC) ? "metric" : "field", "td");
          cell.dataset["column"] = column;
          drawn.cells.set(column, cell);
        }
        if (column === "id" || column === "label") return cell;
        const value = cellValue(row, column);
        const metric = column.startsWith(METRIC) ? values.get(row.id)!.get(column.slice(METRIC.length)) : undefined;
        const word = typeof value === "boolean" ? (value ? "yes" : "no") : (value ?? "");
        const age = column === "checked" || column === "updated";
        write(
          cell,
          age && value !== undefined ? ago(value as number) : `${word}${metric?.unit ? ` ${metric.unit}` : ""}`,
        );
        cell.style.color = metric?.colour ?? "";
        return cell;
      });
      arrange(drawn.element, [drawn.picture, ...cells]);
      return drawn.element;
    };

    const pictured: [Row, NodeRow][] = [];
    listedRefs = [];
    arranging = true;
    for (const name of TABLES) {
      const on = all[name].filter(({ key }) =>
        isOn(key, chosen[`${name}:${key}`] === undefined ? {} : { [key]: chosen[`${name}:${key}`]! }),
      );
      const sort = sorts[name];
      const head = JSON.stringify([on, sort]);
      if (head !== drawnHeads[name]) {
        drawnHeads[name] = head;
        const corner = document.createElement("th");
        corner.className = "infra-picture";
        corner.ariaLabel = "Picture";
        heads[name].replaceChildren(corner, ...on.map((column) => header(name, column)));
      }
      let ordered: InfraRow[] = [...listed[name]];
      if (editing) {
        // Rows hold still under a box; new ones go to the end.
        const at = (row: InfraRow) => {
          const index = orders[name].indexOf(rowKey(row.ref));
          return index < 0 ? orders[name].length : index;
        };
        ordered.sort((a, b) => at(a) - at(b));
      } else if (sort && on.some(({ key }) => key === sort.key)) {
        ordered = sorted(ordered, (row) => cellValue(row, sort.key), sort.down);
      }
      orders[name] = ordered.map((row) => rowKey(row.ref));
      listedRefs.push(...ordered.filter((row) => row.shown).map((row) => row.ref));
      const elements = ordered.map((row) => {
        const element = update(name, row, on);
        if (name === "nodes") pictured.push([current.get(rowKey(row.ref))!, row as NodeRow]);
        else {
          const drawn = current.get(rowKey(row.ref))!;
          const { sample } = row as LinkRow;
          const colours = linkColours(shown!, sample, look());
          const key = [sample.style, sample.arrows, colours.line, colours.background].join(" ");
          if (drawn.wanted !== key) {
            drawn.wanted = key;
            drawn.picture.replaceChildren(lineSample(sample, colours.line));
            drawn.picture.style.background = colours.background;
          }
        }
        return element;
      });
      // Rows that lost what they were for stay at the end of their table while their text is in them.
      const kind = name === "nodes" ? "node" : "link";
      const orphans = lost.filter((row) => row.boxFor!.ref.kind === kind).map((row) => row.element);
      arrange(bodies[name], [...elements, ...orphans]);
    }
    arranging = false;
    // It may have gone to the end of a long list, out of sight.
    for (const row of newlyLost) row.element.scrollIntoView({ block: "nearest" });
    // A box whose row moved gets the keyboard back.
    if (focused instanceof HTMLElement && focused.classList.contains("infra-box") && focused.isConnected) {
      if (focused !== document.activeElement && [...current.values(), ...lost].some((row) => row.box === focused)) {
        focused.focus();
      }
    }
    const anyLinks = listed.links.some((row) => row.shown) || lost.some((row) => row.boxFor!.ref.kind === "link");
    heading.hidden = !anyLinks;
    tables.links.hidden = !anyLinks;
    rows = current;
    if (visible()) photograph(pictured);
  };

  search.addEventListener("input", draw);
  // The ages count on while someone is looking; a box being typed in is left alone.
  setInterval(() => {
    if (visible() && ![...rows.values(), ...lost].some((row) => row.box)) draw();
  }, TICK_MS);
  // The menu closes on a click anywhere else.
  document.addEventListener("click", (event) => {
    if (!menu.contains(event.target as Node)) menu.open = false;
  });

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
    /** Scrolls to the first marked row listed, if there is one. */
    reveal() {
      for (const list of [nodes, links]) {
        const row = list.querySelector('[aria-current="true"]:not([hidden])');
        if (row) return row.scrollIntoView({ block: "nearest" });
      }
    },
  };
};
