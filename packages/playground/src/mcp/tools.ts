/** What a connected AI can do. A tool that throws replies with the message, as an error. */
import { McpServer } from "@modelcontextprotocol/server";
import { ARRANGE_METHODS, ARRANGE_SPACING, rendererNames } from "mariner-js";
import { z } from "zod";
import type { TabBridge } from "./bridge.ts";
import type { DiagramFolder } from "./files.ts";
import { reference } from "./reference.ts";
import { checkSource, type Rewrite, revisionOf, writeSource } from "./source.ts";
import type { CameraChange } from "./tab-protocol.ts";

const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

const path = z.string().describe("Relative to the diagrams folder, ending .mariner, e.g. prod/web.mariner");
const revision = z
  .string()
  .describe(
    "The revision that reading, or your last write, gave. The write is refused if the Source has changed since",
  );
const passage = z.string().min(1).describe("Text exactly as it is in the Source, occurring there exactly once");
const replacement = z.string().describe("What to put in its place; empty takes the passage out");

/** The Source and its revision, apart, so that the first is the Source and nothing else. */
const sourceReply = (source: string) => ({
  content: [...reply(source).content, ...reply(`Revision: ${revisionOf(source)}`).content],
});

export const mcpServer = (folder: DiagramFolder, tabs: TabBridge): McpServer => {
  const server = new McpServer({ name: "mariner", version: "0.0.0" });
  server.registerTool(
    "reference",
    {
      description:
        "The syntax of the Source, and the Entity types, Icons and Renderers there are. Read it before writing Source.",
    },
    async () => reply(reference()),
  );
  server.registerTool("list_files", { description: "Lists the .mariner diagram files." }, async () =>
    reply((await folder.list()).join("\n") || "No .mariner files yet."),
  );
  server.registerTool(
    "read_file",
    {
      description: "Reads the Source (the text) of a diagram file, and its revision.",
      inputSchema: z.object({ path }),
    },
    async ({ path }) => sourceReply(await folder.read(path)),
  );
  const create = async (path: string, source: string) => {
    await checkSource(source);
    await folder.create(path, source);
    return reply(`Created ${path}. Revision: ${revisionOf(source)}`);
  };
  server.registerTool(
    "create_file",
    {
      description:
        "Creates a new diagram file. Source that does not parse is refused; an existing file is not written over.",
      inputSchema: z.object({ path, source: z.string().describe("The diagram's text") }),
    },
    async ({ path, source }) => create(path, source),
  );
  const write = async (path: string, revision: string, rewrite: Rewrite) =>
    reply(`Written ${path}. Revision: ${await folder.change(path, (file) => writeSource(file, revision, rewrite))}`);
  server.registerTool(
    "replace_in_file",
    {
      description: "Replaces one passage of a diagram file. A result that does not parse is refused.",
      inputSchema: z.object({ path, passage, replacement, revision }),
    },
    async ({ path, revision, ...rewrite }) => write(path, revision, rewrite),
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
    {
      description:
        "Reads the Source in the playground tab the person focused last, and its revision. What they are looking at.",
    },
    async () => sourceReply((await tabs.ask("read", {})).source),
  );
  const writeTab = async (revision: string, rewrite: Rewrite) =>
    reply(`Written in the tab. Revision: ${(await tabs.ask("write", { revision, rewrite })).revision}`);
  server.registerTool(
    "replace_in_tab",
    {
      description:
        "Replaces one passage of the Source in the tab, which the person sees at once. A result that does not parse is refused.",
      inputSchema: z.object({ passage, replacement, revision }),
    },
    async ({ revision, ...rewrite }) => writeTab(revision, rewrite),
  );
  server.registerTool(
    "replace_tab",
    {
      description:
        "Replaces all of the Source in the tab, which the person sees at once. Source that does not parse is refused.",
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
      inputSchema: z.object({
        path,
        revision: revision.describe("The file's revision, only when writing over one").optional(),
      }),
    },
    async ({ path, revision }) => {
      const { source } = await tabs.ask("read", {});
      return revision === undefined ? create(path, source) : write(path, revision, { source });
    },
  );
  server.registerTool(
    "picture",
    {
      description:
        "A picture of the diagram in the tab, Labels included, as the person sees it. Look at it to check your work.",
    },
    async () => {
      const { png, problem } = await tabs.ask("picture", {});
      const image = { type: "image" as const, data: png, mimeType: "image/png" };
      const behind =
        problem === undefined
          ? []
          : reply(`This is not the Source as it is now, which can't be drawn: ${problem}`).content;
      return { content: [image, ...behind] };
    },
  );
  server.registerTool(
    "set_camera",
    {
      description:
        "Sets how the diagram in the tab is looked at. What is not given stays as it is; with nothing given, only says where the Camera is. The Source is not changed.",
      inputSchema: z.object({
        angle: z.enum(["iso", "top"]).describe("The isometric or the top one").optional(),
        panX: z.number().describe("Units right (Map x) of the diagram's centre that the view is centred on").optional(),
        panY: z.number().describe("The same, along Map y").optional(),
        zoom: z.number().min(0.1).max(64).describe("1 is the normal size").optional(),
        yaw: z
          .number()
          .describe("Degrees of turn. The isometric angle is 0; the top one is square-on at -45")
          .optional(),
      }),
    },
    // What was not given is left out, not undefined, which the schema's type can't say.
    async (given) => reply(`Camera: ${JSON.stringify((await tabs.ask("camera", given as CameraChange)).camera)}`),
  );
  server.registerTool(
    "set_renderer",
    {
      description:
        "Switches the Renderer, the look the tab draws with, as its Renderer picker does. The Source is not changed.",
      inputSchema: z.object({
        renderer: z.enum(["", ...rendererNames()]).describe("Empty for the one the Source asks for"),
      }),
    },
    async ({ renderer }) => {
      await tabs.ask("renderer", { renderer });
      return reply(renderer ? `Drawn with ${renderer}.` : "Drawn with the Renderer the Source asks for.");
    },
  );
  server.registerTool(
    "relayout",
    {
      description:
        "Re-layout: places every Node in the tab afresh, forgetting where each was. The Source is not changed.",
    },
    async () => {
      await tabs.ask("relayout", {});
      return reply("Laid out afresh.");
    },
  );
  server.registerTool(
    "arrange",
    {
      description:
        "Auto arrange: gives the Nodes in the tab new places by a method, replacing those set by hand, and writes them into the Source (the person can undo that). Nesting and Links stay. Use it where relayout does nothing.",
      inputSchema: z.object({
        method: z
          .enum(ARRANGE_METHODS)
          .describe(
            "horizontal and vertical follow the Links along Map x and y; tree puts parents above children; grid ignores Links; keep leaves the layout as it is and only changes the gaps to `spacing`",
          ),
        ids: z
          .array(z.string())
          .describe(
            "One Platform's id to arrange what is on it, or several Nodes' to arrange only those. Leave out for the whole Level on screen",
          )
          .optional(),
        spacing: z
          .int()
          .min(ARRANGE_SPACING.least)
          .max(ARRANGE_SPACING.most)
          .describe(`The least gap between them, in Units; ${ARRANGE_SPACING.usual} if left out`)
          .optional(),
      }),
    },
    async ({ method, ids = [], spacing }) =>
      reply(
        `Arranged. Revision: ${(await tabs.ask("arrange", { method, ids, ...(spacing !== undefined && { spacing }) })).revision}`,
      ),
  );
  server.registerTool(
    "select",
    {
      description: "Selects a Node or Link in the tab, to point it out to the person. The Source is not changed.",
      inputSchema: z.object({
        id: z
          .string()
          .describe(
            "A Node's id, or a Link's: its `id` attribute, else from>to (a>b#2 for the second). Empty to select nothing",
          ),
      }),
    },
    async ({ id }) => {
      await tabs.ask("select", { id });
      return reply(id ? `Selected ${id}.` : "Nothing is selected.");
    },
  );
  server.registerTool(
    "focus",
    {
      description: "Puts a Node in the middle of the tab's view, zoomed to be readable. The Source is not changed.",
      inputSchema: z.object({ id: z.string().describe("A Node's id") }),
    },
    async ({ id }) => reply(`Camera: ${JSON.stringify((await tabs.ask("focus", { id })).camera)}`),
  );
  server.registerTool(
    "collapse",
    {
      description:
        "Collapses Platforms in the tab, each to a single block, or opens them again. Others stay as they are. The Source is not changed.",
      inputSchema: z.object({
        ids: z.array(z.string()).min(1).describe("Platforms' ids"),
        collapsed: z.boolean().describe("true to collapse, false to open"),
      }),
    },
    async (args) => {
      const { collapsed } = await tabs.ask("collapse", args);
      return reply(collapsed.length ? `Collapsed now: ${collapsed.join(", ")}` : "Nothing is Collapsed.");
    },
  );
  return server;
};
