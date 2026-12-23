import { isolateHistory, redo, undo } from "@codemirror/commands";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { basicSetup, EditorView } from "codemirror";
import { type Annotation, EditorState } from "@codemirror/state";
import {
  type Camera,
  connectUpdates,
  DEFAULT_CAMERA,
  type Edit,
  type ElementRef,
  editSource,
  type MarinerMap,
  ParseError,
  getEntityType,
  previousFor,
  render,
  sourceSpans,
  splitAlpha,
  type View,
} from "mariner-js";
import { parse } from "mariner-js/parsing";
import { createBackgroundParse } from "./background-parse.ts";
import { showCamera, viewedAs } from "./viewpoint.ts";
import { generateSource } from "./generate.ts";
import { createHistory } from "./history.ts";
import { createImporting } from "./importing.ts";
import { createInfra } from "./infra.ts";
import { createLiveData } from "./live-data.ts";
import { rememberTicks } from "./live-ticks.ts";
import { platformsHiding } from "./infra-rows.ts";
import { createLibrary } from "./library.ts";
import { createDiagramStorage } from "./diagram-storage.ts";
import { createDiagramTiles } from "./diagram-tiles.ts";
import { createDrawConnection } from "./draw-connection.ts";
import { createSavedPictures } from "./saved-pictures.ts";
import { createOpenDiagram, recover } from "./open-diagram.ts";
import {
  createDiagrams,
  diagramToOpen,
  newDiagram,
  type NewDiagram,
  type OpenedDiagram,
  showsWelcome,
  type TabDiagram,
} from "./saved-diagrams.ts";
import { createStudio, frameMap } from "./studio.ts";
import { mark, marked } from "./marked.ts";
import allEntities from "../../entities-basic/examples/all-entities.mariner?raw";
import { createColourThemes } from "./colour-themes.ts";
import { createLabelSettings } from "./label-settings.ts";
import { createAutoRelayout } from "./relayout.ts";
import { shareHash, sharedText } from "./share.ts";
import { createCollapse } from "./collapse.ts";
import { createSplitter } from "./splitter.ts";
import { createTabs } from "./tabs.ts";
import { createToolbar, download } from "./toolbar.ts";
import { createWelcome } from "./welcome.ts";
import "./style.css";

/** Quiet time after the last keystroke before re-parsing. */
const DELAY_MS = 150;
/** Typing that pauses this long makes a version of its own in the history. */
const VERSION_MS = 800;
/** Automatic re-layout and the Library's pictures count the user as typing until the keys are quiet this long. */
const TYPING_MS = 1000;

/** The demo has one of every entity; `?nodes=300` generates a diagram that size instead, to check performance. */
const params = new URLSearchParams(location.search);
const generated = Number(params.get("nodes"));
const initial = generated > 0 ? generateSource(generated) : allEntities;

