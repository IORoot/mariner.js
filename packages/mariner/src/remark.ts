/**
 * A remark plugin, for Astro and other sites that use remark: ```` ```mariner ```` fences
 * (and those under the old name, `inframap`) become blocks that `run()` draws in the browser. No imports, so that a config
 * file can load it in Node.
 */

/** The parts of an mdast node used here, so that its types aren't needed. */
interface Node {
  type: string;
  lang?: string | null;
  value?: string;
  data?: object;
  children?: Node[];
}

const transform = (node: Node): void => {
  if (node.type === "code" && (node.lang === "mariner" || node.lang === "inframap")) {
    // No longer a code node, so that syntax highlighters leave it alone.
    node.type = "mariner";
    node.data = {
      hName: "pre",
      hProperties: { className: ["mariner"] },
      hChildren: [{ type: "text", value: node.value }],
    };
  }
  node.children?.forEach(transform);
};

export const remarkMariner = () => transform;
