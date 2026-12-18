import MarkdownIt from "markdown-it";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { expect, test } from "vitest";
import { inframapMarkdownIt } from "../src/markdown-it.ts";
import { remarkInframap } from "../src/remark.ts";

test("both plugins turn a fence into the block `run` finds, and leave other fences alone", async () => {
  const text = "```inframap\nserver a \"<b>\"\na --> a\n```\n\n```js\n1\n```\n";
  const block = /<pre class="inframap"( v-pre)?>server a "?(&quot;)?(<|&lt;|&#x3C;)b/;

  const fromMarkdownIt = new MarkdownIt().use(inframapMarkdownIt).render(text);
  const fromRemark = String(
    await unified().use(remarkParse).use(remarkInframap).use(remarkRehype).use(rehypeStringify).process(text),
  );

  for (const html of [fromMarkdownIt, fromRemark]) {
    expect(html).toMatch(block);
    expect(html).not.toContain("language-inframap");
    expect(html).toContain('<code class="language-js">');
  }
});
