import { expect, test } from "vitest";
import { render } from "../src/index.ts";

/** Just enough DOM to see what `render` puts in the element; tests run in Node. */
interface FakeNode {
  style: object;
  textContent: string;
  children: FakeNode[];
  setAttribute(): void;
  append(...added: FakeNode[]): void;
}

const createElement = (): FakeNode => ({
  style: {},
  textContent: "",
  children: [],
  setAttribute() {},
  append(...added) {
    this.children.push(...added);
  },
});

const fakeElement = () => {
  const element = Object.assign(createElement(), {
    ownerDocument: { createElement },
    querySelector: () => null,
    replaceChildren(...next: FakeNode[]) {
      element.children = next;
    },
  });
  return element;
};

test("shows an error box for bad text instead of throwing", async () => {
  const element = fakeElement();

  await expect(render("server", element as unknown as HTMLElement)).resolves.toBeUndefined();

  expect(element.children).toHaveLength(1);
  expect(element.children[0]!.children.map((child) => child.textContent)).toEqual([
    "Diagram error",
    '1:7: Expected an id after "server"',
  ]);

  // The header picks the renderer.
  await render("%%{ renderer: nope }%%\nserver a", element as unknown as HTMLElement);
  expect(element.children[0]!.children[1]!.textContent).toBe('Unknown renderer "nope"');
});
