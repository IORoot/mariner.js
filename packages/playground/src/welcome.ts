/**
 * The welcome modal: the intro panel, then a "+" tile for New with the most recently edited Saved
 * diagrams, then the templates, each tile opening on a click. Its X, Escape and a click outside
 * close it and change nothing. Templates are pictured while it is open, and their pictures kept
 * with the Library's.
 */
import type { MarinerMap } from "mariner-js";
import { createDiagramTiles, createTile } from "./diagram-tiles.ts";
import { createIntro } from "./intro/intro.ts";
import type { ListedDiagram } from "./saved-diagrams.ts";
import { pictureName, type SavedPictures } from "./saved-pictures.ts";
import type { Studio } from "./studio.ts";
import { templates } from "./templates.ts";

const RECENT = 20;

export interface WelcomeOptions {
  readonly dialog: HTMLDialogElement;
  /** Takes the templates' pictures. */
  readonly studio: Studio;
  readonly saved: SavedPictures;
  /** Parses a template in its turn; `undefined` if it is no longer `wanted` then. */
  parse(source: string, wanted: () => boolean): Promise<MarinerMap | undefined>;
  /** Opens a Saved diagram. */
  pick(id: string): void;
  /** Opens a new diagram: blank, or a template's. */
  create(name?: string, source?: string): void;
}

export const createWelcome = ({ dialog, studio, saved, parse, pick, create }: WelcomeOptions) => {
  const element = (id: string) => dialog.querySelector<HTMLElement>(`#${id}`)!;
  const close = () => dialog.close();
  const intro = createIntro(element("intro"));
  const recent = createDiagramTiles(
    element("welcome-diagrams"),
    (id) => {
      close();
      pick(id);
    },
    () => {
      close();
      create();
    },
  );
  // There at once, for the keyboard to start on.
  recent.show([], undefined);
  // Only the backdrop is the dialog itself.
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog) close();
  });

  dialog.addEventListener("close", intro.stop);

  const tiles = templates.map(({ name, source }) => {
    const image = document.createElement("img");
    image.alt = "";
    const tile = createTile(name, `New diagram from ${name}`, image, () => {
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
          const wanted = () => dialog.open;
          const map = await parse(source, wanted);
          shot = map && (await studio.takeMap(map, {}, wanted));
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
      // The New tile, rather than the X.
      element("welcome-diagrams").querySelector("button")?.focus({ preventScroll: true });
      intro.play();
      void picture();
    },
    close,
    /** Lists these as recent, newest edit first. */
    show(diagrams: readonly ListedDiagram[], current: string | undefined) {
      recent.show(diagrams.slice(0, RECENT), current);
    },
  };
};
