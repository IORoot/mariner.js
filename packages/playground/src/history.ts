/** The versions the text has been through, for undo, redo and going back to any of them. */
export interface Version {
  readonly text: string;
  /** What changed from the version before. */
  readonly label: string;
}

const MOST = 100;
const LABEL_LENGTH = 60;

const shorten = (text: string) => (text.length > LABEL_LENGTH ? `${text.slice(0, LABEL_LENGTH - 1)}…` : text);

/** A line's statement and each of its attributes. A value's own commas have no space after them. */
const parts = (line: string) =>
  line
    .split(/\s*[[\]{}]\s*|,\s+/)
    .map((part) => part.trim())
    .filter(Boolean);

/** The parts of a line that went and came. */
const within = (was: string, is: string) => {
  const [before, after] = [parts(was), parts(is)];
  const gone = before.filter((part) => !after.includes(part)).join(", ");
  const come = after.filter((part) => !before.includes(part)).join(", ");
  if (!gone && !come) return is.trim();
  return !gone ? `+ ${come}` : !come ? `− ${gone}` : `${gone} → ${come}`;
};

/** Says where the text first differs, which node that line is, and what changed. */
export const describe = (before: string, after: string): string => {
  const [was, is] = [before.split("\n"), after.split("\n")];
  let first = 0;
  while (first < was.length && was[first] === is[first]) first++;
  let [oldEnd, newEnd] = [was.length, is.length];
  while (oldEnd > first && newEnd > first && was[oldEnd - 1] === is[newEnd - 1]) oldEnd--, newEnd--;
  const at = `line ${first + 1}`;
  if (newEnd === first) return `${at}: ${shorten(`− ${was[first]!.trim() || "blank line"}`)}`;
  if (oldEnd === first) return `${at}: ${shorten(`+ ${is[first]!.trim() || "blank line"}`)}`;
  // A node's line reads `type id …`.
  const id = /^\s*[\w-]+ ([\w-]+)/.exec(is[first]!)?.[1];
  return `${at}${id ? ` ${id}` : ""}: ${shorten(within(was[first]!, is[first]!))}`;
};

export const createHistory = (start: string) => {
  let versions: Version[] = [{ text: start, label: "Opened" }];
  let at = 0;
  let held = false;
  return {
    /** While held (a lesson is playing), `record` adds nothing. */
    hold(on: boolean) {
      held = on;
    },
    held: () => held,
    versions: (): readonly Version[] => versions,
    at: () => at,
    /**
     * Notes what the text is now. Text matching the version either side, as the
     * editor's own undo and redo give, moves there; anything else drops what
     * had been undone and becomes the newest.
     */
    record(text: string) {
      if (held || text === versions[at]!.text) return;
      if (versions[at - 1]?.text === text) at--;
      else if (versions[at + 1]?.text === text) at++;
      else {
        versions = [...versions.slice(0, at + 1), { text, label: describe(versions[at]!.text, text) }].slice(-MOST);
        at = versions.length - 1;
      }
    },
    /** Moves to a version and returns its text; `undefined` if there is none there. */
    go(index: number): string | undefined {
      const version = versions[index];
      if (version) at = index;
      return version?.text;
    },
  };
};
