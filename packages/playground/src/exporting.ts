/**
 * The export modal: a picture of the diagram, previewed, or the code of this diagram or of all of
 * them. The preview is always drawn at 1×, to be quick; Download draws the size chosen, but for an SVG,
 * which has no size, it saves the preview while that is still what is on screen. Its X, Cancel, Escape and a click
 * outside close it and save nothing.
 */
import { type PictureFormat, type PictureOptions, pictureSize, type Size } from "mariner-js";
import { fileName } from "./diagram-files.ts";
import { pdfOf } from "./pdf.ts";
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

interface Format {
  readonly image: PictureFormat;
  readonly extension: string;
  readonly lossy?: boolean;
  readonly vector?: boolean;
}

/**
 * What Format offers: for each, the image the view makes, the file's extension, and whether Quality applies or it has
 * no size in px. A PDF is a page round a JPEG.
 */
const FORMATS = {
  png: { image: "png", extension: "png" },
  jpeg: { image: "jpeg", extension: "jpg", lossy: true },
  webp: { image: "webp", extension: "webp", lossy: true },
  pdf: { image: "jpeg", extension: "pdf", lossy: true },
  svg: { image: "svg", extension: "svg", vector: true },
} satisfies Record<string, Format>;
const QUALITIES = { low: 0.5, medium: 0.75, high: 0.92 };

/** A radio button for one of these choices. */
type Choice<T extends string> = HTMLInputElement & { value: T };

/** A browser that can't make a WebP gives a PNG. */
const makesWebp = () => document.createElement("canvas").toDataURL("image/webp").startsWith("data:image/webp");

export interface ExportingOptions {
  readonly dialog: HTMLDialogElement;
  /** The open diagram's name. */
  name(): string;
  /** The open diagram's Source. */
  source(): string;
  /** The diagram as an image file. Rejects, saying why, if there is nothing to draw. */
  picture(options: PictureOptions): Promise<Blob>;
  /** What a picture would now be of: a list whose parts are the same ones until that changes. */
  subject(): Promise<readonly unknown[]>;
  /** The most px a side that a picture can have. */
  pictureLimit(): number;
  /** Every diagram as one Markdown file; `undefined` if there are none. */
  backup(): Promise<{ count: number; markdown: string } | undefined>;
}

