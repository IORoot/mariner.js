import MarkdownIt from "markdown-it";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { expect, test } from "vitest";
import { marinerMarkdownIt } from "../src/markdown-it.ts";
import { remarkMariner } from "../src/remark.ts";

test("both plugins turn a fence into the block `run` finds, and leave other fences alone", async () => {
  const text = "```mariner\nserver a \"<b>\"\na --> a\n```\n\n```js\n1\n```\n";
  const block = /<pre class="mariner"( v-pre)?>server a "?(&quot;)?(<|&lt;|&#x3C;)b/;

  const fromMarkdownIt = new MarkdownIt().use(marinerMarkdownIt).render(text);
  const fromRemark = String(
    await unified().use(remarkParse).use(remarkMariner).use(remarkRehype).use(rehypeStringify).process(text),
  );

  for (const html of [fromMarkdownIt, fromRemark]) {
    expect(html).toMatch(block);
    expect(html).not.toContain("language-mariner");
    expect(html).toContain('<code class="language-js">');
  }
  // Fences under the project's old name still count.
  expect(new MarkdownIt().use(marinerMarkdownIt).render(text.replace("mariner", "inframap"))).toMatch(block);
});
