import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { createServer } from "node:http";
import type { AddressInfo } from "node:net";
import { networkInterfaces, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer as createViteServer } from "vite";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { entityTypeNames, registerIcons, rendererNames } from "mariner-js";
import { afterEach, beforeEach, expect, test } from "vitest";
import WebSocket from "ws";
import { HEADER_SETTINGS, LINK_ATTRIBUTES, NODE_ATTRIBUTES } from "../../core/src/attributes.ts";
import { introSteps } from "../src/intro/steps-plugin.ts";
import { type TabBridge, tabBridge } from "../src/mcp/bridge.ts";
import { mcpControl } from "../src/mcp/control.ts";
import { type McpServing, startMcpServer } from "../src/mcp/server.ts";
import { SETTINGS_PATH, settingsEndpoint } from "../src/mcp/settings-endpoint.ts";
import { revisionOf } from "../src/mcp/source.ts";
import { TAB_PATH, type ToTab } from "../src/mcp/tab-protocol.ts";

let root: string;
const running: McpServing[] = [];
const clients: Client[] = [];
const closing: (() => void)[] = [];

/** Where the person is told to open a tab. */
const PLAYGROUND = "http://localhost:5173/";
const bridge = (timeout = 2000) => tabBridge({ address: () => PLAYGROUND, timeout });

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "mariner-mcp-"));
});
afterEach(async () => {
  for (const client of clients.splice(0)) await client.close();
  for (const server of running.splice(0)) await server.close();
  for (const close of closing.splice(0)) close();
  await rm(root, { recursive: true, force: true });
});

const start = async (env: Record<string, string> = {}, tabs: TabBridge = bridge()) => {
  const defaults = { MARINER_MCP_PORT: "0", MARINER_MCP_HOST: "127.0.0.1", XDG_CONFIG_HOME: join(root, "config") };
  const server = await startMcpServer({ root, tabs, env: { ...defaults, ...env } });
  running.push(server);
  return server;
};

const connect = async (url: string, token: string) => {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(
    new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { authorization: `Bearer ${token}` } } }),
  );
  clients.push(client);
  return client;
};

const status = async (url: string, headers: Record<string, string>) =>
  (await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: "{}" }))
    .status;

test("only the token gets in: generated once into an owner-only file and reused, or set by the environment", async () => {
  const first = await start();
  expect(first.token).toMatch(/^[\w-]{32,}$/);
  // Not in the repo, whose files the dev server serves.
  expect((await stat(join(root, "config/mariner/mcp-token"))).mode & 0o777).toBe(0o600);
  expect((await start()).token).toBe(first.token);
  await connect(first.url, first.token);

  expect(await status(first.url, {})).toBe(401);
  expect(await status(first.url, { authorization: "Bearer wrong" })).toBe(401);
  expect(await status(first.url, { authorization: first.token })).toBe(401);
  expect(await status(first.url, { authorization: `Bearer ${first.token}`, origin: "http://evil.example" })).toBe(403);

  const set = await start({ MARINER_MCP_TOKEN: "chosen" });
  await connect(set.url, "chosen");
  expect(await status(set.url, { authorization: `Bearer ${first.token}` })).toBe(401);
});

/** A client, and what a tool told it: the text, and whether it was refused. */
const files = async (env: Record<string, string> = {}, tabs?: TabBridge) => {
  const server = await start(env, tabs);
  const client = await connect(server.url, server.token);
  return async (name: string, args: Record<string, unknown> = {}) => {
    const reply = await client.callTool({ name, arguments: args });
    const texts = reply.content.map((content) => (content.type === "text" ? content.text : ""));
    return {
      refused: reply.isError === true,
      content: reply.content,
      text: texts[0]!,
      revision: /Revision: (\w+)/.exec(texts.at(-1)!)?.[1] ?? "",
    };
  };
};

