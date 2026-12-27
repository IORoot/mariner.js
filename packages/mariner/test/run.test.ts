// @vitest-environment happy-dom
import { get, request } from "node:http";
import type { AddressInfo } from "node:net";
import { expect, test, vi } from "vitest";
import { DOWN_COLOUR, type MarinerMap, STALE_COLOUR, type Renderer, type RendererEvents } from "@mariner/core";
import {
  connectUpdates,
  extendTheme,
  parse,
  pico8,
  registerRenderer,
  render,
  run,
  TOKEN_HEADER,
} from "../src/index.ts";
import { createUpdateServer, diagramTargets } from "../src/update-server.ts";

/** Draws nothing and remembers what it was told; `run` can't tell, and Node has no WebGL. */
const drawn: { theme?: string; editable?: boolean; map?: MarinerMap; move?: (move: RendererEvents["move"]) => void }[] =
  [];
const fake = () => {
  const seen: (typeof drawn)[number] = {};
  drawn.push(seen);
  return {
    mount() {},
    update: (map, _state, theme) => {
      seen.map = map;
      seen.theme = theme.name;
    },
    setEditable: (editable) => {
      seen.editable = editable;
    },
    setSelection() {},
    on(event, listener) {
      if (event === "move") seen.move = listener as never;
      return () => {};
    },
  } as Partial<Renderer> as Renderer;
};
/** The green of the lowest default band. */
const OK = "#2f9e44";
registerRenderer("fake", fake);
registerRenderer("coloured", fake, extendTheme(pico8, { name: "own" }));

test("draws every mariner block, read-only, with embed settings over the header", async () => {
  document.body.innerHTML = `
    <pre class="mariner">%%{ renderer: iso-pixel }%%
server a</pre>
    <pre><code class="language-mariner">server b</code></pre>
    <pre><code class="language-js">let c</code></pre>`;

  const views = await run({ renderer: "fake" });

  expect(views).toHaveLength(2);
  expect(drawn).toMatchObject([
    { theme: "pico8", editable: false },
    { theme: "pico8", editable: false },
  ]);
  expect(document.querySelectorAll("pre")).toHaveLength(1);
  await expect(run({ renderer: "fake" })).resolves.toEqual([]);

  // A renderer's colours come with it.
  document.body.innerHTML = `<pre class="mariner">%%{ renderer: coloured }%%
server a</pre>`;
  drawn.length = 0;
  await run();
  expect(drawn).toMatchObject([{ theme: "own" }]);
});

test("lists a new metric on its Object hidden, shows and hides it without touching the Source, keeps a hidden value, and colours percentages by band", async () => {
  document.body.innerHTML = `<pre class="mariner">server a
server b</pre>`;
  drawn.length = 0;
  const changes: string[] = [];
  const [view] = await run({ renderer: "fake", editable: true, onChange: (source) => changes.push(source) });
  const node = () => drawn[0]!.map!.nodes[0]!;

  view!.update({ a: { cpu: { value: 42, unit: "%" } } });
  expect(node().live).toBeUndefined();
  view!.setMetricShown("a", "cpu", true);
  expect(node().live).toEqual({ cpu: { value: 42, unit: "%", colour: OK } });
  view!.update({ a: { cpu: { value: 57, unit: "%" } } });
  expect(node().live).toEqual({ cpu: { value: 57, unit: "%", colour: OK } });
  view!.setMetricShown("a", "cpu", false);
  expect(node().live).toBeUndefined();
  view!.setMetricShown("a", "cpu", true);
  expect(node().live).toEqual({ cpu: { value: 57, unit: "%", colour: OK } });
  expect(drawn[0]!.map!.nodes[1]).not.toHaveProperty("live");

  // Removing a metric from the list clears its value and its listing, and the next update lists it again, hidden.
  view!.setMetricShown("a", "cpu", true);
  view!.setSelection({ kind: "node", id: "a" });
  const list = () => document.querySelector<HTMLElement>('[data-mariner="metrics"]')!;
  expect(list().textContent).toMatch(/cpu\d+ %/);
  list().querySelector<HTMLButtonElement>('button[aria-label="Remove cpu"]')!.click();
  expect(node().live).toBeUndefined();
  expect(list().querySelectorAll("input")).toHaveLength(0);
  view!.update({ a: { cpu: { value: 9, unit: "%" } } });
  expect(list().querySelector<HTMLInputElement>("input")!.checked).toBe(false);
  expect(node().live).toBeUndefined();

  // A percentage takes its default band's colour, other units never do, and an override changes that one metric only.
  view!.update({ a: { cpu: { value: 95, unit: "%" }, ram: { value: 95, unit: "%" }, temp: { value: 95, unit: "C" } } });
  view!.setMetricShown("a", "cpu", true);
  view!.setMetricShown("a", "ram", true);
  view!.setMetricShown("a", "temp", true);
  expect(node().live).toEqual({
    cpu: { value: 95, unit: "%", colour: DOWN_COLOUR },
    ram: { value: 95, unit: "%", colour: DOWN_COLOUR },
    temp: { value: 95, unit: "C" },
  });
  view!.setThresholds("a", "cpu", [{ from: 0, colour: "#123456" }]);
  expect(node().live).toMatchObject({ cpu: { colour: "#123456" }, ram: { colour: DOWN_COLOUR } });
  expect(changes).toEqual([]);
});

