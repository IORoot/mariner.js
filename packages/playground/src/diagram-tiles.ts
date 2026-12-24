/**
 * Saved diagrams as a grid of pictured, named tiles, each opening its diagram on a click, behind a
 * "+" tile that starts a new one. Given `actions`, each has buttons under it to rename, duplicate
 * and delete its diagram. The welcome modal's templates are tiles of the same make.
 */
import type { ListedDiagram } from "./saved-diagrams.ts";

export interface DiagramActions {
  rename(diagram: ListedDiagram): void;
  duplicate(diagram: ListedDiagram): void;
  remove(diagram: ListedDiagram): void;
}

const icon = (paths: string) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${paths}</svg>`;

const ACTIONS = [
  ["rename", "Rename", icon('<path d="M17 3a2.8 2.8 0 0 1 4 4L7.5 20.5 2 22l1.5-5.5z"/>')],
  [
    "duplicate",
    "Duplicate",
    icon(
      '<rect x="9" y="9" width="12" height="12" rx="2"/><path d="M5 15H4a1 1 0 0 1-1-1V4a1 1 0 0 1 1-1h10a1 1 0 0 1 1 1v1"/>',
    ),
  ],
  ["remove", "Delete", icon('<path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6M10 11v6M14 11v6"/>')],
] as const;

/** A square button of a picture over a name. */
export const createTile = (name: string, title: string, image: HTMLElement, click: () => void) => {
  const tile = document.createElement("button");
  tile.type = "button";
  tile.className = "diagram-tile";
  tile.title = title;
  const label = document.createElement("span");
  label.textContent = name;
  tile.append(image, label);
  tile.addEventListener("click", click);
  return tile;
};

export const createDiagramTiles = (
  grid: HTMLElement,
  pick: (id: string) => void,
  create: () => void,
  actions?: DiagramActions,
) => {
  let urls: string[] = [];
  return {
    /** Lists these, in this order, marking the one that is open. */
    show(diagrams: readonly ListedDiagram[], current: string | undefined) {
      const focused = grid.contains(document.activeElement) ? (document.activeElement as HTMLElement) : undefined;
      const { diagram: had, action } = focused?.dataset ?? {};
      for (const url of urls) URL.revokeObjectURL(url);
      urls = [];
      const mark = document.createElement("span");
      mark.className = "flex items-center justify-center text-4xl font-light";
      mark.textContent = "+";
      mark.setAttribute("aria-hidden", "true");
      const plus = createTile("New", "New diagram", mark, create);
      // No diagram's id, so that it keeps the keyboard when the tiles are redrawn.
      plus.dataset.diagram = "";
      grid.replaceChildren(
        plus,
        ...diagrams.map((diagram) => {
          const { id, name, picture } = diagram;
          // One that has never been drawn has a plain tile.
          const image = document.createElement(picture ? "img" : "span");
          if (picture) {
            const url = URL.createObjectURL(picture);
            urls.push(url);
            Object.assign(image, { src: url, alt: "" });
          }
          const tile = createTile(name, name, image, () => pick(id));
          tile.dataset.diagram = id;
          tile.setAttribute("aria-current", `${id === current}`);
          if (!actions) return tile;
          const row = document.createElement("div");
          row.className = "flex justify-center";
          row.append(
            ...ACTIONS.map(([does, says, svg]) => {
              const button = document.createElement("button");
              button.type = "button";
              button.className = "btn btn-xs btn-ghost btn-square";
              button.dataset.diagram = id;
              button.dataset.action = does;
              button.title = says;
              button.setAttribute("aria-label", `${says} ${name}`);
              button.innerHTML = svg;
              button.addEventListener("click", () => actions[does](diagram));
              return button;
            }),
          );
          const item = document.createElement("div");
          item.className = "flex min-w-0 flex-col gap-1";
          item.append(tile, row);
          return item;
        }),
      );
      if (had === undefined) return;
      const same = `[data-diagram="${had}"]${action ? `[data-action="${action}"]` : ":not([data-action])"}`;
      // One just deleted leaves the keyboard on the first tile.
      (grid.querySelector<HTMLElement>(same) ?? grid.querySelector("button"))?.focus({
        preventScroll: true,
      });
    },
  };
};