const element = (id: string) => document.getElementById(id)!;
createCollapse(element("sidebar-toggle") as HTMLButtonElement);
createSplitter(element("splitter"));
createTabs(element("tabs"));
const studio = createStudio();
/** What the diagram is drawn with, which the pictures in the tabs follow. */
const pictureLook = () => {
  const { renderer = shown?.header?.renderer } = toolbar.settings();
  return renderer === undefined ? {} : { renderer };
};
const infra = createInfra({
  studio,
  look: pictureLook,
  visible: () => !element("infra").hidden,
  search: element("infra-search") as HTMLInputElement,
  columns: element("infra-columns") as HTMLDetailsElement,
  nodes: element("infra-nodes") as HTMLTableElement,
  links: element("infra-links") as HTMLTableElement,
  heading: element("infra-connections"),
  metrics: (id) => view?.metrics(id) ?? [],
  selected: () => selectedRefs(),
  pick(refs) {
    fromRows = true;
    expandPlatformsHiding(refs);
    view?.pick(refs);
    fromRows = false;
    // Delete and the arrows are the diagram's keys: it takes them from the rows.
    element("view").focus({ preventScroll: true });
  },
  focus(ref) {
    // A Link is gone to by the end it starts from.
    const id = ref.kind === "node" ? ref.id : shown?.links.find((link) => link.id === ref.id)?.from;
    if (!view || id === undefined) return;
    expandPlatformsHiding([{ kind: "node", id }]);
    view.focus(id);
    showView();
  },
  save(edit) {
    try {
      apply(edit);
      return true;
    } catch (error) {
      report(error);
      return false;
    }
  },
});
/** A row was clicked: the list is where the user wants it, so it isn't scrolled. */
let fromRows = false;
element("tab-infra").addEventListener("click", () => {
  infra.refresh();
  infra.reveal();
});
// A hidden tab can't scroll, so the editor and the Infra list each do on coming back.
element("tab-editor").addEventListener("click", () => showSelected());
const status = element("status");
/** Only the dev server can run the update server, so a build has none of this. */
const liveData = import.meta.env.DEV
  ? createLiveData({
      section: element("live-data"),
      on: element("live-on") as HTMLInputElement,
      port: element("live-port") as HTMLInputElement,
      token: element("live-token") as HTMLInputElement,
      state: element("live-state"),
    })
  : undefined;

let view: View | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;
/** The Map on screen, which the next layout keeps close to. */
let shown: MarinerMap | undefined;
/** The text `shown` was laid out from. */
let shownText: string | undefined;
/**
 * The latest Map of each recent text, so that undo and redo put nodes back where
 * they were: the text alone doesn't say where an unplaced node sat.
 */
const layouts = new Map<string, MarinerMap>();
const REMEMBERED = 100;
let lastKeystroke = -Infinity;
/** The same, for a key pressed in any box and not only the editor. */
let lastKeyAnywhere = -Infinity;
/** A pointer is down on the diagram or the splitter. */
let dragging = false;

/** Underlines the word the error points at. */
const diagnostic = ({ message, line, column }: ParseError): Diagnostic => {
  const { doc } = editor.state;
  const { from, to, text } = doc.line(line);
  const length = /^([\w-]+|"[^"]*"?|\S)/.exec(text.slice(column - 1))?.[0].length;
  const at = from + column - 1;
  // An error at the end of a line has nothing under it: mark the character before.
  const range = length ? { from: at, to: at + length } : { from: Math.max(from, to - 1), to };
  return { ...range, severity: "error", message };
};

const report = (error?: unknown) => {
  status.textContent = error instanceof Error ? error.message : String(error ?? "");
  const diagnostics = error instanceof ParseError ? [diagnostic(error)] : [];
  editor.dispatch(setDiagnostics(editor.state, diagnostics));
};

const startWorker = () => new Worker(new URL("./parse-worker.ts", import.meta.url), { type: "module" });
/** For the text in the editor, of which only the latest is of use. */
const parseLatest = createBackgroundParse({
  start: startWorker,
  onPage: parse,
  waiting(on) {
    element("laying-out").hidden = !on;
    // A mistake would have been found by now, so what is said of older text no longer holds.
    if (on) report();
  },
});
const parseForPicture = createBackgroundParse({ start: startWorker, onPage: parse });
let pictureParses: Promise<unknown> = Promise.resolve();
/** For pictures of other diagrams, each after those asked for before it. `undefined` if it is no longer `wanted` in its turn. */
const parseInTurn = (source: string, wanted: () => boolean): Promise<MarinerMap | undefined> => {
  const parsed = pictureParses.then(() => (wanted() ? parseForPicture(source) : undefined));
  pictureParses = parsed.catch(() => {});
  return parsed;
};

/**
 * On error the last diagram that worked stays on screen. `fresh` lays the whole
 * diagram out again instead of leaving nodes where they are.
 */
