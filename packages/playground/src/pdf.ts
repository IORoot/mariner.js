/** A picture as a PDF: one page of its shape, holding the JPEG as it is. */

/** The px of a JPEG, from its frame header: the first segment of a kind from C0 to CF, but for three that aren't frames. */
const jpegSize = (jpeg: DataView) => {
  for (let at = 2; at + 9 <= jpeg.byteLength && jpeg.getUint8(at) === 0xff; at += 2 + jpeg.getUint16(at + 2)) {
    const kind = jpeg.getUint8(at + 1);
    if (kind >= 0xc0 && kind <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(kind))
      return { width: jpeg.getUint16(at + 7), height: jpeg.getUint16(at + 5) };
  }
  throw new Error("The picture isn't a JPEG");
};

/** Text in UTF-16, which takes any character, written in hex, which needs no escaping. */
const hexText = (text: string) =>
  `<FEFF${Array.from({ length: text.length }, (_, i) => text.charCodeAt(i).toString(16).padStart(4, "0"))
    .join("")
    .toUpperCase()}>`;

/** `scale` is the JPEG's px for each CSS px: more of them make the page sharper, not larger. */
export const pdfOf = async (jpeg: Blob, title: string, scale: number): Promise<Blob> => {
  const { width, height } = jpegSize(new DataView(await jpeg.arrayBuffer()));
  // A CSS px is 1/96 inch, and a PDF's point 1/72.
  // shortcut: Acrobat shows no page past 14,400 points, or 19,200 CSS px, which few browsers can draw: set UserUnit if one is needed.
  const [across, down] = [width, height].map((px) => (px / scale) * (72 / 96));
  const paint = `${across} 0 0 ${down} 0 0 cm /Picture Do`;
  const parts: BlobPart[] = [];
  let length = 0;
  const write = (part: string | Blob) => {
    parts.push(part);
    // All the text is ASCII.
    length += typeof part === "string" ? part.length : part.size;
  };
  const offsets: number[] = [];
  const object = (dictionary: string, stream?: string | Blob) => {
    offsets.push(length);
    write(`${offsets.length} 0 obj\n${dictionary}\n`);
    if (stream) {
      write("stream\n");
      write(stream);
      write("\nendstream\n");
    }
    write("endobj\n");
  };

  write("%PDF-1.4\n");
  object("<< /Type /Catalog /Pages 2 0 R >>");
  object("<< /Type /Pages /Kids [3 0 R] /Count 1 >>");
  object(
    `<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ${across} ${down}] /Contents 4 0 R /Resources << /XObject << /Picture 5 0 R >> >> >>`,
  );
  object(`<< /Length ${paint.length} >>`, paint);
  object(
    `<< /Type /XObject /Subtype /Image /Width ${width} /Height ${height} /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ${jpeg.size} >>`,
    jpeg,
  );
  object(`<< /Title ${hexText(title)} >>`);
  const table = length;
  const entries = offsets.map((offset) => `${String(offset).padStart(10, "0")} 00000 n \n`).join("");
  write(`xref\n0 ${offsets.length + 1}\n0000000000 65535 f \n${entries}`);
  write(`trailer\n<< /Size ${offsets.length + 1} /Root 1 0 R /Info 6 0 R >>\nstartxref\n${table}\n%%EOF\n`);
  return new Blob(parts, { type: "application/pdf" });
};
