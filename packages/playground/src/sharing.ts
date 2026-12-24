/**
 * The Share button: copies a link to the diagram on screen and briefly says so. Where the browser
 * won't let it copy, a box shows the link, selected.
 */
import type { NewDiagram } from "./saved-diagrams.ts";
import { shareLink } from "./share.ts";

const SAID_MS = 3000;

export interface SharingOptions {
  readonly dialog: HTMLDialogElement;
  /** Where "Link copied" is said: an `output`, so that screen readers say it too. */
  readonly said: HTMLElement;
  /** The diagram on screen. */
  diagram(): NewDiagram;
}

export const createSharing = ({ dialog, said, diagram }: SharingOptions) => {
  const box = dialog.querySelector("input")!;
  let timer: ReturnType<typeof setTimeout> | undefined;
  // Only the backdrop is the dialog itself.
  dialog.addEventListener("click", ({ target }) => {
    if (target === dialog) dialog.close();
  });

  /** Rejects if the browser won't copy, or if there is no link. */
  const copy = async (making: Promise<string | undefined>) => {
    const text = making.then((link) => {
      if (link === undefined) throw new Error("There is no link to copy");
      return new Blob([link], { type: "text/plain" });
    });
    // Whatever goes wrong before the clipboard waits for it is what is reported.
    text.catch(() => {});
    // The link is still being made: Safari lets a page copy only if it asks during the click.
    await navigator.clipboard.write([new ClipboardItem({ "text/plain": text })]);
  };

  return {
    async share() {
      clearTimeout(timer);
      said.textContent = "";
      const making = shareLink(diagram());
      const copied = await copy(making).then(
        () => true,
        () => false,
      );
      const link = await making;
      if (link === undefined) {
        window.alert("This diagram is over 2 MB, which is too large for a link. Export its code instead.");
      } else if (copied) {
        said.textContent = "Link copied";
        clearTimeout(timer);
        timer = setTimeout(() => (said.textContent = ""), SAID_MS);
      } else {
        box.value = link;
        if (!dialog.open) dialog.showModal();
        box.select();
        // Selecting scrolls to the end, which hides whose link it is.
        box.scrollLeft = 0;
      }
    },
    close: () => dialog.close(),
  };
};
