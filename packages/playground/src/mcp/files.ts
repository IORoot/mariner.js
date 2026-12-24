/** The `.mariner` files of one folder, and nothing outside it. Paths are relative to it, with `/`. */
import type { Dirent } from "node:fs";
import { lstat, mkdir, readdir, readFile, realpath, stat, writeFile } from "node:fs/promises";
import { dirname, isAbsolute, join, relative, resolve, sep } from "node:path";
import type { SourceHolder } from "./source.ts";

const EXTENSION = ".mariner";

const code = (error: unknown) => (error as NodeJS.ErrnoException).code;

const climbsOut = (from: string, to: string) => {
  const between = relative(from, to);
  return between === ".." || between.startsWith(`..${sep}`) || isAbsolute(between);
};

export interface DiagramFolder {
  /** Every file's path, sorted. A folder not yet made has none. */
  list(): Promise<string[]>;
  read(path: string): Promise<string>;
  /** Writes a new file, making the folders it is in. Never writes over one. */
  create(path: string, source: string): Promise<void>;
  /** Runs `change` on a file's Source with no other such change under way, so that neither writes over the other. */
  change<T>(path: string, change: (file: SourceHolder) => Promise<T>): Promise<T>;
}

/** The files of `folder`. A path that isn't one of them throws, with a message for whoever asked. */
export const diagramFolder = (folder: string): DiagramFolder => {
  const root = resolve(folder);

  /**
   * Whether an existing entry, with every symbolic link followed, is still in the
   * folder, and, where it stands for a diagram, is still a `.mariner` one. A link
   * to nothing is neither.
   */
  const leadsInside = async (full: string, diagram: boolean): Promise<boolean> => {
    try {
      const target = await realpath(full);
      return !climbsOut(await realpath(root), target) && (!diagram || target.endsWith(EXTENSION));
    } catch (error) {
      if (code(error) === "ENOENT") return false;
      throw error;
    }
  };

  /** Where `path` is on disk. Throws unless it stays in the folder. */
  const locate = async (path: string): Promise<string> => {
    const full = resolve(root, path);
    if (isAbsolute(path) || !path.endsWith(EXTENSION) || climbsOut(root, full)) {
      throw new Error(`"${path}" is not allowed: give a path inside the diagrams folder, ending ${EXTENSION}`);
    }
    // The deepest part that exists says where any links lead; what is below it is yet to be made.
    for (let part = full; part !== dirname(root); part = dirname(part)) {
      try {
        await lstat(part);
      } catch (error) {
        if (code(error) === "ENOENT") continue;
        throw error;
      }
      if (!(await leadsInside(part, part === full))) {
        throw new Error(
          `"${path}" is not allowed: it leads out of the diagrams folder, or to what is not a ${EXTENSION} file`,
        );
      }
      break;
    }
    return full;
  };

  /** The files under a directory. A link to a directory is not followed, so there are no loops. */
  const walk = async (directory: string): Promise<string[]> => {
    let entries: Dirent[];
    try {
      entries = await readdir(directory, { withFileTypes: true });
    } catch (error) {
      if (code(error) === "ENOENT") return [];
      throw error;
    }
    const found = await Promise.all(
      entries.map(async (entry) => {
        const full = join(directory, entry.name);
        if (entry.isDirectory()) return walk(full);
        const isFile =
          entry.isFile() || (entry.isSymbolicLink() && (await leadsInside(full, true)) && (await stat(full)).isFile());
        return isFile && entry.name.endsWith(EXTENSION) ? [relative(root, full).split(sep).join("/")] : [];
      }),
    );
    return found.flat();
  };

  const read = async (path: string): Promise<string> => {
    const full = await locate(path);
    try {
      // Not a pipe or the like, which would be waited on for ever.
      if ((await stat(full)).isFile()) return await readFile(full, "utf8");
    } catch (error) {
      if (code(error) !== "ENOENT") throw error;
    }
    throw new Error(`There is no file "${path}"`);
  };

  /** Settles when the changes asked for so far are done. */
  let changes: Promise<unknown> = Promise.resolve();

  return {
    list: async () => (await walk(root)).sort(),

    read,

    change(path, change) {
      const next = changes.then(() =>
        change({ read: () => read(path), write: async (source) => writeFile(await locate(path), source) }),
      );
      changes = next.catch(() => {});
      return next;
    },

    async create(path, source) {
      const full = await locate(path);
      await mkdir(dirname(full), { recursive: true });
      try {
        await writeFile(full, source, { flag: "wx" });
      } catch (error) {
        if (code(error) === "EEXIST")
          throw new Error(`"${path}" already exists: to write over it, read it and give its revision`);
        throw error;
      }
    },
  };
};
