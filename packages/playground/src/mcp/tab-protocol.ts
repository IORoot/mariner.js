/** What the dev server and a tab say to each other. Used by both, so nothing here may need Node or the DOM. */
import type { ArrangeMethod, Camera } from "mariner-js";
import type { Rewrite } from "./source.ts";

export const TAB_PATH = "/__mariner/tab";

/** `angle` is applied first, so the others can adjust it. */
export interface CameraChange {
  readonly angle?: "iso" | "top";
  readonly panX?: number;
  readonly panY?: number;
  readonly zoom?: number;
  readonly yaw?: number;
}

/**
 * What a tab can be asked to do: a new command is a line here, a function in the
 * tab (`connectTab`'s, which the type checker asks for) and a tool that asks it.
 */
export interface TabCommands {
  read(args: Record<string, never>): { source: string };
  write(args: { revision: string; rewrite: Rewrite }): { revision: string };
  /** The diagram on screen as a base64 PNG; `problem` is why it isn't of the Source as it now is. */
  picture(args: Record<string, never>): { png: string; problem?: string };
  /** Sets what is given and leaves the rest; says where the Camera then is. */
  camera(args: CameraChange): { camera: Camera };
  /** Empty for the one the Source asks for. */
  renderer(args: { renderer: string }): Record<string, never>;
  relayout(args: Record<string, never>): Record<string, never>;
  /** These Nodes, or with none all on screen. It is written into the Source. */
  arrange(args: { method: ArrangeMethod; ids: readonly string[]; spacing?: number }): { revision: string };
  /** A Node or Link; empty for nothing. */
  select(args: { id: string }): Record<string, never>;
  focus(args: { id: string }): { camera: Camera };
  /** Says which Platforms are then Collapsed. */
  collapse(args: { ids: readonly string[]; collapsed: boolean }): { collapsed: readonly string[] };
}

export type ToTab = {
  readonly [Name in keyof TabCommands]: {
    readonly id: number;
    readonly command: Name;
    readonly args: Parameters<TabCommands[Name]>[0];
  };
}[keyof TabCommands];

/** When the tab was last focused (0 if never), or the answer to a command. */
export type FromTab =
  | { readonly focused: number }
  | { readonly id: number; readonly result: unknown }
  | { readonly id: number; readonly error: string };
