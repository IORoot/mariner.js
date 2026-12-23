/**
 * Code coming in, from files or the paste box, which the welcome modal and Settings both open. What
 * was typed into the box stays there until a diagram made of it is safe, however the box is closed.
 */
import { diagramsInFile } from "./diagram-files.ts";
import { type NewDiagram, newDiagram } from "./saved-diagrams.ts";

export interface ImportingOptions {
  /** The file input, which is never shown. */
  readonly input: HTMLInputElement;
  /** The paste box. */
  readonly dialog: HTMLDialogElement;
  /** Keeps these, which are never none, and opens the first. Resolves to whether all will outlast the page. */
  keep(found: readonly NewDiagram[]): Promise<boolean>;
}

export const createImporting = ({ input, dialog, keep }: ImportingOptions) => {
  const form = dialog.querySelector<HTMLFormElement>("#paste-form")!;
  const code = dialog.querySelector("textarea")!;
  // No click on the backdrop closes it, unlike the welcome modal: there is text to lose.
  form.addEventListener("submit", async (event) => {
    event.preventDefault();
    if (!code.value.trim()) return;
    const source = code.value;
    dialog.close();
    // Unless more has been typed meanwhile.
    if ((await keep([newDiagram(undefined, source)])) && code.value === source) code.value = "";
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
