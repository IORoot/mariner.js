import { flatShapeNames, getEntityType, parse } from "mariner-js";
import { expect, test } from "vitest";
import { diagramsInMermaid } from "../src/diagram-files.ts";

const sourceOf = (text: string) => diagramsInMermaid(text)[0]!.source;

test("a flowchart becomes Source: things its labels name, subgraphs as Platforms, and its links", async () => {
  const [diagram, ...others] = diagramsInMermaid(
    `---
title: "The shop"
---
%%{init: {
  "theme": "dark" }}%%
flowchart TD
  %% who comes in
  U((Users)) -->|HTTPS; "TLS"| lb[Load Balancer]:::edge
  subgraph vpc["Main VPC"]
    direction LR
    lb --> web-1 & web-2["Web Server<br/>node 2"]
    subgraph Data tier
      db[(Main store)]; cache[("Redis cache")]
    end
    web-1-->db
  end
  web-2 -. reads .-> cache
  lb == "a -- b" === ok{Is Redis up?}
  ok x--o 1st.node([Send an email to the user])
  1st.node <--> vpc
  U ~~~ s3@{ shape: cyl, label: "S3 bucket" }
  s3 e1@-.- db
  e1@{ animate: true }
  classDef edge fill:#f9f,stroke:#333;
  class U edge
  click U "https://example.dev/?a;b"
`,
  );
  expect(others).toEqual([]);
  expect(diagram).toEqual({
    name: "The shop",
    renderer: "",
    source: `flat-circle U "Users"
vpc vpc "Main VPC" {
  load-balancer lb "Load Balancer"
  flat-rectangle web-1
  server web-2 "Web Server\\nnode 2"
  zone Data-tier "Data tier" {
    flat-cylinder db "Main store"
    redis cache "Redis cache"
  }
}
flat-diamond ok "Is Redis up?" [size: 18x16]
flat-stadium n1st-node "Send an email to the user" [size: 16x7]
aws-s3 s3 "S3 bucket"
U --> lb : "HTTPS; 'TLS'"
lb --> web-1
lb --> web-2
web-1 --> db
web-2 -.-> cache : "reads"
lb ==> ok : "a -- b" [arrowheads: none]
ok --> n1st-node [arrowheads: both, start-head: cross, end-head: circle]
n1st-node --> vpc [arrowheads: both]
s3 -.-> db [arrowheads: none]
`,
  });
  const map = await parse(diagram!.source);
  expect([map.nodes.length, map.links.length]).toEqual([11, 9]);
});

test("ids that Mariner can't write stay apart, and subgraphs that name each other still all appear", async () => {
  const source = sourceOf("graph LR;A.b-->A/b;é---A-b\nsubgraph x\ny\nend\nsubgraph y\nx\nend");
  const { nodes, links } = await parse(source);
  expect(nodes.map(({ id }) => id).sort()).toEqual(["A-b", "A-b-2", "A-b-3", "n", "x", "y"]);
  expect(links.map(({ from, to }) => [from, to])).toEqual([
    ["A-b", "A-b-2"],
    ["n", "A-b-3"],
  ]);
});

test("each mermaid block of pasted Markdown is a diagram, named by its heading", () => {
  const page = "# One\r\n```mermaid\r\ngraph TD\r\na\r\n```\r\n# Two\r\n```mermaid\r\nflowchart\r\nb\r\n```\r\n";
  expect(diagramsInMermaid(page).map(({ name, source }) => [name, source])).toEqual([
    ["One", "flat-rectangle a\n"],
    ["Two", "flat-rectangle b\n"],
  ]);
});

test("what can't be read is refused, saying what and where", () => {
  expect(() => sourceOf(" \n")).toThrow("no Mermaid diagram");
  expect(() => sourceOf("sequenceDiagram\nA->>B: hi")).toThrow('"sequenceDiagram"');
  expect(() => sourceOf("graph TD\na --> b\nb -> c")).toThrow('Line 3: couldn\'t read "-> c"');
  expect(() => sourceOf("graph TD\na -->")).toThrow("Line 2");
  expect(() => sourceOf("graph TD\nsubgraph one\na")).toThrow('"one" has no "end"');
});

