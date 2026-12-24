/**
 * The export modal: a picture of the diagram, previewed, or the code of this diagram or of all of
 * them. What is previewed is the file that Download saves. Its X, Cancel, Escape and a click outside
 * close it and save nothing.
 */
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

export interface ExportingOptions {
  readonly dialog: HTMLDialogElement;
  /** The open diagram's name. */
  name(): string;
  /** The open diagram's Source. */
  source(): string;
  /** The diagram on screen as a PNG. Rejects, saying why, if there is nothing to draw. */
  picture(): Promise<Blob>;
  /** Every diagram as one Markdown file; `undefined` if there are none. */
  backup(): Promise<{ count: number; markdown: string } | undefined>;
}

export const createExporting = ({ dialog, name, source, picture, backup }: ExportingOptions) => {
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
  let previewed: { blob: Blob; size: string } | undefined;
  let busy = false;

  /** What Download saves as things are; no `make` while there is nothing to save. */
  const chosen = (): { name: string; size?: string; make?: () => Blob | Promise<Blob> } => {
    if (pictureTab.ariaSelected === "true") {
      const shot = previewed;
      return { name: fileName(name(), "png"), ...(shot && { size: shot.size, make: () => shot.blob }) };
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

  const preview = async () => {
    const during = visit;
    try {
      const blob = await picture();
      if (during !== visit) return;
      image.src = URL.createObjectURL(blob);
      await image.decode();
      if (during !== visit) return;
      previewed = { blob, size: `${image.naturalWidth} × ${image.naturalHeight} px` };
      image.hidden = false;
    } catch (error) {
      if (during !== visit) return;
      nothing.textContent = error instanceof Error ? error.message : String(error);
    }
    drawing.hidden = true;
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
  button.addEventListener("click", async () => {
    const file = chosen();
    if (!file.make) return;
    const during = visit;
    busy = true;
    showProblem();
    refresh();
    try {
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
    URL.revokeObjectURL(image.src);
  });

  return {
    open() {
      if (dialog.open) return;
      visit++;
      previewed = undefined;
      busy = false;
      image.hidden = true;
      drawing.hidden = false;
      nothing.textContent = "";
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