const refresh = (source: string, options: { fresh?: boolean } = {}) => (drawing = draw(source, options));
/** A diagram has been switched to and not drawn yet: it is framed when it is. */
let unframed = false;
/** The latest `refresh`. */
let drawing: Promise<void> = Promise.resolve();
/** Resolves once no `refresh` is under way, counting any begun meanwhile. */
const allDrawn = async () => {
  let last: Promise<void>;
  do {
    last = drawing;
    await last;
  } while (last !== drawing);
};

const draw = async (source: string, { fresh = false }) => {
  const run = ++latest;
  // Stale once a newer run starts, or the text moves on while this one is parsing.
  const stale = () => run !== latest || editor.state.doc.toString() !== source;
  try {
    const previous = layouts.get(source) ?? shown;
    const map = await parseLatest(source, fresh ? undefined : previous);
    if (!map || stale()) return;
    if (unframed) clearView();
    if (view) view.setMap(map, toolbar.settings());
    else {
      view = await render(map, element("view"), { ...toolbar.settings(), editable: true });
      view?.on("edit", apply);
      view?.on("live", infra.refresh);
      // `?updates=<the reference server's /events>` shows what a poller sends to that server.
      const updates = params.get("updates");
      if (view && updates) connectUpdates(view, updates);
      if (view) {
        rememberTicks(view, () => [...(shown?.nodes ?? []), ...(shown?.links ?? [])].map(({ id }) => id), localStorage);
        liveData?.attach(view);
      }
      view?.on("camera", showView);
      // A double click closes a platform, which leaves nothing selected.
      view?.on("select", () => {
        showSelected();
        if (!fromRows) infra.reveal();
      });
    }
    if (unframed && view) view.setCamera(map.header?.camera ?? frameMap(map, element("view")));
    unframed = false;
    // Together, so that a throw below can't leave a Map beside another's text.
    shown = map;
    shownText = source;
    infra.show(map);
    labelSettings.show(map.header?.look);
    if (view) showView();
    // A line drawn on the ground is selected once the text has drawn it.
    if (linksBeforeDrawn) {
      const before = linksBeforeDrawn;
      linksBeforeDrawn = undefined;
      const drawn = map.links.find(({ id }) => !before.has(id));
      if (drawn) view?.pick([{ kind: "link", id: drawn.id }]);
    }
    layouts.delete(source);
    layouts.set(source, map);
    if (layouts.size > REMEMBERED) layouts.delete(layouts.keys().next().value!);
    report();
    // The text may have asked for another look.
    library.refresh();
    // The code of what is selected may have moved with the text.
    showSelected();
  } catch (error) {
    if (stale()) return;
    // What is on screen is another diagram's.
    if (unframed) clearView();
    report(error);
  }
};

/** Takes the last diagram off the screen, once there is something to show of the one switched to. */
const clearView = () => {
  element("view").inert = false;
  view?.setFlipped(false);
  // So that what was closed isn't carried over to nodes with the same ids.
  view?.setMap({ version: 1, nodes: [], links: [] }, toolbar.settings());
};

/** What is selected in the diagram: only what was picked, not what it lights. */
const selectedRefs = () => view?.selected() ?? [];

/** Expands the Collapsed Platforms hiding any of these. */
const expandPlatformsHiding = (refs: readonly ElementRef[]) => {
  if (!view || !shown) return;
  const hiding = platformsHiding(shown, refs, view.getViewState().collapsed);
  if (hiding.length) view.setCollapsed(hiding, false);
};

/** Highlights the code of what is selected in the diagram, and marks its rows. */
const showSelected = () => {
  const selected = selectedRefs();
  infra.mark(selected);
  // Text ahead of the diagram may not match it, so nothing is marked rather than the last thing.
  const current = shown && editor.state.doc.toString() === shownText;
  mark(editor, current ? selected.flatMap((ref) => sourceSpans(shownText!, shown!, ref)) : []);
};

/** Those the properties panel asks for, which shows why one can't be made. */
const BEHIND = "The diagram is behind the text: wait for its layout, or fix the text";
const PROPERTY_EDITS: readonly Edit["type"][] = [
  "rename",
  "label",
  "color",
  "icon",
  "flag",
  "restyle",
  "look",
  "opacity",
  "reset-style",
];

