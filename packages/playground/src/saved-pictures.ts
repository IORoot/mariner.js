/**
 * Pictures kept in the browser (IndexedDB) between visits, each under a name that says all it
 * depends on but the build. Only this build's are found: any other's are removed. Past `LIMIT`, the
 * least recently used go. Keeping them is only ever a help, so nothing here throws or reports:
 * where storage is off, full or stuck, pictures are not found or not saved.
 */

/** Every Library picture in all 16 Renderers, about 216 each, with some to spare. */
const LIMIT = 4000;
/** Storage that takes longer than this to answer is given up on. */
const PATIENCE_MS = 1000;

/** The PNGs' bytes, and when each was last used, apart so that noting a use doesn't write the PNG again. Both by `[build, name]`. */
const PICTURES = "pictures";
const USES = "uses";

export interface SavedPictures {
  /** The pictures saved under these names, in the same order. */
  find(names: readonly string[]): Promise<readonly (Blob | undefined)[]>;
  save(name: string, picture: Blob): Promise<void>;
}

/** What a picture of `source` is saved under: `look` is the render options it was drawn with, as JSON. It is as sharp as the screen it was taken on. */
export const pictureName = (look: string, source: string) => JSON.stringify([look, window.devicePixelRatio, source]);

const answer = <T>(request: IDBRequest<T>) =>
  new Promise<T>((resolve, reject) => {
    request.onsuccess = () => resolve(request.result);
    request.onerror = () => reject(request.error);
  });

const finished = (transaction: IDBTransaction) =>
  new Promise<void>((resolve, reject) => {
    transaction.oncomplete = () => resolve();
    transaction.onabort = () => reject(transaction.error);
  });

const inTime = <T>(work: Promise<T>) =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => setTimeout(() => reject(new Error("Storage is stuck")), PATIENCE_MS)),
  ]);

const open = async () => {
  const request = indexedDB.open("mariner.pictures", 1);
  request.onupgradeneeded = () => {
    request.result.createObjectStore(PICTURES);
    request.result.createObjectStore(USES).createIndex("used", "used");
  };
  return answer(request);
};

/** Without a `build` to tell pictures apart by, none are kept. */
export const createSavedPictures = (build: string | undefined): SavedPictures => {
  // Opened now, so that it is ready by the time pictures are wanted.
  const database = build === undefined ? undefined : open();
  // `find` and `save` deal with it.
  database?.catch(() => {});
  const stores = async (mode: IDBTransactionMode) => {
    const transaction = (await database!).transaction([PICTURES, USES], mode);
    return { transaction, pictures: transaction.objectStore(PICTURES), uses: transaction.objectStore(USES) };
  };

  const read = async (names: readonly string[]) => {
    const { pictures } = await stores("readonly");
    return Promise.all(names.map((name) => answer<ArrayBuffer | undefined>(pictures.get([build!, name]))));
  };

  let tidied = false;
  /** Notes that these were used, and the first time removes other builds' pictures. */
  const note = async (names: readonly string[]) => {
    const { transaction, pictures, uses } = await stores("readwrite");
    for (const name of names) uses.put({ used: Date.now() }, [build!, name]);
    if (!tidied) {
      tidied = true;
      for (const store of [pictures, uses]) {
        store.delete(IDBKeyRange.upperBound([build!], true));
        // An array sorts after every string, so this is past the last of this build's names.
        store.delete(IDBKeyRange.lowerBound([build!, []]));
      }
    }
    await finished(transaction);
  };

  const write = async (name: string, picture: Blob) => {
    const bytes = await picture.arrayBuffer();
    const { transaction, pictures, uses } = await stores("readwrite");
    const done = finished(transaction);
    pictures.put(bytes, [build!, name]);
    uses.put({ used: Date.now() }, [build!, name]);
    const count = uses.count();
    count.onsuccess = () => {
      let extra = count.result - LIMIT;
      if (extra <= 0) return;
      const oldest = uses.index("used").openKeyCursor();
      oldest.onsuccess = () => {
        const cursor = oldest.result;
        if (!cursor || extra-- <= 0) return;
        pictures.delete(cursor.primaryKey);
        uses.delete(cursor.primaryKey);
        cursor.continue();
      };
    };
    await done;
  };

  /** Whether to go on trying, this visit. Full storage can still be read. */
  let readable = build !== undefined;
  let writable = readable;

  return {
    async find(names) {
      if (!readable) return [];
      try {
        const found = await inTime(read(names));
        note(names.filter((_, i) => found[i])).catch(() => {});
        return found.map((bytes) => bytes && new Blob([bytes], { type: "image/png" }));
      } catch {
        readable = writable = false;
        return [];
      }
    },
    async save(name, picture) {
      if (!writable) return;
      try {
        await write(name, picture);
      } catch {
        writable = false;
      }
    },
  };
};
