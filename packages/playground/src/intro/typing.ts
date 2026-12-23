/**
 * The Source the intro types: a span per character, coloured, with when each one lands. A person's
 * pace at first, then faster and faster. After HyperFrames' `code-typing` block.
 */

/** Seconds a character takes at the start, and once at full speed, before all are scaled to fit. */
const SLOWEST = 0.062;
const FASTEST = 0.0035;
/** How far through the text full speed is reached. */
const FULL_SPEED_AT = 0.75;
/** How many characters' time a new line takes. */
const NEW_LINE = 7;

const TOKENS: readonly (readonly [RegExp, string])[] = [
  [/^"[^"]*"/, "text"],
  [/^(-->|---)/, "link"],
  [/^\[[^\]]*\]/, "quiet"],
  [/^[\w-]+/, "word"],
  [/^./, "quiet"],
];

/** How many of `times`, which ascend, have come by `t`. */
export const countBy = (times: readonly number[], t: number): number => {
  let low = 0;
  let high = times.length;
  while (low < high) {
    const middle = (low + high) >> 1;
    if (times[middle]! <= t) low = middle + 1;
    else high = middle;
  }
  return low;
};

/** Writes `source` into `code`, unseen, to be typed between `start` and `start + seconds`. */
export const createTyping = (code: HTMLElement, source: string, start: number, seconds: number) => {
  const characters: { readonly span: HTMLElement; readonly line: number }[] = [];
  const lines = source.split("\n");
  const elements = lines.map((text, line) => {
    const element = document.createElement("div");
    const isLink = /-->|---/.test(text);
    let first = true;
    for (let rest = text; rest; ) {
      const [pattern, kind] = TOKENS.find(([pattern]) => pattern.test(rest))!;
      const token = pattern.exec(rest)![0];
      const colour = kind !== "word" ? kind : first && !isLink ? "type" : "id";
      if (kind === "word") first = false;
      for (const character of token) {
        const span = document.createElement("span");
        span.className = `intro-${colour}`;
        span.textContent = character;
        element.append(span);
        characters.push({ span, line });
      }
      rest = rest.slice(token.length);
    }
    return element;
  });
  const caret = document.createElement("i");
  code.replaceChildren(...elements, caret);

  let total = 0;
  const reached = characters.map(({ line }, index) => {
    const pace = SLOWEST * (FASTEST / SLOWEST) ** Math.min(1, index / characters.length / FULL_SPEED_AT);
    total += pace * (index > 0 && characters[index - 1]!.line !== line ? NEW_LINE : 1);
    return total;
  });
  const times = reached.map((time) => start + (time / total) * seconds);
  /** When each line is finished. */
  const lineTimes = lines.map((_, line) => times[characters.findLastIndex((character) => character.line === line)]!);

  /** How many lines are typed at `t`, and part of the next. */
  const lineAt = (t: number) => {
    const done = countBy(lineTimes, t);
    const from = lineTimes[done - 1] ?? 0;
    const to = lineTimes[done];
    return to === undefined ? lines.length - 1 : done + Math.max(0, (t - from) / (to - from));
  };

  let shown = 0;
  return {
    lineTimes,
    draw(t: number) {
      const count = countBy(times, t);
      while (shown < count) characters[shown++]!.span.style.visibility = "visible";
      while (shown > count) characters[--shown]!.span.style.visibility = "";
      const { span, line } = characters[Math.max(0, count - 1)]!;
      const height = elements[0]!.getBoundingClientRect().height;
      caret.style.transform = `translate(${span.offsetLeft + (count ? span.offsetWidth : 0)}px, ${line * height}px)`;
      // It blinks only while nothing is being typed.
      caret.style.opacity = (count > 0 && count < characters.length) || (t * 1.6) % 1 < 0.5 ? "1" : "0";
      // The text rides up once the caret is low in the panel: an average over a moment, so that it never jumps.
      let sum = 0;
      for (let part = 0; part < 9; part++) sum += lineAt(t - 0.3 + part * 0.075);
      const rise = Math.max(0, (sum / 9 + 1.6) * height - code.parentElement!.clientHeight * 0.72);
      code.style.transform = `translateY(${-rise}px)`;
    },
  };
};
