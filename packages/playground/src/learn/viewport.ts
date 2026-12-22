/** Lessons need a wide screen. Keep this in step with the `max-width` of the `.narrow-note` rule in `style.css`. */
export const NARROW = "(max-width: 700px)";

export const isNarrow = (match: (query: string) => { matches: boolean } = (query) => matchMedia(query)) =>
  match(NARROW).matches;
