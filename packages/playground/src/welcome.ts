/**
 * The welcome modal: New, Import, Paste code, the most recently edited Saved diagrams and the
 * templates, each tile opening on a click. Its X, Escape and a click outside close it and change nothing. Templates are
 * pictured while it is open, and their pictures kept with the Library's.
 */
import { parse } from "mariner-js";
import { createDiagramTiles } from "./diagram-tiles.ts";
import type { SavedDiagram } from "./saved-diagrams.ts";
import { pictureName, type SavedPictures } from "./saved-pictures.ts";
import type { Studio } from "./studio.ts";
import { templates } from "./templates.ts";

const RECENT = 20;

export interface WelcomeOptions {
  readonly dialog: HTMLDialogElement;
  /** Takes the templates' pictures. */
  readonly studio: Studio;
  readonly saved: SavedPictures;
  /** Opens a Saved diagram. */
  pick(id: string): void;
  /** Opens a new diagram: blank, or a template's. */
  create(name?: string, source?: string): void;
  /** Asks for files to import. */
  importFiles(): void;
  /** Opens the paste box. */
  paste(): void;
}

export const createWelcome = ({ dialog, studio, saved, pick, create, importFiles, paste }: WelcomeOptions) => {
  const element = (id: string) => dialog.querySelector<HTMLElement>(`#${id}`)!;
  const close = () => dialog.close();
  const recent = createDiagramTiles(element("welcome-diagrams"), (id) => {
    close();
    pick(id);
  });
  element("welcome-new").addEventListener("click", () => {
    close();
    create();
  });
  element("welcome-import").addEventListener("click", () => {
    close();
    importFiles();
  });
  element("welcome-paste").addEventListener("click", () => {
    close();
    paste();
  });
  // Only the backdrop is the dialog itself.
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog) close();
  });

  const tiles = templates.map(({ name, source }) => {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "diagram-tile";
    tile.title = `New diagram from ${name}`;
    const image = document.createElement("img");
    image.alt = "";
    const label = document.createElement("span");
    label.textContent = name;
    tile.append(image, label);
    tile.addEventListener("click", () => {
      close();
      create(name, source);
    });
    return { tile, image, source };
  });
  element("welcome-templates").append(...tiles.map(({ tile }) => tile));

  /** Pictures the templates still without one, for as long as the modal is open. */
  const picture = async () => {
    // A template is drawn as its text says, so it is saved under no options.
    const look = "{}";
    for (const { image, source } of tiles) {
      if (!dialog.open) return;
      if (image.src) continue;
      try {
        const name = pictureName(look, source);
        let [shot] = await saved.find([name]);
        if (!shot) {
          shot = await studio.takeMap(await parse(source), {}, () => dialog.open);
          if (shot) void saved.save(name, shot);
        }
        // Opened again meanwhile, another run may have put one on.
        if (shot && !image.src) image.src = URL.createObjectURL(shot);
      } catch (error) {
        console.warn("Couldn't picture a template", error);
      }
    }
  };

  return {
    open() {
      if (dialog.open) return;
      dialog.showModal();
      void picture();
    },
    close,
    /** Lists these as recent, newest edit first; with none that part is left out. */
    show(diagrams: readonly SavedDiagram[], current: string | undefined) {
      element("welcome-recent").hidden = !diagrams.length;
      recent.show(diagrams.slice(0, RECENT), current);
    },
  };
};
