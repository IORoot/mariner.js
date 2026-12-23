/**
 * Saved diagrams in the browser (IndexedDB), apart from the Library's pictures, which are thrown
 * away: these are only ever removed by the user. Every failure rejects, so that it can be told.
 */
import type { DiagramStorage, SavedDiagram } from "./saved-diagrams.ts";

const STORE = "diagrams";
/** Storage that takes longer than this to open is given up on: the diagram must still appear. */
const PATIENCE_MS = 3000;

const answer = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const open = () => {
  const request = indexedDB.open("mariner.diagrams", 1);
  request.onupgradeneeded = () => request.result.createObjectStore(STORE, { keyPath: "id" });
  return Promise.race([
    answer(request),
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Storage is stuck")), PATIENCE_MS)),
  ]);
};

export const createDiagramStorage = (): DiagramStorage => {
  let database: Promise<IDBDatabase> | undefined;
  /** Runs `work` in one transaction, and resolves once it is committed. */
  const run = async <T>(mode: IDBTransactionMode, work: (store: IDBObjectStore) => () => T): Promise<T> => {
    // Tried again after a failure.
    database ??= open().catch((error: unknown) => {
      database = undefined;
      throw error;
    });
    const transaction = (await database).transaction(STORE, mode);
    const result = work(transaction.objectStore(STORE));
    await new Promise<void>((resolve, reject) => {
      transaction.oncomplete = () => resolve();
      transaction.onabort = () => reject(transaction.error);
    });
    return result();
  };
  return {
    all: () =>
      run("readonly", (store) => {
        const request = store.getAll() as IDBRequest<SavedDiagram[]>;
        return () => request.result;
      }),
    get: (id) =>
      run("readonly", (store) => {
        const request = store.get(id) as IDBRequest<SavedDiagram | undefined>;
        return () => request.result;
      }),
    add: (diagram) => run("readwrite", (store) => (store.add(diagram), () => {})),
    delete: (id) => run("readwrite", (store) => (store.delete(id), () => {})),
    update: (id, change) =>
      run("readwrite", (store) => {
        let next: SavedDiagram | undefined;
        const request = store.get(id) as IDBRequest<SavedDiagram | undefined>;
        request.onsuccess = () => {
          if (!request.result) return;
          next = change(request.result);
          store.put(next);
        };
        return () => next;
      }),
  };
};
