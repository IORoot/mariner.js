/**
 * The rules for reading and writing Source, wherever it is kept: a file, or
 * the editor in a browser tab. So nothing here may need Node or the DOM.
 */
import { check, ParseError } from "mariner-js/parsing";

/** Where one diagram's Source is kept. */
export interface SourceHolder {
  read(): string | Promise<string>;
  write(source: string): void | Promise<void>;
}

/** What a write replaces: all of the Source, or one passage of it. */
export type Rewrite = { readonly source: string } | { readonly passage: string; readonly replacement: string };

/** Names a Source's exact text, so that a write can say which one it was made from. */
export const revisionOf = (source: string): string => {
  // 64-bit FNV-1a: a browser's own hashes are asynchronous, or missing from a page not served securely.
  let hash = 0xcbf29ce484222325n;
  for (let at = 0; at < source.length; at++)
    hash = BigInt.asUintN(64, (hash ^ BigInt(source.charCodeAt(at))) * 0x100000001b3n);
  return hash.toString(16).padStart(16, "0");
};

/** Throws, saying where, if the Source does not parse. */
export const checkSource = async (source: string): Promise<void> => {
  try {
    await check(source);
  } catch (error) {
    if (!(error instanceof ParseError)) throw error;
    const message = error.message.slice(`${error.line}:${error.column}: `.length);
    throw new Error(`Not written. Line ${error.line}, column ${error.column}: ${message}`);
  }
};

const checkRevision = (current: string, revision: string): void => {
  if (revisionOf(current) !== revision) {
    throw new Error(
      "Not written. The Source has changed since that revision. Read it again, and make the change to what is there now.",
    );
  }
};

const rewritten = (current: string, rewrite: Rewrite): string => {
  if ("source" in rewrite) return rewrite.source;
  const { passage, replacement } = rewrite;
  let times = 0;
  // Overlapping occurrences count too: either could be the one meant.
  for (let at = current.indexOf(passage); passage && at >= 0; at = current.indexOf(passage, at + 1)) times++;
  if (times !== 1) {
    const found = times ? `is in the Source ${times} times: give more of the text around it` : "is not in the Source";
    throw new Error(`Not written. The passage ${found}. A passage must occur exactly once.`);
  }
  const at = current.indexOf(passage);
  return current.slice(0, at) + replacement + current.slice(at + passage.length);
};

/**
 * Makes `rewrite` to the Source that had `revision`, and returns the new one's.
 * Throws, writing nothing, if the Source has moved on, the passage is not there
 * exactly once, or the result does not parse.
 */
export const writeSource = async (holder: SourceHolder, revision: string, rewrite: Rewrite): Promise<string> => {
  const current = await holder.read();
  checkRevision(current, revision);
  const next = rewritten(current, rewrite);
  await checkSource(next);
  // It may have been typed in while that was parsed. A `read` that is not a promise lets nothing in before the write.
  checkRevision(await holder.read(), revision);
  await holder.write(next);
  return revisionOf(next);
};
