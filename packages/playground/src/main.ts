import { isolateHistory, redo, undo } from "@codemirror/commands";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { basicSetup, EditorView } from "codemirror";
import { type Annotation, EditorState } from "@codemirror/state";
import {
  type ArrangeMethod,
  arrangement,
  type Camera,
  connectUpdates,
  createColourPicker,
  topLabelOn,
  DEFAULT_CAMERA,
  type Edit,
  type ElementRef,
  everyElement,
  mapOfLayer,
  type MarinerMap,
  ParseError,
  getEntityType,
  render,
  rendererNames,
  setIconUrlLoading,
  sourceSpans,
  splitAlpha,
  type View,
} from "mariner-js";
import { parse } from "mariner-js/parsing";
import { createBackgroundParse, createParseInTurn } from "./background-parse.ts";
import { showCamera, viewedAs } from "./viewpoint.ts";
import { createExporting } from "./exporting.ts";
import { createFollowText, type Shown } from "./follow-text.ts";
import { generateSource } from "./generate.ts";
import { createHistory } from "./history.ts";
import { createImporting } from "./importing.ts";
import { createArrangeMenu } from "./arrange-menu.ts";
import { createInfra } from "./infra.ts";
import { createLiveData } from "./live-data.ts";
import { rememberTicks } from "./live-ticks.ts";
import { platformsHiding } from "./infra-rows.ts";
import { createLibrary } from "./library.ts";
import { templates } from "./templates.ts";
import { createDiagramStorage } from "./diagram-storage.ts";
import { createDiagramTiles } from "./diagram-tiles.ts";
import { createDrawConnection } from "./draw-connection.ts";
import { createSavedPictures } from "./saved-pictures.ts";
import { createOpenDiagram, recover } from "./open-diagram.ts";
import {
  createDiagrams,
  diagramNamed,
  diagramToOpen,
  isShared,
  newDiagram,
  type NewDiagram,
  type OpenedDiagram,
  showsWelcome,
  type TabDiagram,
} from "./saved-diagrams.ts";
import { createStudio, frameMap } from "./studio.ts";
import { mark, marked } from "./marked.ts";
import allEntities from "../../entities-basic/examples/all-entities.mariner?raw";
import { createColourThemes, SWATCHES } from "./colour-themes.ts";
import { createLabelSettings } from "./label-settings.ts";
import { createAutoRelayout } from "./relayout.ts";
import { clearedLevel } from "./clear-level.ts";
import { shareHash, sharedDiagram } from "./share.ts";
import { createSharing } from "./sharing.ts";
import { createCollapse } from "./collapse.ts";
import { createSplitter } from "./splitter.ts";
import { createTabs } from "./tabs.ts";
import { createToolbar } from "./toolbar.ts";
import { createWelcome } from "./welcome.ts";
import "./style.css";

/** Icons load from this page, jsDelivr, and the Icon picker's CDN; every diagram on the page uses this. */
setIconUrlLoading([location.origin, "https://cdn.jsdelivr.net", "https://cdn.simpleicons.org"]);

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
  const { renderer = shown?.map.header?.renderer } = toolbar.settings();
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
    const id =
      ref.kind === "node" ? ref.id : shown && onLayer(shown.map).links.find((link) => link.id === ref.id)?.from;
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
const arrangeMenu = createArrangeMenu({
  menu: element("arrange") as HTMLDetailsElement,
  what: element("arrange-what"),
  tiles: element("arrange-methods"),
  said: element("arrange-said"),
  spacing: element("arrange-spacing") as HTMLInputElement,
  spacingValue: element("arrange-spacing-value"),
  keep: element("arrange-keep") as HTMLButtonElement,
  arrange: (method, spacing) => autoArrange(method, selectedNodes(), spacing),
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
      indicator: element("live"),
    })
  : undefined;
element("live").addEventListener("click", () => {
  element("tab-settings").click();
  const section = element("live-data") as HTMLDetailsElement;
  section.open = true;
  section.scrollIntoView();
});