/** Mermaid's own table of shapes: each short name, then its other names. */
const TABLE: Readonly<Record<string, string>> = {
  "flat-bang": "bang",
  "flat-browser": "browser",
  "flat-bucket": "bucket",
  "flat-notched-rectangle": "notch-rect card notched-rectangle",
  "flat-cloud": "cloud",
  "flat-hourglass": "hourglass collate",
  "flat-lightning-bolt": "bolt com-link lightning-bolt",
  "flat-curly-brace": "brace brace-l comment",
  "flat-curly-brace-right": "brace-r",
  "flat-curly-braces": "braces",
  "flat-console": "console",
  "flat-lean-right": "lean-r in-out lean-right",
  "flat-lean-left": "lean-l lean-left out-in",
  "flat-data-store": "datastore data-store",
  "flat-cylinder": "cyl cylinder database db",
  "flat-diamond": "diam decision diamond question",
  "flat-half-rounded-rectangle": "delay half-rounded-rectangle",
  "flat-horizontal-cylinder": "h-cyl das horizontal-cylinder",
  "flat-lined-cylinder": "lin-cyl disk lined-cylinder",
  "flat-curved-trapezoid": "curv-trap curved-trapezoid display",
  "flat-divided-rectangle": "div-rect div-proc divided-process divided-rectangle",
  "flat-document": "doc document",
  "flat-rounded-rectangle": "rounded event",
  "flat-triangle": "tri extract triangle",
  "flat-folder": "folder directory",
  "flat-filled-rectangle": "fork join",
  "flat-window-pane": "win-pane internal-storage window-pane",
  "flat-filled-circle": "f-circ filled-circle junction",
  "flat-lined-document": "lin-doc lined-document",
  "flat-lined-rectangle": "lin-rect lin-proc lined-process lined-rectangle shaded-process",
  "flat-notched-pentagon": "notch-pent loop-limit notched-pentagon",
  "flat-flipped-triangle": "flip-tri flipped-triangle manual-file",
  "flat-sloped-rectangle": "sl-rect manual-input sloped-rectangle",
  "flat-trapezoid-top": "trap-t inv-trapezoid manual trapezoid-top",
  "flat-stacked-document": "docs documents st-doc stacked-document",
  "flat-stacked-rectangle": "st-rect processes procs stacked-rectangle",
  "flat-odd": "odd",
  "flat-flag": "flag paper-tape",
  "flat-person": "person",
  "flat-hexagon": "hex hexagon prepare",
  "flat-trapezoid-bottom": "trap-b priority trapezoid trapezoid-bottom",
  "flat-rectangle": "rect proc process rectangle",
  "flat-circle": "circle circ",
  "flat-small-circle": "sm-circ small-circle start",
  "flat-double-circle": "dbl-circ double-circle",
  "flat-framed-circle": "fr-circ framed-circle stop",
  "flat-bow-tie-rectangle": "bow-rect bow-tie-rectangle stored-data",
  "flat-framed-rectangle": "fr-rect framed-rectangle subproc subprocess subroutine",
  "flat-crossed-circle": "cross-circ crossed-circle summary",
  "flat-tagged-document": "tag-doc tagged-document",
  "flat-tagged-rectangle": "tag-rect tag-proc tagged-process tagged-rectangle",
  "flat-stadium": "stadium pill terminal",
  text: "text",
};

test("every Mermaid shape is its flat one, by any of its names or its brackets, and large enough for its words", async () => {
  const rows = Object.entries(TABLE).flatMap(([type, names]) => names.split(" ").map((name) => [type, name] as const));
  const named = await parse(
    sourceOf(`graph\n${rows.map(([, name], i) => `n${i}@{ shape: ${name}, label: "Hi" }`).join("\n")}`),
  );
  expect(named.nodes.map(({ type }, i) => [type, rows[i]![1]])).toEqual(rows);
  expect(flatShapeNames.filter((type) => !(type in TABLE))).toEqual([]);

  const written = "[a] (a) ([a]) [[a]] [(a)] ((a)) (((a))) {a} {{a}} [/a/] [\\a\\] [/a\\] [\\a/] >a]"
    .split(" ")
    .map((shape, i) => `n${i}${shape}`);
  const bracketed = await parse(sourceOf(`graph\n${written.join("\n")}`));
  expect(bracketed.nodes.map(({ type }) => type.replace("flat-", ""))).toEqual([
    ...["rectangle", "rounded-rectangle", "stadium", "framed-rectangle", "cylinder", "circle", "double-circle"],
    ...["diamond", "hexagon", "lean-right", "lean-left", "trapezoid-bottom", "trapezoid-top", "odd"],
  ]);

  // Only a plain box may be what its label names.
  const guessed = await parse(sourceOf("graph\na[Redis]\nb(Redis)\nc[(Redis)]\nd{Redis}\ne([Redis])"));
  expect(guessed.nodes.map(({ type }) => type)).toEqual(["redis", "redis", "redis", "flat-diamond", "flat-stadium"]);

  const sizes = async (label: string) => (await parse(sourceOf(`graph\na{${label}}`))).nodes[0]!.size;
  expect(await sizes("Paid?")).toEqual(getEntityType("flat-diamond")!.size);
  const { width, depth, height } = await sizes("Has the customer already paid for everything in the basket?");
  expect([width > 20, depth > 17, height]).toEqual([true, true, 2]);
});
