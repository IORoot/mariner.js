/**
 * `pnpm drive sheet`: contact sheets of the catalogue, for checking models by eye.
 *
 *   pnpm drive sheet                              every type, in every renderer
 *   pnpm drive sheet iphone azure                 types of that name, or in that Library section
 *   pnpm drive sheet aws-lambda --renderers=minimal,tech
 *   pnpm drive sheet text                         a starter type, which is only pictured when asked for
 *   pnpm drive sheet --out=/tmp/sheets            where to put them (default contact-sheets/)
 *
 * It writes, for the types asked for:
 *   <type>.png           the type in each renderer, front and back
 *   all-<renderer>.png   every type, named, at one scale, so that sizes compare. Many types take
 *                        several, by section: all-<renderer>-2.png and on
 *
 * Types and renderers are read from the library itself, so neither is listed here.
 * Lamps are drawn lit and moving parts at rest.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";

/** As many types as an `all` sheet shows and stays readable. */
const PAGE = 40;
/** CSS px. */
const PICTURE = { width: 360, height: 310 };
const LIBRARY = `/@fs${fileURLToPath(new URL("../packages/mariner/src/index.ts", import.meta.url))}`;

/** Runs in the page: draws every picture, and keeps them as `window.sheets`. */
const takePictures = async ({ library, asked, only, picture }) => {
  const { flatShapeNames, getEntityType, librarySections, parse, primitiveNames, render, rendererNames } = await import(
    library
  );
  // The catalogue is what is in a section but isn't a shape or a starter type, unless asked for: products have names.
  const sections = librarySections()
    .map(({ name, types }) => ({
      name,
      types: types.filter(
        (type) =>
          asked.includes(type) || (getEntityType(type).name && ![...primitiveNames, ...flatShapeNames].includes(type)),
      ),
    }))
    .filter(({ types }) => types.length);
  const known = sections.flatMap(({ name, types }) => [name.toLowerCase(), ...types]);
  const wrong = [
    ...asked.filter((word) => !known.includes(word)),
    ...only.filter((name) => !rendererNames().includes(name)),
  ];
  if (wrong.length)
    throw new Error(`No such type, section or renderer: ${wrong.join(", ")}. There are: ${known.join(", ")}`);
  const chosen = sections
    .map(({ name, types }) => ({
      name,
      types: types.filter((type) => !asked.length || asked.includes(type) || asked.includes(name.toLowerCase())),
    }))
    .filter(({ types }) => types.length);
  const renderers = rendererNames().filter((name) => !only.length || only.includes(name));

  const stage = document.createElement("div");
  stage.style.cssText = `position:fixed;left:-10000px;width:${picture.width}px;height:${picture.height}px`;
  document.body.append(stage);
  const view = await render("server a", stage, { labels: false, animate: false });
  const types = [];
  for (const type of chosen.flatMap((section) => section.types)) {
    const { name = type, size, platform, words } = getEntityType(type);
    // Room for a renderer that stands its models on or in something of its own.
    const across = (size.width + size.depth + 4) * Math.SQRT1_2;
    const down = (size.width + size.depth + 4) * 0.41 + (size.height + 5) * 0.82;
    const zoom = Math.min(picture.width / across, picture.height / down) / 8;
    // A new id each time, or the view would move the last one into its place.
    const maps = await Promise.all(
      (platform ? [0] : [0, 180]).map((turn) =>
        parse(`${type} ${type}-${turn}${words ? ` "${words}"` : ""} [rotate: ${turn}]`),
      ),
    );
    types.push({ type, name, zoom, height: size.height, maps, pictures: {} });
  }
  for (const renderer of renderers) {
    for (const { zoom, height, maps, pictures } of types) {
      pictures[renderer] = [];
      for (const map of maps) {
        view.setMap(map, { renderer, labels: false, animate: false });
        view.setCamera({ panX: -(height + 1) / 2, panY: -(height + 1) / 2, zoom, yaw: 0 });
        pictures[renderer].push(URL.createObjectURL(await view.exportPng()));
      }
    }
  }
  window.sheets = { types };
  document.head.innerHTML = `<style>
    body { margin: 0; padding: 20px; width: max-content; height: auto; overflow: visible; display: block;
      background: #fff; color: #222; font: 15px system-ui, sans-serif }
    h1 { font-size: 24px; margin: 0 0 14px } h1 small { font-weight: 400; color: #666 }
    h2 { font-size: 18px; margin: 18px 0 8px }
    figure { margin: 0 } figcaption { font-weight: 600; padding: 5px 0 }
    img { display: block }
    .looks { display: grid; grid-template-columns: repeat(4, max-content); gap: 10px 16px }
    .looks div { display: flex }
    .sections, .types { display: flex; flex-wrap: wrap; align-items: end; gap: 10px }
    .sections { width: 1900px; gap: 0 30px; align-items: stretch }
    section { display: flex; flex-direction: column } .types { flex: 1 }
    .types figure { text-align: center; min-width: 150px }
    .types figcaption { font-size: 14px }
  </style>`;
  return { sections: chosen, renderers };
};

