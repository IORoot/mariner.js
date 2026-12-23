/**
 * Code coming in, from files or the paste box, which the welcome modal and Settings both open. What
 * was typed into the box stays there until a diagram is made of it, however it is closed.
 */
import { diagramsInFile, type NewDiagram } from "./saved-diagrams.ts";

export interface ImportingOptions {
  /** The file input, which is never shown. */
  readonly input: HTMLInputElement;
  /** The paste box. */
  readonly dialog: HTMLDialogElement;
  /** Keeps these, which are never none, and opens the first. */
  keep(found: readonly NewDiagram[]): Promise<void>;
}

export const createImporting = ({ input, dialog, keep }: ImportingOptions) => {
  const form = dialog.querySelector<HTMLFormElement>("#paste-form")!;
  const code = dialog.querySelector("textarea")!;
  // No click on the backdrop closes it, unlike the welcome modal: there is text to lose.
  form.addEventListener("submit", (event) => {
    event.preventDefault();
    if (!code.value.trim()) return;
    const source = code.value;
    code.value = "";
    dialog.close();
    void keep([{ name: "Untitled", source, renderer: "" }]);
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
    if (found.length) await keep(found);
    // Over everything, as the sidebar and its messages may be collapsed.
    if (refused.length) window.alert(refused.join("\n"));
  });
  return {
    files: () => input.click(),
    paste: () => dialog.showModal(),
  };
};
