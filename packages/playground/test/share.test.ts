import { deflateRawSync } from "node:zlib";
import { expect, test } from "vitest";
import { isShared } from "../src/saved-diagrams.ts";
import { shareHash, sharedDiagram, shareLink } from "../src/share.ts";

const RENDERERS = ["minimal", "blueprint"];
const read = (hash: string) => sharedDiagram(hash, RENDERERS);

test("a share address restores the exact text, name and Renderer, compressed", async () => {
  const source = '\uFEFF%% é ✓ 🚀 & # ?\n\tserver a "A + B = 100%"  \n\n'.repeat(20);
  const diagram = { source, name: "Shop & <b>café</b> = #1 + 🚀 100%", renderer: "minimal" };

  const hash = (await shareHash(diagram))!;

  await expect(read(hash)).resolves.toEqual(diagram);
  expect(hash).toMatch(/^#text=[\w-]+&[\w%&=+.*-]+$/);
  expect(hash.length).toBeLessThan(source.length / 2);
  // Wherever the playground runs, a link to send is to the public one.
  await expect(shareLink(diagram)).resolves.toBe(`https://ioroot.github.io/mariner-docs/playground/${hash}`);
  // No Renderer picked is a choice too: the Source decides.
  await expect(read((await shareHash({ ...diagram, renderer: "" }))!)).resolves.toEqual({ ...diagram, renderer: "" });
  await expect(read("")).resolves.toBeUndefined();
  await expect(read("#text=nonsense")).rejects.toThrow();
});

test("a link without a name and Renderer still opens, and what it can't use of them is left out", async () => {
  // `server a`, as links were before they had names.
  const old = "#text=K04tKkstUkgEAA";
  await expect(read(old)).resolves.toEqual({ source: "server a", name: undefined, renderer: undefined });
  await expect(read(`${old}&name=+&renderer=gone`)).resolves.toMatchObject({ name: undefined, renderer: "" });
  // One line, so that it can't pass for a diagram of its own in "All diagrams".
  await expect(read(`${old}&name=%0AA%0A%0Ab`)).resolves.toMatchObject({ name: "A b" });
  await expect(read(`${old}&name=${"🚀".repeat(500)}`)).resolves.toMatchObject({ name: "🚀".repeat(100) });
  // Cut just after a space, a name still matches its own link.
  const cut = { source: "server a", name: `${"a".repeat(99)} tail`, renderer: "" };
  expect(isShared(cut, (await read((await shareHash(cut))!))!)).toBe(true);
});

test("a text over 2 MB makes no link, and one that expands past it is refused before its end", async () => {
  const full = "é".repeat(1_000_000);
  const diagram = { source: full, name: "Full", renderer: "" };
  await expect(read((await shareHash(diagram))!)).resolves.toEqual(diagram);
  await expect(shareHash({ ...diagram, source: `${full}a` })).resolves.toBeUndefined();
  await expect(shareLink({ ...diagram, source: `${full}a` })).resolves.toBeUndefined();

  // Cut short, so reading to the end would fail as damage instead.
  const bomb = deflateRawSync(Buffer.alloc(50_000_000, "a")).subarray(0, -100).toString("base64url");
  await expect(read(`#text=${bomb}`)).rejects.toThrow("too large");
});
