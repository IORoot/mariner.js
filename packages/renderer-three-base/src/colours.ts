/** Which of a theme's colours a thing is drawn in, by palette name. */
import type { Theme } from "@infrastructuremap/core";

/** The theme's colour for a role of an entity type. */
export const roleName = ({ roles }: Theme, type: string, role: string): string =>
  roles[`${type}.${role}`] ?? roles[role] ?? roles[`${type}.body`] ?? roles.body!;

/** The body colour of a type drawn as a plain box: the theme's own, else one that is stable per type. */
export const boxName = ({ roles, boxes }: Theme, type: string): string => {
  let hash = 0;
  for (const char of type) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
  return roles[`${type}.body`] ?? boxes[hash % boxes.length]!;
};
