/** Who may use the MCP port: whoever holds the token. */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { chmod, mkdir, readFile, writeFile } from "node:fs/promises";
import { homedir } from "node:os";
import { dirname, isAbsolute, join } from "node:path";

/**
 * Where a generated token is kept: in the person's own configuration, since the
 * dev server serves the repo's files, and no list of refused names is sure
 * against a disk that takes other spellings of one.
 */
const tokenFile = ({ XDG_CONFIG_HOME: config }: Readonly<Record<string, string | undefined>>) =>
  // A relative one is to be ignored, and would be in the repo.
  join(config && isAbsolute(config) ? config : join(homedir(), ".config"), "mariner", "mcp-token");

/** The token in the token file, which is made, readable by its owner only, if there is none. */
export const savedToken = async (env: Readonly<Record<string, string | undefined>>): Promise<string> => {
  const path = tokenFile(env);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  try {
    await writeFile(path, `${randomBytes(32).toString("base64url")}\n`, { flag: "wx", mode: 0o600 });
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "EEXIST") throw error;
  }
  await chmod(path, 0o600);
  const token = (await readFile(path, "utf8")).trim();
  if (!token) throw new Error(`${path} is empty: delete it and a new token is made`);
  return token;
};

/** Replaces the saved token with a new one, which the next start uses. Its old value stops working. */
export const replaceSavedToken = async (env: Readonly<Record<string, string | undefined>>): Promise<void> => {
  const path = tokenFile(env);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, `${randomBytes(32).toString("base64url")}\n`, { mode: 0o600 });
  await chmod(path, 0o600);
};

const portFile = (env: Readonly<Record<string, string | undefined>>) => join(dirname(tokenFile(env)), "mcp-port");

/** The port chosen on the Settings panel, if one has been. */
export const savedPort = async (env: Readonly<Record<string, string | undefined>>): Promise<string | undefined> => {
  try {
    return (await readFile(portFile(env), "utf8")).trim() || undefined;
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code === "ENOENT") return undefined;
    throw error;
  }
};

export const savePort = async (env: Readonly<Record<string, string | undefined>>, port: number): Promise<void> => {
  const path = portFile(env);
  await mkdir(dirname(path), { recursive: true, mode: 0o700 });
  await writeFile(path, `${port}\n`, { mode: 0o600 });
};

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Whether an `Authorization` header carries the token, taking as long however much of it is right. */
export const bearsToken = (header: string | undefined, token: string): boolean =>
  timingSafeEqual(digest(header ?? ""), digest(`Bearer ${token}`));
