/**
 * A markdown-it plugin (VitePress uses markdown-it): ```` ```mariner ```` fences
 * (and those under the old name, `inframap`) become blocks that `run()` draws in the browser. No imports, so that a config
 * file can load it in Node.
 */

/** The parts of markdown-it used here, so that its types aren't needed. */
interface MarkdownIt {
  readonly utils: { escapeHtml(text: string): string };
  readonly renderer: { readonly rules: Record<string, any> };
}

export const marinerMarkdownIt = (md: MarkdownIt): void => {
  const fence = md.renderer.rules.fence;
  md.renderer.rules.fence = (tokens: { info: string; content: string }[], index: number, ...rest: unknown[]) => {
    const { info, content } = tokens[index]!;
    // For Vue (VitePress): `v-pre` keeps it from reading the text as a template, and
    // the wrapper gives it a node to hold on to when `run()` swaps the `pre` out.
    return ["mariner", "inframap"].includes(info.trim().split(/\s+/)[0]!)
      ? `<div v-pre><pre class="mariner">${md.utils.escapeHtml(content)}</pre></div>\n`
      : fence(tokens, index, ...rest);
  };
};