test("files are created, listed and read, in diagrams/ unless the environment says otherwise", async () => {
  const call = await files();
  expect((await call("list_files")).text).toBe("No .mariner files yet.");

  expect((await call("create_file", { path: "prod/web.mariner", source: "server web" })).refused).toBe(false);
  expect(await readFile(join(root, "diagrams/prod/web.mariner"), "utf8")).toBe("server web");
  expect((await call("list_files")).text).toBe("prod/web.mariner");
  expect((await call("read_file", { path: "prod/web.mariner" })).text).toBe("server web");

  const again = await call("create_file", { path: "prod/web.mariner", source: "server other" });
  expect(again).toMatchObject({ refused: true, text: expect.stringContaining("already exists") });
  expect(await readFile(join(root, "diagrams/prod/web.mariner"), "utf8")).toBe("server web");

  const elsewhere = await files({ MARINER_MCP_DIR: "mine" });
  await elsewhere("create_file", { path: "a.mariner", source: "server a" });
  expect(await readFile(join(root, "mine/a.mariner"), "utf8")).toBe("server a");
});

test("Source that does not parse is refused with its line and column, and nothing is written", async () => {
  const call = await files();
  const reply = await call("create_file", { path: "new/bad.mariner", source: "server web\n  nonsense x" });
  expect(reply.refused).toBe(true);
  expect(reply.text).toContain('Line 2, column 3: Unknown entity type "nonsense"');
  await expect(stat(join(root, "diagrams"))).rejects.toThrow("ENOENT");
});

test("a passage or all of a file is replaced, by a write based on its current revision", async () => {
  const call = await files();
  const onDisk = () => readFile(join(root, "diagrams/a.mariner"), "utf8");
  const created = await call("create_file", { path: "a.mariner", source: "server web\nserver db" });
  const read = await call("read_file", { path: "a.mariner" });
  expect(read.revision).toBe(created.revision);
  const replace = (passage: string, replacement: string, revision = read.revision) =>
    call("replace_in_file", { path: "a.mariner", passage, replacement, revision });

  expect(await replace("server", "vm")).toMatchObject({ refused: true, text: expect.stringContaining("2 times") });
  expect(await replace("server x", "vm x")).toMatchObject({
    refused: true,
    text: expect.stringContaining("not in the Source"),
  });
  expect(await replace("server db", "nonsense db")).toMatchObject({
    refused: true,
    text: expect.stringContaining("Line 2, column 1"),
  });
  expect(await onDisk()).toBe("server web\nserver db");

  // A replacement is written as given: "$&" means nothing special.
  const written = await replace("server db", 'database db "$&"');
  expect(written.refused).toBe(false);
  expect(await onDisk()).toBe('server web\ndatabase db "$&"');

  expect(await replace("server web", "vm web")).toMatchObject({
    refused: true,
    text: expect.stringContaining("Read it again"),
  });
  const all = (source: string, revision: string) => call("replace_file", { path: "a.mariner", source, revision });
  expect((await all("server new", read.revision)).refused).toBe(true);
  expect((await all("nonsense x", written.revision)).refused).toBe(true);
  expect((await all("server new", written.revision)).refused).toBe(false);
  expect(await onDisk()).toBe("server new");

  // Two writes at once on one revision: only one is taken.
  const { revision } = await call("read_file", { path: "a.mariner" });
  const both = await Promise.all([all("server one", revision), all("server two", revision)]);
  expect(both.map((reply) => reply.refused).sort()).toEqual([false, true]);

  expect((await call("replace_file", { path: "none.mariner", source: "server a", revision })).text).toContain(
    "There is no file",
  );
  expect((await call("replace_file", { path: "../a.mariner", source: "server a", revision })).text).toContain(
    "not allowed",
  );
});

