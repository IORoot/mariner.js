/** Diagrams coming in from files, which the welcome modal and Settings both ask for. */
import { diagramsInFile } from "./diagram-files.ts";
import { type NewDiagram, newDiagram } from "./saved-diagrams.ts";

export interface ImportingOptions {
  /** The file input, which is never shown. */
  readonly input: HTMLInputElement;
  /** Keeps these, which are never none, and opens the first. */
  keep(found: readonly NewDiagram[]): Promise<void>;
}

export const createImporting = ({ input, keep }: ImportingOptions) => {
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
  return { files: () => input.click() };
};
