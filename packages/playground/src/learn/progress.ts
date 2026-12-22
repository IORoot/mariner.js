/** Which lessons the user has finished, kept in localStorage. */
const KEY = "mariner.lessonsDone";

export const createProgress = (storage: Storage = localStorage) => {
  const read = (): string[] => {
    try {
      const saved: unknown = JSON.parse(storage.getItem(KEY) ?? "[]");
      return Array.isArray(saved) ? saved.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  };
  return {
    done: (id: string) => read().includes(id),
    finish(id: string) {
      const ids = read();
      if (!ids.includes(id)) storage.setItem(KEY, JSON.stringify([...ids, id]));
    },
  };
};