/** Writes an edit made in the view into the text, as one step of the editor's history. */
const apply = (edit: Edit) => {
  const text = editor.state.doc.toString();
  // Text that has moved on from what is on screen is left alone.
  const stale = !shown || text !== shownText;
  const next = stale ? text : editSource(text, shown!, edit);
  if (next === text) {
    // Nothing drawn, so nothing to select once the text draws a line.
    linksBeforeDrawn = undefined;
    // An emptied route is the panel's "Reset route"; a dragged one just springs back.
    if (stale && (PROPERTY_EDITS.includes(edit.type) || (edit.type === "reshape" && edit.via?.length === 0))) {
      throw new Error(BEHIND);
    }
    if (shown) view?.setMap(shown);
    return;
  }
  // A renamed node is a new one to the layout unless it is told.
  if (!layouts.has(next)) layouts.set(next, previousFor(shown!, edit));
  replaceText(next, "view.edit");
};

/** Changes the text as one step, and shows it at once. */
const replaceText = (next: string, userEvent: string, annotations: Annotation<unknown>[] = []) => {
  const text = editor.state.doc.toString();
  // Only the part that differs, so the cursor and the scroll position stay.
  let from = 0;
  while (text[from] === next[from] && from < text.length) from++;
  let to = text.length;
  let end = next.length;
  while (to > from && end > from && text[to - 1] === next[end - 1]) to--, end--;
  editor.dispatch({ changes: { from, to, insert: next.slice(from, end) }, userEvent, annotations });
  // No need to wait for more typing.
  clearTimeout(timer);
  void publish(next);
  void refresh(next);
};

/** Keeps the address a share link to the text. */
let published = 0;
const publish = async (text: string) => {
  if (versions.held()) return;
  const run = ++published;
  const hash = await shareHash(text);
  if (run === published) history.replaceState(history.state, "", hash);
};

const unreadableLink = () => report(new Error("Couldn't read the shared link"));
let linkIsBad = false;
const shared = await sharedText(location.hash).catch(() => void (linkIsBad = true));

/** What is opened where nothing is saved: the demo, or the diagram `?nodes=` asks for. */
const demo = newDiagram(undefined, initial);
/** Where this tab keeps its diagram's name, and id if it is saved, for a reload. */
const TAB_KEY = "mariner.diagram";
const diagrams = createDiagrams(createDiagramStorage());
const cantSave = (error: unknown) => {
  for (const warning of document.querySelectorAll<HTMLElement>(".unsaved")) warning.hidden = false;
  console.warn("Couldn't save diagrams", error);
};
/** Only the latest listing is shown. */
let listing = 0;
const listDiagrams = async () => {
  const run = ++listing;
  const { id, name } = openDiagram.current();
  sessionStorage.setItem(TAB_KEY, JSON.stringify({ id, name }));
  const list = await openDiagram.list();
  if (run !== listing) return;
  diagramTiles.show(list, openDiagram.current().id);
  welcome.show(list, openDiagram.current().id);
};
const openDiagram = createOpenDiagram(diagrams, {
  unsaved: localStorage,
  changed: () => void listDiagrams(),
  failed: cantSave,
  async picture(source, renderer, wanted) {
    await allDrawn();
    const map = shown && shownText === source ? shown : await parseInTurn(source, wanted);
    return map && studio.takeMap(map, renderer ? { renderer } : {}, wanted);
  },
});
await recover(diagrams, localStorage).catch(cantSave);
const openDiagrams = await openDiagram.list();
/** Not for a link followed or typed in this tab, which asks for its own. */
const tab: TabDiagram | undefined = performance
  .getEntriesByType("navigation")
  .some((entry) => (entry as PerformanceNavigationTiming).type !== "navigate")
  ? (JSON.parse(sessionStorage.getItem(TAB_KEY) ?? "null") ?? undefined)
  : undefined;