let view: View | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
/** Not there while another diagram is being opened. */
let shown: Shown | undefined;
let lastKeystroke = -Infinity;
/** The same, for a key pressed in any box and not only the editor. */
let lastKeyAnywhere = -Infinity;
/** A pointer is down on the diagram or the splitter. */
let dragging = false;

/** `map` as the Level and Layer on screen have it: itself without Levels. What is beside the diagram lists this. */
const onLayer = (map: MarinerMap): MarinerMap => mapOfLayer(map, view?.onScreen());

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

let problem = "";
/** What is said of edits left out, which stays through the next layout: until something else is changed. */
let leftOut = "";
const showStatus = () => (status.textContent = [problem, leftOut].filter(Boolean).join(". "));

/** Shows an error, or that there is none. */
const report = (error?: unknown) => {
  problem = error instanceof Error ? error.message : String(error ?? "");
  showStatus();
  const diagnostics = error instanceof ParseError ? [diagnostic(error)] : [];
  editor.dispatch(setDiagnostics(editor.state, diagnostics));
};

/** Says that edits made in the view were not written into the text. */
const leaveOut = (count: number) => {
  const edits = count === 1 ? "an edit made in it was" : `${count} edits made in it were`;
  leftOut = `The diagram was behind the text, so ${edits} left out`;
  showStatus();
  // Puts back what was dragged. Later, as this may be in the middle of a change to the editor.
  queueMicrotask(() => {
    if (shown) view?.setMap(shown.map);
  });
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
/** For pictures of other diagrams. */
const parseInTurn = createParseInTurn({ start: startWorker, onPage: parse });

/** A diagram has been switched to and not drawn yet: it is framed when it is. */
let unframed = false;
const following = createFollowText({
  text: () => editor.state.doc.toString(),
  shown: () => shown,
  parse: parseLatest,
  draw(map, text) {
    if (unframed) clearView();
    if (!view) return startView(map).then(() => afterDrawing(map, text));
    view.setMap(map, toolbar.settings());
    return afterDrawing(map, text);
  },
  failed(error) {
    // What is on screen is another diagram's.
    if (unframed) clearView();
    report(error);
  },
  write(next, edit) {
    // Not selected if another Layer has come on screen since it was drawn.
    const here = !edit.where || JSON.stringify(edit.where) === JSON.stringify(view?.onScreen());
    if (drawnLines.has(edit) && shown && here) linksBeforeDrawn = new Set(onLayer(shown.map).links.map(({ id }) => id));
    replaceText(next, "view.edit");
  },
  lost: leaveOut,
});

const startView = async (map: MarinerMap) => {
  view = await render(map, element("view"), { ...toolbar.settings(), editable: true });
  view?.on("edit", editInView);
  view?.on("live", infra.refresh);
  view?.on("open", async (name) => {
    const next = diagramNamed(name, await openDiagram.list(), templates);
    if (!next) report(new Error(`There is no diagram called "${name}"`));
    else if (next.id === undefined || next.id !== openDiagram.current().id) open(next);
  });
  // `?updates=<the reference server's /events>` shows what a poller sends to that server.
  const updates = params.get("updates");
  if (view && updates) connectUpdates(view, updates);
  if (view) {
    rememberTicks(
      view,
      // Of every Level and Layer: values are kept for those not on screen too.
      () => (shown ? everyElement(shown.map).map(({ id }) => id) : []),
      localStorage,
    );
    liveData?.attach(view);
  }
  view?.on("camera", showView);
  view?.on("show", () => {
    linksBeforeDrawn = undefined;
    if (shown) infra.show(onLayer(shown.map));
    showSelected();
    infra.reveal();
  });
  // A double click closes a platform, which leaves nothing selected.
  view?.on("select", () => {
    showSelected();
    if (!fromRows) infra.reveal();
  });
};

/** Brings everything beside the diagram into step with it. */
const afterDrawing = (map: MarinerMap, text: string) => {
  if (unframed && view) view.setCamera(map.header?.camera ?? frameMap(map, element("view")));
  unframed = false;
  shown = { map, text };
  infra.show(onLayer(map));
  labelSettings.show(map.header?.look);
  showPlatformShape(map.header);
  (element("top-label") as HTMLInputElement).checked = topLabelOn(map.header);
  (element("top-label-size") as HTMLInputElement).value = String(map.header?.topLabelSize ?? "");
  (element("top-label-align") as HTMLSelectElement).value =
    map.header?.topLabelAlign === "right" ? "" : (map.header?.topLabelAlign ?? "");
  showTopLabelColour(map.header?.topLabelColor ?? "");
  if (view) showView();
  // A line drawn on the ground is selected once the text has drawn it.
  if (linksBeforeDrawn) {
    const before = linksBeforeDrawn;
    linksBeforeDrawn = undefined;
    const drawn = onLayer(map).links.find(({ id }) => !before.has(id));
    if (drawn) view?.pick([{ kind: "link", id: drawn.id }]);
  }
  report();
  // The text may have asked for another look.
  library.refresh();
  // The code of what is selected may have moved with the text.
  showSelected();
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

const selectedNodes = () => selectedRefs().flatMap(({ kind, id }) => (kind === "node" ? [id] : []));

/** Expands the Collapsed Platforms hiding any of these. */
const expandPlatformsHiding = (refs: readonly ElementRef[]) => {
  if (!view || !shown) return;
  const hiding = platformsHiding(onLayer(shown.map), refs, view.getViewState().collapsed);
  if (hiding.length) view.setCollapsed(hiding, false);
};

/** Highlights the code of what is selected in the diagram, and marks its rows. */
const showSelected = () => {
  const selected = selectedRefs();
  infra.mark(selected);
  arrangeMenu.show(selectedNodes().length);
  // Text ahead of the diagram may not match it, so nothing is marked rather than the last thing.
  const current = editor.state.doc.toString() === shown?.text ? shown : undefined;
  mark(editor, current ? selected.flatMap((ref) => sourceSpans(current.text, current.map, ref, view?.onScreen())) : []);
};

/** Those the properties panel asks for, which shows why one can't be made. */
const BEHIND = "The diagram is behind the text: wait for its layout, or fix the text";
const PROPERTY_EDITS: readonly Edit["type"][] = [
  "rename",
  "entity-type",
  "label",
  "color",
  "icon",
  "flag",
  "top-label",
  "top-label-style",
  "restyle",
  "look",
  "opacity",
  "reset-style",
];

/** Writes an edit into the text, as one step of the editor's history: now, or once the layout under way is drawn. False if the diagram is behind. */
const take = (edit: Edit) => {
  leftOut = "";
  const text = editor.state.doc.toString();
  // The view's own edits say where they were made; those built here are of what is on screen.
  const made = edit.where || !view?.levels().length ? edit : { ...edit, where: view.onScreen() };
  if (drawnLines.has(edit)) drawnLines.add(made);
  const taken = following.edit(made);
  // Nothing was changed: a dropped node goes back. One whose edit waits stays where it was dropped.
  if (taken === "made" && shown && editor.state.doc.toString() === text) view?.setMap(shown.map);
  return taken !== "behind";
};

/** For whoever shows why an edit can't be made: it is thrown. */
const apply = (edit: Edit) => {
  if (!take(edit)) throw new Error(BEHIND);
};

/** For edits made in the view: the properties panel shows what is thrown, and of any other it is said here. */
const editInView = (edit: Edit) => {
  // An emptied route is the panel's "Reset route".
  if (PROPERTY_EDITS.includes(edit.type) || (edit.type === "reshape" && edit.via?.length === 0)) return apply(edit);
  try {
    if (!take(edit)) leaveOut(1);
  } catch (error) {
    report(error);
  }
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
  void publish();
  void following.refresh();
};

/** The diagram as it is on screen now. */
const onScreen = (): NewDiagram => ({
  source: editor.state.doc.toString(),
  name: openDiagram.current().name,
  renderer: toolbar.renderer(),
});

/** Keeps the address a share link to the diagram on screen. */
let published = 0;
const publish = async () => {
  const run = ++published;
  // One too large for a link leaves none, rather than a link to what it was.
  const hash = (await shareHash(onScreen())) ?? location.pathname + location.search;
  if (run === published) history.replaceState(history.state, "", hash);
};

const unreadableLink = () => report(new Error("Couldn't read the shared link"));
let linkIsBad = false;
const shared = await sharedDiagram(location.hash, rendererNames()).catch(() => {
  linkIsBad = true;
});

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
    await following.allDrawn();
    const map = shown?.text === source ? shown.map : await parseInTurn(source, wanted);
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
    shared: shared ?? (generated > 0 ? { source: initial } : undefined),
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
    if (!update.transactions.some((t) => t.isUserEvent("view"))) leftOut = "";
    following.changed();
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
      void publish();
      void following.refresh();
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
  versions = createHistory(editor.state.doc.toString());
  showHistory();
  // Another diagram, not an edit: nothing of the last one is kept, on screen or off.
  shown = linksBeforeDrawn = undefined;
  leftOut = "";
  following.clear();
  unframed = true;
  report();
  if (view) {
    view.pick([]);
    infra.show({ version: 1, nodes: [], links: [] });
    // The last diagram stays until this one is laid out, only to be looked at.
    element("view").inert = true;
  }
  void publish();
  void following.refresh();
};

/** A share link opened in this tab changes only the fragment, so nothing reloads. */
window.addEventListener("hashchange", () => {
  sharedDiagram(location.hash, rendererNames()).then(async (link) => {
    if (!link) return;
    // It may say less than the address did.
    if (isShared(onScreen(), link)) return publish();
    welcome.close();
    exporting.close();
    sharing.close();
    openDiagram.flush();
    open(diagramToOpen({ shared: link }, await openDiagram.list(), demo));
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
    void publish();
    // Restyle what is on screen even if the text is currently broken.
    try {
      if (view && shown) {
        view.setMap(shown.map, toolbar.settings());
        infra.show(onLayer(shown.map));
        library.refresh();
      }
    } catch {
      // The refresh below reports it.
    }
    clearTimeout(timer);
    void following.refresh();
  },
});

const relayout = () => {
  clearTimeout(timer);
  void following.relayout();
};

/** Draws any text not yet on screen, without waiting for more typing. Says why if it can't be. */
const settle = () => {
  const text = editor.state.doc.toString();
  if (text !== shown?.text) {
    clearTimeout(timer);
    void publish();
  }
  return following.settle();
};

/** Auto arrange, of these Nodes or of all on screen. Throws if it can't be done. */
const autoArrange = async (method: ArrangeMethod, ids: readonly string[], spacing?: number) => {
  const behind = await settle();
  if (behind !== undefined) throw new Error(`Not arranged. ${behind}`);
  const on = shown;
  if (!on || !view) throw new Error("There is no diagram to arrange");
  const known = new Set(onLayer(on.map).nodes.map(({ id }) => id));
  const missing = ids.filter((id) => !known.has(id));
  if (missing.length) throw new Error(`Not on screen: ${missing.join(", ")}`);
  const where = on.map.levels ? view.onScreen() : undefined;
  const edit = await arrangement(on.map, {
    method,
    ids,
    ...(spacing !== undefined && { spacing }),
    ...(where && { where }),
  });
  if (!edit)
    throw new Error("Nothing to arrange. Select Nodes standing on the same Platform, or one Platform with Nodes on it");
  // Its places are of that Map and no other.
  if (shown !== on) throw new Error("The diagram changed meanwhile. Try again");
  const before = editor.state.doc.toString();
  apply(edit);
  // The text is left as it was if anything would go further out than a position can be.
  if (edit.type === "arrange" && edit.places.length && editor.state.doc.toString() === before)
    throw new Error("Too spread out to place. Use a smaller spacing");
  if (ids.length) return;
  // All of it has moved, so all of it is brought into view.
  await following.allDrawn();
  if (!view || !shown || shown === on) return;
  const { yaw, pitch, roll } = view.getViewState().camera;
  const angle = { yaw, ...(pitch !== undefined && { pitch }), ...(roll !== undefined && { roll }) };
  view.setCamera(frameMap(onLayer(shown.map), element("view"), angle));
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
  add: editInView,
});
/** Those that drew a line on the ground. */
const drawnLines = new WeakSet<Edit>();
/** The links the Map had before a line drawn on the ground, which is selected once the text draws it. */
let linksBeforeDrawn: Set<string> | undefined;
const drawConnection = createDrawConnection({
  diagram: element("view"),
  enabled: toolbar.drawOnBackground,
  dragToDraw: toolbar.dragToDraw,
  view: () => view,
  add(edit) {
    drawnLines.add(edit);
    editInView(edit);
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
element("clear-view").addEventListener("click", async () => {
  if (!shown) return;
  const map = onLayer(shown.map);
  if (!map.nodes.length && !map.links.length) return;
  if (editor.state.doc.toString() !== shown.text) return report(new Error(BEHIND));
  const nodes = map.nodes.map(({ id }) => id);
  const links = map.links.map(({ id }) => id);
  if (
    !window.confirm(
      map.levels
        ? "Are you sure you want to clear this level? Every object on it is removed, with its connections. You can undo this."
        : "Are you sure you want to clear this diagram? Every object and connection is removed. You can undo this.",
    )
  )
    return;
  if (map.levels) {
    const { text } = shown;
    const next = await clearedLevel(text, shown.map, view!.onScreen());
    // Not over whatever was typed meanwhile.
    if (editor.state.doc.toString() === text) replaceText(next, "view.edit");
    return;
  }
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
  const map = onLayer(shown.map);
  const holding = new Set(map.nodes.map((node) => node.parent));
  const ids =
    scope === "all"
      ? map.nodes
          .filter(
            (node) => !getEntityType(node.type)?.platform && !holding.has(node.id) && node.childCount === undefined,
          )
          .map((node) => node.id)
      : (group ?? (selection?.kind === "node" ? [selection.id] : []));
  if (!ids.length) report(new Error("Select an object on the diagram first"));
  else if (editor.state.doc.toString() !== shown.text) report(new Error(BEHIND));
  else apply({ type: "paint", ids, colors, ...(opacity !== undefined && { opacity }) });
});
/** For the settings that change the whole diagram's labels. */
const applyToLabels = (edit: Edit): boolean => {
  if (!shown) return false;
  try {
    apply(edit);
    return true;
  } catch (error) {
    report(error);
    return false;
  }
};
/** The sliders for the diagram's Platforms: their value, and what they show when nothing is written. */
const PLATFORM_SHAPE = [
  { key: "platform-depth", field: "platformDepth", unset: 1 },
  { key: "platform-radius", field: "platformRadius", unset: 2 },
] as const;
const showPlatformShape = (header: MarinerMap["header"]) => {
  for (const { key, field, unset } of PLATFORM_SHAPE) {
    (element(key) as HTMLInputElement).value = String(header?.[field] ?? unset);
    (element(`${key}-reset`) as HTMLButtonElement).disabled = header?.[field] === undefined;
  }
};
for (const { key } of PLATFORM_SHAPE) {
  const set = (value: string) => {
    if (!applyToLabels({ type: "top-label-default-style", key, value })) showPlatformShape(shown?.map.header);
  };
  const slider = element(key) as HTMLInputElement;
  slider.addEventListener("change", () => set(slider.value));
  element(`${key}-reset`).addEventListener("click", () => set(""));
}
const topLabel = element("top-label") as HTMLInputElement;
topLabel.addEventListener("change", () => {
  // Back as it was, if it could not be written.
  if (!applyToLabels({ type: "top-label-default", on: topLabel.checked })) topLabel.checked = !topLabel.checked;
});
/** Made again only when the colour changes, staying open if it was. */
const showTopLabelColour = (value: string) => {
  const holder = element("top-label-color");
  if (holder.dataset.value === value) return;
  holder.dataset.value = value;
  const picker = createColourPicker(document, {
    label: "Top label colour",
    name: "top-label-color",
    value,
    swatches: SWATCHES,
    clearable: true,
    alpha: true,
    onPick: (colour) => void applyToLabels({ type: "top-label-default-style", key: "top-label-color", value: colour }),
  }) as HTMLDetailsElement;
  picker.open = holder.querySelector("details")?.open ?? false;
  holder.replaceChildren(picker);
};
const topLabelAlign = element("top-label-align") as HTMLSelectElement;
topLabelAlign.addEventListener("change", () => {
  applyToLabels({ type: "top-label-default-style", key: "top-label-align", value: topLabelAlign.value });
});
const topLabelSize = element("top-label-size") as HTMLInputElement;
topLabelSize.addEventListener("change", () => {
  if (!applyToLabels({ type: "top-label-default-style", key: "top-label-size", value: topLabelSize.value.trim() }))
    topLabelSize.value = String(shown?.map.header?.topLabelSize ?? "");
});
const labelSettings = createLabelSettings(element("label-settings"), element("live-template-settings"), {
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
  if (editor.state.doc.toString() !== shown.text) report(new Error(BEHIND));
  else apply({ type: "paint", ids: onLayer(shown.map).nodes.map((node) => node.id) });
});
element("pin-view").addEventListener("click", () => {
  if (!view) return;
  const { camera, collapsed } = view.getViewState();
  editInView({ type: "save-view", camera, collapsed });
});
const openSaved = async (id: string) => {
  if (id === openDiagram.current().id) return;
  const picked = (await openDiagram.list()).find((diagram) => diagram.id === id);
  if (picked) open(picked);
};
const diagramTiles = createDiagramTiles(element("diagram-tiles"), openSaved, () => openNew(), {
  rename({ id, name }) {
    const to = window.prompt("Name this diagram", name);
    if (to === null) return;
    void openDiagram.rename(id, to);
    void publish();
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
  dialog: element("import") as HTMLDialogElement,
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
// A link made before names and Renderers were in them gains what opened.
if (shared) void publish();
// What is left unsaved is written as the page goes, or is put away.
window.addEventListener("pagehide", openDiagram.leave);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState === "hidden") openDiagram.flush();
});
const exporting = createExporting({
  dialog: element("export") as HTMLDialogElement,
  name: () => openDiagram.current().name,
  source: () => editor.state.doc.toString(),
  async picture(options) {
    // The last edit is in it, unless the text can't be drawn: then it is what is still on screen, if anything is.
    const why = await settle();
    const drawn = shown && onLayer(shown.map);
    if (!view || !drawn || !(drawn.nodes.length || drawn.links.length))
      throw new Error(`There is nothing to draw${why ? `: ${why}` : ""}`);
    return view.exportPng(options);
  },
  async subject() {
    await settle();
    const { clientWidth, clientHeight } = element("view");
    // Every change to what is drawn gives the view a new state.
    return [view?.getViewState(), clientWidth, clientHeight];
  },
  pictureLimit: () => view?.pictureLimit() ?? Infinity,
  backup: openDiagram.backup,
});
const sharing = createSharing({
  dialog: element("share-link") as HTMLDialogElement,
  said: element("shared"),
  diagram: onScreen,
});
element("import-diagrams").addEventListener("click", importing.open);
element("open-export").addEventListener("click", exporting.open);
element("share").addEventListener("click", sharing.share);
element("diagrams").addEventListener("click", () => {
  // What is waiting to be saved is listed once it is.
  openDiagram.flush();
  welcome.open();
});
if (welcomed) welcome.open();
// Which sections of the settings are open is remembered between visits.
for (const section of element("settings").querySelectorAll<HTMLDetailsElement>("details[data-section]")) {
  const key = `mariner.settings.${section.dataset.section}`;
  const kept = localStorage.getItem(key);
  if (kept !== null) section.open = kept === "open";
  section.addEventListener("toggle", () => localStorage.setItem(key, section.open ? "open" : "closed"));
}
const interval = element("interval") as HTMLSelectElement;
interval.addEventListener("change", () => auto.every(Number(interval.value) * 1000));
// The browser may restore the choice on reload.
auto.every(Number(interval.value) * 1000);

void following.refresh().then(() => {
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
        arrange: autoArrange,
        source: () => editor.state.doc.toString(),
      }),
    });
  });
}