/** Runs in the page: shows one type in every renderer. */
const showType = (type) => {
  const { name, pictures } = window.sheets.types.find((one) => one.type === type);
  const looks = Object.entries(pictures).map(
    ([renderer, [front, back]]) =>
      `<figure><figcaption>${renderer}</figcaption><div><img src="${front}">${
        back ? `<img src="${back}" style="width:200px;align-self:end">` : ""
      }</div></figure>`,
  );
  document.body.innerHTML = `<h1>${name} <small>${type}</small></h1><div class="looks">${looks.join("")}</div>`;
};

/** Runs in the page: shows sections in one renderer, every type at the scale of the most shrunken of all. */
const showRenderer = (renderer, sheet, width) => {
  const { types } = window.sheets;
  const scale = 0.8 * Math.min(...types.map(({ zoom }) => zoom));
  const sections = sheet.map(({ name, types: names }) => {
    const figures = names.map((type) => {
      const { zoom, pictures } = types.find((one) => one.type === type);
      return `<figure><img src="${pictures[renderer][0]}" style="width:${(width * scale) / zoom}px;margin:auto"><figcaption>${type}</figcaption></figure>`;
    });
    return `<section><h2>${name}</h2><div class="types">${figures.join("")}</div></section>`;
  });
  document.body.innerHTML = `<h1>${renderer}</h1><div class="sections">${sections.join("")}</div>`;
};

/** `send` and `evaluate` talk to a page of the playground's server, which is taken over. */
export const contactSheets = async ({ send, evaluate, args }) => {
  const option = (name) =>
    args
      .find((arg) => arg.startsWith(`--${name}=`))
      ?.slice(name.length + 3)
      .trim();
  const out = resolve(option("out") ?? "contact-sheets");
  // Away from the playground, which would go on drawing on a page that the sheets replace.
  const blank = new URL("/package.json", await evaluate("location.href")).href;
  await send("Page.navigate", { url: blank });
  const ready = `location.href === ${JSON.stringify(blank)} && document.readyState === "complete"`;
  // While one page gives way to the next there may be nothing to ask.
  while (!(await evaluate(ready).catch(() => false))) await new Promise((wait) => setTimeout(wait, 50));
  const { sections, renderers } = await evaluate(
    `(${takePictures})(${JSON.stringify({
      library: LIBRARY,
      asked: args.filter((arg) => !arg.startsWith("--")).map((arg) => arg.toLowerCase()),
      only: option("renderers")?.split(",") ?? [],
      picture: PICTURE,
    })})`,
  );
  mkdirSync(out, { recursive: true });
  const write = async (file, show) => {
    const { width, height } = await evaluate(`(async () => {
      ${show};
      await Promise.all([...document.images].map((image) => image.decode()));
      const { right, bottom } = document.body.getBoundingClientRect();
      return { width: Math.ceil(right), height: Math.ceil(bottom) };
    })()`);
    const { data } = await send("Page.captureScreenshot", {
      format: "png",
      captureBeyondViewport: true,
      clip: { x: 0, y: 0, width, height, scale: 1 },
    });
    writeFileSync(join(out, file), Buffer.from(data, "base64"));
  };
  const types = sections.flatMap((section) => section.types);
  for (const type of types) await write(`${type}.png`, `(${showType})(${JSON.stringify(type)})`);
  const pages = [];
  let room = 0;
  for (const section of sections) {
    if (section.types.length > room) {
      pages.push([]);
      room = PAGE;
    }
    pages.at(-1).push(section);
    room -= section.types.length;
  }
  for (const renderer of renderers)
    for (const [i, page] of pages.entries())
      await write(
        `all-${renderer}${i ? `-${i + 1}` : ""}.png`,
        `(${showRenderer})(${JSON.stringify(renderer)}, ${JSON.stringify(page)}, ${PICTURE.width})`,
      );
  console.log(`${types.length} types in ${renderers.length} renderers: ${out}`);
};
