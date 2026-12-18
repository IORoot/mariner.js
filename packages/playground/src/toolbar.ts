/** The renderer and theme pickers, and PNG export. */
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
  const renderer = picker("renderer", rendererNames(), onPick);
  const theme = picker("theme", themeNames(), onPick);
  element("export").addEventListener("click", () => {
    exportPng().then((blob) => download(blob, "diagram.png"), onError);
  });

  return {
    /** What is picked, to override the text's header with. */
    settings: (): RenderOptions => ({
      ...(renderer.value && { renderer: renderer.value }),
      ...(theme.value && { theme: theme.value }),
    }),
  };
};
