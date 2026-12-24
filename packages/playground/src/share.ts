/**
 * Sharing: the diagram in the address after the `#`, so no server sees it. Its Source is compressed,
 * and beside it are its name and Renderer, which links made before those were added don't have.
 */
import type { NewDiagram } from "./saved-diagrams.ts";

const PREFIX = "#text=";
const PUBLIC_PLAYGROUND = "https://ioroot.github.io/mariner-docs/playground/";
/** The largest Source a link may hold, in bytes of UTF-8. */
const MAX_BYTES = 2_000_000;
/** The longest name a link may hold, in characters. */
const MAX_NAME = 100;
/** So little expands to 1 MB at most, so the limit is noticed soon after it is passed. */
const PIECE_BYTES = 1024;

/** What a share link holds: `undefined` for what it doesn't say. */
export interface SharedDiagram {
  readonly source: string;
  readonly name?: string | undefined;
  /** Empty for the one the Source asks for. */
  readonly renderer?: string | undefined;
}

/** A name as a link holds it: one line, cut to length, and with no space left at the cut. */
export const nameInLink = (name: string) => [...name.replace(/\s+/g, " ").trim()].slice(0, MAX_NAME).join("").trimEnd();

const compress = async (bytes: Uint8Array<ArrayBuffer>) =>
  new Uint8Array(
    await new Response(new Blob([bytes]).stream().pipeThrough(new CompressionStream("deflate-raw"))).arrayBuffer(),
  );

/** Rejects if `packed` is damaged, or as soon as it has expanded past `MAX_BYTES`. */
const expand = async (packed: Uint8Array<ArrayBuffer>) => {
  let at = 0;
  const pieces = new ReadableStream<Uint8Array<ArrayBuffer>>({
    pull(controller) {
      if (at >= packed.length) return controller.close();
      controller.enqueue(packed.slice(at, at + PIECE_BYTES));
      at += PIECE_BYTES;
    },
  });
  let size = 0;
  const limit = new TransformStream<Uint8Array<ArrayBuffer>, Uint8Array<ArrayBuffer>>({
    transform(chunk, controller) {
      size += chunk.length;
      if (size > MAX_BYTES) throw new Error("The shared diagram is too large");
      controller.enqueue(chunk);
    },
  });
  const expanded = pieces.pipeThrough(new DecompressionStream("deflate-raw")).pipeThrough(limit);
  return new Uint8Array(await new Response(expanded).arrayBuffer());
};

/** Whether the fragment is a share link, damaged or not. */
export const isShareLink = (hash: string) => hash.startsWith(PREFIX);

/** The address fragment that restores a diagram. `undefined` if its Source is too large for a link. */
export const shareHash = async ({ source, name, renderer }: NewDiagram): Promise<string | undefined> => {
  const bytes = new TextEncoder().encode(source);
  if (bytes.length > MAX_BYTES) return undefined;
  const base64 = btoa(Array.from(await compress(bytes), (byte) => String.fromCharCode(byte)).join(""));
  const text = base64.replaceAll("+", "-").replaceAll("/", "_").replaceAll("=", "");
  return `${PREFIX}${text}&${new URLSearchParams({ name: nameInLink(name), renderer })}`;
};

/** A link to send, which opens in the public playground wherever this one runs. `undefined` as for `shareHash`. */
export const shareLink = async (diagram: NewDiagram): Promise<string | undefined> => {
  const hash = await shareHash(diagram);
  return hash && PUBLIC_PLAYGROUND + hash;
};

/**
 * `undefined` if the fragment shares nothing; rejects if it is damaged or too large. A Renderer not
 * among `renderers` is left to the Source.
 */
export const sharedDiagram = async (hash: string, renderers: readonly string[]): Promise<SharedDiagram | undefined> => {
  if (!isShareLink(hash)) return undefined;
  const [text = "", ...rest] = hash.slice(PREFIX.length).split("&");
  const packed = Uint8Array.from(atob(text.replaceAll("-", "+").replaceAll("_", "/")), (char) => char.charCodeAt(0));
  const beside = new URLSearchParams(rest.join("&"));
  const renderer = beside.get("renderer") ?? undefined;
  return {
    // A leading byte order mark is part of the text.
    source: new TextDecoder("utf-8", { fatal: true, ignoreBOM: true }).decode(await expand(packed)),
    name: nameInLink(beside.get("name") ?? "") || undefined,
    renderer: renderer && !renderers.includes(renderer) ? "" : renderer,
  };
};
