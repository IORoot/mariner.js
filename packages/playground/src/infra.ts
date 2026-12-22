/**
 * The Infra tab: a row for every Node and Link of the Map on screen, with a search box over them.
 * Each row's element lasts as long as the thing it lists, and only the parts that changed are
 * redrawn, so what is going on inside a row survives the next Map. Clicking a row selects and
 * double-clicking goes to it; a plain click on its Label edits it in a box instead. Which rows are
 * marked as selected is told to the tab, not kept by it. A box whose Node or Link a redraw takes away
 * stays, with its text, in a row that can no longer save.
 *
 * Each row starts with a picture: a Node's is taken off screen while the tab is
 * on show, and alike Nodes share one; a Link's is a sample of its line.
 */
import {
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
  clickedRows,
  type InfraRow,
  infraRows,
  type LinkRow,
  type NodeRow,
  platformsHiding,
  rowKey,
  sameThing,
} from "./infra-rows.ts";
import { lineSample } from "./line-sample.ts";
import type { Studio } from "./studio.ts";

export interface InfraOptions {
  readonly search: HTMLInputElement;
  /** Folds every Platform's rows, or opens them all when they are folded. */
  readonly fold: HTMLButtonElement;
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
  /** Makes an edit, and says whether it could. */
  readonly save: (edit: Edit) => boolean;
}

interface Row {
  readonly element: HTMLLIElement;
  readonly picture: HTMLElement;
  /** What `picture` is to show: the key of a Node's picture, or of the sample drawn for a Link. */
  wanted?: string;
  /** The ID and Label fields side by side, and each field's box. */
  readonly fields: HTMLElement;
  readonly idField: HTMLElement;
  readonly labelField: HTMLElement;
  /** A Node's: folds the rows under it, and says how many there are. Absent on a Link. */
  readonly toggle?: HTMLButtonElement | undefined;
  readonly holds?: HTMLElement | undefined;
  readonly id: HTMLElement;
  readonly ends: HTMLElement;
  readonly label: HTMLElement;
  readonly metrics: HTMLElement;
  /** The text `label` was last formatted from. */
  written?: string | undefined;
  /** Where the Label or the ID is being typed, in place of its field. */
  box?: HTMLInputElement | HTMLTextAreaElement | undefined;
  /** What the box was opened on: the Map then, and what in it. */
  boxFor?: { readonly map: MarinerMap; readonly ref: ElementRef } | undefined;
  /** Set once a redraw has taken away what the box was for: why it can no longer save, under it. */
  refusal?: HTMLElement | undefined;
}

const part = (name: string, tag = "div") => {
  const element = document.createElement(tag);
  element.className = `infra-${name}`;
  return element;
};

const badge = (element: HTMLElement, ...classes: string[]) => {
  element.classList.add("badge", "badge-sm", ...classes);
  return element;
};

/** A field: its name as a prefix segment, and the value beside it, in one box. */
const field = (name: string, value: HTMLElement, editable: boolean) => {
  const box = part("field");
  if (editable) box.classList.add("infra-editable");
  const prefix = part("prefix", "span");
  prefix.textContent = name;
  box.append(prefix, value);
  return box;
};

const createRow = (kind: "node" | "link"): Row => {
  const element = document.createElement("li");
  element.className = "list-row infra-row";
  element.dataset["kind"] = kind;
  const node = kind === "node";
  const body = part("body");
  body.classList.add("list-col-grow");
  // A Link's ID is derived from its ends, so it is shown but not editable.
  const id = part("id", "span");
  const idField = field("ID", id, node);
  const label = part("label");
  const labelField = field("Label", label, true);
  const fields = part("fields");
  fields.append(idField, labelField);
  const ends = badge(part("ends", "span"), "badge-ghost");
  const metrics = part("metrics");
  // A row only has the parts its kind shows. A Node's side is its fold toggle and count.
  const toggle = node ? createToggle() : undefined;
  const holds = node ? badge(part("holds", "span"), "badge-outline") : undefined;
  const side = part("side");
  // The count sits to the left of the chevron.
  side.append(...(holds ? [holds] : []), ...(toggle ? [toggle] : []));
  body.append(fields, ...(kind === "link" ? [ends] : []), metrics);
  const picture = part("picture");
  if (node) {
    const image = document.createElement("img");
    image.alt = "";
    picture.append(image);
  }
  element.append(picture, body, ...(node ? [side] : []));
  return { element, picture, toggle, holds, fields, idField, labelField, id, ends, label, metrics };
};

