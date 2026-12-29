/**
 * The files diagrams come from and go to: a `.mariner` file is one diagram, and a Markdown file has
 * one in each `mariner` block, which is also how a backup of all of them is written. Pasted Mermaid is
 * read here too: `mermaid.ts` has the language.
 */
import { diagramFromMermaid } from "./mermaid.ts";
import { lines, type NewDiagram, newDiagram, type SavedDiagram } from "./saved-diagrams.ts";

/** A file name for a diagram's name, without the characters file systems refuse. */
export const fileName = (name: string, extension: string) =>
  `${name.replace(/[\\/:*?"<>|\p{Cc}]/gu, "-").replace(/^[.\s]+|\s+$/g, "") || "diagram"}.${extension}`;

/** A line that opens or closes a code block: its indent, the fence and what follows. */
const FENCE = /^([ \t]*)(`{3,}(?=[^`]*$)|~{3,})[ \t]*(.*?)[ \t]*$/;

/** What opens a block of ours: `inframap` is what the project was called. */
const OURS = /^(mariner|inframap)(\s|$)/;

/** Each block of a Markdown text in the `wanted` language, named by the last heading above it, or else `untitled`. */
const blocksIn = (markdown: string, untitled?: string, wanted = OURS) => {
  const found: NewDiagram[] = [];
  let name = untitled;
  /** The code block the line is in; `source` is kept only for a wanted one. */
  let block: { indent: number; fence: string; source: string[] | undefined } | undefined;
  const end = () => {
    if (block?.source) found.push(newDiagram(name, block.source.join("\n")));
    block = undefined;
  };
  for (const line of markdown.split("\n")) {
    const [, indent = "", fence, info = ""] = FENCE.exec(line) ?? [];
    if (!block) {
      if (fence) {
        block = { indent: indent.length, fence, source: wanted.test(info) ? [] : undefined };
      } else name = /^ {0,3}#{1,6}[ \t]+(.*\S)/.exec(line)?.[1] ?? name;
    } else if (fence?.startsWith(block.fence) && !info) end();
    // A block indented in a list loses that indent.
    else block.source?.push(line.slice(Math.min(block.indent, line.length - line.trimStart().length)));
  }
  // One never closed runs to the end.
  end();
  return found;
};

/** One Markdown file of these diagrams, which `diagramsInFile` reads back. */
export const markdownOf = (diagrams: readonly Pick<SavedDiagram, "name" | "source">[]) =>
  diagrams
    .map(({ name, source }) => {
      // Longer than any fence in the Source, so that nothing in it ends the block.
      const runs = source.match(/^[ \t]*`{3,}/gm) ?? [];
      const fence = "`".repeat(Math.max(3, ...runs.map((run) => run.trim().length + 1)));
      return `# ${name}\n\n${fence}mariner\n${source}\n${fence}\n`;
    })
    .join("\n");

/** The diagrams an imported file holds. Throws, saying why, if it holds none. */
export const diagramsInFile = (file: string, text: string): NewDiagram[] => {
  const [, base = "", extension] = /^(.*)\.([^.]*)$/.exec(file) ?? [];
  const name = base.trim() || undefined;
  const source = lines(text.replace(/^\uFEFF/, ""));
  if (extension?.toLowerCase() === "mariner") return [newDiagram(name, source)];
  if (/^(md|markdown)$/i.test(extension ?? "")) {
    const found = blocksIn(source, name);
    if (found.length) return found;
    throw new Error(`${file} has no mariner block`);
  }
  throw new Error(`${file} isn't a .mariner or Markdown file`);
};

/** The diagrams in pasted Mermaid: one, or one to each `mermaid` block of Markdown. Throws, saying why, if one can't be read. */
export const diagramsInMermaid = (pasted: string): NewDiagram[] => {
  const text = lines(pasted);
  const blocks = blocksIn(text, undefined, /^mermaid(\s|$)/);
  return blocks.length
    ? blocks.map(({ name, source }) => diagramFromMermaid(source, name))
    : [diagramFromMermaid(text)];
};
