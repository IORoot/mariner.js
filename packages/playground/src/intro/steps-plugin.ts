/**
 * Lets the intro import `diagram.mariner?steps`: its Source, and what each line adds to or changes in the
 * Map, as though it had been typed that far. Worked out by Vite, since reading every step takes seconds.
 * Only that diagram is handled; every other `?steps` address is left to Vite.
 */
import { readFile } from "node:fs/promises";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import type { MapLink, MapNode } from "mariner-js";
import type { Plugin } from "vite";

/** The Nodes and Links that one line adds, or changes. */
export interface Step {
  readonly nodes: readonly MapNode[];
  readonly links: readonly MapLink[];
}

const QUERY = "?steps";
const INTRO = fileURLToPath(new URL("./diagram.mariner", import.meta.url));

const stepsOf = async (source: string): Promise<Step[]> => {
  const { parse } = await import("mariner-js");
  const seen = new Map<string, string>();
  const changed = <T extends { readonly id: string }>(kind: string, items: readonly T[]) =>
    items.filter((item) => {
      const [key, text] = [`${kind} ${item.id}`, JSON.stringify(item)];
      if (seen.get(key) === text) return false;
      seen.set(key, text);
      return true;
    });
  const steps: Step[] = [];
  const lines = source.split("\n");
  let open = 0;
  for (const [index, line] of lines.entries()) {
    if (line.endsWith("{")) open++;
    if (line.trim() === "}") open--;
    // A Platform still being typed is closed for now.
    const { nodes, links } = await parse(lines.slice(0, index + 1).join("\n") + "\n}".repeat(open));
    steps.push({ nodes: changed("node", nodes), links: changed("link", links) });
  }
  return steps;
};

export const introSteps = (): Plugin => ({
  name: "mariner-intro-steps",
  enforce: "pre",
  async load(id) {
    if (!id.endsWith(QUERY)) return;
    const file = resolve(id.slice(0, -QUERY.length));
    if (file !== INTRO) return;
    this.addWatchFile(file);
    const source = (await readFile(file, "utf8")).trim();
    return `export default ${JSON.stringify({ source, steps: await stepsOf(source) })}`;
  },
});