test("the server, given the diagram, names unknown ids, reads no body without the token, limits it, and survives a client that hangs up", async () => {
  const server = createUpdateServer({ token: "s3cret", ...diagramTargets(await parse("server a")) });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const port = (server.address() as AddressInfo).port;
  const post = (token: string, body: string) =>
    new Promise<{ status: number; text: string }>((resolve, reject) => {
      const req = request(
        { host: "127.0.0.1", port, path: "/update", method: "POST", headers: { [TOKEN_HEADER]: token } },
        (res) => {
          let text = "";
          res.setEncoding("utf8").on("data", (chunk: string) => (text += chunk));
          res.on("end", () => resolve({ status: res.statusCode!, text }));
        },
      );
      req.on("error", reject);
      req.end(body);
    });
  try {
    const huge = JSON.stringify({ a: { note: "x".repeat(2_000_000) } });
    expect((await post("guess", huge)).status).toBe(401);
    expect((await post("s3cret", huge)).status).toBe(413);

    const half = request({
      host: "127.0.0.1",
      port,
      path: "/update",
      method: "POST",
      headers: { [TOKEN_HEADER]: "s3cret", "content-length": "100" },
    });
    half.on("error", () => {});
    await new Promise<void>((done) => half.write('{"a":', () => done()));
    await new Promise((done) => setTimeout(done, 20));
    half.destroy();

    const reply = await post("s3cret", JSON.stringify({ a: { up: true, ver: "1.2" }, ghost: { up: true } }));
    expect(JSON.parse(reply.text)).toEqual({ rejected: [{ id: "ghost", reason: "unknown id" }] });
  } finally {
    server.closeAllConnections();
    server.close();
  }
});

