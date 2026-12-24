import { expect, test } from "vitest";
import { pdfOf } from "../src/pdf.ts";

test("a JPEG and a title make a PDF of one page, the size of the picture at 1×, with both intact", async () => {
  // 2800 × 1701 px, after a segment holding a thumbnail's size, and then every byte there is.
  const jpeg = Uint8Array.from([
    ...[0xff, 0xd8, 0xff, 0xe0, 0, 11, 0xff, 0xc0, 0, 17, 8, 0, 1, 0, 1],
    ...[0xff, 0xc0, 0, 17, 8, 0x06, 0xa5, 0x0a, 0xf0, 3, 1, 0x22, 0, 2, 0x11, 1, 3, 0x11, 1],
    ...Array(256).keys(),
    ...[0xff, 0xd9],
  ]);
  const title = "Café (v2) \\ :) 🚀";

  const pdf = Buffer.from(await (await pdfOf(new Blob([jpeg]), title, 2)).arrayBuffer());

  const text = pdf.toString("latin1");
  expect(text).toMatch(/^%PDF-1\.\d\n/);
  expect(text.match(/\/Type \/Page\b/g)).toHaveLength(1);
  // 1400 × 850.5 CSS px, in points: 96 px are 72 of them.
  expect(text).toContain("/MediaBox [0 0 1050 637.875]");
  expect(text).toContain("/Width 2800 /Height 1701");
  const start = text.indexOf("stream\n", text.indexOf("/DCTDecode")) + "stream\n".length;
  expect(text).toContain(`/Length ${jpeg.length} `);
  expect(pdf.subarray(start, start + jpeg.length).equals(jpeg)).toBe(true);
  const [, hex] = /\/Title <FEFF([\dA-F]+)>/.exec(text)!;
  expect(new TextDecoder("utf-16be").decode(Buffer.from(hex!, "hex"))).toBe(title);
  // A reader finds the objects by where the table says they are.
  const table = Number(/startxref\n(\d+)\n%%EOF\n$/.exec(text)![1]);
  expect(text.startsWith("xref\n", table)).toBe(true);
  const offsets = [...text.slice(table).matchAll(/^(\d{10}) 00000 n $/gm)].map(([, at]) => Number(at));
  expect(offsets.map((at) => text.slice(at, at + 7))).toEqual(offsets.map((_, i) => `${i + 1} 0 obj`));
  expect(offsets.length).toBeGreaterThan(0);

  await expect(pdfOf(new Blob(["not a picture"]), title, 1)).rejects.toThrow("JPEG");
});
