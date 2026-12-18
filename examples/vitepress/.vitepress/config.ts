import { inframapMarkdownIt } from "inframap/markdown-it";
import { defineConfig } from "vitepress";

export default defineConfig({
  title: "inframap in VitePress",
  themeConfig: {
    nav: [
      { text: "Read-only", link: "/" },
      { text: "Editable", link: "/editable" },
    ],
  },
  markdown: {
    config: (md) => void md.use(inframapMarkdownIt),
  },
});