test("an HTTP batch applies to the diagram, names unknown ids, and a missing or wrong token is refused the same way", async () => {
  document.body.innerHTML = `<pre class="mariner">server a</pre>`;
  drawn.length = 0;
  const [view] = await run({ renderer: "fake" });
  const server = createUpdateServer({
    token: "s3cret",
    update: (batch) => view!.update(batch),
    remove: (id, metric) => view!.removeMetric(id, metric),
  });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  // happy-dom's fetch enforces CORS, so the test talks to the server with Node's own client.
  const port = (server.address() as AddressInfo).port;
  const send = (method: string, path: string, headers: Record<string, string>, body?: string) =>
    new Promise<{ status: number; text: string }>((resolve, reject) => {
      const req = request(
        { host: "127.0.0.1", port, path, method, headers: { "content-type": "application/json", ...headers } },
        (res) => {
          let text = "";
          res.setEncoding("utf8");
          res.on("data", (chunk: string) => (text += chunk));
          res.on("end", () => resolve({ status: res.statusCode!, text }));
        },
      );
      req.on("error", reject);
      req.end(body);
    });
  const post = (headers: Record<string, string>, body: string) => send("POST", "/update", headers, body);
  const batch = JSON.stringify({
    a: { up: { value: true }, cpu: { value: 42, unit: "%" } },
    ghost: { up: { value: true } },
  });

  try {
    const ok = await post({ [TOKEN_HEADER]: "s3cret" }, batch);
    expect(ok.status).toBe(200);
    expect(JSON.parse(ok.text)).toEqual({ rejected: [{ id: "ghost", reason: "unknown id" }] });
    expect(view!.update(JSON.parse(batch))).toEqual({ rejected: [{ id: "ghost", reason: "unknown id" }] });
    expect(drawn[0]!.map!.nodes[0]!.live).toEqual({ up: { value: true } });

    // A DELETE removes the metric's value over HTTP; deleting it again, or one an Object never had, still succeeds.
    view!.setMetricShown("a", "cpu", true);
    expect(drawn[0]!.map!.nodes[0]!.live).toHaveProperty("cpu");
    const removed = await send("DELETE", "/update/a/cpu", { [TOKEN_HEADER]: "s3cret" });
    expect(removed.status).toBe(200);
    expect(JSON.parse(removed.text)).toEqual({ rejected: [] });
    expect(drawn[0]!.map!.nodes[0]!.live).toEqual({ up: { value: true } });
    expect((await send("DELETE", "/update/a/cpu", { [TOKEN_HEADER]: "s3cret" })).status).toBe(200);
    expect(JSON.parse((await send("DELETE", "/update/ghost/cpu", { [TOKEN_HEADER]: "s3cret" })).text)).toEqual({
      rejected: [{ id: "ghost", reason: "unknown id" }],
    });

    const missing = await post({}, JSON.stringify({ a: { cpu: { value: 0 } } }));
    const wrong = await post({ [TOKEN_HEADER]: "guess" }, JSON.stringify({ a: { cpu: { value: 0 } } }));
    expect(missing.status).toBe(401);
    expect(wrong.status).toBe(401);
    expect(wrong.text).toBe(missing.text);
    expect(drawn[0]!.map!.nodes[0]!.live).toEqual({ up: { value: true } });
    expect((await send("DELETE", "/update/a/cpu", {})).status).toBe(401);

    expect((await post({ [TOKEN_HEADER]: "s3cret" }, '"not a batch"')).status).toBe(400);

    // The metric returns on its next update, hidden until shown again.
    view!.update({ a: { cpu: { value: 7, unit: "%" } } });
    expect(drawn[0]!.map!.nodes[0]!.live).toEqual({ up: { value: true } });
    view!.setMetricShown("a", "cpu", true);
    expect(drawn[0]!.map!.nodes[0]!.live).toHaveProperty("cpu", { value: 7, unit: "%", colour: OK });
  } finally {
    server.close();
  }
});

/** Enough of the browser's EventSource, which happy-dom lacks: it sends the page's Origin and reports each named event. */
class PageEventSource extends EventTarget {
  static readonly CLOSED = 2;
  readyState = 0;
  private readonly req;
  constructor(url: string) {
    super();
    this.req = get(url, { headers: { origin: location.origin } }, (res) => {
      if (res.statusCode !== 200) {
        this.readyState = PageEventSource.CLOSED;
        return void this.dispatchEvent(new Event("error"));
      }
      this.dispatchEvent(new Event("open"));
      let text = "";
      res.setEncoding("utf8").on("data", (chunk: string) => {
        text += chunk;
        const events = text.split("\n\n");
        text = events.pop()!;
        for (const event of events) {
          const [, type, data] = /^event: (.*)\ndata: (.*)$/.exec(event) ?? [];
          if (type) this.dispatchEvent(new MessageEvent(type, { data: data! }));
        }
      });
    });
    this.req.on("error", () => {});
  }
  close() {
    this.req.destroy();
  }
}

