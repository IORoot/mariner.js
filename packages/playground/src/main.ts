import { basicSetup, EditorView } from "codemirror";
import { parse, render, type View } from "inframap";
import "./style.css";

/** Quiet time after the last keystroke before re-parsing. */
const DELAY_MS = 150;

const EXAMPLE = `%% Nodes: <type> <id> ["label"]
%% Links: <id> --> <id> [: label] [[color: red]]
%%        also <-->  ---  -.->  ==>
cloud internet "Internet"
server web1 "Web"
server api "API"
database db "Postgres"
cache redis

internet --> web1 : HTTPS
web1 <--> api
api ==> db : 5432
api -.-> redis
db --- redis : replica [color: red]
`;

const element = (id: string) => document.getElementById(id)!;
const status = element("status");

let view: View | undefined;
let timer: ReturnType<typeof setTimeout> | undefined;
let latest = 0;

/** On error the last diagram that worked stays on screen. */
const refresh = async (source: string) => {
  const run = ++latest;
  try {
    if (view) {
      const map = await parse(source);
      if (run === latest) view.setMap(map);
    } else {
      view = await render(source, element("view"));
    }
    if (run === latest) status.textContent = "";
  } catch (error) {
    if (run === latest) status.textContent = error instanceof Error ? error.message : String(error);
  }
};

new EditorView({
  doc: EXAMPLE,
  parent: element("editor"),
  extensions: [
    basicSetup,
    EditorView.updateListener.of((update) => {
      if (!update.docChanged) return;
      clearTimeout(timer);
      timer = setTimeout(() => void refresh(update.state.doc.toString()), DELAY_MS);
    }),
  ],
});

void refresh(EXAMPLE);
