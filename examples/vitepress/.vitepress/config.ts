import { marinerMarkdownIt } from "mariner-js/markdown-it";
import { defineConfig } from "vitepress";

export default defineConfig({
  title: "mariner in VitePress",
  themeConfig: {
    nav: [
      { text: "Read-only", link: "/" },
      { text: "Editable", link: "/editable" },
    ],
  },
  markdown: {
    config: (md) => void md.use(marinerMarkdownIt),
  },
});
