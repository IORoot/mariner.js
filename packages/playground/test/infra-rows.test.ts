import { parse } from "mariner-js";
import { expect, test } from "vitest";
import { columnsOf, isOn, latest, nextSort, sorted } from "../src/infra-columns.ts";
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

/** The ids of the rows the search leaves. */
const listed = (rows: readonly InfraRow[]) => rows.filter((row) => row.shown).map((row) => row.id);

test("nodes and then links are flat lists in source order, a node saying which platform it is on", async () => {
  const { nodes, links } = infraRows(await map());

  expect(listed(nodes)).toEqual(["lone", "eu", "web", "a", "db", "other"]);
  expect(nodes.map((row) => row.inside)).toEqual([undefined, undefined, "eu", "web", "eu", undefined]);
  expect(nodes[0]).toMatchObject({ ref: { kind: "node", id: "lone" }, type: "server", label: "Front **door**" });
  expect(nodes[1]!.label).toBeUndefined();
  expect(links).toMatchObject([
    { ref: { kind: "link", id: "a>db" }, from: "a", to: "db", label: "SQL" },
    { id: "lone>", from: "lone", to: "30,4" },
    { id: "a>db#2" },
  ]);
  expect(links[0]!.sample).toMatchObject({ style: "solid", arrows: "forward" });
  expect(links[1]!.sample).toMatchObject({ style: "solid", arrows: "none" });
});

test("a table has a column per metric, the usual ones first, and a header click cycles the sort", () => {
  expect(columnsOf("nodes", ["disk.data", "cpu", "up", "cpu"]).map((column) => column.title)).toEqual([
    "ID",
    "Label",
    "Inside",
    "Checked",
    "Updated",
    "up",
    "cpu",
    "disk.data",
  ]);
  // A row with no metrics has no time to sort the ages by.
  expect(latest([])).toBeUndefined();
  expect(latest([3, 9, 5])).toBe(9);
  expect(["id", "metric:cpu", "metric:bw-up"].map((key) => isOn(key, { id: false }))).toEqual([true, true, false]);
  const up = nextSort(undefined, "id");
  const down = nextSort(up, "id");
  expect([up, down, nextSort(down, "id")]).toEqual([{ key: "id", down: false }, { key: "id", down: true }, undefined]);
  // Numbers by value, numbers inside text as numbers, and blanks last whichever way.
  const cells = [9, undefined, 80, 9.5];
  expect(sorted(cells, (cell) => cell, false)).toEqual([9, 9.5, 80, undefined]);
  expect(sorted(cells, (cell) => cell, true)).toEqual([80, 9.5, 9, undefined]);
  expect(sorted(["10d 1h", "2d 3h"], (cell) => cell, false)).toEqual(["2d 3h", "10d 1h"]);
});

test("search ignores case, and keeps only what it matches", async () => {
  const drawn = await map();
  const found = (query: string) => {
    const { nodes, links } = infraRows(drawn, query);
    return [listed(nodes), listed(links)];
  };

  expect(found("A")[0]).toEqual(["a", "db"]);
  expect(found("orders")).toEqual([["db"], []]);
  expect(found("SUBNET")[0]).toEqual(["web", "other"]);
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
