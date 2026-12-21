import { parse } from "mariner-js";
import { expect, test } from "vitest";
import { clickedRows, infraRows, type InfraRow, platformsHiding, sameThing } from "../src/infra-rows.ts";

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
  const drawn = await map();
  const { nodes, links } = infraRows(drawn);

  expect(listed(nodes)).toEqual(["lone", "eu", "  web", "    a", "  db", "other"]);
  expect(nodes[0]).toMatchObject({ ref: { kind: "node", id: "lone" }, type: "server", label: "Front **door**" });
  expect(nodes[1]!.label).toBeUndefined();
  expect(links).toMatchObject([
    { ref: { kind: "link", id: "a>db" }, from: "a", to: "db", label: "SQL" },
    { id: "lone>", from: "lone", to: "30,4" },
    { id: "a>db#2" },
  ]);
  expect(links[0]!.sample).toMatchObject({ style: "solid", arrows: "forward" });
  expect(links[1]!.sample).toMatchObject({ style: "solid", arrows: "none" });

  // Folding a Platform hides every row under it, at any depth, but a search shows its matches anyway.
  const folded = (query: string, collapsed: string[]) => listed(infraRows(drawn, query, new Set(collapsed)).nodes);
  expect(folded("", ["web"])).toEqual(["lone", "eu", "  web", "  db", "other"]);
  expect(folded("", ["eu"])).toEqual(["lone", "eu", "other"]);
  expect(folded("A", ["eu"])).toEqual(["eu", "  web", "    a", "  db"]);
  expect(infraRows(drawn, "", new Set(["eu"])).nodes.find((row) => row.id === "eu")).toMatchObject({ holds: 3 });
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

test("click selects a row, ⌘-click adds or removes one, Shift-click takes the range from the last clicked", async () => {
  const { nodes, links } = infraRows(await map());
  const listed = [...nodes, ...links].map((row) => row.ref);
  const [lone, eu, web, a] = listed;
  const link = links[0]!.ref;
  const plain = { toggle: false, range: false };
  const toggle = { ...plain, toggle: true };
  const range = { ...plain, range: true };

  expect(clickedRows([lone!, link], listed, lone, eu!, plain)).toEqual([eu]);
  expect(clickedRows([eu!], listed, eu, link, toggle)).toEqual([eu, link]);
  expect(clickedRows([eu!, link], listed, link, { ...eu! }, toggle)).toEqual([link]);
  // Either way round, and across Nodes into Links.
  expect(clickedRows([web!], listed, web, lone!, range)).toEqual([lone, eu, web]);
  expect(clickedRows([], listed, listed[5], link, range)).toEqual([listed[5], link]);
  // With nothing to range from, as when a search has hidden it.
  expect(clickedRows([a!], listed.slice(0, 2), a, eu!, range)).toEqual([eu]);
});

test("what hides an item is every Collapsed Platform above it, or above either end of a Link", async () => {
  const drawn = await map();
  const hiding = (kind: "node" | "link", id: string) => platformsHiding(drawn, [{ kind, id }], ["eu", "web", "other"]);

  expect(hiding("node", "a")).toEqual(["web", "eu"]);
  // A Collapsed Platform is itself on show.
  expect(hiding("node", "eu")).toEqual([]);
  expect(hiding("link", "a>db")).toEqual(["web", "eu"]);
  expect(hiding("link", "lone>")).toEqual([]);
});

test("a row's id stops standing for the same thing once a redraw removes it, renames it or may have passed it on", async () => {
  const source = (...links: string[]) => parse(["server a", "server b", ...links].join("\n"));
  const link = (id: string) => ({ kind: "link", id }) as const;
  const two = await source('a --> b : "one"', 'a --> b : "two"');
  const same = async (id: string, ...links: string[]) => sameThing(two, await source(...links), link(id));

  expect(await same("a>b", 'a --> b : "one"', 'a --> b : "two"')).toBe(true);
  // Another of the pair was relabelled: this one is untouched.
  expect(await same("a>b", 'a --> b : "one"', 'a --> b : "2"')).toBe(true);
  // The first is gone, and the second has its id.
  expect(await same("a>b", 'a --> b : "two"')).toBe(false);
  expect(await same("a>b#2", 'a --> b : "two"')).toBe(false);
  // As many as before, but not where they were.
  expect(await same("a>b", 'a --> b : "two"', 'a --> b : "new"')).toBe(false);
  // The only Link of its pair can have changed in any way.
  const one = await source('a --> b : "one"');
  expect(sameThing(one, await source('a -.-> b : "other"'), link("a>b"))).toBe(true);
  expect(sameThing(one, await source('b --> a : "one"'), link("a>b"))).toBe(false);

  const node = { kind: "node", id: "a" } as const;
  expect(sameThing(two, await parse('server a "Renamed label"'), node)).toBe(true);
  expect(sameThing(two, await parse("server c"), node)).toBe(false);
  expect(sameThing(two, await parse("database a"), node)).toBe(false);
});