test("a connected page applies each update and delete the server accepts, a refused one sends nothing, and only an allowed origin may listen", async () => {
  document.body.innerHTML = `<pre class="mariner">server a</pre>`;
  drawn.length = 0;
  const [view] = await run({ renderer: "fake" });
  vi.stubGlobal("EventSource", PageEventSource);
  const server = createUpdateServer({ token: "s3cret", origins: [location.origin] });
  await new Promise<void>((done) => server.listen(0, "127.0.0.1", done));
  const url = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  const send = (method: string, path: string, token: string, body?: string) =>
    new Promise<number>((resolve, reject) =>
      request(`${url}${path}`, { method, headers: { [TOKEN_HEADER]: token } }, (res) =>
        resolve(res.resume().statusCode!),
      )
        .on("error", reject)
        .end(body),
    );
  let disconnect: (() => void) | undefined;
  try {
    await new Promise<void>((done) => (disconnect = connectUpdates(view!, `${url}/events`, done)));
    const live = () => drawn[0]!.map!.nodes[0]!.live;

    expect(await send("POST", "/update", "guess", JSON.stringify({ a: { up: { value: false } } }))).toBe(401);
    expect(await send("DELETE", "/update/a/up", "guess")).toBe(401);
    expect(await send("POST", "/update", "s3cret", JSON.stringify({ a: { up: { value: true } } }))).toBe(200);
    // Events arrive in order, so had a refused request sent one it would have shown before this.
    await expect.poll(live).toEqual({ up: { value: true } });

    expect(await send("DELETE", "/update/a/up", "s3cret")).toBe(200);
    await expect.poll(live).toBeUndefined();

    const refused = await new Promise<number>((resolve) =>
      get(`${url}/events`, { headers: { origin: "http://elsewhere.example" } }, (res) => resolve(res.statusCode!)),
    );
    expect(refused).toBe(403);
  } finally {
    disconnect?.();
    server.closeAllConnections();
    server.close();
    vi.unstubAllGlobals();
  }
});

test("an Object's up value drives its dot and colour, goes stale after twice the poll interval with no update, and an Object without one never does", async () => {
  document.body.innerHTML = `<pre class="mariner">server a
server b</pre>`;
  drawn.length = 0;
  const [view] = await run({ renderer: "fake" });
  vi.useFakeTimers();
  try {
    const nodes = () => drawn[0]!.map!.nodes;
    const node = () => nodes()[0]!;

    view!.update({ a: { up: { value: false } }, b: { cpu: { value: 1, unit: "%" } } });
    expect(node().colors).toEqual({ body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR });
    // A plain value needs no `{ value }` around it.
    view!.update({ a: { up: true } });
    expect(node().live).toEqual({ up: { value: true } });
    expect(node().colors).toBeUndefined();
    expect(node().stale).toBeUndefined();

    // The default is twice the 30 s poll interval; no further update arrives, so the timer must make it stale.
    vi.advanceTimersByTime(60_000);
    expect(node().stale).toBeUndefined();
    vi.advanceTimersByTime(1_000);
    expect(node()).toMatchObject({ stale: true });
    expect(node().colors).toBeUndefined();
    expect(nodes()[1]!.stale).toBeUndefined();

    view!.update({ a: { up: { value: false } } });
    expect(node().stale).toBeUndefined();
    expect(node().colors).toEqual({ body: DOWN_COLOUR, accent: DOWN_COLOUR, light: DOWN_COLOUR });
  } finally {
    vi.useRealTimers();
  }
});

test("a Link's bandwidth carries its bw-up and bw-down percentages, coloured by the higher one, and is shown when either metric is shown", async () => {
  document.body.innerHTML = `<pre class="mariner"></pre>`;
  document.querySelector("pre")!.textContent = "server a\nserver b\na --> b [id: wan1]";
  drawn.length = 0;
  const [view] = await run({ renderer: "fake" });
  const link = () => drawn[0]!.map!.links[0]!;

  expect(link().bandwidth).toBeUndefined();
  view!.update({ wan1: { "bw-up": { value: 30, unit: "%" }, "bw-down": { value: 80, unit: "%" } } });
  // 80 is in the amber band from 70, and the line takes the colour of the higher value.
  expect(link().bandwidth).toEqual({ up: 30, down: 80, colour: "#f59f00" });
  // Either toggle puts both percentages in the label, and any other metric has its own.
  view!.update({ wan1: { errors: 3 } });
  expect(link().live).toBeUndefined();
  view!.setMetricShown("wan1", "bw-down", true);
  expect(Object.keys(link().live!)).toEqual(["bw-up", "bw-down"]);
  view!.setMetricShown("wan1", "errors", true);
  expect(link().live).toMatchObject({ errors: { value: 3 } });
  view!.setMetricShown("wan1", "bw-down", false);
  expect(Object.keys(link().live!)).toEqual(["errors"]);

  // The selected Link has the same list an Object has, with a box to move each colour band.
  view!.setSelection({ kind: "link", id: "wan1" });
  const list = () => document.querySelector<HTMLElement>('[data-mariner="metrics"]')!;
  const red = () => list().querySelector<HTMLInputElement>('input[aria-label="bw-down band 2 from"]')!;
  expect(list().textContent).toMatch(/bw-down\d+ %.*checked .* · updated .*/);
  red().value = "75";
  red().dispatchEvent(new Event("change"));
  expect(link().bandwidth).toMatchObject({ colour: DOWN_COLOUR });
  list().querySelector<HTMLButtonElement>('button[aria-label="Reset bw-down thresholds"]')!.click();
  expect(link().bandwidth).toMatchObject({ colour: "#f59f00" });
  list().querySelector<HTMLButtonElement>('button[aria-label="Remove errors"]')!.click();
  expect(link().live).toBeUndefined();
});