/** Asked before the address is made a share link to what opens. */
const welcomed = showsWelcome(location, tab);
const first = diagramToOpen(
  {
    // A generated diagram is asked for like a shared one.
    shared: shared ?? (generated > 0 ? initial : undefined),
    tab,
  },
  openDiagrams,
  demo,
);
let versions = createHistory(first.source);
let versionTimer: ReturnType<typeof setTimeout> | undefined;
const historyList = element("history");
const undoButton = element("undo") as HTMLButtonElement;
const redoButton = element("redo") as HTMLButtonElement;

/** The newest version first, with the one on screen marked. */
const showHistory = () => {
  const all = versions.versions();
  historyList.replaceChildren(
    ...all
      .map(({ label }, index) => {
        const entry = document.createElement("button");
        entry.type = "button";
        entry.textContent = label;
        entry.title = "Go back to this version";
        if (index === versions.at()) entry.classList.add("menu-active");
        entry.setAttribute("aria-current", `${index === versions.at()}`);
        entry.addEventListener("click", () => {
          remember();
          goTo(index);
        });
        const item = document.createElement("li");
        item.append(entry);
        return item;
      })
      .reverse(),
  );
  undoButton.disabled = versions.at() === 0;
  redoButton.disabled = versions.at() === all.length - 1;
};

/** Takes in any typing not yet counted as a version. */
const remember = () => {
  clearTimeout(versionTimer);
  versions.record(editor.state.doc.toString());
  showHistory();
};

const goTo = (index: number) => {
  const text = versions.go(index);
  if (text !== undefined) replaceText(text, "history");
  showHistory();
};

const extensions = [
  basicSetup,
  marked,
  EditorView.updateListener.of((update) => {
    if (!update.docChanged) return;
    openDiagram.change(update.state.doc.toString(), toolbar.renderer());
    lastKeystroke = performance.now();
    // Typing is one version per pause; anything else is one at once.
    const typed = update.transactions.some((t) => t.isUserEvent("input") || t.isUserEvent("delete"));
    clearTimeout(versionTimer);
    if (typed) versionTimer = setTimeout(remember, VERSION_MS);
    else {
      versions.record(update.state.doc.toString());
      showHistory();
    }
    clearTimeout(timer);
    timer = setTimeout(() => {
      const text = update.state.doc.toString();
      void publish(text);
      void refresh(text);
    }, DELAY_MS);
  }),
];
const editor = new EditorView({ doc: first.source, parent: element("editor"), extensions });

/** Switches to another diagram, saving this one first. */
const open = (next: OpenedDiagram) => {
  clearTimeout(timer);
  clearTimeout(versionTimer);
  const { source, renderer } = openDiagram.show(next);
  toolbar.restore(renderer);
  // A new state, so that the editor's own undo can't bring back the diagram before.
  editor.setState(EditorState.create({ doc: source, extensions }));
  const text = editor.state.doc.toString();
  versions = createHistory(text);
  showHistory();
  // Another diagram, not an edit: nothing of the last one is kept, on screen or off.
  layouts.clear();
  shown = shownText = linksBeforeDrawn = undefined;
  unframed = true;
  latest++;
  report();
  if (view) {
    view.pick([]);
    infra.show({ version: 1, nodes: [], links: [] });
    // The last diagram stays until this one is laid out, only to be looked at.
    element("view").inert = true;
  }
  void publish(text);
  void refresh(text);
};

/** A share link opened in this tab changes only the fragment, so nothing reloads. */
window.addEventListener("hashchange", () => {
  sharedText(location.hash).then(async (text) => {
    if (text === undefined || text === editor.state.doc.toString()) return;
    welcome.close();
    openDiagram.flush();
    open(diagramToOpen({ shared: text }, await openDiagram.list(), demo));
  }, unreadableLink);
});

// Undo straight after an edit in the view, when the editor doesn't have the keyboard.
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!(event.metaKey || event.ctrlKey) || (key !== "z" && key !== "y")) return;
  if ((event.target as Element).closest("#editor, input:not([type=checkbox]), textarea, dialog")) return;
  event.preventDefault();
  (key === "y" || event.shiftKey ? redo : undo)(editor);
});

