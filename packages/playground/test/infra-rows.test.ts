import { parse } from "mariner";
import { expect, test } from "vitest";
import { infraRows, type InfraRow } from "../src/infra-rows.ts";

const map = () =>
  parse(`server lone "Front **door**"
region eu {
  subnet web {
    server a [also-in: other]
  }
  database db "Orders"
}
subnet other
a --> db : "SQL"
lone --- 30,4
a --> db`);

/** Each row as one line, indented as deep as it sits. */
const listed = (rows: readonly InfraRow[]) =>
  rows.filter((row) => row.shown).map((row) => `${"  ".repeat(row.depth)}${row.id}`);

test("nodes are a tree under their homes in source order, then links in source order", async () => {
  const { nodes, links } = infraRows(await map());

  expect(listed(nodes)).toEqual(["lone", "eu", "  web", "    a", "  db", "other"]);
  expect(nodes[0]).toMatchObject({ ref: { kind: "node", id: "lone" }, type: "server", label: "Front **door**" });
  expect(nodes[1]!.label).toBeUndefined();
  expect(links).toMatchObject([
    { ref: { kind: "link", id: "a>db" }, from: "a", to: "db", label: "SQL" },
    { id: "lone>", from: "lone", to: "30,4" },
    { id: "a>db#2" },
  ]);
  expect(links[0]!.line).toMatchObject({ style: "solid", arrows: "forward" });
  expect(links[1]!.line).toMatchObject({ style: "solid", arrows: "none" });
});

test("search ignores case, and keeps the platforms of a node it finds", async () => {
  const drawn = await map();
  const found = (query: string) => {
    const { nodes, links } = infraRows(drawn, query);
    return [listed(nodes), listed(links)];
  };

  // By id, under platforms that don't match themselves.
  expect(found("A")[0]).toEqual(["eu", "  web", "    a", "  db"]);
  expect(found("orders")).toEqual([["eu", "  db"], []]);
  expect(found("SUBNET")[0]).toEqual(["eu", "  web", "other"]);
  expect(found("sql")).toEqual([[], ["a>db"]]);
  expect(found("lone>")).toEqual([[], ["lone>"]]);
  // Rows filtered out are still there to be hidden, not dropped.
  expect(infraRows(drawn, "nothing").nodes).toHaveLength(6);
});

test("nodes that look the same are pictured the same, each alone and a platform empty", async () => {
  const { nodes } = infraRows(
    await parse(`server a "One"
server b
server c [color: red]
server d [icon: nginx on top]
database e
region full {
  server f
}
server host {
  vm guest
}`),
  );
  const picture = (id: string) => nodes.find((row) => row.id === id)!.picture;

  // Neither id, Label nor where it stands tells two apart.
  expect(picture("b")).toEqual(picture("a"));
  expect(picture("f")).toEqual(picture("a"));
  for (const other of ["c", "d", "e", "host"]) expect(picture(other)).not.toEqual(picture("a"));
  expect(picture("c").colors).toEqual({ body: "red" });
  expect(picture("full")).not.toHaveProperty("childCount");
  // One that holds others only because the Source puts them on it still looks a platform.
  expect(picture("host")).toMatchObject({ type: "server", childCount: 0 });
});
