/** The Infra tab's Auto arrange menu: a pictured tile for each method, which arranges what the menu says it will. */
import { ARRANGE_METHODS, ARRANGE_SPACING, type ArrangeMethod } from "mariner-js";

export interface ArrangeMenuOptions {
  readonly menu: HTMLDetailsElement;
  /** Says what a tile would arrange. */
  readonly what: HTMLElement;
  readonly tiles: HTMLElement;
  /** How far apart a tile puts things: moving it changes nothing by itself. */
  readonly spacing: HTMLInputElement;
  readonly spacingValue: HTMLElement;
  /** Leaves the layout as it is but for its gaps. */
  readonly keep: HTMLButtonElement;
  /** Says why nothing was arranged. */
  readonly said: HTMLElement;
  /** Throws if it can't be done. */
  arrange(method: ArrangeMethod, spacing: number): Promise<void>;
}

const SPACING_KEY = "mariner:arrange-spacing";

/** Each tile's little diagram: where its boxes stand on the ground, and which are joined. */
type Pictured = Exclude<ArrangeMethod, "keep">;

const PICTURES: Record<Pictured, { readonly boxes: readonly [number, number][]; readonly links: string }> = {
  horizontal: {
    boxes: [
      [0, 1],
      [2, 0],
      [2, 2],
      [4, 1],
    ],
    links: "01 02 13 23",
  },
  vertical: {
    boxes: [
      [1, 0],
      [0, 2],
      [2, 2],
      [1, 4],
    ],
    links: "01 02 13 23",
  },
  tree: {
    boxes: [
      [2, 0],
      [1, 2],
      [3, 2],
      [0, 4],
      [2, 4],
      [4, 4],
    ],
    links: "01 02 13 14 25",
  },
  grid: {
    boxes: [
      [0, 0],
      [2, 0],
      [4, 0],
      [0, 2],
      [2, 2],
      [4, 2],
      [0, 4],
      [2, 4],
      [4, 4],
    ],
    links: "",
  },
};

/** The ground as the isometric view has it: x down to the right, y down to the left. */
const onScreen = ([x, y]: readonly [number, number]) => [(x - y) * 9, (x + y) * 5] as const;

const picture = (method: Pictured): string => {
  const spots = PICTURES[method].boxes.map(onScreen);
  const lines = PICTURES[method].links
    .split(" ")
    .filter(Boolean)
    .map((pair) => [...pair].map((i) => spots[Number(i)]!.join(",")).join(" "))
    .map((points) => `<polyline points="${points}" fill="none" stroke="currentColor" opacity="0.5"/>`);
  const boxes = spots.map(([x, y]) => `<path d="M${x} ${y - 4}l7 4l-7 4l-7 -4z" class="fill-primary"/>`);
  const [xs, ys] = [spots.map(([x]) => x), spots.map(([, y]) => y)];
  const middle = (all: readonly number[]) => (Math.min(...all) + Math.max(...all)) / 2;
  return `<svg viewBox="${middle(xs) - 46} ${middle(ys) - 27} 92 54" class="w-full" aria-hidden="true">${lines.join("")}${boxes.join("")}</svg>`;
};

export const createArrangeMenu = (options: ArrangeMenuOptions) => {
  const { menu, what, tiles, spacing, spacingValue, keep, said, arrange } = options;
  spacing.min = `${ARRANGE_SPACING.least}`;
  spacing.max = `${ARRANGE_SPACING.most}`;
  spacing.value = localStorage.getItem(SPACING_KEY) ?? `${ARRANGE_SPACING.usual}`;
  const showSpacing = () => (spacingValue.textContent = `${spacing.value} Units`);
  showSpacing();
  spacing.addEventListener("input", () => {
    showSpacing();
    localStorage.setItem(SPACING_KEY, spacing.value);
  });
  const go = async (method: ArrangeMethod) => {
    said.textContent = "";
    try {
      await arrange(method, Number(spacing.value));
    } catch (error) {
      said.textContent = error instanceof Error ? error.message : String(error);
    }
  };
  keep.addEventListener("click", () => go("keep"));
  tiles.append(
    ...ARRANGE_METHODS.filter((method) => method !== "keep").map((method) => {
      const tile = document.createElement("button");
      tile.type = "button";
      tile.className = "btn h-auto flex-col gap-1 p-2 text-xs capitalize";
      tile.dataset.method = method;
      tile.innerHTML = picture(method);
      tile.append(method);
      tile.addEventListener("click", () => go(method));
      return tile;
    }),
  );
  document.addEventListener("pointerdown", (event) => {
    if (!menu.contains(event.target as Node)) menu.open = false;
  });
  return {
    /** How many Nodes are selected. */
    show(selected: number) {
      what.textContent = selected ? `${selected} selected` : "Whole diagram";
      said.textContent = "";
    },
  };
};
