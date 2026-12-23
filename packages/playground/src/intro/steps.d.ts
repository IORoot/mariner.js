declare module "*.mariner?steps" {
  const typed: { readonly source: string; readonly steps: readonly import("./steps-plugin.ts").Step[] };
  export default typed;
}
