/** Whether lesson captions show: one saved choice, shared by the control bar and Settings. */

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
