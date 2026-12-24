import { expect, test, vi } from "vitest";
import { type MarinerMap, parse, toCopy } from "mariner-js/parsing";
import {
  createBackgroundParse,
  createParseInTurn,
  NOTE_MS,
  PICTURE_MS,
  type ParseWorker,
} from "../src/background-parse.ts";
import { type Answer, answerTo, type Question, READY } from "../src/parse-messages.ts";

const noMemory = { nudges: new Map(), shifts: new Map(), anchors: new Map() };

/** Stands in for a worker: says nothing until told to, and takes and gives copies, as another thread does. */
const standIn = () => {
  const asked: Question[] = [];
  const worker = {
    asked,
    ended: false,
    onmessage: null as ((event: { data: unknown }) => void) | null,
    onerror: null as ((event: { message: string }) => void) | null,
    onmessageerror: null as (() => void) | null,
    postMessage: (question: Question) => void asked.push(structuredClone(question)),
    terminate() {
      worker.ended = true;
    },
    say: (data: Answer | typeof READY) => worker.onmessage!({ data: structuredClone(data) }),
    ready: () => worker.say(READY),
    answer: async () => worker.say(await answerTo(asked.at(-1)!)),
  };
  return worker;
};

const setUp = () => {
  const workers: ReturnType<typeof standIn>[] = [];
  const start = vi.fn(() => {
    const worker = standIn();
    workers.push(worker);
    return worker as unknown as ParseWorker;
  });
  const onPage = vi.fn(parse);
  const waiting = vi.fn();
  return { workers, start, onPage, waiting, ask: createBackgroundParse({ start, onPage, waiting }) };
};

test("a worker is asked once it is ready, and what a layout remembers goes there and back", async () => {
  const { ask, workers, onPage } = setUp();
  const nudged = "server a [nudge: 5,5]\nserver b\na --> b";
  const first = ask(nudged);
  expect(workers[0]!.asked).toEqual([]);
  workers[0]!.ready();
  await workers[0]!.answer();
  const map = (await first)!;
  expect(map).toEqual(await parse(nudged));

  const second = ask(nudged.replace("server b", 'server b "Web"'), map);
  await workers[0]!.answer();
  const edited = (await second)!;
  const places = ({ nodes }: MarinerMap) => nodes.map(({ position }) => position);
  expect(places(edited)).toEqual(places(map));
  expect(toCopy(edited).timings!.statesSearched).toBe(0);
  // One worker did both.
  expect(workers).toHaveLength(1);
  expect(onPage).not.toHaveBeenCalled();
});

test("newer text ends the layout under way, whose promise still settles", async () => {
  const { ask, workers } = setUp();
  // A worker that is still starting has nothing to end.
  const unsent = ask("server a");
  const old = ask("server b");
  expect(await unsent).toBeUndefined();
  workers[0]!.ready();
  expect(workers[0]!.asked.map(({ source }) => source)).toEqual(["server b"]);

  const latest = ask("server c");
  expect(await old).toBeUndefined();
  expect(workers.map(({ ended }) => ended)).toEqual([true, false]);
  // An answer already on its way when it was ended is not taken for the new one's.
  await workers[0]!.answer();
  workers[1]!.ready();
  await workers[1]!.answer();
  expect((await latest)!.nodes[0]!.id).toBe("c");
});

test("asking again for what is under way waits for it, and a fresh layout is another thing", async () => {
  const { ask, workers } = setUp();
  const previous = await parse("server a");
  const first = ask("server a", previous);
  workers[0]!.ready();
  const again = ask("server a", previous);
  expect(workers[0]!.asked).toHaveLength(1);
  await workers[0]!.answer();
  expect(await again).toBe(await first);

  void ask("server a", previous);
  void ask("server a");
  expect(workers.map(({ ended }) => ended)).toEqual([true, false]);
});

test("a mistake in the text rejects with the same error as on the page, and the worker goes on", async () => {
  const { ask, workers } = setUp();
  for (const source of ["server a\na --> nope", "sevrer a"]) {
    const asked = ask(source);
    workers[0]!.ready();
    await workers[0]!.answer();
    const error = await asked.catch((thrown: unknown) => thrown);
    const expected = await parse(source).catch((thrown: unknown) => thrown);
    expect(error).toBeInstanceOf((expected as Error).constructor);
    expect(error).toEqual(expected);
  }
  expect(workers).toHaveLength(1);
});

