/** The import modal, which the Files settings open: diagrams from pasted Mermaid, or from files. */
import { diagramsInFile, diagramsInMermaid } from "./diagram-files.ts";
import type { NewDiagram } from "./saved-diagrams.ts";

export interface ImportingOptions {
  readonly dialog: HTMLDialogElement;
  /** The file input, which is never shown. */
  readonly input: HTMLInputElement;
  /** Keeps these, which are never none, and opens the first. */
  keep(found: readonly NewDiagram[]): Promise<void>;
}

export const createImporting = ({ dialog, input, keep }: ImportingOptions) => {
  const element = <T extends HTMLElement>(id: string) => dialog.querySelector<T>(`#import-${id}`)!;
  const pasted = element<HTMLTextAreaElement>("mermaid");
  const problem = element("problem");
  const showProblem = (text = "") => {
    problem.textContent = text;
    problem.hidden = !text;
  };
  element("choose").addEventListener("click", () => input.click());
  element("paste").addEventListener("click", async () => {
    showProblem();
    try {
      const found = diagramsInMermaid(pasted.value);
      dialog.close();
      pasted.value = "";
      await keep(found);
    } catch (error) {
      showProblem(error instanceof Error ? error.message : String(error));
    }
  });
  // Only the backdrop is the dialog itself.
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog) dialog.close();
  });
  input.addEventListener("change", async () => {
    const files = [...(input.files ?? [])];
    // So that the same file can be picked again.
    input.value = "";
    const found: NewDiagram[] = [];
    const refused: string[] = [];
    for (const file of files) {
      try {
        found.push(...diagramsInFile(file.name, await file.text()));
      } catch (error) {
        refused.push(error instanceof Error ? error.message : String(error));
      }
    }
    if (found.length) {
      dialog.close();
      await keep(found);
    }
    // Over everything, as the sidebar and its messages may be collapsed.
    if (refused.length) window.alert(refused.join("\n"));
  });
  return {
    open() {
      showProblem();
      dialog.showModal();
    },
  };
};
