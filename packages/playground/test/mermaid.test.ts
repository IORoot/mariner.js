import { parse } from "mariner-js";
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
    source: `user U "Users"
vpc vpc "Main VPC" {
  load-balancer lb "Load Balancer"
  rectangle web-1
  server web-2 "Web Server\\nnode 2"
  zone Data-tier "Data tier" {
    database db "Main store"
    redis cache "Redis cache"
  }
}
diamond ok "Is Redis up?"
rectangle n1st-node "Send an email to the user"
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
    ["One", "rectangle a\n"],
    ["Two", "rectangle b\n"],
  ]);
});

test("what can't be read is refused, saying what and where", () => {
  expect(() => sourceOf(" \n")).toThrow("no Mermaid diagram");
  expect(() => sourceOf("sequenceDiagram\nA->>B: hi")).toThrow('"sequenceDiagram"');
  expect(() => sourceOf("graph TD\na --> b\nb -> c")).toThrow('Line 3: couldn\'t read "-> c"');
  expect(() => sourceOf("graph TD\na -->")).toThrow("Line 2");
  expect(() => sourceOf("graph TD\nsubgraph one\na")).toThrow('"one" has no "end"');
});