undoButton.addEventListener("click", () => {
  remember();
  goTo(versions.at() - 1);
});
redoButton.addEventListener("click", () => {
  remember();
  goTo(versions.at() + 1);
});
showHistory();

const toolbar = createToolbar({
  onPick() {
    openDiagram.change(editor.state.doc.toString(), toolbar.renderer());
    // Restyle what is on screen even if the text is currently broken.
    try {
      if (view && shown) {
        view.setMap(shown, toolbar.settings());
        infra.show(shown);
        library.refresh();
      }
    } catch {
      // The refresh below reports it.
    }
    clearTimeout(timer);
    void refresh(editor.state.doc.toString());
  },
  async exportPng() {
    if (!view) throw new Error("There is no diagram to export");
    return view.exportPng();
  },
  onError: report,
});

const relayout = () => {
  clearTimeout(timer);
  void refresh(editor.state.doc.toString(), { fresh: true });
};

/** Draws any text not yet on screen, without waiting for more typing. Says why if it can't be. */
const settle = async () => {
  await drawing;
  const text = editor.state.doc.toString();
  if (text !== shownText) {
    clearTimeout(timer);
    void publish(text);
    await refresh(text);
  }
  return editor.state.doc.toString() === shownText ? undefined : (status.textContent ?? "");
};

const auto = createAutoRelayout({
  busy: () => dragging || selectedRefs().length > 0 || performance.now() - lastKeystroke < TYPING_MS,
  relayout,
});

for (const id of ["view", "splitter"])
  element(id).addEventListener("pointerdown", () => (dragging = true), { capture: true });
