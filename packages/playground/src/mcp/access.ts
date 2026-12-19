/** Who may use the MCP port: whoever holds the token. */
import { createHash, randomBytes, timingSafeEqual } from "node:crypto";
import { chmod, readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";

/** Where a generated token is kept, at the repo root. Git ignores it. */
export const TOKEN_FILE = ".mariner-mcp-token";

/** The token in `root`'s token file, which is made, readable by its owner only, if there is none. */
export const savedToken = async (root: string): Promise<string> => {
  const path = join(root, TOKEN_FILE);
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

const digest = (text: string) => createHash("sha256").update(text).digest();

/** Whether an `Authorization` header carries the token, taking as long however much of it is right. */
export const bearsToken = (header: string | undefined, token: string): boolean =>
  timingSafeEqual(digest(header ?? ""), digest(`Bearer ${token}`));
