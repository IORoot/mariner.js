/** Source for a diagram of exactly `count` nodes, to check the 300-node target. */
const TYPES = ["server", "database", "cache", "server"];
const PER_SUBNET = 8;
/** Subnets linked side by side. Linking them all gives one very long strip, none a tall one. */
const PER_ROW = 4;

export const generateSource = (count: number): string => {
  const nodes: string[] = [];
  const links: string[] = [];
  let made = 0;
  let previous: string | undefined;
  for (let group = 0; made < count; group++) {
    // A region and its subnet are nodes too; too few left for both and a leaf go unnested.
    const nested = count - made > 2;
    if (nested) {
      nodes.push(`region r${group} "Region ${group}" {`, `subnet s${group} {`);
      made += 2;
    }
    const first = made;
    for (let n = 0; n < PER_SUBNET && made < count; n++, made++) {
      nodes.push(`${TYPES[n % TYPES.length]} n${made}`);
      if (made > first) links.push(`n${made - 1} --> n${made}${n === 1 ? " : HTTPS" : ""}`);
    }
    if (nested) nodes.push("}", "}");
    if (previous && group % PER_ROW !== 0) links.push(`${previous} --- n${first}`);
    previous = `n${first}`;
  }
  return [...nodes, ...links].join("\n");
};