test("every value goes stale after the Header's stale-after, which the host's staleAfter overrides", async () => {
  document.body.innerHTML = `<pre class="mariner"></pre>`;
  document.querySelector("pre")!.textContent = "%%{ stale-after: 10 }%%\nserver a\nserver b\na --> b [id: wan1]";
  drawn.length = 0;
  const [view] = await run({ renderer: "fake" });
  const host = document.body.appendChild(document.createElement("div"));
  const overridden = await render("%%{ stale-after: 10 }%%\nserver a", host, { renderer: "fake", staleAfter: 100_000 });
  vi.useFakeTimers();
  try {
    for (const one of [view!, overridden!]) {
      one.update({ a: { cpu: { value: 95, unit: "%" } } });
      one.setMetricShown("a", "cpu", true);
    }
    view!.update({ wan1: { "bw-up": { value: 80, unit: "%" } } });
    vi.advanceTimersByTime(11_000);
    expect(drawn[0]!.map!.nodes[0]!.live).toEqual({ cpu: { value: 95, unit: "%", stale: true, colour: STALE_COLOUR } });
    expect(drawn[0]!.map!.links[0]!.bandwidth).toEqual({ stale: true, colour: STALE_COLOUR });
    expect(drawn[1]!.map!.nodes[0]!.live!.cpu).not.toHaveProperty("stale");
  } finally {
    vi.useRealTimers();
  }
});

test("the properties panel reports a down Object's own colour, not the red it is drawn in", async () => {
  document.body.innerHTML = `<pre class="mariner">server a [color: #00ff00]</pre>`;
  drawn.length = 0;
  const [view] = await run({ renderer: "fake", editable: true });
  view!.update({ a: { up: false } });
  view!.setSelection({ kind: "node", id: "a" });
  const panel = document.querySelector('[data-mariner="properties"]')!.innerHTML;
  expect(panel).toContain("#00ff00");
  expect(panel).not.toContain(DOWN_COLOUR);
});

test("changes an object's type in the properties panel, from a menu grouped by section, without moving it", async () => {
  document.body.innerHTML = `<pre class="mariner">server a [at: 10,12]
vpc b</pre>`;
  drawn.length = 0;
  const changes: string[] = [];
  const [view] = await run({ renderer: "fake", editable: true, onChange: (source) => changes.push(source) });
  const before = drawn[0]!.map!.nodes[0]!;
  const menu = () => document.querySelector<HTMLSelectElement>('select[data-mariner="entity-type"]')!;
  const groups = () =>
    Object.fromEntries(
      [...menu().querySelectorAll("optgroup")].map((group) => [
        group.label,
        [...group.querySelectorAll("option")].map((option) => option.value),
      ]),
    );
  view!.setSelection({ kind: "node", id: "b" });
  expect(menu().value).toBe("vpc");
  expect(groups().Standard).toContain("subnet");
  expect(groups().Standard).not.toContain("laptop");
  // Every shape is an object, so a platform has no such group.
  expect(groups()).not.toHaveProperty("Shapes");
  view!.setSelection({ kind: "node", id: "a" });
  expect(groups().Standard).toContain("laptop");
  expect(groups().Standard).not.toContain("vpc");
  expect(groups().Shapes).toContain("cylinder");
  expect(groups()).not.toHaveProperty("Templates");
  const type = menu();
  type.value = "laptop";
  type.dispatchEvent(new Event("change"));
  await expect.poll(() => changes).toHaveLength(1);
  expect(changes[0]).toBe("laptop a [at: 10,12]\nvpc b");
  expect(drawn[0]!.map!.nodes[0]).toMatchObject({ type: "laptop", position: before.position });
});