test("the reference gives the syntax, with an example that parses, and what is registered", async () => {
  registerIcons({ "test-icon": "<svg/>" });
  const call = await files();
  const { text } = await call("reference");

  const example = /```mariner\n([\s\S]*?)```/.exec(text)![1]!;
  expect((await call("create_file", { path: "example.mariner", source: example })).refused).toBe(false);
  const levels = /```mariner\n(level [\s\S]*?)```/.exec(text)![1]!;
  expect(levels).toContain('layer "');
  expect((await call("create_file", { path: "levels.mariner", source: levels })).refused).toBe(false);
  for (const name of entityTypeNames()) expect(text).toContain(`\n- ${name}: `);
  const [, standard, shapes] = /\n### Standard\n([\s\S]*?)\n### Shapes\n([\s\S]*?)\n## Icons/.exec(text)!;
  expect(standard).toContain("\n- server: ");
  expect(shapes).toContain("\n- cylinder: ");
  expect(text).not.toContain("### Templates");
  for (const name of rendererNames()) expect(text).toContain(name);
  expect(text).toContain("test-icon");
  // Every attribute and Header setting the parser defines is named, as `name` or `name: value`.
  for (const { name } of [...NODE_ATTRIBUTES, ...LINK_ATTRIBUTES, ...HEADER_SETTINGS]) {
    expect(text, name).toMatch(new RegExp(`\`${name}[\`:]`));
  }
});

test("only .mariner paths inside the folder are accepted", async () => {
  const folder = join(root, "diagrams");
  await mkdir(join(folder, "sub"), { recursive: true });
  await mkdir(join(root, "outside"));
  await writeFile(join(root, "outside/secret.mariner"), "server secret");
  await writeFile(join(folder, "notes.txt"), "not a diagram");
  await writeFile(join(folder, "sub/ok.mariner"), "server ok");
  await symlink(join(root, "outside"), join(folder, "out"));
  await symlink(join(root, "outside/secret.mariner"), join(folder, "link.mariner"));
  await symlink(join(root, "outside/not-yet.mariner"), join(folder, "dangling.mariner"));
  await symlink(join(folder, "sub/ok.mariner"), join(folder, "alias.mariner"));
  await symlink(join(folder, "notes.txt"), join(folder, "text.mariner"));
  const call = await files();

  expect((await call("list_files")).text).toBe("alias.mariner\nsub/ok.mariner");
  expect((await call("read_file", { path: "alias.mariner" })).text).toBe("server ok");

  const outside = [
    join(root, "outside/secret.mariner"),
    "../outside/secret.mariner",
    "sub/../../outside/secret.mariner",
    "out/secret.mariner",
    "link.mariner",
    "notes.txt",
    "text.mariner",
  ];
  for (const path of outside) {
    const read = await call("read_file", { path });
    expect(read.refused, path).toBe(true);
    expect(read.text, path).not.toContain("server secret");
  }
  for (const path of [
    "../escaped.mariner",
    "out/escaped.mariner",
    "out/deeper/escaped.mariner",
    "dangling.mariner",
    "escaped.txt",
  ]) {
    expect((await call("create_file", { path, source: "server a" })).refused, path).toBe(true);
  }
  const notes = revisionOf("not a diagram");
  expect((await call("replace_file", { path: "text.mariner", source: "server a", revision: notes })).text).toContain(
    "not allowed",
  );
  expect(await readFile(join(folder, "notes.txt"), "utf8")).toBe("not a diagram");
  for (const path of [
    "escaped.mariner",
    "outside/escaped.mariner",
    "outside/not-yet.mariner",
    "outside/deeper",
    "diagrams/escaped.txt",
  ]) {
    await expect(stat(join(root, path)), path).rejects.toThrow("ENOENT");
  }
});

test("MCP listens on this machine when no host is set, and on the host that is set", async () => {
  const lan = Object.values(networkInterfaces())
    .flat()
    .find((entry) => entry?.family === "IPv4" && !entry.internal)?.address;
  expect(lan).toBeDefined();

  const localOnly = await startMcpServer({
    root,
    tabs: bridge(),
    env: { MARINER_MCP_PORT: "0", XDG_CONFIG_HOME: join(root, "config") },
  });
  running.push(localOnly);
  expect(localOnly.url).toMatch(/^http:\/\/(localhost|127\.0\.0\.1):\d+\/mcp$/);
  await connect(localOnly.url, localOnly.token);
  const localPort = new URL(localOnly.url).port;
  await expect(
    fetch(`http://${lan}:${localPort}/mcp`, {
      method: "POST",
      headers: { authorization: `Bearer ${localOnly.token}`, "content-type": "application/json" },
      body: "{}",
    }),
  ).rejects.toThrow();

  const opened = await start({ MARINER_MCP_HOST: "0.0.0.0" });
  expect(opened.url).toMatch(/^http:\/\/localhost:\d+\/mcp$/);
  const openedPort = new URL(opened.url).port;
  await connect(`http://${lan}:${openedPort}/mcp`, opened.token);
});

