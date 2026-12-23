/** Saved diagrams as a grid of pictured, named tiles, each opening its diagram on a click. */
import type { SavedDiagram } from "./saved-diagrams.ts";

export const createDiagramTiles = (grid: HTMLElement, pick: (id: string) => void) => {
  let urls: string[] = [];
  return {
    /** Lists these, in this order, marking the one that is open. */
    show(diagrams: readonly SavedDiagram[], current: string | undefined) {
      const focused = grid.contains(document.activeElement)
        ? (document.activeElement as HTMLElement).dataset["diagram"]
        : undefined;
      for (const url of urls) URL.revokeObjectURL(url);
      urls = [];
      grid.replaceChildren(
        ...diagrams.map(({ id, name, picture }) => {
          const tile = document.createElement("button");
          tile.type = "button";
          tile.className = "diagram-tile";
          tile.dataset["diagram"] = id;
          tile.title = name;
          tile.setAttribute("aria-current", `${id === current}`);
          // One that has never been drawn has a plain tile.
          const image = document.createElement(picture ? "img" : "span");
          if (picture) {
            const url = URL.createObjectURL(picture);
            urls.push(url);
            Object.assign(image, { src: url, alt: "" });
          }
          const label = document.createElement("span");
          label.textContent = name;
          tile.append(image, label);
          tile.addEventListener("click", () => pick(id));
          return tile;
        }),
      );
      if (focused !== undefined) grid.querySelector<HTMLElement>(`[data-diagram="${focused}"]`)?.focus();
    },
  };
};
