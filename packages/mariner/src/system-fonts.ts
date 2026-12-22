/**
 * The fonts installed on this machine, offered in the label font menus. The names come from the
 * browser at run time; no font file is added to the package or to a diagram.
 */
import { fontChoices, isFontName, type LabelLook } from "@mariner/core";

interface LocalFont {
  readonly family: string;
}
type Query = () => Promise<readonly LocalFont[]>;

/** Browsers that can list installed fonts (Chromium) have this; others do not. */
const query = (): Query | undefined => (globalThis as { queryLocalFonts?: Query }).queryLocalFonts?.bind(globalThis);

/** The installed families the Source can write, sorted, each once. */
let families: readonly string[] = [];
let loading: Promise<void> | undefined;

/** Whether this browser can list installed fonts at all. */
export const canListFonts = (): boolean => query() !== undefined;

/** The installed fonts loaded so far: none until `loadInstalledFonts` has run. */
export const installedFonts = (): readonly string[] => families;

/** Asks the browser for the installed fonts, which may ask the person to allow it. Resolves with none where it cannot. */
export const loadInstalledFonts = (): Promise<void> =>
  (loading ??= (async () => {
    const list = query();
    if (!list) return;
    const found = await list();
    families = [...new Set(found.map(({ family }) => family).filter(isFontName))].sort((a, b) => a.localeCompare(b));
  })().catch((error: unknown) => {
    // Refused, or the page is not allowed to ask: a later click may try again.
    loading = undefined;
    throw error;
  }));

/** Loads the list at once if the person has already allowed it, so a later visit needs no click. */
const loadIfAllowed = async () => {
  if (!canListFonts() || families.length) return;
  try {
    const state = await navigator.permissions.query({ name: "local-fonts" as PermissionName });
    if (state.state === "granted") await loadInstalledFonts();
  } catch {
    // A browser that does not know the permission: the click does it.
  }
};

/** An option made in the select's own document, which a test or an embedding page may not give a global `Option`. */
const option = (document: Document, text: string, value = text) => {
  const made = document.createElement("option");
  made.value = value;
  made.textContent = text;
  return made;
};

const LOAD = "\u0000load-installed-fonts";

/**
 * Fills a label's font menu: its own first choice, the built-in fonts, then the installed ones,
 * or a way to load them. `pick` is called with a font name, or "" for the first choice.
 */
export const fontMenu = (
  select: HTMLSelectElement,
  look: LabelLook,
  first: string,
  pick: (font: string) => void,
): void => {
  const { ownerDocument: document } = select;
  const draw = () => {
    const own = fontChoices(look);
    select.replaceChildren(option(document, first, ""), ...own.map((name) => option(document, name)));
    const more = families.filter((name) => !own.includes(name));
    if (more.length) {
      const group = document.createElement("optgroup");
      group.label = "Installed fonts";
      group.append(...more.map((name) => option(document, name)));
      select.append(group);
    } else if (canListFonts()) select.append(option(document, "Load installed fonts…", LOAD));
    select.value = look.font ?? "";
  };
  draw();
  void loadIfAllowed().then(draw);
  select.addEventListener("change", () => {
    if (select.value !== LOAD) return pick(select.value);
    // Not a font: put back the one the label has while the list loads.
    select.value = look.font ?? "";
    loadInstalledFonts().then(draw, draw);
  });
};
