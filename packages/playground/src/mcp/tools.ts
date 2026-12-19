/** What a connected AI can do. A tool that throws replies with the message, as an error. */
import { McpServer } from "@modelcontextprotocol/server";
import { z } from "zod";
import type { TabBridge } from "./bridge.ts";
import type { DiagramFolder } from "./files.ts";
import { reference } from "./reference.ts";
import { type Change, checkSource, revisionOf, writeSource } from "./source.ts";

const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

const path = z.string().describe("Relative to the diagrams folder, ending .mariner, e.g. prod/web.mariner");
const revision = z.string().describe("The revision that reading, or your last write, gave. The write is refused if the Source has changed since");
const passage = z.string().min(1).describe("Text exactly as it is in the Source, occurring there exactly once");
const replacement = z.string().describe("What to put in its place; empty takes the passage out");

/** The Source and its revision, apart, so that the first is the Source and nothing else. */
const sourceReply = (source: string) => ({ content: [...reply(source).content, ...reply(`Revision: ${revisionOf(source)}`).content] });

export const mcpServer = (folder: DiagramFolder, tabs: TabBridge): McpServer => {
  const server = new McpServer({ name: "mariner", version: "0.0.0" });
  server.registerTool(
    "reference",
    { description: "The syntax of the Source, and the Entity types, Icons and Renderers there are. Read it before writing Source." },
    async () => reply(reference()),
  );
  server.registerTool("list_files", { description: "Lists the .mariner diagram files." }, async () =>
    reply((await folder.list()).join("\n") || "No .mariner files yet."),
  );
  server.registerTool(
    "read_file",
    { description: "Reads the Source (the text) of a diagram file, and its revision.", inputSchema: z.object({ path }) },
    async ({ path }) => sourceReply(await folder.read(path)),
  );
  server.registerTool(
    "create_file",
    {
      description: "Creates a new diagram file. Source that does not parse is refused; an existing file is not written over.",
      inputSchema: z.object({ path, source: z.string().describe("The diagram's text") }),
    },
    async ({ path, source }) => {
      await checkSource(source);
      await folder.create(path, source);
      return reply(`Created ${path}. Revision: ${revisionOf(source)}`);
    },
  );
  const write = async (path: string, revision: string, change: Change) =>
    reply(`Written ${path}. Revision: ${await folder.change(path, (file) => writeSource(file, revision, change))}`);
  server.registerTool(
    "replace_in_file",
    {
      description: "Replaces one passage of a diagram file. A result that does not parse is refused.",
      inputSchema: z.object({ path, passage, replacement, revision }),
    },
    async ({ path, revision, ...change }) => write(path, revision, change),
  );
  server.registerTool(
    "replace_file",
    {
      description: "Replaces all of an existing diagram file. Source that does not parse is refused.",
      inputSchema: z.object({ path, source: z.string().describe("The diagram's whole new text"), revision }),
    },
    async ({ path, revision, source }) => write(path, revision, { source }),
  );

  server.registerTool(
    "read_tab",
    { description: "Reads the Source in the playground tab the person focused last, and its revision. What they are looking at." },
    async () => sourceReply((await tabs.ask("read", {})).source),
  );
  const writeTab = async (revision: string, change: Change) =>
    reply(`Written in the tab. Revision: ${(await tabs.ask("write", { revision, change })).revision}`);
  server.registerTool(
    "replace_in_tab",
    {
      description: "Replaces one passage of the Source in the tab, which the person sees at once. A result that does not parse is refused.",
      inputSchema: z.object({ passage, replacement, revision }),
    },
    async ({ revision, ...change }) => writeTab(revision, change),
  );
  server.registerTool(
    "replace_tab",
    {
      description: "Replaces all of the Source in the tab, which the person sees at once. Source that does not parse is refused.",
      inputSchema: z.object({ source: z.string().describe("The diagram's whole new text"), revision }),
    },
    async ({ revision, source }) => writeTab(revision, { source }),
  );
  server.registerTool(
    "open_in_tab",
    {
      description:
        "Opens a diagram file in the tab, replacing its Source (the person can undo that). Give the revision of the tab, not of the file. A file that does not parse is refused.",
      inputSchema: z.object({ path, revision }),
    },
    async ({ path, revision }) => writeTab(revision, { source: await folder.read(path) }),
  );
  server.registerTool(
    "save_tab",
    {
      description:
        "Saves the Source in the tab to a diagram file. A new file needs no revision; writing over an existing one needs that file's revision. Source that does not parse is refused.",
      inputSchema: z.object({ path, revision: revision.describe("The file's revision, only when writing over one").optional() }),
    },
    async ({ path, revision }) => {
      const { source } = await tabs.ask("read", {});
      if (revision !== undefined) return write(path, revision, { source });
      await checkSource(source);
      await folder.create(path, source);
      return reply(`Created ${path}. Revision: ${revisionOf(source)}`);
    },
  );
  return server;
};
