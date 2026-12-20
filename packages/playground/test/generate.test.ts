import { parse } from "mariner-js";
import { expect, test } from "vitest";
import { generateSource } from "../src/generate.ts";

test("generates a nested, linked diagram of exactly the size asked for", async () => {
  const map = await parse(generateSource(300));

  expect(map.nodes).toHaveLength(300);
  expect(map.nodes.some((node) => node.parent !== undefined)).toBe(true);
  expect(map.links.length).toBeGreaterThan(200);
}, 30_000);
