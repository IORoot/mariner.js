import MarkdownIt from "markdown-it";
import rehypeStringify from "rehype-stringify";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { expect, test } from "vitest";
import { parse, rendererNames } from "../src/index.ts";
import { marinerMarkdownIt } from "../src/markdown-it.ts";
import { remarkMariner } from "../src/remark.ts";

test("both plugins turn a fence into the block `run` finds, and leave other fences alone", async () => {
  const text = '```mariner\nserver a "<b>"\na --> a\n```\n\n```js\n1\n```\n';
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

test("every diagram on the example pages parses, and names a renderer there is", async () => {
  const pages = import.meta.glob("../../../examples/{astro/src/pages,vitepress}/*.md", {
    query: "?raw",
    import: "default",
    eager: true,
  });
  const sources = Object.values(pages).flatMap((page) =>
    [...(page as string).matchAll(/^```mariner\n(.*?)^```/gms)].map((fence) => fence[1]!),
  );
  expect(sources.length).toBeGreaterThan(2);
  for (const source of sources) {
    const { header } = await parse(source);
    expect(rendererNames()).toContain(header?.renderer ?? "iso-lowpoly");
  }
});