export const createExporting = ({ dialog, name, source, picture, subject, pictureLimit, backup }: ExportingOptions) => {
  const element = <T extends HTMLElement>(id: string) => dialog.querySelector<T>(`#export-${id}`)!;
  const pictureTab = element("tab-picture");
  const image = element<HTMLImageElement>("image");
  const drawing = element("drawing");
  const nothing = element("nothing");
  const all = element<HTMLInputElement>("all");
  const allAbout = element("all-about");
  const problem = element("problem");
  const button = element<HTMLButtonElement>("download");
  /** Aborted when the modal closes, so that what was asked for in it is dropped. */
  let visit = new AbortController();
  /** Aborted when another preview is asked for, or the modal closes: only the latest is drawn to the end. */
  let asked = new AbortController();
  /**
   * The picture previewed, once it is: its size at 1×, its file and what that is of. For an SVG that file is what
   * Download saves, as a large one takes seconds to make.
   */
  let previewed: (Size & { readonly file: Blob; readonly of: readonly unknown[] }) | undefined;
  let busy = false;
  const radios = <T extends string>(option: string) => [
    ...dialog.querySelectorAll<Choice<T>>(`[name=export-${option}]`),
  ];
  const formats = radios<keyof typeof FORMATS>("format");
  const areas = radios<PictureOptions["area"]>("area");
  const scales = radios("scale");
  const qualities = radios<keyof typeof QUALITIES>("quality");
  const settings = { format: "png", area: "whole", scale: "2", quality: "high" };
  try {
    Object.assign(settings, JSON.parse(localStorage.getItem(KEY) ?? "{}"));
  } catch {
    // The defaults will do.
  }
  // A saved choice that isn't offered leaves the one the page starts with.
  const check = (inputs: HTMLInputElement[], value: string) => {
    for (const input of inputs) if (input.value === value) input.checked = true;
  };
  const webp = formats.find((input) => input.value === "webp")!;
  webp.disabled = !makesWebp();
  element("no-webp").hidden = !webp.disabled;
  check(formats, webp.disabled && settings.format === "webp" ? "png" : settings.format);
  check(areas, settings.area);
  check(qualities, settings.quality);
  check(scales, settings.scale);
  const picked = <T extends string>(inputs: Choice<T>[]): T => inputs.find((input) => input.checked)!.value;
  const format = (): Format => FORMATS[picked(formats)];
  const options = (scale: string): PictureOptions => ({
    format: format().image,
    area: picked(areas),
    scale: Number(scale),
    quality: QUALITIES[picked(qualities)],
  });
  const sizeAt = (scale: string, as = format().image) =>
    previewed && pictureSize(previewed, Number(scale), pictureLimit(), as);

  /** Disables the sizes too large for this picture, with the largest of the others in place of one chosen. */
  const offerScales = () => {
    check(scales, settings.scale);
    for (const input of scales) input.disabled = sizeAt(input.value)?.tooLarge ?? false;
    const offered = scales.filter((input) => !input.disabled);
    if (offered.length && !offered.some((input) => input.checked)) offered.at(-1)!.checked = true;
    const refused = scales.filter((input) => input.disabled);
    element("too-large").hidden = !refused.length;
    element("too-large").textContent = refused.some((input) => sizeAt(input.value, "png")?.tooLarge)
      ? "The larger sizes are more than this browser can draw."
      : "The larger sizes are more than a WebP can hold, which is 16,383 px a side.";
  };

  /** What Download saves as things are, whatever is changed before `make` is called; no `make` while there is nothing to save. */
  const chosen = (): { name: string; size?: string; make?: (signal: AbortSignal) => Blob | Promise<Blob> } => {
    if (pictureTab.ariaSelected === "true") {
      const scale = picked(scales);
      const title = name();
      const wanted = options(scale);
      const { vector, extension } = format();
      const pdf = picked(formats) === "pdf";
      const shown = previewed;
      const make = async (signal: AbortSignal) => {
        if (vector) {
          // The diagram can change under the modal: live values come in, or an AI edits it.
          const now = await subject();
          if (shown!.of.every((part, i) => part === now[i])) return shown!.file;
        }
        const made = await picture({ ...wanted, signal });
        return pdf ? pdfOf(made, title, wanted.scale) : made;
      };
      const file = fileName(title, extension);
      if (vector) return { name: file, size: "Scales to any size", ...(shown && { make }) };
      const size = sizeAt(scale);
      return {
        name: file,
        ...(size && { size: `${size.width} × ${size.height} px` }),
        ...(size && !size.tooLarge && { make }),
      };
    }
    const text = (content: string) => new Blob([content], { type: "text/plain" });
    if (!all.checked) {
      const code = source();
      return { name: fileName(name(), "mariner"), make: () => text(code) };
    }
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
    element("quality").hidden = !format().lossy;
    element("scale").hidden = Boolean(format().vector);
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
    asked.abort();
    asked = new AbortController();
    const { signal } = asked;
    previewed = undefined;
    drawing.hidden = false;
    nothing.textContent = "";
    refresh();
    const next = new Image();
    try {
      const wanted = { ...options("1"), signal };
      // Asked first: a change while it is drawn then counts as one since.
      const of = await subject();
      const file = await picture(wanted);
      if (signal.aborted) return;
      next.src = URL.createObjectURL(file);
      await next.decode();
      if (signal.aborted) return URL.revokeObjectURL(next.src);
      URL.revokeObjectURL(image.src);
      image.src = next.src;
      previewed = { width: next.naturalWidth, height: next.naturalHeight, file, of };
      image.hidden = false;
    } catch (error) {
      URL.revokeObjectURL(next.src);
      if (signal.aborted) return;
      image.hidden = true;
      nothing.textContent = error instanceof Error ? error.message : String(error);
    }
    drawing.hidden = true;
    offerScales();
    refresh();
  };

  const count = async () => {
    const { signal } = visit;
    const found = await backup();
    if (signal.aborted) return;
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
    settings[name.slice("export-".length) as keyof typeof settings] = value;
    // The size is all that a preview doesn't show.
    if (name !== "export-scale") void preview();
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
    const { signal } = visit;
    busy = true;
    showProblem();
    refresh();
    try {
      // Drawing a large picture holds the page up: let the spinner show first.
      await new Promise((resolve) => setTimeout(resolve, 50));
      if (signal.aborted) return;
      const blob = await file.make(signal);
      if (signal.aborted) return;
      download(blob, file.name);
      dialog.close();
    } catch (error) {
      if (signal.aborted) return;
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
    visit.abort();
    asked.abort();
    URL.revokeObjectURL(image.src);
  });

  return {
    open() {
      if (dialog.open) return;
      visit = new AbortController();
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