test("the page parses if a worker can't be started, then and from then on", async () => {
  const refused = setUp();
  refused.start.mockImplementation(() => {
    throw new Error("No workers here");
  });
  expect((await refused.ask("server a"))!.nodes[0]!.id).toBe("a");
  // Here too only the latest is of use.
  const [old, latest] = [refused.ask("server b"), refused.ask("server c")];
  expect(await old).toBeUndefined();
  expect((await latest)!.nodes[0]!.id).toBe("c");
  await expect(refused.ask("sevrer a")).rejects.toThrow('Unknown entity type "sevrer"');
  expect(refused.start).toHaveBeenCalledTimes(1);

  // One whose script doesn't load says so later.
  const broken = setUp();
  const asked = broken.ask("server a");
  broken.workers[0]!.onerror!({ message: "" });
  expect((await asked)!.nodes[0]!.id).toBe("a");
  await broken.ask("server a");
  expect(broken.start).toHaveBeenCalledTimes(1);
});

test("a worker that fails at a layout rejects it, and another takes the next", async () => {
  const { ask, workers, onPage } = setUp();
  const asked = ask("server a");
  workers[0]!.ready();
  workers[0]!.onerror!({ message: "Out of memory" });
  await expect(asked).rejects.toThrow("Out of memory");
  const next = ask("server a");
  workers[1]!.ready();
  await workers[1]!.answer();
  expect((await next)!.nodes[0]!.id).toBe("a");

  // An answer that can't be read is as good as none.
  const garbled = ask("server b");
  workers[1]!.onmessageerror!();
  await expect(garbled).rejects.toThrow("The layout stopped");
  const after = ask("server b");
  workers[2]!.ready();
  await workers[2]!.answer();
  expect((await after)!.nodes[0]!.id).toBe("b");
  // What stopped a worker could stop the page.
  expect(onPage).not.toHaveBeenCalled();
});

test("a picture whose worker dies without a word is given up on, and the next goes ahead", async () => {
  vi.useFakeTimers();
  const { workers, start, onPage } = setUp();
  const inTurn = createParseInTurn({ start, onPage });
  const wanted = () => true;
  // One stuck at its layout, and one that never starts.
  const stuck = [inTurn("server a", wanted), inTurn("server b", wanted)].map((parsed) => parsed.catch(String));
  const unwanted = inTurn("server c", () => false);
  const last = inTurn("server d", wanted);
  await vi.advanceTimersByTimeAsync(0);
  workers[0]!.ready();
  await vi.advanceTimersByTimeAsync(PICTURE_MS - 1);
  expect(workers).toHaveLength(1);
  await vi.advanceTimersByTimeAsync(1);
  expect(workers.map(({ ended }) => ended)).toEqual([true, false]);
  await vi.advanceTimersByTimeAsync(PICTURE_MS);
  expect(await Promise.all(stuck)).toEqual([expect.stringContaining("too long"), expect.stringContaining("too long")]);
  expect(await unwanted).toBeUndefined();
  vi.useRealTimers();
  workers[2]!.ready();
  await workers[2]!.answer();
  expect((await last)!.nodes[0]!.id).toBe("d");
});

test("only a wait of some length is told of, once, however often the text changes in it", async () => {
  vi.useFakeTimers();
  const { ask, workers, waiting } = setUp();
  const answer: Answer = { map: { map: { version: 1, nodes: [], links: [] }, memory: noMemory } };
  const quick = ask("server a");
  workers[0]!.ready();
  vi.advanceTimersByTime(NOTE_MS - 1);
  workers[0]!.say(answer);
  await quick;
  vi.advanceTimersByTime(NOTE_MS);
  expect(waiting).not.toHaveBeenCalled();

  void ask("server a");
  vi.advanceTimersByTime(NOTE_MS - 1);
  const latest = ask("server b");
  vi.advanceTimersByTime(1);
  expect(waiting.mock.calls).toEqual([[true]]);
  workers[1]!.ready();
  workers[1]!.say(answer);
  await latest;
  expect(waiting.mock.calls).toEqual([[true], [false]]);
  vi.useRealTimers();
});
