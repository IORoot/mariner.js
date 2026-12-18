// @vitest-environment happy-dom
import { expect, test } from "vitest";
import type { Renderer, RendererEvents } from "@infrastructuremap/core";
import { extendTheme, pico8, registerRenderer, run } from "../src/index.ts";

/** Draws nothing and remembers what it was told; `run` can't tell, and Node has no WebGL. */
const drawn: { theme?: string; editable?: boolean; move?: (move: RendererEvents["move"]) => void }[] = [];
const fake = () => {
  const seen: (typeof drawn)[number] = {};
  drawn.push(seen);
  return {
    mount() {},
    update: (_map, _state, theme) => void (seen.theme = theme.name),
    setEditable: (editable) => void (seen.editable = editable),
    setSelection() {},
    on(event, listener) {
      if (event === "move") seen.move = listener as never;
      return () => {};
    },
  } as Partial<Renderer> as Renderer;
};
registerRenderer("fake", fake);
registerRenderer("themed", fake, [extendTheme(pico8, { name: "own" })]);

test("draws every inframap block, read-only, with embed settings over the header", async () => {
  document.body.innerHTML = `
    <pre class="inframap">%%{ renderer: iso-pixel, theme: gameboy }%%
server a</pre>
    <pre><code class="language-inframap">server b</code></pre>
    <pre><code class="language-js">let c</code></pre>`;

  const views = await run({ renderer: "fake", theme: "pico8" });

  expect(views).toHaveLength(2);
  expect(drawn).toMatchObject([
    { theme: "pico8", editable: false },
    { theme: "pico8", editable: false },
  ]);
  expect(document.querySelectorAll("pre")).toHaveLength(1);
  await expect(run({ renderer: "fake" })).resolves.toEqual([]);

  // A renderer offers only its own themes: another's gives way to its default.
  document.body.innerHTML = `<pre class="inframap">%%{ theme: gameboy }%%
server a</pre>`;
  drawn.length = 0;
  await run({ renderer: "themed" });
  expect(drawn).toMatchObject([{ theme: "own" }]);
});

test("applies edits in an editable diagram to its own text", async () => {
  document.body.innerHTML = `<pre class="inframap">server a
server b</pre>`;
  drawn.length = 0;
  const changes: string[] = [];
  const views = await run({ renderer: "fake", editable: true, onChange: (source) => changes.push(source) });

  // The second edit arrives before the first is laid out, and builds on it.
  drawn[0]!.move!({ id: "a", dx: 1, dy: 0 });
  drawn[0]!.move!({ id: "b", dx: 0, dy: 1 });

  await expect.poll(() => changes).toHaveLength(2);
  expect(changes[1]).toMatch(/^server a \[at: -?\d+,-?\d+\]\nserver b \[at: -?\d+,-?\d+\]$/);

  // An edit that can't be made is explained where it was asked for.
  views[0]!.setSelection({ kind: "node", id: "a" });
  const id = document.querySelector<HTMLInputElement>('input[name="id"]')!;
  id.value = "b";
  id.dispatchEvent(new Event("change"));
  expect(document.querySelector('aside [role="alert"]')!.textContent).toContain("b");
  expect(changes).toHaveLength(2);
});
