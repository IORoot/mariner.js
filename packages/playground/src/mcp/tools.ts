/** What a connected AI can do. A tool that throws replies with the message, as an error. */
import { McpServer } from "@modelcontextprotocol/server";
import { parse, ParseError } from "mariner";
import { z } from "zod";
import type { DiagramFolder } from "./files.ts";

const reply = (text: string) => ({ content: [{ type: "text" as const, text }] });

/** Throws, saying where, if the Source does not parse. */
const checkSource = async (source: string): Promise<void> => {
  try {
    await parse(source);
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    const message = error.message.slice(`${error.line}:${error.column}: `.length);
    throw new Error(`Not written. Line ${error.line}, column ${error.column}: ${message}`);
  }
};

const path = z.string().describe("Relative to the diagrams folder, ending .mariner, e.g. prod/web.mariner");

export const mcpServer = (folder: DiagramFolder): McpServer => {
  const server = new McpServer({ name: "mariner", version: "0.0.0" });
  server.registerTool("list_files", { description: "Lists the .mariner diagram files." }, async () =>
    reply((await folder.list()).join("\n") || "No .mariner files yet."),
  );
  server.registerTool(
    "read_file",
    { description: "Reads the Source (the text) of a diagram file.", inputSchema: z.object({ path }) },
    async ({ path }) => reply(await folder.read(path)),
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
      return reply(`Created ${path}`);
    },
  );
  return server;
};