test("a taken port is named, with what to do about it", async () => {
  const port = new URL((await start()).url).port;
  await expect(start({ MARINER_MCP_PORT: port })).rejects.toThrow(`port ${port} is taken: choose a free one`);
});

/** A dev server that takes tabs through `tabs`, and where they connect. */
const devServer = async (tabs: TabBridge, from?: string) => {
  const server = createServer().on("upgrade", (request, socket, head) => {
    if (from) Object.defineProperty(socket, "remoteAddress", { value: from });
    tabs.upgrade(request, socket, head);
  });
  await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
  closing.push(() => {
    tabs.close();
    server.close();
  });
  const { port } = server.address() as AddressInfo;
  return { origin: `http://127.0.0.1:${port}`, url: `ws://127.0.0.1:${port}${TAB_PATH}` };
};

type Answer = { result: unknown } | { error: string };

/** A fake tab: notes what it is asked to do and answers as told, or not at all. */
const tab = async (
  { url, origin }: { url: string; origin: string },
  focused: number,
  answer?: (asked: ToTab) => Answer,
) => {
  const socket = new WebSocket(url, { origin });
  const asked: Omit<ToTab, "id">[] = [];
  socket.on("message", (data) => {
    const message = JSON.parse(String(data)) as ToTab;
    asked.push({ command: message.command, args: message.args });
    if (answer) socket.send(JSON.stringify({ id: message.id, ...answer(message) }));
  });
  await new Promise((resolve, reject) => socket.once("open", resolve).once("error", reject));
  /** Says it was focused, and waits until the server has that. */
  const focus = async (at: number) => {
    socket.send(JSON.stringify({ focused: at }));
    socket.ping();
    await new Promise((resolve) => socket.once("pong", resolve));
  };
  // Valid JSON that is no message is passed over.
  for (const nonsense of ["null", "7", '"focused"']) socket.send(nonsense);
  await focus(focused);
  closing.push(() => socket.terminate());
  return { asked, focus, socket };
};

test("the tab focused most recently is read and written", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  const holds = (source: string) => () => ({ result: { source, revision: "abc123" } });
  const first = await tab(dev, 2, holds("server first"));
  const second = await tab(dev, 1, holds("server second"));

  expect((await call("read_tab")).text).toBe("server first");
  await second.focus(3);
  const read = await call("read_tab");
  expect(read.text).toBe("server second");
  expect(read.revision).toMatch(/^[0-9a-f]{16}$/);

  expect((await call("replace_in_tab", { passage: "second", replacement: "2nd", revision: "r1" })).revision).toBe(
    "abc123",
  );
  await call("replace_tab", { source: "server new", revision: "r2" });
  expect(second.asked.slice(1)).toEqual([
    { command: "write", args: { revision: "r1", rewrite: { passage: "second", replacement: "2nd" } } },
    { command: "write", args: { revision: "r2", rewrite: { source: "server new" } } },
  ]);
  expect(first.asked).toHaveLength(1);

  second.socket.close();
  await new Promise((resolve) => second.socket.once("close", resolve));
  expect((await call("read_tab")).text).toBe("server first");
});

test("a file is opened in the tab, as a write based on the tab's revision", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  await call("create_file", { path: "a.mariner", source: "server filed" });
  const { asked } = await tab(dev, 1, () => ({ result: { revision: "r2" } }));

  expect((await call("open_in_tab", { path: "a.mariner", revision: "r1" })).revision).toBe("r2");
  expect((await call("open_in_tab", { path: "../a.mariner", revision: "r1" })).text).toContain("not allowed");
  expect(asked).toEqual([{ command: "write", args: { revision: "r1", rewrite: { source: "server filed" } } }]);
});

