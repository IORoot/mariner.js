/**
 * How `editSource` reads one Layer of a Source with Levels: every other line is stood in for, so that the text
 * can be edited as a diagram of its own and then put back together.
 */
import { type Block, inLayer, type LevelBlock } from "./levels.ts";

/**
 * Stands in for a line the Layer being edited doesn't read. It says which line it was, so that what `edited`
 * returns can be put back together with the whole text. A comment, so it is read as nothing.
 */
export const HIDDEN = "%%mariner-hidden ";
export const hiddenAt = (lines: readonly string[], at: number) =>
  lines.findIndex((line) => line.trim() === `${HIDDEN}${at}`);

export const masked = (lines: readonly string[], blocks: readonly LevelBlock[], level: LevelBlock, layer?: Block) =>
  lines
    .map((line, i) =>
      inLayer(i, blocks[0]!.at, level, layer) ? line : `${HIDDEN}${i}${line.endsWith("\r") ? "\r" : ""}`,
    )
    .join("\n");

/** The lines that follow each stand-in, by the line it stands for; -1 is for those ahead of them all. */
export const gapsOf = (lines: readonly string[]) => {
  let gap: string[] = [];
  const gaps = new Map([[-1, gap]]);
  for (const line of lines) {
    if (!line.startsWith(HIDDEN)) {
      gap.push(line);
      continue;
    }
    gap = [];
    gaps.set(Number(line.slice(HIDDEN.length)), gap);
  }
  return gaps;
};

/** The whole text again: the lines it had that are stood in for, each with what now follows it. */
export const unmasked = (lines: readonly string[], gaps: ReadonlyMap<number, readonly string[]>) => {
  const hidden = lines.flatMap((line, i) => (gaps.has(i) ? [line, ...gaps.get(i)!] : []));
  return [...gaps.get(-1)!, ...hidden].join("\n");
};

/** Moves line `from` to the end of the block that opens on line `to` of the whole text. */
export const moveLine = (out: string[], from: number, lines: readonly string[], to: number) => {
  const [line] = out.splice(from, 1);
  const start = hiddenAt(out, to);
  let at = start;
  for (let i = start + 1; i < out.length && !out[i]!.startsWith(HIDDEN); i++) if (out[i]!.trim()) at = i;
  const indent = at > start ? /^[ \t]*/.exec(out[at]!)![0] : `${/^[ \t]*/.exec(lines[to]!)![0]}  `;
  out.splice(at + 1, 0, `${indent}${line!.trim()}${lines[to]!.endsWith("\r") ? "\r" : ""}`);
};
