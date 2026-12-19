/** The renderer picker, the animation and performance panel switches, and PNG export. */
import { rendererNames, type RenderOptions } from "mariner";

const element = (id: string) => document.getElementById(id)!;

const picker = (id: string, names: string[], onPick: () => void) => {
  const select = element(id) as HTMLSelectElement;
  select.append(...names.map((name) => new Option(name)));
  select.addEventListener("change", onPick);
  return select;
};

/** Where the choice of showing the performance panel is kept between visits. */
const METER_KEY = "mariner.meter";

/** `P` types a letter here, so the diagram leaves the performance panel alone. */
const isTyping = (target: EventTarget | null) => {
  const at = target as HTMLElement | null;
  return !!at && (at.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(at.tagName));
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
  const animate = element("animate") as HTMLInputElement;
  animate.addEventListener("change", onPick);
  /** Empty for the renderer the text asks for. */
  const pick = (name: string) => {
    renderer.value = name;
    onPick();
  };
  element("reset-style").addEventListener("click", () => pick(""));
  const meter = element("meter") as HTMLInputElement;
  meter.checked = (localStorage.getItem(METER_KEY) ?? localStorage.getItem("inframap.meter")) !== "off";
  const keepMeter = () => localStorage.setItem(METER_KEY, meter.checked ? "on" : "off");
  meter.addEventListener("change", () => {
    keepMeter();
    onPick();
  });
  // The diagram toggles its panel on `P` by itself: the switch and the settings have to keep up.
  document.addEventListener("keydown", (event) => {
    if (event.key.toLowerCase() !== "p" || event.repeat || event.ctrlKey || event.metaKey || event.altKey) return;
    if (isTyping(event.target)) return;
    meter.checked = !meter.checked;
    keepMeter();
    onPick();
  });
  element("export").addEventListener("click", () => {
    exportPng().then((blob) => download(blob, "diagram.png"), onError);
  });

  return {
    pick,
    /** What is picked, to override the text's header with. */
    settings: (): RenderOptions => ({
      ...(renderer.value && { renderer: renderer.value }),
      animate: animate.checked,
      meter: meter.checked,
    }),
  };
};