test("the tab is saved to a file: a new one freely, an existing one only by its revision", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  let held = "server one";
  await tab(dev, 1, () => ({ result: { source: held } }));
  const onDisk = () => readFile(join(root, "diagrams/new/a.mariner"), "utf8");
  const save = (revision?: string, path = "new/a.mariner") => call("save_tab", { path, ...(revision && { revision }) });

  const saved = await save();
  expect(saved.refused).toBe(false);
  expect(await onDisk()).toBe("server one");

  held = "server two";
  expect(await save()).toMatchObject({ refused: true, text: expect.stringContaining("revision") });
  expect(await save("0000000000000000")).toMatchObject({
    refused: true,
    text: expect.stringContaining("Read it again"),
  });
  expect(await onDisk()).toBe("server one");
  const over = await save(saved.revision);
  expect(over.refused).toBe(false);
  expect(await onDisk()).toBe("server two");

  held = "nonsense x";
  expect((await save(over.revision)).text).toContain("Line 1, column 1");
  expect((await save(undefined, "broken.mariner")).refused).toBe(true);
  expect(await onDisk()).toBe("server two");

  held = "server out";
  expect((await save(undefined, "../a.mariner")).text).toContain("not allowed");
  expect((await save(over.revision, "../a.mariner")).text).toContain("not allowed");
  await expect(stat(join(root, "a.mariner"))).rejects.toThrow("ENOENT");
  await expect(stat(join(root, "diagrams/broken.mariner"))).rejects.toThrow("ENOENT");
});

test("the tab is asked for its picture, which comes back as an image, and says if it is behind the text", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  let problem: string | undefined;
  await tab(dev, 1, () => ({ result: { png: "iVBORw0KGgo=", ...(problem && { problem }) } }));
  const image = { type: "image", data: "iVBORw0KGgo=", mimeType: "image/png" };

  expect((await call("picture")).content).toEqual([image]);
  problem = "Line 1, column 1: no";
  expect((await call("picture")).content).toEqual([image, { type: "text", text: expect.stringContaining(problem) }]);
});

test("the tab's camera, renderer and layout are set; an unknown renderer or an impossible zoom is refused", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  const camera = { panX: 2, panY: 0, zoom: 2, yaw: 90, pitch: 90 };
  const { asked } = await tab(dev, 1, ({ command }) => ({
    result: command === "camera" ? { camera } : command === "arrange" ? { revision: "abc" } : {},
  }));
  const name = rendererNames()[0]!;

  expect((await call("set_camera", { angle: "top", zoom: 2, yaw: 90, panX: 2 })).text).toContain(
    JSON.stringify(camera),
  );
  expect((await call("set_renderer", { renderer: name })).refused).toBe(false);
  expect((await call("set_renderer", { renderer: "" })).refused).toBe(false);
  expect((await call("relayout")).refused).toBe(false);
  expect((await call("arrange", { method: "tree" })).text).toContain("Revision: abc");
  expect((await call("arrange", { method: "grid", ids: ["a", "b"], spacing: 8 })).refused).toBe(false);
  expect((await call("arrange", { method: "random" })).refused).toBe(true);
  expect((await call("arrange", { method: "grid", spacing: 1 })).refused).toBe(true);

  expect(await call("set_renderer", { renderer: "crayon" })).toMatchObject({
    refused: true,
    text: expect.stringContaining(name),
  });
  expect((await call("set_camera", { zoom: 0 })).refused).toBe(true);
  expect((await call("set_camera", { angle: "side" })).refused).toBe(true);
  expect(asked).toEqual([
    { command: "camera", args: { angle: "top", zoom: 2, yaw: 90, panX: 2 } },
    { command: "renderer", args: { renderer: name } },
    { command: "renderer", args: { renderer: "" } },
    { command: "relayout", args: {} },
    { command: "arrange", args: { method: "tree", ids: [] } },
    { command: "arrange", args: { method: "grid", ids: ["a", "b"], spacing: 8 } },
  ]);
});

