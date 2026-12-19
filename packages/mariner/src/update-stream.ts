/** The page's side of the server's stream: what the reference server accepts, applied to a diagram. */
import { isLiveBatch } from "@mariner/core";
import type { View } from "./index.ts";

/** How long to wait before opening again a stream the browser has given up on. */
const RETRY_MS = 3_000;

/**
 * Connects a rendered view to the reference server's Server-Sent Events `url`
 * (its `/events`), and applies each update and metric delete sent from then on.
 * It only reads, so it needs no token, and a dropped connection reconnects by
 * itself. `onOpen` is called each time it connects. Returns a function that
 * disconnects; call it before disposing the view.
 */
export const connectUpdates = (
  view: Pick<View, "update" | "removeMetric">,
  url: string,
  onOpen?: () => void,
): (() => void) => {
  let source: EventSource;
  let retry: ReturnType<typeof setTimeout> | undefined;
  const open = () => {
    source = new EventSource(url);
    source.addEventListener("open", () => onOpen?.());
    source.addEventListener("update", ({ data }: MessageEvent<string>) => {
      const batch: unknown = JSON.parse(data);
      if (isLiveBatch(batch)) view.update(batch);
    });
    source.addEventListener("remove", ({ data }: MessageEvent<string>) => {
      const { id, metric } = JSON.parse(data) as { id: string; metric: string };
      view.removeMetric(id, metric);
    });
    // The browser retries a dropped connection, but gives up for good on an error reply, as a proxy in front of a restarting server gives.
    source.addEventListener("error", () => {
      if (source.readyState === EventSource.CLOSED) retry = setTimeout(open, RETRY_MS);
    });
  };
  open();
  return () => {
    clearTimeout(retry);
    source.close();
  };
};
