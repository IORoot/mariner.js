import { expect, test } from "vitest";
import { shareHash, sharedText } from "../src/share.ts";

test("a share address restores the exact text, compressed", async () => {
  const text = '\uFEFF%% é ✓ 🚀 & # ?\n\tserver a "A + B = 100%"  \n\n'.repeat(20);

  const hash = await shareHash(text);

  await expect(sharedText(hash)).resolves.toBe(text);
  expect(hash).toMatch(/^#text=[\w-]+$/);
  expect(hash.length).toBeLessThan(text.length / 2);
  await expect(sharedText("")).resolves.toBeUndefined();
  await expect(sharedText("#text=nonsense")).rejects.toThrow();
});
