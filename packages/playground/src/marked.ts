/** The editor's mark on the lines that write what is selected in the diagram. */
import { StateEffect, StateField } from "@codemirror/state";
import { Decoration, type DecorationSet, EditorView } from "@codemirror/view";

export interface Span {
  readonly start: number;
  readonly end: number;
}

const set = StateEffect.define<Span | undefined>();
const line = Decoration.line({ class: "cm-selected-element" });

const field = StateField.define<DecorationSet>({
  create: () => Decoration.none,
  update(marks, transaction) {
    for (const effect of transaction.effects) {
      if (!effect.is(set)) continue;
      const span = effect.value;
      if (!span) return Decoration.none;
      const { doc } = transaction.state;
      const [first, last] = [doc.lineAt(span.start).number, doc.lineAt(span.end).number];
      return Decoration.set(Array.from({ length: last - first + 1 }, (_, i) => line.range(doc.line(first + i).from)));
    }
    return marks.map(transaction.changes);
  },
  provide: (from) => EditorView.decorations.from(from),
});

export const marked = [field, EditorView.baseTheme({ ".cm-line.cm-selected-element": { backgroundColor: "#ffe58a" } })];

/** Marks the lines of `span`, or nothing, and brings its first line into view. */
export const mark = (editor: EditorView, span: Span | undefined) => {
  editor.dispatch({
    effects: [set.of(span), ...(span ? [EditorView.scrollIntoView(span.start, { y: "nearest", yMargin: 60 })] : [])],
  });
};
