/** Whether lesson captions show: one saved choice, shared by the control bar and Settings. Also how long a caption holds. */

const KEY = "mariner.lessons.captions";

type Store = Pick<Storage, "getItem" | "setItem">;

const listeners = new Set<(on: boolean) => void>();

export const readCaptions = (storage: Store = localStorage) => storage.getItem(KEY) !== "off";

export const writeCaptions = (on: boolean, storage: Store = localStorage) => {
  storage.setItem(KEY, on ? "on" : "off");
  for (const listener of listeners) listener(on);
};

/** Calls `listener` whenever the choice changes. Returns the way to stop. */
export const onCaptions = (listener: (on: boolean) => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

const READING = { base: 800, perCharacter: 55, min: 1500, max: 8000 };

/** How long a caption stays before the lesson goes on: reading time for its length, within limits. */
export const readingMs = (text: string) =>
  Math.min(READING.max, Math.max(READING.min, READING.base + text.length * READING.perCharacter));
