/**
 * A developer tool, not a test: drives the playground in headless Chrome.
 *
 *   pnpm drive smoke        every renderer in turn; fails on any console error or warning
 *   pnpm drive lessons      plays every Learn lesson; fails on console errors, a missing data-lesson
 *                           target, or final source text that differs from packages/playground/lesson-snapshots
 *                           (add --update to write the snapshots). A waitForUser step is met with real
 *                           input: a click on its target, or for "edit" a drag from it to the canvas
 *                           (typing, when the target is the editor).
 *   pnpm drive steps.json   runs the steps, printing what `eval` returns
 *
 * Steps, each an object with one of:
 *   { "source": "server a" }          replaces the editor's text
 *   { "renderer": "sketch" }          picks in the sidebar ("" for "from text")
 *   { "click": [x, y], "mods": ["meta"] }
 *   { "drag": [x1, y1, x2, y2] }
 *   { "hover": [x, y] }
 *   { "key": "ArrowRight", "mods": ["shift"] }   also "Delete", "a", "z"
 *   { "eval": "document.title" }      may return a promise
 *   { "wait": 500 }                   milliseconds
 *   { "shot": "out.png" }             a screenshot, relative to where this is run
 *
 * It serves its own playground, so one already running is left alone. Set CHROME
 * to use a particular browser.
 */
import { spawn } from "node:child_process";
import { existsSync, mkdirSync, mkdtempSync, readdirSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import { homedir, tmpdir } from "node:os";
import { join } from "node:path";
import { fileURLToPath } from "node:url";
import { createServer } from "vite";

const task = process.argv[2];
if (!task) {
  console.error("Usage: pnpm drive smoke | pnpm drive <steps.json>");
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

const server = await createServer({
  root: fileURLToPath(new URL("../packages/playground", import.meta.url)),
  logLevel: "error",
});
await server.listen(5199);
const url = server.resolvedUrls.local[0];

const profile = mkdtempSync(join(tmpdir(), "mariner-drive-"));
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
    } else if (step.shot) {
      writeFileSync(step.shot, Buffer.from((await send("Page.captureScreenshot", { format: "png" })).data, "base64"));
    } else throw new Error(`Unknown step ${JSON.stringify(step)}`);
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
      console.log(`${problems.length === before ? "ok  " : "FAIL"} ${name}`);
    }
  } else if (task === "lessons") {
    const update = process.argv.includes("--update");
    const snapshots = fileURLToPath(new URL("../packages/playground/lesson-snapshots", import.meta.url));
    mkdirSync(snapshots, { recursive: true });
    const click = (target) => evaluate(`document.querySelector('[data-lesson="${target}"]').click()`);
    const ids = await evaluate(
      "[...document.querySelectorAll('[data-lesson^=\"lesson:\"]')].map(t=>t.dataset.lesson.slice(7))",
    );
    if (!ids.length) problems.push("No lesson tiles on the Learn tab");
    for (const lessonId of ids) {
      const before = problems.length;
      const hashBefore = await evaluate("location.hash");
      await click("tab:learn");
      await click(`lesson:${lessonId}`);
      const done =
        "[...document.querySelectorAll('.lesson-buttons button')].some(b=>b.textContent==='Restore my diagram')";
      let finished = false;
      for (let i = 0; i < 1200 && !finished; i++) {
        await sleep(100);
        finished = await evaluate(done);
        if (finished) break;
        // A waitForUser step: do what the caption asks, with real input, on the highlighted target.
        const wait = await evaluate(`(()=>{
          const t=document.querySelector('[data-lesson-wait]');
          if(!t) return null;
          t.scrollIntoView({block:'nearest'});
          if(t.dataset.lesson==='editor') return {act:'type'};
          if(t.tagName==='SELECT'){ const o=[...t.options].find(o=>o.value&&o.value!==t.value); t.value=o.value; t.dispatchEvent(new Event('change',{bubbles:true})); return null; }
          const r=t.getBoundingClientRect(), c=document.querySelector('[data-lesson="canvas"]').getBoundingClientRect();
          return {act:t.dataset.lessonWait,from:[r.x+r.width/2,r.y+r.height/2],to:[c.x+c.width/2,c.y+c.height/2]};
        })()`);
        if (!wait) continue;
        if (wait.act === "type")
          await run({
            source: `${await evaluate("document.querySelector('.cm-content').innerText.trimEnd()")}\nserver server2`,
          });
        else if (wait.act === "click") await run({ click: wait.from });
        else await run({ drag: [...wait.from, ...wait.to] });
      }
      if (!finished) problems.push(`Lesson "${lessonId}" did not finish in 2 minutes`);
      if ((await evaluate("location.hash")) !== hashBefore)
        problems.push(`Lesson "${lessonId}" changed the share link`);
      const text = await evaluate(
        "[...document.querySelectorAll('.cm-content .cm-line')].map(l=>l.textContent).join('\\n').trimEnd()",
      );
      const file = join(snapshots, `${lessonId}.mariner`);
      const expected = existsSync(file) ? readFileSync(file, "utf8") : undefined;
      if (update) writeFileSync(file, `${text}\n`);
      else if (expected === undefined)
        problems.push(`Lesson "${lessonId}" has no snapshot: run pnpm drive lessons --update`);
      else if (expected !== `${text}\n`)
        problems.push(`Lesson "${lessonId}" ended with different text than its snapshot`);
      console.log(`${problems.length === before ? "ok  " : "FAIL"} ${lessonId}`);
    }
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
