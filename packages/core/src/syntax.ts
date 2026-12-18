/** What the parser produces: the Source's statements, before layout. */
export interface Document {
  readonly nodes: readonly NodeStatement[];
}

export interface NodeStatement {
  readonly type: Token;
  readonly id: Token;
  /** `text` is the label without its quotes; the span includes them. */
  readonly label?: Token;
}

export interface Token {
  readonly text: string;
  /** Character offsets into the Source, end exclusive. View edits need these. */
  readonly start: number;
  readonly end: number;
}
