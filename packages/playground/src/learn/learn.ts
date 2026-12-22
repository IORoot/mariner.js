/** The Learn tab: a tile for each lesson, and the lesson that is playing. */
import type { Lesson } from "./schema.ts";
import { onCaptions, readCaptions, writeCaptions } from "./captions.ts";
import { Pace } from "./pace.ts";
import { play } from "./player.ts";
import { createProgress } from "./progress.ts";
import { createStage, type Stage } from "./stage.ts";
import type { Host } from "./steps.ts";

export interface LearnOptions {
  /** Where the tiles go. */
  readonly panel: HTMLElement;
  readonly lessons: readonly Lesson[];
  readonly host: Host;
  /** An element over the object with this id, for a lesson to point at as `node:<id>`; none if the diagram has no such object. */
  spot?(id: string): HTMLElement | null;
}

const NODE = "node:";

export const createLearn = ({ panel, lessons, host, spot }: LearnOptions) => {
  const lookup = (target: string) =>
    target.startsWith(NODE)
      ? (spot?.(target.slice(NODE.length)) ?? null)
      : document.querySelector<HTMLElement>(`[data-lesson="${CSS.escape(target)}"]`);
  const progress = createProgress();
  const tiles = new Map<string, HTMLElement>();
  const tick = (id: string) => tiles.get(id)?.classList.toggle("done", progress.done(id));

  const grid = document.createElement("div");
  grid.className = "tiles";
  const narrow = document.createElement("p");
  narrow.className = "narrow-note";
  narrow.textContent = "Lessons need a wider screen";
  panel.append(narrow, grid);

  /** The user's own text, kept from the first lesson until they restore it or let it go. */
  let stash: string | undefined;
  let running: { stop(): void } | undefined;
  let stage: Stage | undefined;

  const dismiss = () => {
    stage?.clear();
    stage = undefined;
    stash = undefined;
    host.hold(false);
  };

  const restore = async () => {
    const text = stash;
    stage?.clear();
    stage = undefined;
    stash = undefined;
    if (text !== undefined) await host.replace(text);
    host.hold(false);
  };

  const start = async (lesson: Lesson) => {
    if (running) return;
    stage?.clear();
    stash ??= host.text();
    host.hold(true);
    const gesture = new AbortController();
    const pace = new Pace();
    const current = (stage = createStage());
    const stop = () => gesture.abort();
    running = { stop };
    current.showCaptions(readCaptions());
    const bar = () =>
      current.controls([
        {
          label: pace.paused ? "Resume" : "Pause",
          run() {
            pace.set(!pace.paused);
            bar();
          },
        },
        { label: "Skip step", run: () => pace.skip() },
        { label: "Captions", pressed: readCaptions(), run: () => writeCaptions(!readCaptions()) },
        { label: "Stop", run: stop },
      ]);
    bar();
    const forget = onCaptions((on) => (current.showCaptions(on), bar()));
    // A real click or key from the user ends the lesson. Clicks the lesson makes are not trusted; the bar's own buttons are the user's way to steer.
    const interrupt = (event: Event) => {
      if (event.isTrusted && !(event.target instanceof Element && event.target.closest(".lesson-bar"))) stop();
    };
    document.addEventListener("click", interrupt, true);
    document.addEventListener("keydown", interrupt, true);
    try {
      if ((await play(lesson, { host, stage: current, lookup }, gesture.signal, pace)) === "finished") {
        progress.finish(lesson.id);
        tick(lesson.id);
      }
    } catch (error) {
      console.error(error);
    }
    document.removeEventListener("click", interrupt, true);
    document.removeEventListener("keydown", interrupt, true);
    forget();
    running = undefined;
    // Stopped or finished: the canvas is left as it is, and the user's text can come back.
    current.controls([
      { label: "Restore my diagram", run: () => void restore() },
      { label: "Keep this", run: dismiss },
    ]);
  };

  for (const lesson of lessons) {
    const tile = document.createElement("button");
    tile.type = "button";
    tile.className = "tile lesson-tile";
    tile.dataset["lesson"] = `lesson:${lesson.id}`;
    const icon = document.createElement("span");
    icon.className = "lesson-icon";
    icon.innerHTML = lesson.icon;
    const mark = document.createElement("span");
    mark.className = "lesson-tick";
    mark.textContent = "✓";
    mark.title = "Finished";
    tile.append(icon, lesson.title, mark);
    tiles.set(lesson.id, tile);
    tick(lesson.id);
    tile.addEventListener("click", () => void start(lesson));
    grid.append(tile);
  }
};
