/** Draws the diagrams already on a web page, as Mermaid's `run()` does. */
import { carried, type Edit, editSource, type MarinerMap, parse, previousFor } from "@mariner/core";
import { render, type RenderOptions, type View } from "./index.ts";

/** What the Markdown plugins emit, and what a plain Markdown renderer makes of a fence. */
// `inframap` is what the project was called: pages already written still draw.
const BLOCKS = "pre.mariner, pre > code.language-mariner, pre.inframap, pre > code.language-inframap";

export interface RunOptions extends RenderOptions {
  /** Where to look (default: the whole document). */
  readonly root?: ParentNode;
  /** CSS height of each diagram (default "400px"). The width is that of its surroundings. */
  readonly height?: string;
  /**
   * With `editable`, each edit is applied to the diagram's own text; this gets the
   * new text, e.g. to save it. `element` is the one the diagram is drawn in.
   */
  onChange?(source: string, element: HTMLElement): void;
}

/** Keeps a diagram and its text in step with the edits made in it. */
const follow = (
  view: View,
  source: string,
  parsed: MarinerMap,
  element: HTMLElement,
  onChange: RunOptions["onChange"],
) => {
  let text = source;
  let map = parsed;
  let busy = false;
  /** Edits made while the one before was being laid out, in terms of `map`. */
  let waiting: Edit[] = [];
  /** Throws if the edit can't be made, which the properties panel shows. */
  const apply = (edit: Edit) => {
    const next = editSource(text, map, edit);
    // Nothing to change: this puts a dropped node back.
    if (next === text) return view.setMap(map);
    busy = true;
    void parse(next, { previous: previousFor(map, edit) })
      .then((laidOut) => {
        const kept = waiting.map((later) => carried(later, { before: map, after: laidOut, by: edit, fresh: false }));
        waiting = kept.filter((later) => typeof later === "object");
        map = laidOut;
        text = next;
        view.setMap(map);
        for (const later of kept) {
          if (later === "gone")
            report(new Error("An edit made during a layout was left out: what it was made on has changed"));
        }
        onChange?.(text, element);
      })
      // The diagram stays as it was.
      .catch(report)
      .finally(() => {
        busy = false;
        while (!busy && waiting.length) {
          try {
            apply(waiting.shift()!);
          } catch (error) {
            report(error);
          }
        }
      });
  };
  // One at a time, so that each edit is made to the text the one before it left.
  view.on("edit", (edit) => (busy ? void waiting.push(edit) : apply(edit)));
};

const report = (error: unknown) => console.error(error);

/**
 * Replaces every ```` ```mariner ```` block under `root` with its diagram, and
 * resolves to the views of those that could be drawn (the rest show an error box).
 * Blocks already drawn are gone, so it is safe to call again after the page changes.
 * Call `dispose` on the views before removing their part of the page.
 */
export const run = async ({
  root = document,
  height = "400px",
  onChange,
  ...options
}: RunOptions = {}): Promise<View[]> => {
  // Every block is swapped out before anything is awaited, so that a second call can't draw it too.
  const diagrams = [...root.querySelectorAll(BLOCKS)].map((block) => {
    const source = block.textContent ?? "";
    const element = block.ownerDocument.createElement("div");
    element.className = "mariner";
    element.style.height = height;
    (block.tagName === "CODE" ? block.parentElement! : block).replaceWith(element);
    return { source, element };
  });
  const views = await Promise.all(
    diagrams.map(async ({ source, element }) => {
      // Laid out once. A Source that can't be is for `render`, which shows what is wrong.
      const map = await parse(source).catch(() => undefined);
      const view = await render(map ?? source, element, options);
      if (view && map && options.editable) follow(view, source, map, element, onChange);
      return view;
    }),
  );
  return views.filter((view) => view !== undefined);
};
