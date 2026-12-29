/** Counts changes to what is registered: they change how a Map is drawn without changing the Map. */
let revision = 0;

/** Call when anything a drawing looks up by name changes. */
export const revise = (): void => void revision++;

/** While this is the same, so is what every name stands for. */
export const registryRevision = (): number => revision;
