/**
 * A developer tool, not a test: drives the playground in headless Chrome.
 *
 *   pnpm drive smoke        every renderer in turn; fails on any console error or warning,
 *                           or a layout that doesn't come
 *   pnpm drive library      times the Library's pictures in a production build, opened as soon as the
 *                           diagram appears and again 3 seconds later, each on a first visit, and
 *                           on later visits, with the pictures saved
 *                           (add --built=<folder> to time a build made earlier, say of another commit)
 *   pnpm drive sheet        pictures every type in the catalogue in every renderer, for checking models by
 *                           eye: see `scripts/sheet.mjs`, which takes types and renderers to keep to
 *   pnpm drive steps.json   runs the steps, printing what `eval` returns
 *
 * The playground opens with its welcome modal over it: { "key": "Escape" } closes it.
 *
 * Steps, each an object with one of:
 *   { "source": "server a" }          replaces the editor's text
 *   { "renderer": "minimal" }          picks in the sidebar ("" for "from text")
 *   { "click": [x, y], "mods": ["meta"] }
 *   { "drag": [x1, y1, x2, y2] }
 *   { "hover": [x, y] }
 *   { "key": "ArrowRight", "mods": ["shift"] }   also "Delete", "a", "z"
 *   { "eval": "document.title" }      may return a promise
 *   { "wait": 500 }                   milliseconds
 *   { "grant": ["clipboardReadWrite", "clipboardSanitizedWrite"] }   permissions, by their DevTools names;
 *                                      without these two the page may not copy
 *   { "shot": "out.png" }             a screenshot, relative to where this is run
 *
 * It serves its own playground, so one already running is left alone. Set CHROME
 * to use a particular browser.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build, createServer, preview } from "vite";
import { contactSheets } from "./sheet.mjs";

const task = process.argv[2];
if (!task) {
  console.error("Usage: pnpm drive smoke | library | sheet | <steps.json>");
  process.exit(2);
}

const findChrome = () => {
  if (process.env.CHROME) return process.env.CHROME;
  const cache = join(homedir(), "Library/Caches/ms-playwright");
  for (const build of existsSync(cache)
    ? readdirSync(cache).filter((d) => d.startsWith("chromium_headless_shell-"))
    : []) {
    const folder = readdirSync(join(cache, build)).find((d) => d.startsWith("chrome-"));
    if (folder) return join(cache, build, folder, "chrome-headless-shell");
  }
  const installed = [
    "/Applications/Google Chrome.app/Contents/MacOS/Google Chrome",
    "/usr/bin/google-chrome",
    "/usr/bin/chromium",
  ];
  const found = installed.find((path) => existsSync(path));
  if (!found) throw new Error("No Chrome found: set CHROME to its path");
  return found;
};

const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

const profile = mkdtempSync(join(tmpdir(), "mariner-drive-"));
const root = fileURLToPath(new URL("../packages/playground", import.meta.url));

/** Serves a production build: the one named by --built, or a new one kept out of the way. */
const serveBuilt = async () => {
  const built = process.argv.find((arg) => arg.startsWith("--built="))?.slice(8);
  const outDir = built ? resolve(built) : join(profile, "build");
  if (!built) await build({ root, logLevel: "error", build: { outDir } });
  return preview({ root, logLevel: "error", build: { outDir }, preview: { port: 5199 } });
};
const serveSource = async () => (await createServer({ root, logLevel: "error" })).listen(5199);
const server = await (task === "library" ? serveBuilt() : serveSource());
const url = server.resolvedUrls.local[0];

const chrome = spawn(
  findChrome(),
  [
    "--headless",
    "--remote-debugging-port=0",
    "--use-angle=default",
    "--enable-unsafe-swiftshader",
    `--user-data-dir=${profile}`,
    "about:blank",
  ],
  { stdio: "ignore" },
);
const problems = [];

