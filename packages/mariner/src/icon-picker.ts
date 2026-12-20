/**
 * A modal for picking a brand icon from Simple Icons (https://simpleicons.org):
 * a search over their names, a choice of colour, and a grid of what matches. It
 * reports the CDN URL of the one picked, in that colour. It styles itself only enough to work; a host page restyles
 * it by its `data-mariner` hooks.
 */

const LIST_URL = "https://cdn.jsdelivr.net/npm/simple-icons@latest/data/simple-icons.json";
/** An icon's address: in its brand's colour, or in the `#rrggbb` one given. */
export const simpleIconUrl = (slug: string, colour = ""): string =>
  `https://cdn.simpleicons.org/${slug}${colour && `/${colour.slice(1)}`}`;

/** The icon and colour an address names, if it is one of these. The colour is "" unless written as hex. */
export const readSimpleIcon = (url: string): { readonly slug: string; readonly colour: string } | undefined => {
  const [, slug, written = ""] = /^https:\/\/cdn\.simpleicons\.org\/([^/?#]+)(?:\/([^/?#]+))?$/.exec(url) ?? [];
  if (!slug) return undefined;
  const digits = /^(?:[\da-f]{3}){1,2}$/i.test(written) ? written : "";
  return { slug, colour: digits && `#${digits.length === 3 ? [...digits].map((d) => d + d).join("") : digits}` };
};

/** Whether a `#rrggbb` colour would be lost against white. */
const isPale = (colour: string): boolean => {
  const [r, g, b] = [1, 3, 5].map((at) => parseInt(colour.slice(at, at + 2), 16));
  return 0.299 * r! + 0.587 * g! + 0.114 * b! > 170;
};

/** There are thousands, so only so many are drawn at once. */
const SHOWN = 120;

interface Listed {
  readonly title: string;
  readonly slug: string;
  readonly aliases?: { readonly aka?: readonly string[] };
}

let listed: Promise<readonly Listed[]> | undefined;

/** Fetched when first asked for, then kept; a failure is tried again next time. */
const loadList = (): Promise<readonly Listed[]> =>
  (listed ??= fetch(LIST_URL)
    .then((response) => {
      if (!response.ok) throw new Error(`${response.status}`);
      return response.json() as Promise<readonly Listed[]>;
    })
    .catch((error: unknown) => {
      listed = undefined;
      throw error;
    }));

/** Those whose name, slug or other name holds what was typed, the closest first. */
const search = (icons: readonly Listed[], typed: string): readonly Listed[] => {
  const wanted = typed.trim().toLowerCase();
  if (!wanted) return icons;
  return icons
    .flatMap((icon) => {
      const names = [icon.title, icon.slug, ...(icon.aliases?.aka ?? [])].map((name) => name.toLowerCase());
      const rank = names.includes(wanted)
        ? 0
        : names.some((name) => name.startsWith(wanted))
          ? 1
          : names.some((name) => name.includes(wanted))
            ? 2
            : undefined;
      return rank === undefined ? [] : [{ icon, rank }];
    })
    .sort((a, b) => a.rank - b.rank)
    .map(({ icon }) => icon);
};

/** Opens the picker over the page, inside `element`, in the given colours. It removes itself when closed. */
export const openIconPicker = (
  element: HTMLElement,
  { text, background }: { readonly text: string; readonly background: string },
  onPick: (url: string) => void,
  /** The colour to start on: "" for each brand's own. */
  initial = "",
): HTMLDialogElement => {
  const document = element.ownerDocument;
  const create = <K extends keyof HTMLElementTagNameMap>(tag: K, hook: string, css = "") => {
    const made = document.createElement(tag);
    made.dataset["mariner"] = hook;
    made.style.cssText = css;
    return made;
  };
  const control = `font:inherit;color:${text};background:${background};border:1px solid ${text};box-sizing:border-box`;

  const dialog = create(
    "dialog",
    "icon-picker",
    `width:min(560px,90vw);height:min(600px,80vh);box-sizing:border-box;padding:12px;font:12px/16px monospace;color:${text};background:${background};border:2px solid ${text}`,
  );
  dialog.setAttribute("aria-label", "Pick an icon");
  // Keys and clicks in here are not the diagram's: Delete mustn't remove the node.
  for (const type of ["keydown", "pointerdown", "click", "wheel"])
    dialog.addEventListener(type, (event) => event.stopPropagation());
  dialog.addEventListener("close", () => dialog.remove());
  // The backdrop's clicks are reported as the dialog's own.
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });

  const body = create("div", "icon-picker-body", "display:flex;flex-direction:column;gap:8px;height:100%");
  const head = create("div", "icon-picker-head", "display:flex;gap:6px");
  const query = create("input", "icon-search", `${control};flex:1;min-width:0;padding:4px 8px`);
  Object.assign(query, {
    type: "search",
    name: "icon.search",
    placeholder: "Search Simple Icons…",
    spellcheck: false,
    autofocus: true,
  });
  query.setAttribute("aria-label", "Search icons");
  const close = create("button", "icon-close", `${control};cursor:pointer;padding:0 8px`);
  Object.assign(close, { type: "button", textContent: "×" });
  close.setAttribute("aria-label", "Close");
  close.addEventListener("click", () => dialog.close());
  head.append(query, close);
  const status = create("div", "icon-status", "opacity:0.7");
  status.setAttribute("role", "status");
  status.textContent = "Loading…";
  const grid = create(
    "div",
    "icon-grid",
    "display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:4px;overflow:auto;min-height:0;align-content:start",
  );
  let colour = initial;
  const colours = create("div", "icon-colours", "display:flex;flex-wrap:wrap;align-items:center;gap:6px");
  const custom = create("input", "icon-custom", "width:32px;height:22px;padding:0;cursor:pointer");
  Object.assign(custom, { type: "color", name: "icon.colour", title: "Any colour", value: initial || "#3b82f6" });
  custom.setAttribute("aria-label", "Custom icon colour");
  const choices = [
    ["Brand", ""],
    ["White", "#ffffff"],
    ["Black", "#000000"],
  ].map(([label, value]) => {
    const made = create("button", "icon-colour", `${control};cursor:pointer;padding:2px 8px`);
    Object.assign(made, { type: "button", textContent: label });
    made.addEventListener("click", () => recolour(value!));
    return [made, value!] as const;
  });
  const marked = () => {
    for (const [made, value] of choices) {
      made.setAttribute("aria-pressed", `${value === colour}`);
      made.style.fontWeight = value === colour ? "bold" : "normal";
    }
  };
  const recolour = (value: string) => {
    colour = value;
    marked();
    show();
  };
  custom.addEventListener("input", () => recolour(custom.value));
  marked();
  colours.append("Colour", ...choices.map(([made]) => made), custom);
  body.append(head, colours, status, grid);
  dialog.append(body);

  const tile = ({ title, slug }: Listed) => {
    const made = create(
      "button",
      "icon",
      `${control};cursor:pointer;display:flex;flex-direction:column;align-items:center;gap:4px;padding:6px 2px;min-width:0`,
    );
    made.type = "button";
    made.title = title;
    // A light tile, so that a dark brand colour shows in a dark theme; a dark one behind a pale colour.
    const backing = create(
      "span",
      "icon-image",
      `display:flex;padding:4px;background:${colour && isPale(colour) ? "#333" : "#fff"};border-radius:4px`,
    );
    const image = create("img", "icon-art", "width:28px;height:28px");
    Object.assign(image, { loading: "lazy", alt: "", src: simpleIconUrl(slug, colour) });
    backing.append(image);
    const name = create(
      "span",
      "icon-name",
      "max-width:100%;overflow:hidden;text-overflow:ellipsis;white-space:nowrap",
    );
    name.textContent = title;
    made.append(backing, name);
    made.addEventListener("click", () => {
      dialog.close();
      onPick(simpleIconUrl(slug, colour));
    });
    return made;
  };

  let icons: readonly Listed[] | undefined;
  const show = () => {
    if (!icons) return;
    const found = search(icons, query.value);
    grid.replaceChildren(...found.slice(0, SHOWN).map(tile));
    grid.scrollTop = 0;
    status.textContent = !found.length
      ? "No icon matches"
      : found.length > SHOWN
        ? `${SHOWN} of ${found.length}: search to narrow them`
        : `${found.length} icon${found.length === 1 ? "" : "s"}`;
  };
  query.addEventListener("input", show);
  // Enter takes the closest match.
  query.addEventListener("keydown", (event) => {
    if (event.key !== "Enter") return;
    event.preventDefault();
    grid.querySelector("button")?.click();
  });

  element.append(dialog);
  dialog.showModal();
  loadList().then(
    (loaded) => {
      icons = loaded;
      show();
    },
    () => (status.textContent = "The icon list could not be loaded"),
  );
  return dialog;
};
