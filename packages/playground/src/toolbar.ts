/** The renderer and theme pickers, the animation switch, and PNG export. */
import { rendererNames, type RenderOptions, themeNames } from "inframap";

const element = (id: string) => document.getElementById(id)!;

const picker = (id: string, names: string[], onPick: () => void) => {
  const select = element(id) as HTMLSelectElement;
  select.append(...names.map((name) => new Option(name)));
  select.addEventListener("change", onPick);
  return select;
};

const download = (blob: Blob, name: string) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The download reads the URL after the click returns.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

export interface ToolbarOptions {
  /** A picker changed. */
  onPick(): void;
  /** The diagram on screen as a PNG. */
  exportPng(): Promise<Blob>;
  onError(error: unknown): void;
}

export const createToolbar = ({ onPick, exportPng, onError }: ToolbarOptions) => {
  const renderer = picker("renderer", rendererNames(), () => {
    offer();
    onPick();
  });
  const theme = picker("theme", themeNames(), onPick);
  /** The renderer the text asks for, used while the picker says "from text". */
  let fromText: string | undefined;
  /** Lists the themes of the renderer in use, unpicking one it doesn't have. */
  const offer = () => {
    const names = themeNames(renderer.value || fromText);
    const picked = theme.value;
    theme.replaceChildren(theme.options[0]!, ...names.map((name) => new Option(name)));
    theme.value = names.includes(picked) ? picked : "";
  };
  const animate = element("animate") as HTMLInputElement;
  animate.addEventListener("change", onPick);
  element("export").addEventListener("click", () => {
    exportPng().then((blob) => download(blob, "diagram.png"), onError);
  });

  return {
    /** Call with the renderer named by the diagram's header. */
    textRenderer(name: string | undefined) {
      fromText = name;
      offer();
    },
    /** What is picked, to override the text's header with. */
    settings: (): RenderOptions => ({
      ...(renderer.value && { renderer: renderer.value }),
      ...(theme.value && { theme: theme.value }),
      animate: animate.checked,
    }),
  };
};
