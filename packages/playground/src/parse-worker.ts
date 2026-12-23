/** The worker that `background-parse.ts` starts: parses what it is asked to, one text at a time. */
import { type Answer, answerTo, type Question, READY } from "./parse-messages.ts";

// Not `onmessage`, which elk takes for itself in a worker, at the first layout. Being first here, this keeps
// the messages from it.
self.addEventListener("message", async (event: MessageEvent<Question>) => {
  event.stopImmediatePropagation();
  self.postMessage(await answerTo(event.data));
});
self.addEventListener("messageerror", () => {
  self.postMessage({ failure: "The worker couldn't read the diagram" } satisfies Answer);
});
self.postMessage(READY);