window.addEventListener("keydown", () => (lastKeyAnywhere = performance.now()), { capture: true });
for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, () => (dragging = false));
element("relayout").addEventListener("click", relayout);
/** The pictures of the Library and the welcome modal, kept between visits. */
// The entry's file name has a hash of all the code it can load. The development server's has not.
const savedPictures = createSavedPictures(import.meta.env.DEV ? undefined : import.meta.url);
const library = createLibrary({
  list: element("library"),
  search: element("library-search") as HTMLInputElement,
  hint: element("library-hint"),
  diagram: element("view"),
  view: () => view,
  look: pictureLook,
  // The keys can wait once the Library is on show: the author has turned to it.
  busy: () => dragging || (!onLibrary() && performance.now() - lastKeyAnywhere < TYPING_MS),
  studio,
  saved: savedPictures,
  parse: parseInTurn,
  load: ({ name, source }) => open(newDiagram(name, source)),
  add(edit) {
    if (editor.state.doc.toString() === shownText) apply(edit);
    else report(new Error(BEHIND));
  },
});
/** The links the Map had before a line drawn on the ground, which is selected once the text draws it. */
let linksBeforeDrawn: Set<string> | undefined;
const drawConnection = createDrawConnection({
  diagram: element("view"),
  enabled: toolbar.drawOnBackground,
  dragToDraw: toolbar.dragToDraw,
  view: () => view,
  add(edit) {
    if (editor.state.doc.toString() !== shownText) return report(new Error(BEHIND));
    linksBeforeDrawn = new Set(shown?.links.map(({ id }) => id));
    apply(edit);
  },
});
const onLibrary = () => !element("library").hidden;
element("tab-library").addEventListener("click", () => library.refresh());
/** Shows the camera buttons and the Flip button as the view has them now, and moves a drawn line's start dot with the camera. */
const showView = () => {
  drawConnection.refresh();
  const state = view?.getViewState();
  if (!state) return;
  showCamera(state.camera);
  const top = state.camera.pitch === 90 && !state.camera.roll;
  const iso = state.camera.pitch === undefined && !state.camera.roll;
  const flip = element("view-flip");
  flip.hidden = !top;
  flip.classList.toggle("btn-active", Boolean(state.flipped));
  flip.setAttribute("aria-pressed", `${Boolean(state.flipped)}`);
  // In iso the same place holds the rotate button instead of Flip.
  element("view-rotate").hidden = !iso;
};
/** Moves the camera, which the view doesn't announce, so the buttons are told. */
const look = (camera: Camera) => {
  view?.setCamera(camera);
  showView();
};
element("view-flip").addEventListener("click", () => {
  if (!view) return;
  view.setFlipped(!view.getViewState().flipped);
  showView();
});
/** Orbits the iso camera a quarter turn about the diagram, from where it is now. */
element("view-rotate").addEventListener("click", () => {
  if (!view) return;
  const { camera } = view.getViewState();
  look({ ...camera, yaw: (((camera.yaw + 90) % 360) + 360) % 360 });
});
element("recentre-view").addEventListener("click", () => look(DEFAULT_CAMERA));
element("clear-view").addEventListener("click", () => {
  if (!shown || (!shown.nodes.length && !shown.links.length)) return;
  if (editor.state.doc.toString() !== shownText) return report(new Error(BEHIND));
  const nodes = shown.nodes.map(({ id }) => id);
  const links = shown.links.map(({ id }) => id);
  if (
    !window.confirm(
      "Are you sure you want to clear this diagram? Every object and connection is removed. You can undo this.",
    )
  )
    return;
  const [id, ...also] = [...nodes, ...links];
  apply({ type: "delete", kind: nodes.length ? "node" : "link", id: id!, also });
});
for (const from of ["iso", "top"] as const) {
  element(`view-${from}`).addEventListener("click", () => {
    if (view) look(viewedAs(from, view.getViewState().camera));
  });
}
createColourThemes(element("colour-themes"), element("add-theme"), ({ colors, opacity }, scope) => {
  if (!view || !shown) return;
  const { selection, group } = view.getViewState();
  // All objects, not the platforms under them; one picked out may be either.
  // A platform is one by its type, or by having something on it, shown or closed up.
  const holding = new Set(shown.nodes.map((node) => node.parent));
  const ids =
    scope === "all"
      ? shown.nodes
          .filter(
            (node) => !getEntityType(node.type)?.platform && !holding.has(node.id) && node.childCount === undefined,
          )
          .map((node) => node.id)
      : (group ?? (selection?.kind === "node" ? [selection.id] : []));
  if (!ids.length) report(new Error("Select an object on the diagram first"));
  else if (editor.state.doc.toString() !== shownText) report(new Error(BEHIND));
  else apply({ type: "paint", ids, colors, ...(opacity !== undefined && { opacity }) });
});
/** For the settings that change the whole diagram's labels. */
const applyToLabels = (edit: Edit) => {
  if (!shown) return;
  if (editor.state.doc.toString() !== shownText) return report(new Error(BEHIND));
  try {
    apply(edit);
  } catch (error) {
    report(error);
  }
};
const labelSettings = createLabelSettings(element("label-settings"), {
  set: (key, value) => applyToLabels({ type: "label-defaults", ...(key && { key }), value }),
  clearOwn: () => applyToLabels({ type: "clear-label-styles" }),
  drawn(key) {
    // What a label with no colour of its own is drawn in: not whatever the first label happens to have.
    const colour = element("view").querySelector<HTMLElement>('[data-mariner="labels"]')?.dataset[key];
    const context = document.createElement("canvas").getContext("2d");
    if (!colour || !context) return undefined;
    // The canvas turns a colour name into hex.
    context.fillStyle = splitAlpha(colour)[0];
    return String(context.fillStyle);
  },
});
element("reset-colours").addEventListener("click", () => {
  if (!shown) return;
  if (editor.state.doc.toString() !== shownText) report(new Error(BEHIND));
  else apply({ type: "paint", ids: shown.nodes.map((node) => node.id) });
});
element("pin-view").addEventListener("click", () => {
  if (!view) return;
  const { camera, collapsed } = view.getViewState();
  if (editor.state.doc.toString() === shownText) apply({ type: "save-view", camera, collapsed });
  else report(new Error(BEHIND));
});
const openSaved = async (id: string) => {
  if (id === openDiagram.current().id) return;
  const picked = (await openDiagram.list()).find((diagram) => diagram.id === id);
  if (picked) open(picked);
};
const diagramTiles = createDiagramTiles(element("diagram-tiles"), openSaved, () => openNew(), {
  rename({ id, name }) {
    const to = window.prompt("Name this diagram", name);
    if (to !== null) void openDiagram.rename(id, to);
  },
  duplicate: ({ id }) => void openDiagram.duplicate(id),
  async remove({ id, name }) {
    if (!window.confirm(`Delete "${name}"? This can't be undone.`)) return;
    const next = await openDiagram.delete(id, demo);
    if (next) open(next);
  },
});
const openNew = (name?: string, source?: string) => open(newDiagram(name, source));
const importing = createImporting({
  input: element("import-files") as HTMLInputElement,
  async keep(found: readonly NewDiagram[]) {
    open(await openDiagram.keep(found));
  },
});
const welcome = createWelcome({
  dialog: element("welcome") as HTMLDialogElement,
  studio,
  saved: savedPictures,
  parse: parseInTurn,
  pick: openSaved,
  create: openNew,
});
toolbar.restore(first.renderer);
openDiagram.show({ ...first, renderer: toolbar.renderer() });
// What is left unsaved is written as the page goes, or is put away.
window.addEventListener("pagehide", openDiagram.leave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") openDiagram.flush();
});
element("import-diagram").addEventListener("click", importing.files);
const textFile = (text: string, name: string) => download(new Blob([text], { type: "text/plain" }), name);
element("export-diagram").addEventListener("click", () => {
  textFile(editor.state.doc.toString(), `${openDiagram.current().name}.mariner`);
});
element("export-all").addEventListener("click", async () => {
  const all = await openDiagram.backup();
  if (all === undefined) window.alert("There are no saved diagrams to export yet.");
  else textFile(all, "mariner-diagrams.md");
});
element("diagrams").addEventListener("click", () => {
  // What is waiting to be saved is listed once it is.
  openDiagram.flush();
  welcome.open();
});
if (welcomed) welcome.open();
// Which sections of the settings are open is remembered between visits.
for (const section of element("settings").querySelectorAll<HTMLDetailsElement>(":scope > details")) {
  const key = `mariner.settings.${section.dataset["section"]}`;
  const kept = localStorage.getItem(key);
  if (kept !== null) section.open = kept === "open";
  section.addEventListener("toggle", () => localStorage.setItem(key, section.open ? "open" : "closed"));
}
const interval = element("interval") as HTMLSelectElement;
interval.addEventListener("change", () => auto.every(Number(interval.value) * 1000));
// The browser may restore the choice on reload.
auto.every(Number(interval.value) * 1000);

void refresh(editor.state.doc.toString()).then(() => {
  if (linkIsBad) unreadableLink();
});

// The dev server lets an AI drive this tab. A build has none of it.
if (import.meta.env.DEV) {
  void import("./mcp-settings.ts").then(({ connectMcpSettings }) =>
    connectMcpSettings(element("mcp-section") as HTMLDetailsElement),
  );
  void import("./mcp/tab.ts").then(({ connectTab, diagramCommands, sourceCommands }) => {
    connectTab(element("ai"), {
      ...sourceCommands({
        read: () => editor.state.doc.toString(),
        write(source) {
          // Typing not yet counted is a version of its own, not part of the AI's.
          remember();
          // A step of its own to undo, whatever is typed just before or after.
          replaceText(source, "ai", [isolateHistory.of("full")]);
        },
      }),
      ...diagramCommands({
        settle,
        view: () => view,
        viewed() {
          if (view) showView();
        },
        look,
        pick: toolbar.pick,
        relayout,
      }),
    });
  });
}
