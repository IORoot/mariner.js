/**
 * The export modal: a picture of the diagram, previewed, or the code of this diagram or of all of
 * them. The preview is always drawn at 1×, to be quick; Download draws the size chosen. Its X, Cancel,
 * Escape and a click outside close it and save nothing.
 */
import { type PictureOptions, pictureSize } from "mariner-js";
import { fileName } from "./diagram-files.ts";
import { createTabs } from "./tabs.ts";

const download = (blob: Blob, name: string) => {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(blob);
  link.download = name;
  link.click();
  // The download reads the URL after the click returns.
  setTimeout(() => URL.revokeObjectURL(link.href), 10_000);
};

/** Where the picture's settings are kept between visits. */
const KEY = "mariner.export";

export interface ExportingOptions {
  readonly dialog: HTMLDialogElement;
  /** The open diagram's name. */
  name(): string;
  /** The open diagram's Source. */
  source(): string;
  /** The diagram as a PNG. Rejects, saying why, if there is nothing to draw. */
  picture(options: PictureOptions): Promise<Blob>;
  /** The most px a side that a picture can have. */
  pictureLimit(): number;
  /** Every diagram as one Markdown file; `undefined` if there are none. */
  backup(): Promise<{ count: number; markdown: string } | undefined>;
}

export const createExporting = ({ dialog, name, source, picture, pictureLimit, backup }: ExportingOptions) => {
  const element = <T extends HTMLElement>(id: string) => dialog.querySelector<T>(`#export-${id}`)!;
  const pictureTab = element("tab-picture");
  const image = element<HTMLImageElement>("image");
  const drawing = element("drawing");
  const nothing = element("nothing");
  const all = element<HTMLInputElement>("all");
  const allAbout = element("all-about");
  const problem = element("problem");
  const button = element<HTMLButtonElement>("download");
  /** Counts openings and closings, so that what was asked for in an earlier one is dropped. */
  let visit = 0;
  /** Counts previews asked for: only the latest is shown. */
  let asked = 0;
  /** The size at 1× of the picture previewed, once it is. */
  let previewed: { width: number; height: number } | undefined;
  let busy = false;
  const radios = (option: string) => [...dialog.querySelectorAll<HTMLInputElement>(`[name=export-${option}]`)];
  const [areas, scales] = [radios("area"), radios("scale")];
  const settings = { area: "whole", scale: "2" };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    // The defaults will do.
  }
  // A saved choice that isn't offered leaves the one the page starts with.
  const check = (inputs: HTMLInputElement[], value: string) => {
    for (const input of inputs) if (input.value === value) input.checked = true;
  };
  check(areas, settings.area);
  check(scales, settings.scale);
  const picked = (inputs: HTMLInputElement[]) => inputs.find((input) => input.checked)!.value;
  const sizeAt = (scale: string) => previewed && pictureSize(previewed, Number(scale), pictureLimit());

  /** Disables the sizes too large for this picture, with the largest of the others in place of one chosen. */
  const offerScales = () => {
    check(scales, settings.scale);
    for (const input of scales) input.disabled = sizeAt(input.value)?.tooLarge ?? false;
    const offered = scales.filter((input) => !input.disabled);
    if (offered.length && !offered.some((input) => input.checked)) offered.at(-1)!.checked = true;
    element("too-large").hidden = offered.length === scales.length;
  };

  /** What Download saves as things are; no `make` while there is nothing to save. */
  const chosen = (): { name: string; size?: string; make?: () => Blob | Promise<Blob> } => {
    if (pictureTab.ariaSelected === "true") {
      const options: PictureOptions = {
        area: picked(areas) as PictureOptions["area"],
        scale: Number(picked(scales)),
      };
      const size = sizeAt(picked(scales));
      return {
        name: fileName(name(), "png"),
        ...(size && { size: `${size.width} × ${size.height} px` }),
        ...(size && !size.tooLarge && { make: () => picture(options) }),
      };
    }
    const text = (content: string) => new Blob([content], { type: "text/plain" });
    if (!all.checked) return { name: fileName(name(), "mariner"), make: () => text(source()) };
    return {
      name: "mariner-diagrams.md",
      async make() {
        const found = await backup();
        if (!found) throw new Error("There are no saved diagrams to export");
        return text(found.markdown);
      },
    };
  };

  /** Brings the foot of the modal into step with what is chosen. */
  const refresh = () => {
    const file = chosen();
    element("name").textContent = file.name;
    element("size").textContent = file.size ?? "";
    button.disabled = busy || !file.make;
    element("busy").hidden = !busy;
  };
  const showProblem = (error?: unknown) => {
    problem.textContent = error instanceof Error ? error.message : String(error ?? "");
    problem.hidden = !problem.textContent;
  };

  /** Until it comes, the last one stays and nothing can be downloaded. */
  const preview = async () => {
    const latest = ++asked;
    previewed = undefined;
    drawing.hidden = false;
    nothing.textContent = "";
    refresh();
    const next = new Image();
    try {
      const blob = await picture({ area: picked(areas) as PictureOptions["area"], scale: 1 });
      if (latest !== asked) return;
      next.src = URL.createObjectURL(blob);
      await next.decode();
      if (latest !== asked) return URL.revokeObjectURL(next.src);
      URL.revokeObjectURL(image.src);
      image.src = next.src;
      previewed = { width: next.naturalWidth, height: next.naturalHeight };
      image.hidden = false;
    } catch (error) {
      URL.revokeObjectURL(next.src);
      if (latest !== asked) return;
      image.hidden = true;
      nothing.textContent = error instanceof Error ? error.message : String(error);
    }
    drawing.hidden = true;
    offerScales();
    refresh();
  };

  const count = async () => {
    const during = visit;
    const found = await backup();
    if (during !== visit) return;
    all.disabled = !found;
    allAbout.textContent = found
      ? `${found.count === 1 ? "1 diagram" : `${found.count} diagrams`}, as one Markdown file you can import again`
      : "There are no saved diagrams yet";
  };

  createTabs(element("tabs"));
  // After the tabs' own listeners, which say which is selected.
  for (const id of ["tabs", "code"])
    element(id).addEventListener(id === "tabs" ? "click" : "change", () => {
      showProblem();
      refresh();
    });
  element("options").addEventListener("change", ({ target }) => {
    const { name, value } = target as HTMLInputElement;
    if (name === "export-area") {
      settings.area = value;
      void preview();
    } else settings.scale = value;
    try {
      localStorage.setItem(KEY, JSON.stringify(settings));
    } catch {
      // They still apply until the page goes.
    }
    showProblem();
    refresh();
  });
  button.addEventListener("click", async () => {
    const file = chosen();
    if (!file.make) return;
    const during = visit;
    busy = true;
    showProblem();
    refresh();
    try {
      // Drawing a large picture holds the page up: let the spinner show first.
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (during !== visit) return;
      const blob = await file.make();
      if (during !== visit) return;
      download(blob, file.name);
      dialog.close();
    } catch (error) {
      if (during !== visit) return;
      busy = false;
      showProblem(error);
      refresh();
    }
  });
  // Only the backdrop is the dialog itself.
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog) dialog.close();
  });
  dialog.addEventListener("close", () => {
    visit++;
    asked++;
    URL.revokeObjectURL(image.src);
  });

  return {
    open() {
      if (dialog.open) return;
      visit++;
      busy = false;
      image.hidden = true;
      element<HTMLInputElement>("this").checked = true;
      all.disabled = true;
      allAbout.textContent = "Counting your saved diagrams…";
      showProblem();
      dialog.showModal();
      pictureTab.click();
      pictureTab.focus();
      void preview();
      void count();
    },
    close: () => dialog.close(),
  };
};