test("the tab is asked to select, focus, collapse and open, and says where that leaves it", async () => {
  const tabs = bridge();
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  const camera = { panX: 2, panY: 0, zoom: 3, yaw: 0 };
  const results = { select: {}, focus: { camera }, collapse: { collapsed: ["r"] } };
  const { asked } = await tab(dev, 1, ({ command }) => ({ result: results[command as keyof typeof results] }));

  expect((await call("select", { id: "a>b" })).refused).toBe(false);
  expect((await call("select", { id: "" })).refused).toBe(false);
  expect((await call("focus", { id: "a" })).text).toContain(JSON.stringify(camera));
  expect((await call("collapse", { ids: ["r"], collapsed: true })).text).toContain("Collapsed now: r");
  results.collapse = { collapsed: [] };
  expect((await call("collapse", { ids: ["r"], collapsed: false })).text).toContain("Nothing is Collapsed");
  expect((await call("collapse", { ids: [], collapsed: true })).refused).toBe(true);
  expect(asked).toEqual([
    { command: "select", args: { id: "a>b" } },
    { command: "select", args: { id: "" } },
    { command: "focus", args: { id: "a" } },
    { command: "collapse", args: { ids: ["r"], collapsed: true } },
    { command: "collapse", args: { ids: ["r"], collapsed: false } },
  ]);
});

test("a tab's refusal is passed on; with no tab, or no answer, the reply gives the address to open", async () => {
  const tabs = bridge(100);
  const call = await files({}, tabs);
  const dev = await devServer(tabs);
  const none = await call("read_tab");
  expect(none).toMatchObject({ refused: true, text: expect.stringContaining("No tab is connected") });
  expect(none.text).toContain(PLAYGROUND);

  await tab(dev, 1, () => ({ error: "Not written. Line 1, column 1: no" }));
  expect(await call("replace_tab", { source: "x", revision: "r" })).toMatchObject({
    refused: true,
    text: "Not written. Line 1, column 1: no",
  });

  await tab(dev, 2);
  const silent = await call("replace_tab", { source: "x", revision: "r" });
  expect(silent).toMatchObject({ refused: true, text: expect.stringContaining("did not answer") });
  expect(silent.text).toContain(PLAYGROUND);
});

test("the settings endpoint answers this machine and refuses another, even with the playground's headers", async () => {
  const env = { MARINER_MCP_PORT: "0", MARINER_MCP_HOST: "127.0.0.1", XDG_CONFIG_HOME: join(root, "config") };
  const control = mcpControl({ root, env, tabs: bridge() });
  closing.push(() => void control.close());
  const endpoint = settingsEndpoint(control, []);

  const serve = async (from?: string) => {
    const server = createServer((request, response) => {
      if (from) Object.defineProperty(request.socket, "remoteAddress", { value: from });
      if (request.url === SETTINGS_PATH) void endpoint(request, response);
      else response.writeHead(404).end();
    });
    await new Promise<void>((resolve) => server.listen(0, "127.0.0.1", resolve));
    closing.push(() => server.close());
    const { port } = server.address() as AddressInfo;
    return `http://127.0.0.1:${port}`;
  };
  const post = (origin: string) =>
    fetch(`${origin}${SETTINGS_PATH}`, {
      method: "POST",
      headers: { "content-type": "application/json", origin },
      body: JSON.stringify({ action: "token" }),
    });

  const local = await serve();
  const answered = await post(local);
  expect(answered.status).toBe(200);
  expect(await answered.json()).toMatchObject({ token: expect.stringMatching(/^[\w-]{32,}$/) });

  const remote = await serve("192.168.1.9");
  expect((await post(remote)).status).toBe(403);
});

