import { redo, undo } from "@codemirror/commands";
import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { basicSetup, EditorView } from "codemirror";
import { type Edit, editSource, type InfraMap, parse, ParseError, previousFor, render, type View } from "inframap";
import { generateSource } from "./generate.ts";
import allEntities from "../../entities-basic/examples/all-entities.inframap?raw";
import { createAutoRelayout } from "./relayout.ts";
import { shareHash, sharedText } from "./share.ts";
import { createToolbar } from "./toolbar.ts";
import "./style.css";

/** Quiet time after the last keystroke before re-parsing. */
const DELAY_MS = 150;
/** Automatic re-layout counts the user as typing until the keys are quiet this long. */
const TYPING_MS = 1000;

const EXAMPLE = `%% Nodes: <type> <id> ["label"]
%% Links: <id> --> <id> [: label] [[color: red]]
%%        also <-->  ---  -.->  ==>
%%        { } nests nodes to any depth
cloud internet "Internet"
region eu "EU West" {
  vpc main {
    server web1 "Web"
    server api "API"
    subnet data {
      database db "Postgres"
      cache redis
    }
  }
}

internet --> web1 : HTTPS
web1 <--> api
api ==> db : 5432
api -.-> redis
db --- redis : replica [color: red]
`;

/**
 * `?example=entities` opens the visual reference of every starter entity instead,
 * and `?nodes=300` a generated diagram that size, to check performance.
 */
const params = new URLSearchParams(location.search);
const generated = Number(params.get("nodes"));
const initial = generated > 0 ? generateSource(generated) : params.get("example") === "entities" ? allEntities : EXAMPLE;

const element = (id: string) => document.getElementById(id)!;
const status = element("status");

let view: View | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;
/** The Map on screen, which the next layout keeps close to. */
let shown: InfraMap | undefined;
/** The text `shown` was laid out from. */
let shownText: string | undefined;
/**
 * The latest Map of each recent text, so that undo and redo put nodes back where
 * they were: the text alone doesn't say where an unplaced node sat.
 */
const layouts = new Map<string, InfraMap>();
const REMEMBERED = 100;
let lastKeystroke = -Infinity;
/** A pointer is down on the diagram. */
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

/**
 * On error the last diagram that worked stays on screen. `fresh` lays the whole
 * diagram out again instead of leaving nodes where they are.
 */
const refresh = async (source: string, { fresh = false } = {}) => {
  const run = ++latest;
  // Stale once a newer run starts, or the text moves on while this one is parsing.
  const stale = () => run !== latest || editor.state.doc.toString() !== source;
  try {
    const previous = layouts.get(source) ?? shown;
    const map = await parse(source, previous && !fresh ? { previous } : {});
    if (stale()) return;
    if (view) view.setMap(map, toolbar.settings());
    else {
      view = await render(source, element("view"), { ...toolbar.settings(), meter: true, editable: true });
      view?.on("move", (dragged) => move({ type: "move", ...dragged }));
      view?.on("edit", change);
    }
    shown = map;
    shownText = source;
    layouts.delete(source);
    layouts.set(source, map);
    if (layouts.size > REMEMBERED) layouts.delete(layouts.keys().next().value!);
    report();
  } catch (error) {
    if (!stale()) report(error);
  }
};

/** Writes an edit made in the view into the text, as one step of the editor's history. */
const write = (text: string, next: string, userEvent: string) => {
  // Only the part that differs, so the cursor and the scroll position stay.
  let from = 0;
  while (text[from] === next[from] && from < text.length) from++;
  let to = text.length;
  let end = next.length;
  while (to > from && end > from && text[to - 1] === next[end - 1]) to--, end--;
  editor.dispatch({ changes: { from, to, insert: next.slice(from, end) }, userEvent });
  // No need to wait for more typing.
  clearTimeout(timer);
  void publish(next);
  void refresh(next);
};

const move = (edit: Edit) => {
  const text = editor.state.doc.toString();
  // Text that has moved on from what is on screen is left alone.
  const next = shown && text === shownText ? editSource(text, shown, edit) : text;
  if (next !== text) write(text, next, "move.drag");
  else if (shown) view?.setMap(shown);
};

/** An edit from the properties panel, which shows why if this throws. */
const change = (edit: Edit) => {
  const text = editor.state.doc.toString();
  if (!shown || text !== shownText) throw new Error("The diagram is behind the text: fix or finish the text first");
  const next = editSource(text, shown, edit);
  if (next === text) return;
  // A renamed node is a new one to the layout unless it is told.
  if (!layouts.has(next)) layouts.set(next, previousFor(shown, edit));
  write(text, next, "input.properties");
};

/** Keeps the address a share link to the text. */
let published = 0;
const publish = async (text: string) => {
  const run = ++published;
  const hash = await shareHash(text);
  if (run === published) history.replaceState(history.state, "", hash);
};

const unreadableLink = () => report(new Error("Couldn't read the shared link"));
let linkIsBad = false;
const shared = await sharedText(location.hash).catch(() => void (linkIsBad = true));

const editor = new EditorView({
  doc: shared ?? initial,
  parent: element("editor"),
  extensions: [
    basicSetup,
    EditorView.updateListener.of((update) => {
      if (!update.docChanged) return;
      lastKeystroke = performance.now();
      clearTimeout(timer);
      timer = setTimeout(() => {
        const text = update.state.doc.toString();
        void publish(text);
        void refresh(text);
      }, DELAY_MS);
    }),
  ],
});

/** A share link opened in this tab changes only the fragment, so nothing reloads. */
window.addEventListener("hashchange", () => {
  sharedText(location.hash).then((text) => {
    if (text === undefined || text === editor.state.doc.toString()) return;
    // Another diagram, not an edit: lay it out from scratch.
    shown = undefined;
    layouts.clear();
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } });
  }, unreadableLink);
});

// Undo straight after a drag, when the editor doesn't have the keyboard.
window.addEventListener("keydown", (event) => {
  const key = event.key.toLowerCase();
  if (!(event.metaKey || event.ctrlKey) || (key !== "z" && key !== "y")) return;
  if ((event.target as Element).closest("#editor, input:not([type=checkbox]), textarea")) return;
  event.preventDefault();
  (key === "y" || event.shiftKey ? redo : undo)(editor);
});

const toolbar = createToolbar({
  onPick() {
    // Restyle what is on screen even if the text is currently broken.
    try {
      if (view && shown) view.setMap(shown, toolbar.settings());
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

const hasSelection = () => (view?.getViewState().selection ?? null) !== null;

const auto = createAutoRelayout({
  busy: () => dragging || hasSelection() || performance.now() - lastKeystroke < TYPING_MS,
  relayout,
});

element("view").addEventListener("pointerdown", () => (dragging = true), { capture: true });
for (const type of ["pointerup", "pointercancel", "blur"]) window.addEventListener(type, () => (dragging = false));
element("relayout").addEventListener("click", relayout);
const interval = element("interval") as HTMLSelectElement;
interval.addEventListener("change", () => auto.every(Number(interval.value) * 1000));
// The browser may restore the choice on reload.
auto.every(Number(interval.value) * 1000);

void refresh(editor.state.doc.toString()).then(() => {
  if (linkIsBad) unreadableLink();
});
