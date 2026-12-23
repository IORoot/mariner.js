/** Sharing: the diagram text, compressed into the address after the `#`, so no server sees it. */

const PREFIX = "#text=";

const transform = async (bytes: Uint8Array<ArrayBuffer>, through: CompressionStream | DecompressionStream) =>
  new Uint8Array(await new Response(new Blob([bytes]).stream().pipeThrough(through)).arrayBuffer());

/** Whether the fragment is a share link, damaged or not. */
export const isShareLink = (hash: string) => hash.startsWith(PREFIX);

/** The address fragment that restores `text`. */
export const shareHash = async (text: string): Promise<string> => {
  const packed = await transform(new TextEncoder().encode(text), new CompressionStream("deflate-raw"));
  const base64 = btoa(Array.from(packed, (byte) => String.fromCharCode(byte)).join(""));
  return PREFIX + base64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
};

/** `undefined` if the fragment shares nothing; rejects if it is damaged. */
export const sharedText = async (hash: string): Promise<string | undefined> => {
  if (!isShareLink(hash)) return undefined;
  const base64 = hash.slice(PREFIX.length).replaceAll("-", "+").replaceAll("_", "/");
  const packed = Uint8Array.from(atob(base64), (char) => char.charCodeAt(0));
  const bytes = await transform(packed, new DecompressionStream("deflate-raw"));
  // A leading byte order mark is part of the text.
  return new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(bytes);
};
