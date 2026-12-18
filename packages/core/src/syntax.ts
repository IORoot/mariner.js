/** What the parser produces: the Source's statements, before layout. */
export interface Document {
  readonly nodes: readonly NodeStatement[];
  readonly links: readonly LinkStatement[];
}

export interface NodeStatement {
  readonly type: Token;
  readonly id: Token;
  /** `text` is the label without its quotes; the span includes them. */
  readonly label?: Token;
  /** Id of the node whose braces this statement sits in. */
  readonly parent?: string;
}

export interface LinkStatement {
  readonly from: Token;
  readonly operator: Token & { readonly text: LinkOperator };
  readonly to: Token;
  /** As for `NodeStatement.label`; the quotes are optional on links. */
  readonly label?: Token;
  readonly color?: Token;
}

export type LinkOperator = "-->" | "<-->" | "---" | "-.->" | "==>";

export interface Token {
  readonly text: string;
  /** Character offsets into the Source, end exclusive. View edits need these. */
  readonly start: number;
  readonly end: number;
}
