import { expect, test } from "vitest";
import { createLiveStore, editSource, fillTemplate, type MarinerMap, parse, TEMPLATE_PRESETS } from "../src/index.ts";

test("a Live data template places a Metric's parts, escaped, and colours text but not what is inside a tag", () => {
  const live = {
    cpu: { value: 91, unit: "%", colour: "#f00" },
    ver: { value: "<b>{{cpu}}</b>" },
    secret: { value: 1, unticked: true },
  };
  expect(
    fillTemplate('<i style="width:{{cpu.value}}%">{{cpu.label}} {{cpu}}</i>{{#ram}}ram{{/ram}}{{ver}}', live),
  ).toBe('<i style="width:91%">cpu <span style="color:#f00">91 %</span></i>&#60;b&#62;{{cpu}}&#60;/b&#62;');
  expect(fillTemplate("{{#metrics}}[{{label}}{{#percent}}%{{/percent}}]{{/metrics}}", live)).toBe("[cpu%][ver]");
  const drives = { "disk./": { value: 1 }, "disk./Volumes/My Data": { value: 2 } };
  expect(fillTemplate("{{disk./}} {{disk./Volumes/My Data.value}}{{#disk./}}!{{/disk./}}", drives)).toBe("1 2!");
});

test("a template from a stranger is read at once, and an unpaired section stays text", () => {
  const live = { cpu: { value: 1 } };
  expect(fillTemplate("{{#cpu}}{{#ram}}{{cpu}}{{/cpu}}{{/disk}}", live)).toBe("{{#ram}}1{{/disk}}");
  expect(fillTemplate("{{#metrics}}a{{#metrics}}b{{/metrics}}{{/metrics}}", live)).toBe("a");
  const started = performance.now();
  for (const hostile of ["{{#".padEnd(100_000, " "), "{{#z}}a".repeat(20_000), "<style>{{cpu}}".repeat(20_000)])
    fillTemplate(hostile, live);
  expect(performance.now() - started).toBeLessThan(1000);
});

test("a template shows the Metrics it names though unticked, and says which it leaves out", () => {
  const store = createLiveStore();
  store.apply({ web: { cpu: 1, disk: 2 } });
  const map = { nodes: [{ id: "web", look: { template: "{{cpu}}" } }], links: [] } as unknown as MarinerMap;
  expect(store.applyTo(map).nodes[0]!.live).toEqual({ cpu: { value: 1, unticked: true } });
  expect(store.metrics("web").map(({ template }) => template)).toEqual(["named", "omitted"]);
});

test("each pre-configured template survives being written to the Source and read back", async () => {
  for (const { template } of TEMPLATE_PRESETS) {
    const source = "";
    const written = editSource(source, await parse(source), {
      type: "label-defaults",
      key: "template",
      value: template,
    });
    expect((await parse(written)).header?.look?.template).toBe(template);
  }
});
