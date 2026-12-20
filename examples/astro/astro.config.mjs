import { unified } from "@astrojs/markdown-remark";
import { remarkMariner } from "mariner-js/remark";
import { defineConfig } from "astro/config";

export default defineConfig({
  devToolbar: { enabled: false },
  // Astro 7 runs remark plugins only with its unified processor; on Astro 6 and
  // earlier it is `markdown: { remarkPlugins: [remarkMariner] }`.
  markdown: { processor: unified({ remarkPlugins: [remarkMariner] }) },
});
