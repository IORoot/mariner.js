import { mkdir, mkdtemp, readFile, rm, stat, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { Client, StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { entityTypeNames, registerIcons, rendererNames } from "mariner";
import { afterEach, beforeEach, expect, test } from "vitest";
import { type McpServing, startMcpServer } from "../src/mcp/server.ts";

let root: string;
const running: McpServing[] = [];
const clients: Client[] = [];

beforeEach(async () => {
  root = await mkdtemp(join(tmpdir(), "mariner-mcp-"));
});
afterEach(async () => {
  for (const client of clients.splice(0)) await client.close();
  for (const server of running.splice(0)) await server.close();
  await rm(root, { recursive: true, force: true });
});

const start = async (env: Record<string, string> = {}) => {
  const server = await startMcpServer({ root, env: { MARINER_MCP_PORT: "0", MARINER_MCP_HOST: "127.0.0.1", ...env } });
  running.push(server);
  return server;
};

const connect = async (url: string, token: string) => {
  const client = new Client({ name: "test", version: "1" });
  await client.connect(new StreamableHTTPClientTransport(new URL(url), { requestInit: { headers: { authorization: `Bearer ${token}` } } }));
  clients.push(client);
  return client;
};

const status = async (url: string, headers: Record<string, string>) =>
  (await fetch(url, { method: "POST", headers: { "content-type": "application/json", ...headers }, body: "{}" })).status;

test("only the token gets in: generated once into an owner-only file and reused, or set by the environment", async () => {
  const first = await start();
  expect(first.token).toMatch(/^[\w-]{32,}$/);
  expect((await stat(join(root, ".mariner-mcp-token"))).mode & 0o777).toBe(0o600);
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
const files = async (env: Record<string, string> = {}) => {
  const server = await start(env);
  const client = await connect(server.url, server.token);
  return async (name: string, args: Record<string, string> = {}) => {
    const reply = await client.callTool({ name, arguments: args });
    const texts = reply.content.map((content) => (content.type === "text" ? content.text : ""));
    return { refused: reply.isError === true, text: texts[0]!, revision: /Revision: (\w+)/.exec(texts.at(-1)!)?.[1] ?? "" };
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
  expect(await replace("server x", "vm x")).toMatchObject({ refused: true, text: expect.stringContaining("not in the Source") });
  expect(await replace("server db", "nonsense db")).toMatchObject({ refused: true, text: expect.stringContaining("Line 2, column 1") });
  expect(await onDisk()).toBe("server web\nserver db");

  // A replacement is written as given: "$&" means nothing special.
  const written = await replace("server db", 'database db "$&"');
  expect(written.refused).toBe(false);
  expect(await onDisk()).toBe('server web\ndatabase db "$&"');

  expect(await replace("server web", "vm web")).toMatchObject({ refused: true, text: expect.stringContaining("Read it again") });
  const all = (source: string, revision: string) => call("replace_file", { path: "a.mariner", source, revision });
  expect((await all("server new", read.revision)).refused).toBe(true);
  expect((await all("nonsense x", written.revision)).refused).toBe(true);
  expect((await all("server new", written.revision)).refused).toBe(false);
  expect(await onDisk()).toBe("server new");

  // Two writes at once on one revision: only one is taken.
  const { revision } = await call("read_file", { path: "a.mariner" });
  const both = await Promise.all([all("server one", revision), all("server two", revision)]);
  expect(both.map((reply) => reply.refused).sort()).toEqual([false, true]);

  expect((await call("replace_file", { path: "none.mariner", source: "server a", revision })).text).toContain("There is no file");
  expect((await call("replace_file", { path: "../a.mariner", source: "server a", revision })).text).toContain("not allowed");
});

test("the reference gives the syntax, with an example that parses, and what is registered", async () => {
  registerIcons({ "test-icon": "<svg/>" });
  const call = await files();
  const { text } = await call("reference");

  const example = /```mariner\n([\s\S]*?)```/.exec(text)![1]!;
  expect((await call("create_file", { path: "example.mariner", source: example })).refused).toBe(false);
  for (const name of entityTypeNames()) expect(text).toContain(`\n- ${name}: `);
  for (const name of rendererNames()) expect(text).toContain(name);
  expect(text).toContain("test-icon");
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
  const call = await files();

  expect((await call("list_files")).text).toBe("alias.mariner\nsub/ok.mariner");
  expect((await call("read_file", { path: "alias.mariner" })).text).toBe("server ok");

  const outside = [join(root, "outside/secret.mariner"), "../outside/secret.mariner", "sub/../../outside/secret.mariner", "out/secret.mariner", "link.mariner", "notes.txt"];
  for (const path of outside) {
    const read = await call("read_file", { path });
    expect(read.refused, path).toBe(true);
    expect(read.text, path).not.toContain("server secret");
  }
  for (const path of ["../escaped.mariner", "out/escaped.mariner", "out/deeper/escaped.mariner", "dangling.mariner", "escaped.txt"]) {
    expect((await call("create_file", { path, source: "server a" })).refused, path).toBe(true);
  }
  for (const path of ["escaped.mariner", "outside/escaped.mariner", "outside/not-yet.mariner", "outside/deeper", "diagrams/escaped.txt"]) {
    await expect(stat(join(root, path)), path).rejects.toThrow("ENOENT");
  }
});

test("a taken port is named, with what to do about it", async () => {
  const port = new URL((await start()).url).port;
  await expect(start({ MARINER_MCP_PORT: port })).rejects.toThrow(`port ${port} is taken: set MARINER_MCP_PORT`);
});
