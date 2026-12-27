/**
 * The cross-fade of a switch of Level or Layer: a picture of what was on screen is laid over what is drawn next, and
 * fades out. Fading by redrawing was neither smooth nor able to fade Labels.
 */
const FADE_MS = 200;

export const reducedMotion = (element: HTMLElement) =>
  !!element.ownerDocument.defaultView?.matchMedia("(prefers-reduced-motion: reduce)").matches;

export const createFade = (element: HTMLElement, capture: () => Promise<Blob>) => {
  /** Those still fading, the newest first. */
  const fading: HTMLImageElement[] = [];
  const remove = (picture: HTMLImageElement) => {
    fading.splice(fading.indexOf(picture), 1);
    picture.remove();
    URL.revokeObjectURL(picture.src);
  };
  const clear = () => [...fading].forEach(remove);

  return {
    clear,
    /** Makes the `swap`, unless it is no longer `wanted` once the picture is taken. */
    async across(swap: () => void, wanted: () => boolean): Promise<void> {
      if (reducedMotion(element)) {
        clear();
        swap();
        return;
      }
      let picture: HTMLImageElement | undefined = element.ownerDocument.createElement("img");
      try {
        picture.src = URL.createObjectURL(await capture());
        await picture.decode();
      } catch {
        URL.revokeObjectURL(picture.src);
        picture = undefined;
      }
      if (!wanted()) {
        if (picture) URL.revokeObjectURL(picture.src);
        return;
      }
      // With no picture to fade, the switch is still made.
      if (!picture) {
        clear();
        swap();
        return;
      }
      const taken = picture;
      const frame = element.querySelector("canvas")?.parentElement;
      taken.alt = "";
      taken.setAttribute("data-mariner", "fade");
      Object.assign(taken.style, {
        position: "absolute",
        left: `${frame?.offsetLeft ?? 0}px`,
        top: `${frame?.offsetTop ?? 0}px`,
        width: `${frame?.offsetWidth ?? element.clientWidth}px`,
        height: `${frame?.offsetHeight ?? element.clientHeight}px`,
        pointerEvents: "none",
      });
      // Under any picture still fading, so that nothing on screen jumps, and under the view's buttons and panels.
      element.insertBefore(taken, fading[0] ?? element.querySelector(':scope > [data-mariner="reset"]'));
      fading.unshift(taken);
      swap();
      taken.animate({ opacity: [1, 0] }, { duration: FADE_MS, fill: "forwards" }).onfinish = () => remove(taken);
    },
  };
};