try {
  // Chrome writes the port it chose into its profile.
  const portFile = join(profile, "DevToolsActivePort");
  for (let i = 0; i < 100 && !existsSync(portFile); i++) await sleep(100);
  const port = readFileSync(portFile, "utf8").split("\n")[0];
  const pages = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const socket = new WebSocket(pages.find((page) => page.type === "page").webSocketDebuggerUrl);
  await new Promise((resolve) => (socket.onopen = resolve));

  let id = 0;
  const pending = new Map();
  socket.onmessage = ({ data }) => {
    const message = JSON.parse(data);
    pending.get(message.id)?.(message);
    if (message.method === "Runtime.exceptionThrown") {
      const { exception, text } = message.params.exceptionDetails;
      problems.push(exception?.description ?? text);
    }
    if (message.method === "Runtime.consoleAPICalled" && ["error", "warning"].includes(message.params.type)) {
      problems.push(message.params.args.map((arg) => arg.value ?? arg.description).join(" "));
    }
  };
  const send = (method, params = {}) =>
    new Promise((resolve, reject) => {
      pending.set(++id, ({ error, result }) =>
        error ? reject(new Error(`${method}: ${error.message}`)) : resolve(result),
      );
      socket.send(JSON.stringify({ id, method, params }));
    });
  const evaluate = async (expression) => {
    const { result, exceptionDetails } = await send("Runtime.evaluate", {
      expression,
      awaitPromise: true,
      returnByValue: true,
    });
    if (exceptionDetails) throw new Error(exceptionDetails.exception?.description ?? exceptionDetails.text);
    return result.value;
  };

  await send("Runtime.enable");
  await send("Emulation.setDeviceMetricsOverride", { width: 1400, height: 850, deviceScaleFactor: 1, mobile: false });
  await send("Page.navigate", { url });
  for (let i = 0; i < 100 && !(await evaluate("!!document.querySelector('#view canvas')")); i++) await sleep(100);

  const MODS = { alt: 1, ctrl: 2, meta: 4, shift: 8 };
  const modifiers = (names = []) => names.reduce((sum, name) => sum | MODS[name], 0);
  const KEYS = { ArrowLeft: 37, ArrowUp: 38, ArrowRight: 39, ArrowDown: 40, Delete: 46, Backspace: 8, Escape: 27 };
  const mouse = (type, x, y, buttons, mods) =>
    send("Input.dispatchMouseEvent", {
      type,
      x,
      y,
      button: type === "mouseMoved" && !buttons ? "none" : "left",
      buttons,
      modifiers: mods,
      clickCount: 1,
    });
  const pick = (name) =>
    evaluate(
      `(()=>{const s=document.querySelector('#renderer');s.value=${JSON.stringify(name)};s.dispatchEvent(new Event('change'))})()`,
    );

  const run = async (step) => {
    const mods = modifiers(step.mods);
    if (step.source !== undefined) {
      await evaluate(
        `(()=>{document.querySelector('.cm-content').focus();document.execCommand('selectAll');document.execCommand('insertText',false,${JSON.stringify(step.source)})})()`,
      );
      await sleep(1200);
    } else if (step.renderer !== undefined) {
      await pick(step.renderer);
      await sleep(1200);
    } else if (step.click) {
      const [x, y] = step.click;
      await mouse("mouseMoved", x, y, 0, mods);
      await mouse("mousePressed", x, y, 1, mods);
      await mouse("mouseReleased", x, y, 0, mods);
      await sleep(400);
    } else if (step.hover) {
      await mouse("mouseMoved", ...step.hover, 0, mods);
      await sleep(400);
    } else if (step.drag) {
      const [x1, y1, x2, y2] = step.drag;
      await mouse("mouseMoved", x1, y1, 0, mods);
      await mouse("mousePressed", x1, y1, 1, mods);
      for (let i = 1; i <= 8; i++)
        await mouse("mouseMoved", x1 + ((x2 - x1) * i) / 8, y1 + ((y2 - y1) * i) / 8, 1, mods);
      await mouse("mouseReleased", x2, y2, 0, mods);
      await sleep(900);
    } else if (step.key) {
      const code = KEYS[step.key] ?? step.key.toUpperCase().charCodeAt(0);
      for (const type of ["rawKeyDown", "keyUp"])
        await send("Input.dispatchKeyEvent", { type, key: step.key, windowsVirtualKeyCode: code, modifiers: mods });
      await sleep(900);
    } else if (step.eval) {
      console.log(JSON.stringify(await evaluate(step.eval)));
    } else if (step.wait) {
      await sleep(step.wait);
    } else if (step.grant) {
      await send("Browser.grantPermissions", { permissions: step.grant });
    } else if (step.shot) {
      writeFileSync(step.shot, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    } else throw new Error(`Unknown step ${JSON.stringify(step)}`);
  };

  /** Draws a diagram with Levels in a view of its own, and switches it: only a browser can take the fade's picture. */
  const switchLevels = async () => {
    const repo = fileURLToPath(new URL("..", import.meta.url));
    const source = readFileSync(join(repo, "packages/core/test/examples/levels.mariner"), "utf8");
    const failures = await evaluate(`(async () => {
      const { render } = await import("/@fs${repo}packages/mariner/src/index.ts");
      const element = document.body.appendChild(document.createElement("div"));
      Object.assign(element.style, { position: "fixed", inset: "0 auto auto 0", width: "600px", height: "400px" });
      const view = await render(${JSON.stringify(source)}, element);
      if (!view) return [element.textContent];
      const failures = [];
      const fades = () => [...element.querySelectorAll('[data-mariner="fade"]')];
      const spot = (node) => JSON.stringify(node?.getBoundingClientRect());
      for (const [level, layer] of [[0, 1], [1, 0], [0, 0]]) {
        await view.show(level, layer);
        const [picture] = fades();
        const duration = picture?.getAnimations()[0]?.effect.getTiming().duration;
        if (duration !== 200) failures.push("No 200 ms fade to " + level + "," + layer);
        if (spot(picture) !== spot(element.querySelector("canvas"))) failures.push("The fade is not over the diagram");
        for (let i = 0; i < 100 && fades().length; i++) await new Promise((done) => setTimeout(done, 50));
        if (fades().length) failures.push("The picture stays after fading");
      }
      view.dispose();
      element.remove();
      return failures;
    })()`);
    problems.push(...failures);
    console.log(`${failures.length ? "FAIL" : "ok  "} levels and layers`);
  };

  if (task === "smoke") {
    const names = await evaluate("[...document.querySelector('#renderer').options].map(o=>o.value).filter(Boolean)");
    for (const name of names) {
      const before = problems.length;
      await pick(name);
      // Long enough for a frame or two of animation, which compiles the traffic shader.
      await sleep(800);
      const status = await evaluate("document.querySelector('#status').textContent");
      if (status) problems.push(status);
      if (!(await evaluate("document.querySelector('#laying-out').hidden"))) problems.push(`${name}: never laid out`);
      console.log(`${problems.length === before ? "ok  " : "FAIL"} ${name}`);
    }
    await switchLevels();
  } else if (task === "library") {
    const RUNS = 5;
    /** Opens the Library `wait` ms after the diagram appears. Resolves to the ms from then until its pictures are in. */
    const timed = (wait) => `(async () => {
      const frame = () => new Promise(requestAnimationFrame);
      while (!document.querySelector("#view canvas")) {
        if (performance.now() > 20000) throw new Error("The diagram never appeared");
        await frame();
      }
      await new Promise((done) => setTimeout(done, ${wait}));
      // The welcome modal of a first visit takes pictures of its own.
      document.querySelector("#welcome")?.close();
      const list = document.querySelector("#library");
      const start = performance.now();
      document.querySelector("#tab-library").click();
      const { top, bottom } = list.getBoundingClientRect();
      const open = [...list.querySelectorAll("img")].filter((image) => image.offsetParent);
      const inSight = open.filter((image) => {
        const box = image.getBoundingClientRect();
        return box.bottom > top && box.top < bottom;
      });
      const shown = async (images) => {
        while (!images.every((image) => image.naturalWidth)) {
          if (performance.now() - start > 20000) throw new Error("The Library's pictures never came");
          await frame();
        }
        return Math.round(performance.now() - start);
      };
      return { count: inSight.length, inSight: await shown(inSight), all: await shown(open), open: open.length };
    })()`;
    const visit = async (wait) => {
      await send("Page.navigate", { url });
      return evaluate(timed(wait));
    };
    const leave = () => send("Page.navigate", { url: "about:blank" });
    const forget = () => send("Storage.clearDataForOrigin", { origin: new URL(url).origin, storageTypes: "all" });
    for (const { wait, saved } of [{ wait: 0 }, { wait: 3000 }, { wait: 0, saved: true }]) {
      const runs = [];
      if (saved) {
        await leave();
        await forget();
        await visit(0);
        // Time for the last of them to be saved.
        await sleep(1000);
      }
      for (let i = 0; i < RUNS; i++) {
        await leave();
        if (!saved) await forget();
        runs.push(await visit(wait));
      }
      const spread = (key) => {
        const times = runs.map((run) => run[key]).sort((a, b) => a - b);
        return `${times[RUNS >> 1]} ms (${times[0]} to ${times.at(-1)})`;
      };
      const visits = saved ? "a later visit" : "a first visit";
      console.log(`Opened ${wait} ms after the diagram on ${visits}, median of ${RUNS} (spread):`);
      console.log(`  ${runs[0].count} pictures in sight: ${spread("inSight")}`);
      console.log(`  all ${runs[0].open} in open sections: ${spread("all")}`);
    }
  } else if (task === "sheet") {
    await contactSheets({ send, evaluate, args: process.argv.slice(3) });
  } else {
    for (const step of JSON.parse(readFileSync(task, "utf8"))) await run(step);
  }
} finally {
  chrome.kill();
  await new Promise((resolve) => chrome.once("exit", resolve));
  rmSync(profile, { recursive: true, force: true });
  await server.close();
}

if (problems.length) {
  console.error(`\n${problems.length} problem(s):\n${[...new Set(problems)].join("\n")}`);
  process.exitCode = 1;
}
