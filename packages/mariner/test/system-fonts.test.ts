import { expect, test } from "vitest";
import { canListFonts, installedFonts, loadInstalledFonts } from "../src/system-fonts.ts";

test("installed fonts are listed once each, sorted, and only as names the Source can write", async () => {
  expect(canListFonts()).toBe(false);
  expect(installedFonts()).toEqual([]);
  const families = ["Menlo", "Avenir Next", "Menlo", "Hiragino Sans GB 冬青", "8514oem", "Helvetica-Neue"];
  Object.assign(globalThis, { queryLocalFonts: async () => families.map((family) => ({ family })) });
  try {
    expect(canListFonts()).toBe(true);
    await loadInstalledFonts();
    expect(installedFonts()).toEqual(["Avenir Next", "Helvetica-Neue", "Menlo"]);
  } finally {
    delete (globalThis as { queryLocalFonts?: unknown }).queryLocalFonts;
  }
});