/** Folds the rows under a Node. Its chevron turns when the rows are open. */
const createToggle = () => {
  const toggle = document.createElement("button");
  toggle.type = "button";
  toggle.className = "btn btn-ghost btn-xs btn-square infra-toggle";
  toggle.innerHTML = `<svg viewBox="0 0 12 12" aria-hidden="true" width="10" height="10"><path d="M3 4.5 6 7.5 9 4.5" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
  return toggle;
};

/** Leaves alone what already says so. */
const write = (element: HTMLElement, text: string) => {
  if (element.textContent !== text) element.textContent = text;
};

/** Each metric as `name value unit`, in the colour the diagram would give it. */
const writeMetrics = (element: HTMLElement, metrics: readonly LiveMetric[]) =>
  element.replaceChildren(
    ...metrics.map(({ name, value, unit, colour }) => {
      const metric = badge(part("metric", "span"), "badge-ghost", "font-mono");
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

/** What in a row always has clicks of its own. A plain click on its Label does too. */
const OWN_CLICKS = "a, button, input, textarea";

/** Whether a click is for selecting, wherever in the row it lands. */
const selecting = ({ metaKey, ctrlKey, shiftKey }: MouseEvent) => metaKey || ctrlKey || shiftKey;

/** The Platforms with Nodes under them, which are the ones a fold can close. */
const foldable = (map: MarinerMap | undefined) => {
  const holding = new Set(map?.nodes.map((node) => node.parent).filter((id) => id !== undefined));
  return [...holding];
};

export const createInfra = (options: InfraOptions) => {
  const { search, fold, nodes, links, heading, studio, look, visible, metrics, selected, pick, focus, save } = options;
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
  /** The Platforms whose rows are folded. Only the tab keeps this: the diagram's Collapsed Platforms are not touched. */
  let collapsed = new Set<string>();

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
    row.refusal = part("refusal");
    row.refusal.setAttribute("role", "alert");
    row.refusal.textContent = `Not saved: ${kind === "node" ? "Node" : "Link"} "${id}" was removed, renamed or changed. Copy your text, then press Esc.`;
    row.fields.after(row.refusal);
    row.element.hidden = false;
    // Its clicks would pick whatever has the id now.
    row.element.dataset["lost"] = "true";
    row.element.setAttribute("aria-current", "false");
  };

  const draw = () => {
    if (!shown) return;
    // A Platform that has been removed or renamed starts open.
    collapsed = new Set([...collapsed].filter((id) => shown!.nodes.some((node) => node.id === id)));
    const listed = infraRows(shown, search.value, collapsed);
    listedRefs = [...listed.nodes, ...listed.links].filter((row) => row.shown).map((row) => row.ref);
    const kept = new Map<string, Row>();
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
    const update = (row: InfraRow) => {
      const key = rowKey(row.ref);
      let drawn = rows.get(key);
      if (!drawn) {
        const made = (drawn = createRow(row.ref.kind));
        listen(made.element, row.ref);
        // Leaving another box now would close it and move this Label from under the pointer: the
        // click moves the keyboard instead.
        if (row.ref.kind === "node") {
          made.idField.addEventListener("mousedown", (event) => {
            if (!selecting(event) && document.activeElement?.classList.contains("infra-box")) event.preventDefault();
          });
          made.idField.addEventListener("click", (event) => {
            if (!selecting(event)) edit(made, row.ref, "id");
          });
        }
        made.labelField.addEventListener("mousedown", (event) => {
          if (!selecting(event) && document.activeElement?.classList.contains("infra-box")) event.preventDefault();
        });
        made.toggle?.addEventListener("click", (event) => {
          event.stopPropagation();
          if (collapsed.has(row.ref.id)) collapsed.delete(row.ref.id);
          else collapsed.add(row.ref.id);
          draw();
        });
        made.labelField.addEventListener("click", (event) => {
          // A link in a Label is followed, not edited.
          if (!selecting(event) && !(event.target as Element).closest("a[href]")) edit(made, row.ref);
        });
      }
      kept.set(key, drawn);
      // Lessons point at a row by its kind and id.
      drawn.element.dataset["lesson"] = `infra-${row.ref.kind}:${row.id}`;
      showMark(drawn, key);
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
    const pictured: [Row, NodeRow][] = [];
    const node = (row: NodeRow) => {
      const drawn = update(row);
      pictured.push([drawn, row]);
      const open = !collapsed.has(row.id);
      // Without anything under it, the toggle keeps its place so the column stays in line.
      drawn.toggle!.classList.toggle("invisible", row.holds === 0);
      drawn.toggle!.disabled = row.holds === 0;
      drawn.toggle!.setAttribute("aria-expanded", `${open}`);
      drawn.toggle!.setAttribute("aria-label", `${open ? "Collapse" : "Expand"} ${row.id}`);
      drawn.toggle!.title = drawn.toggle!.getAttribute("aria-label")!;
      drawn.holds!.hidden = row.holds === 0;
      write(drawn.holds!, `${row.holds} inside`);
      return drawn.element;
    };
    const link = (row: LinkRow) => {
      const drawn = update(row);
      write(drawn.ends, `${row.from} → ${row.to}`);
      const colours = linkColours(shown!, row.sample, look());
      const key = [row.sample.style, row.sample.arrows, colours.line, colours.background].join(" ");
      if (drawn.wanted !== key) {
        drawn.wanted = key;
        drawn.picture.replaceChildren(lineSample(row.sample, colours.line));
        drawn.picture.style.background = colours.background;
      }
      return drawn.element;
    };
    const nodeRows = listed.nodes.map(node);
    const linkRows = listed.links.map(link);
    arranging = true;
    // Rows that lost what they were for stay at the end of their list while their text is in them.
    const orphans = (kind: ElementRef["kind"]) =>
      lost.filter((row) => row.boxFor!.ref.kind === kind).map((row) => row.element);
    arrange(nodes, [...nodeRows, ...orphans("node")]);
    arrange(links, [...linkRows, ...orphans("link")]);
    arranging = false;
    // It may have gone to the end of a long list, out of sight.
    for (const row of newlyLost) row.element.scrollIntoView({ block: "nearest" });
    // A box whose row moved gets the keyboard back.
    if (focused instanceof HTMLElement && focused.classList.contains("infra-box") && focused.isConnected) {
      if (focused !== document.activeElement && [...kept.values(), ...lost].some((row) => row.box === focused)) {
        focused.focus();
      }
    }
    heading.hidden = !listed.links.some((row) => row.shown) && !orphans("link").length;
    const platforms = foldable(shown);
    const anyOpen = platforms.some((id) => !collapsed.has(id));
    write(fold, anyOpen ? "Collapse all" : "Expand all");
    fold.disabled = platforms.length === 0;
    rows = kept;
    if (visible()) photograph(pictured);
  };

  search.addEventListener("input", draw);
  fold.addEventListener("click", () => {
    const platforms = foldable(shown!);
    const anyOpen = platforms.some((id) => !collapsed.has(id));
    collapsed = anyOpen ? new Set(platforms) : new Set();
    draw();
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
      // A selected row under a folded Platform has to be seen, so its Platforms open.
      const opening = shown ? platformsHiding(shown, refs, [...collapsed]) : [];
      if (opening.length) {
        collapsed = new Set([...collapsed].filter((id) => !opening.includes(id)));
        draw();
        return;
      }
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
