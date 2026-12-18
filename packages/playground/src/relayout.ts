/** Automatic re-layout: every so often, but never under the user's hands. */

/** How soon to look again when a re-layout falls due while the user is busy. */
const RETRY_MS = 250;

export interface AutoRelayoutOptions {
  /** Whether the user is dragging, has a selection or is typing. */
  busy(): boolean;
  relayout(): void;
}

export const createAutoRelayout = ({ busy, relayout }: AutoRelayoutOptions) => {
  let timer: ReturnType<typeof setTimeout> | undefined;

  return {
    /** Sets the interval in ms; 0 turns it off. */
    every(interval: number) {
      clearTimeout(timer);
      if (interval === 0) return;
      const wait = (delay: number) => {
        timer = setTimeout(() => {
          if (busy()) return wait(RETRY_MS);
          relayout();
          wait(interval);
        }, delay);
      };
      wait(interval);
    },
  };
};