test("only a page of the dev server's own, on this machine, can connect as a tab", async () => {
  const tabs = bridge();
  const { url, origin } = await devServer(tabs);
  const connecting = (headers: Record<string, string>, to = url) =>
    new Promise<boolean>((resolve) => {
      const socket = new WebSocket(to, { headers });
      closing.push(() => socket.terminate());
      socket.once("open", () => resolve(true)).once("error", () => resolve(false));
    });

  expect(await connecting({ origin })).toBe(true);
  expect(await connecting({})).toBe(false);
  expect(await connecting({ origin: "http://evil.example" })).toBe(false);
  expect(await connecting({ origin: "http://127.0.0.1:1" })).toBe(false);
  // A name another site has pointed at this machine.
  expect(await connecting({ origin: "http://evil.example", host: "evil.example" })).toBe(false);
  // Another machine saying it is the page.
  const remote = await devServer(tabs, "192.168.1.9");
  expect(await connecting({ origin: remote.origin }, remote.url)).toBe(false);
});

test("stopping MCP ends its connection and refuses new ones; starting keeps the token; regenerating replaces it", async () => {
  const env = { MARINER_MCP_PORT: "0", MARINER_MCP_HOST: "127.0.0.1", XDG_CONFIG_HOME: join(root, "config") };
  const control = mcpControl({ root, env, tabs: bridge() });
  closing.push(() => void control.close());

  const on = await control.start();
  const url = on.url as string;
  const token = await control.token();
  await connect(url, token);

  await control.stop();
  await expect(fetch(url, { method: "POST", body: "{}" })).rejects.toThrow();
  expect((await control.start()).state).toBe("on");
  expect(await control.token()).toBe(token);

  const next = await control.regenerate();
  expect(next.state).toBe("on");
  expect(await control.token()).not.toBe(token);
  expect(await status(next.url as string, { authorization: `Bearer ${token}` })).toBe(401);
  await connect(next.url as string, await control.token());
});

test("a token set by the environment cannot be replaced from the playground", async () => {
  const env = {
    MARINER_MCP_PORT: "0",
    MARINER_MCP_HOST: "127.0.0.1",
    MARINER_MCP_TOKEN: "chosen",
    XDG_CONFIG_HOME: join(root, "config"),
  };
  const control = mcpControl({ root, env, tabs: bridge() });
  closing.push(() => void control.close());
  expect((await control.status()).tokenFromEnv).toBe(true);
  await expect(control.regenerate()).rejects.toThrow("MARINER_MCP_TOKEN");
});

test("a port chosen in the playground is used now and by the next dev server", async () => {
  const env = { MARINER_MCP_HOST: "127.0.0.1", XDG_CONFIG_HOME: join(root, "config") };
  const free = () =>
    new Promise<number>((resolve) => {
      const probe = createServer().listen(0, "127.0.0.1", () => {
        const { port } = probe.address() as { port: number };
        probe.close(() => resolve(port));
      });
    });
  const control = mcpControl({ root, env, tabs: bridge() });
  closing.push(() => void control.close());

  const [first, second] = [await free(), await free()];
  await control.setPort(first);
  expect((await control.start()).url).toContain(`:${first}/`);
  expect((await control.setPort(second)).url).toContain(`:${second}/`);
  await control.close();

  const next = mcpControl({ root, env, tabs: bridge() });
  closing.push(() => void next.close());
  expect((await next.start()).port).toBe(second);
});

test("?steps reads the intro diagram and leaves every other file to Vite", async () => {
  const playground = fileURLToPath(new URL("..", import.meta.url));
  const vite = await createViteServer({
    configFile: false,
    root: playground,
    plugins: [introSteps()],
    server: { host: "127.0.0.1", port: 0 },
    logLevel: "silent",
  });
  await vite.listen();
  try {
    const { port } = vite.httpServer!.address() as AddressInfo;
    const read = async (path: string) => {
      const response = await fetch(`http://127.0.0.1:${port}${path}`);
      return { status: response.status, body: await response.text() };
    };

    const intro = await read("/src/intro/diagram.mariner?import&steps");
    expect(intro.status).toBe(200);
    expect(intro.body).toContain("export default");
    expect(intro.body).toContain("My app");
    expect(intro.body).toContain('"steps":');

    const other = await read("/src/templates/microservices.mariner?import&steps");
    expect(other.body).not.toContain('"steps":');
    expect(other.body).not.toContain('export default {"source":');
  } finally {
    await vite.close();
  }
}, 20_000);
