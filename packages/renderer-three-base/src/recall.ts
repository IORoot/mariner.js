/** Remembers what is slow to make, by a key that says all it was made from. */
export interface Recall<T> {
  /** Call before each drawing. What neither it nor the one before uses is forgotten. */
  turn(): void;
  get(key: string, make: () => T): T;
}

export const createRecall = <T>(): Recall<T> => {
  let before = new Map<string, T>();
  let now = new Map<string, T>();
  return {
    turn() {
      [before, now] = [now, new Map()];
    },
    get(key, make) {
      let made = now.get(key) ?? before.get(key);
      if (made === undefined) made = make();
      now.set(key, made);
      return made;
    },
  };
};
