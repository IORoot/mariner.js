import { setDiagnostics, type Diagnostic } from "@codemirror/lint";
import { basicSetup, EditorView } from "codemirror";
import { type InfraMap, parse, ParseError, render, type View } from "inframap";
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
    const map = await parse(source, shown && !fresh ? { previous: shown } : {});
    if (stale()) return;
    if (view) view.setMap(map, toolbar.settings());
    else view = await render(source, element("view"), { ...toolbar.settings(), meter: true });
    shown = map;
    report();
  } catch (error) {
    if (!stale()) report(error);
  }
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
    editor.dispatch({ changes: { from: 0, to: editor.state.doc.length, insert: text } });
  }, unreadableLink);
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

/** Ticket 10 (hover and select) fills this in: `view?.getViewState().selection != null`. */
const hasSelection = () => false;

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