test("applies edits in an editable diagram to its own text", async () => {
  document.body.innerHTML = `<pre class="mariner">server a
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

test("after a Delete, a Link that takes over a deleted one's id isn't selected", async () => {
  document.body.innerHTML = `<pre class="mariner"></pre>`;
  // As text: read as HTML, the arrows would be mangled.
  document.querySelector("pre")!.textContent = `server a
server b
a --> b : "one"
a --> b : "two"
a --> b : "three"`;
  drawn.length = 0;
  const changes: string[] = [];
  const [view] = await run({ renderer: "fake", editable: true, onChange: (source) => changes.push(source) });
  const element = document.querySelector('[data-mariner="properties"]')!.parentElement!;
  const press = () => element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
  const links = () => drawn[0]!.map!.links.map((link) => link.label);

  view!.select("a>b");
  press();
  await expect.poll(links).toEqual(["two", "three"]);
  expect(view!.selected()).toEqual([]);

  // Among several, the Nodes that stay are left selected.
  view!.pick([{ kind: "link", id: "a>b" }]);
  press();
  await expect.poll(links).toEqual(["three"]);
  expect(view!.selected()).toEqual([]);
});

test("an edit made during a layout goes to the Link it was made on, or is left out and reported", async () => {
  document.body.innerHTML = `<pre class="mariner"></pre>`;
  document.querySelector("pre")!.textContent = `server a
server b
a --> b : "red"
a --> b : "green"
a --> b : "blue"`;
  drawn.length = 0;
  const reported = vi.spyOn(console, "error").mockImplementation(() => {});
  const [view] = await run({ renderer: "fake", editable: true });
  const element = document.querySelector('[data-mariner="properties"]')!.parentElement!;
  const remove = (id: string) => {
    view!.select(id);
    element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete" }));
  };
  const links = () => drawn[0]!.map!.links.map((link) => link.label);

  remove("a>b");
  remove("a>b#2");
  await expect.poll(links).toEqual(["blue"]);
  expect(reported).not.toHaveBeenCalled();

  // Its Object is gone by the time this one's turn comes.
  remove("a");
  drawn[0]!.move!({ id: "a", dx: 1, dy: 0 });
  await expect.poll(() => reported.mock.calls).toHaveLength(1);
  expect(drawn[0]!.map!.nodes.map(({ id }) => id)).toEqual(["b"]);
  reported.mockRestore();
});

test("edits made on any Level and Layer are written there, from the properties panel, the keyboard and a drag", async () => {
  document.body.innerHTML = `<pre class="mariner"></pre>`;
  document.querySelector("pre")!.textContent = [
    'level "One" {',
    "  server a",
    "  server b",
    '  layer "Net" {',
    "  }",
    '  layer "Sec" {',
    "    a --> b",
    "  }",
    "}",
    'level "Two" {',
    "  server c",
    "}",
  ].join("\n");
  drawn.length = 0;
  const changes: string[] = [];
  const [view] = await run({ renderer: "fake", editable: true, onChange: (source) => changes.push(source) });
  const element = document.querySelector<HTMLElement>("div.mariner")!;
  const label = () => element.querySelector<HTMLTextAreaElement>('[name="label"]')!;
  const type = (value: string) => {
    label().value = value;
    label().dispatchEvent(new Event("change"));
  };

  // A Link that only the second Layer has.
  await view!.show(0, 1);
  view!.setSelection({ kind: "link", id: "a>b" });
  type("up");
  await expect.poll(() => changes).toHaveLength(1);
  expect(changes[0]).toContain('layer "Sec" {\n    a --> b : "up"\n  }');
  expect(label().value).toBe("up");

  // A drag, and a rename made while it is laid out and after switching away: each keeps to its own Layer.
  drawn[0]!.move!({ id: "a", dx: -4, dy: 0 });
  view!.setSelection({ kind: "node", id: "a" });
  const id = element.querySelector<HTMLInputElement>('input[name="id"]')!;
  id.value = "z";
  id.dispatchEvent(new Event("change"));
  await view!.show(1);
  await expect.poll(() => changes).toHaveLength(3);
  expect(changes[2]).toContain('z --> b : "up"');
  expect(changes[2]).not.toContain("server a");

  view!.setSelection({ kind: "node", id: "c" });
  element.dispatchEvent(new KeyboardEvent("keydown", { key: "Delete", bubbles: true }));
  await expect.poll(() => changes).toHaveLength(4);
  expect(changes[3]).toContain('level "Two" {\n}');
  expect(changes[3]).toContain('z --> b : "up"');
});
