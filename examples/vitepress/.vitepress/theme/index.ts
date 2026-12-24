import type { View } from "mariner-js";
import { onContentUpdated, useData } from "vitepress";
import DefaultTheme from "vitepress/theme";
import { defineComponent, h, onUnmounted } from "vue";

export default {
  extends: DefaultTheme,
  Layout: defineComponent(() => {
    const { frontmatter } = useData();
    let views: View[] = [];
    const dispose = () =>
      views.splice(0).forEach((view) => {
        view.dispose();
      });
    // Runs in the browser only, on first load and after every page change.
    onContentUpdated(async () => {
      // Imported here because the library needs a browser, and pages are also rendered on the server.
      const { run } = await import("mariner-js");
      dispose();
      views = await run({ editable: Boolean(frontmatter.value.editable) });
    });
    onUnmounted(dispose);
    return () => h(DefaultTheme.Layout);
  }),
};
