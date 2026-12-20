/** The editor's mark on the lines that write what is selected in the diagram. */
import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

export interface Span {
  readonly start: number;
  readonly end: number;
}

const set = StateEffect.define<readonly Span[]>();
const line = Decoration.line({ class: "cm-selected-element" });

const field = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, transaction) {
    for (const effect of transaction.effects) {
      if (!effect.is(set)) continue;
      const { doc } = transaction.state;
      const lines = new Set<number>();
      for (const { start, end } of effect.value) {
        for (let at = doc.lineAt(start).number; at <= doc.lineAt(end).number; at++) lines.add(at);
      }
      return Decoration.set([...lines].sort((a, b) => a - b).map((at) => line.range(doc.line(at).from)));
    }
    return marks.map(transaction.changes);
  },
  provide: (from) => EditorView.decorations.from(from),
});

export const marked = [field, EditorView.baseTheme({ ".cm-line.cm-selected-element": { backgroundColor: "#ffe58a" } })];

/** Marks the lines of `spans`, and only those, and brings the first into view. */
export const mark = (editor: EditorView, spans: readonly Span[]) => {
  editor.dispatch({
    effects: [
      set.of(spans),
      ...(spans[0] ? [EditorView.scrollIntoView(spans[0].start, { y: "nearest", yMargin: 60 })] : []),
    ],
  });
};
