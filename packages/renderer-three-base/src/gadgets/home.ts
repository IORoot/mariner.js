/** Home and office devices. */
import { feet, type Gadget, lamp, vents } from "./brush.ts";

const nas: Gadget = {
  size: [10, 5, 6],
  draw(b, p) {
    feet(b, p.dark, 0.4, 0.4, 9.6, 5.4, 0.35);
    b.box(p.body, [0.15, 0.3, 0], [9.85, 4.8, 5.4], { bevel: 0.45 });
    b.box(p.accent, [0.15, 4.45, 0.4], [9.85, 5, 5.2], { bevel: 0.2 });
    b.box(p.dark, [0.5, 0.7, 5.35], [9.5, 4.2, 5.65], { bevel: 0.1 });
    for (let i = 0; i < 4; i++) {
      const x = 0.75 + i * 1.95;
      // A drive sled: its grille, latch and handle.
      b.box(p.metal, [x, 0.95, 5.6], [x + 1.7, 3.4, 5.8], { bevel: 0.08 });
      vents(b, p.dark, [x + 0.2, 1.25, 5.75], [x + 1.5, 1.4, 5.85], 4, 0.32, "y");
      b.box(p.accent, [x + 0.25, 2.75, 5.75], [x + 1.45, 3.15, 5.95], { bevel: 0.08 });
      lamp(b, i === 2 ? p.amber : p.green, [x + 0.3, 3.65, 5.6], [x + 0.65, 3.95, 5.8], 0.9 + i * 0.37);
      lamp(b, p.blue, [x + 1.05, 3.65, 5.6], [x + 1.4, 3.95, 5.8], 0.6 + i * 0.23);
    }
    // The fan in the lid, turning under its guard.
    b.cylinder(p.dark, [6.8, 4.95, 2.8], 1.7, 0.06);
    b.move(
      "spin",
      [6.8, 4.98, 2.8],
      (fan) => {
        fan.box(p.metal, [5.4, 4.96, 2.6], [8.2, 5, 3], { bevel: 0 });
        fan.box(p.metal, [6.6, 4.96, 1.4], [7, 5, 4.2], { bevel: 0 });
      },
      { period: 1.2 },
    );
    b.ring(p.metal, [6.8, 4.93, 2.8], 1.65, 0.07);
    b.cylinder(p.amber, [1.6, 4.95, 1.4], 0.35, 0.1);
    vents(b, p.dark, [9.8, 1.2, 1], [9.95, 3.6, 1.3], 6, 0.65, "z");
  },
};

const wifiHotspot: Gadget = {
  size: [10, 12, 10],
  draw(b, p) {
    feet(b, p.dark, 0.6, 1.7, 9.4, 8.4, 0.5);
    b.box(p.body, [0, 0.4, 1.25], [10, 3.4, 8.75], { bevel: 0.8 });
    b.box(p.accent, [0.05, 1.1, 1.3], [9.95, 1.5, 8.8], { bevel: 0.2 });
    for (const x of [1.6, 8.4]) {
      b.cylinder(p.dark, [x, 3.5, 2.7], 0.85, 0.3);
      b.cylinder(p.metal, [x, 3.9, 2.7], 0.65, 0.5);
      b.cylinder(p.dark, [x, 7.4, 2.7], 0.5, 7);
      b.cylinder(p.accent, [x, 9.6, 2.7], 0.6, 0.4);
      b.ball(p.dark, [x, 10.9, 2.7], 0.55);
      // Signal rings rising off each antenna.
      b.move("throb", [x, 11.25, 2.7], (wave) => wave.ring(p.light, [x, 11.25, 2.7], 0.7, 0.12, { glow: true }), {
        period: 1.4,
      });
    }
    // The Wi-Fi sign on the lid, arcs lighting from the dot outwards.
    b.cylinder(p.light, [5, 3.45, 6.9], 0.45, 0.2, { glow: true });
    const spread = Math.PI / 4;
    [1.3, 2.4, 3.5].forEach((radius, n) => {
      const at = (i: number) => {
        const angle = -spread + (i / 6) * spread * 2;
        return [5 + radius * Math.sin(angle), 3.5, 6.9 - radius * Math.cos(angle)] as const;
      };
      for (let i = 0; i < 6; i++) b.beam(p.dark, at(i), at(i + 1), 0.45);
      b.move(
        "blink",
        at(3),
        (arc) => {
          for (let i = 1; i < 5; i++) arc.beam(p.light, at(i), at(i + 1), 0.25);
        },
        { period: 1.1 + n * 0.3 },
      );
    });
    for (let i = 0; i < 5; i++) {
      const x = 2.4 + i * 1.3;
      b.cylinder(p.dark, [x, 2.3, 8.7], 0.45, 0.2, { axis: "z" });
      const colour = i === 4 ? p.amber : p.green;
      b.move(
        "blink",
        [x, 2.3, 8.85],
        (led) => led.cylinder(colour, [x, 2.3, 8.85], 0.4, 0.2, { axis: "z", glow: true }),
        { period: 1.6 + i * 0.35 },
      );
    }
    vents(b, p.dark, [9.9, 1.9, 2.5], [10, 2.8, 2.9], 6, 0.9, "z");
  },
};

const camera: Gadget = {
  size: [6, 8, 6],
  draw(b, p) {
    b.cylinder(p.metal, [3, 0.25, 3], 2.6, 0.5);
    b.cylinder(p.accent, [3, 0.65, 3], 1.6, 0.3);
    for (const [x, z] of [
      [1.2, 3],
      [4.8, 3],
      [3, 1.2],
      [3, 4.8],
    ] as const)
      b.cylinder(p.dark, [x, 0.55, z], 0.2, 0.15);
    b.cylinder(p.body, [3, 2.6, 2.6], 0.45, 3.6);
    b.ball(p.dark, [3, 4.5, 2.6], 0.75);
    b.beam(p.dark, [2.5, 0.7, 2.2], [2.7, 4.3, 2.1], 0.18);
    // The head looks from side to side.
    b.move(
      "sweep",
      [3, 6, 2.6],
      (head) => {
        head.box(p.body, [1.3, 4.9, 1.2], [4.7, 7.2, 4.7], { bevel: 0.6 });
        head.box(p.accent, [1.1, 7, 1], [4.9, 7.55, 5.2], { bevel: 0.2 });
        head.cylinder(p.metal, [3, 6, 4.8], 1.05, 0.4, { axis: "z" });
        head.cylinder(p.dark, [3, 6, 5.1], 0.8, 0.4, { axis: "z" });
        head.cylinder(p.blue, [3, 6, 5.35], 0.45, 0.15, { axis: "z", glow: true });
        head.ball(p.white, [2.8, 6.2, 5.5], 0.12, { glow: true });
        for (const [x, y] of [
          [1.8, 5.4],
          [4.2, 5.4],
          [1.8, 6.6],
          [4.2, 6.6],
        ] as const)
          head.cylinder(p.red, [x, y, 4.75], 0.15, 0.1, { axis: "z", glow: true });
        lamp(head, p.red, [3.9, 7.55, 4], [4.4, 7.9, 4.5], 1.4);
      },
      { period: 5 },
    );
  },
};

const tv: Gadget = {
  size: [12, 9, 2],
  draw(b, p) {
    b.box(p.metal, [3.2, 0, 0.3], [8.8, 0.3, 1.9], { bevel: 0.12 });
    b.box(p.dark, [5.4, 0.3, 0.7], [6.6, 2.2, 1.2], { bevel: 0.15 });
    // A sound bar under the set.
    b.box(p.accent, [1.5, 0.5, 1.1], [10.5, 1.7, 1.85], { bevel: 0.35 });
    vents(b, p.dark, [2, 0.75, 1.8], [2.2, 1.45, 1.95], 8, 0.35);
    vents(b, p.dark, [7.3, 0.75, 1.8], [7.5, 1.45, 1.95], 8, 0.35);
    lamp(b, p.green, [5.7, 0.9, 1.8], [6.3, 1.2, 1.95], 2.2);
    b.box(p.body, [0, 2.2, 0.2], [12, 9, 1.6], { bevel: 0.25 });
    b.box(p.dark, [0.35, 2.6, 1.55], [11.65, 8.65, 1.75], { bevel: 0.05 });
    b.screen(p.blue, [6, 5.65, 1.8], 10.8, 5.6);
    // A level meter over the picture.
    for (let i = 0; i < 5; i++) {
      const x = 8.2 + i * 0.6;
      b.move(
        "throb",
        [x + 0.2, 3.6, 1.85],
        (bar) =>
          bar.box(
            [p.green, p.green, p.amber, p.amber, p.red][i]!,
            [x, 3.1, 1.8],
            [x + 0.4, 3.6 + ((i * 3) % 5) * 0.4, 1.9],
            { glow: true, bevel: 0 },
          ),
        { period: 0.5 + i * 0.13 },
      );
    }
    lamp(b, p.red, [10.9, 2.3, 1.6], [11.3, 2.5, 1.75], 3);
    b.cylinder(p.metal, [6, 2.4, 1.65], 0.18, 0.1, { axis: "z" });
    vents(b, p.dark, [1, 8.9, 0.5], [1.4, 9, 1.3], 12, 0.85);
  },
};

const tablet: Gadget = {
  size: [8, 10, 2],
  draw(b, p) {
    b.box(p.metal, [1.3, 0, 0.1], [6.7, 0.45, 1.9], { bevel: 0.15 });
    b.box(p.dark, [1.8, 0.4, 1.4], [6.2, 0.8, 1.9], { bevel: 0.1 });
    b.box(p.body, [0.2, 0.6, 0.2], [7.8, 9.8, 1.4], { bevel: 0.45 });
    b.box(p.dark, [0.5, 0.95, 1.35], [7.5, 9.45, 1.55], { bevel: 0.1 });
    b.box(p.blue, [0.85, 1.6, 1.5], [7.15, 8.8, 1.62], { bevel: 0, glow: true });
    // A screen of apps, the dock under them.
    const icons = [p.red, p.amber, p.green, p.white, p.accent, p.red, p.green, p.amber, p.light];
    icons.forEach((colour, i) => {
      const [x, y] = [1.25 + (i % 3) * 2, 7.2 - Math.floor(i / 3) * 1.7];
      b.box(colour, [x, y, 1.6], [x + 1.4, y + 1.2, 1.72], { bevel: 0.2 });
    });
    b.box(p.metal, [1.1, 1.8, 1.6], [6.9, 2.7, 1.68], { bevel: 0.25 });
    for (let i = 0; i < 4; i++)
      b.box([p.green, p.blue, p.accent, p.red][i]!, [1.4 + i * 1.4, 1.95, 1.66], [2.2 + i * 1.4, 2.55, 1.76], {
        bevel: 0.15,
      });
    b.move("throb", [6.6, 8.5, 1.8], (badge) => badge.ball(p.red, [6.6, 8.35, 1.7], 0.28, { glow: true }), {
      period: 1,
    });
    b.box(p.white, [2.8, 8.35, 1.6], [5.2, 8.5, 1.68], { bevel: 0, glow: true });
    b.cylinder(p.metal, [4, 9.15, 1.55], 0.16, 0.15, { axis: "z" });
    b.cylinder(p.metal, [4, 1.28, 1.55], 0.22, 0.12, { axis: "z" });
    for (const y of [7.2, 6]) b.box(p.metal, [7.75, y, 0.6], [8, y + 0.8, 1], { bevel: 0.08 });
    // A stylus resting against its side.
    b.cylinder(p.white, [7.82, 3.3, 1.55], 0.17, 4.2);
    b.cylinder(p.dark, [7.82, 1.1, 1.55], 0.1, 0.3);
  },
};

const lightbulb: Gadget = {
  size: [4, 8, 4],
  draw(b, p) {
    b.cylinder(p.body, [2, 0.3, 2], 1.7, 0.6);
    b.cylinder(p.accent, [2, 0.75, 2], 1.4, 0.3);
    b.cylinder(p.metal, [2, 1.8, 2], 0.9, 1.8);
    for (let i = 0; i < 4; i++) b.ring(p.dark, [2, 1.15 + i * 0.42, 2], 0.92, 0.08);
    b.cylinder(p.metal, [2, 2.95, 2], 0.7, 0.5);
    // The glass glows warm and breathes; its filament shows in front.
    b.move("throb", [2, 5, 2], (glass) => glass.ball("#ffd66b", [2, 5, 2], 1.65, { glow: true }), { period: 2.8 });
    b.beam(p.dark, [1.5, 3.2, 3.6], [1.3, 5, 3.75], 0.12);
    b.beam(p.dark, [2.5, 3.2, 3.6], [2.7, 5, 3.75], 0.12);
    for (let i = 0; i < 4; i++)
      b.beam(p.red, [1.3 + i * 0.35, 5 + (i % 2) * 0.4, 3.8], [1.65 + i * 0.35, 5 + ((i + 1) % 2) * 0.4, 3.8], 0.14);
    // Rays that flash around it.
    const rays = [
      [
        [0.7, 6.6],
        [0.15, 7.2],
      ],
      [
        [2, 7.1],
        [2, 7.85],
      ],
      [
        [3.3, 6.6],
        [3.85, 7.2],
      ],
    ] as const;
    rays.forEach(([[x0, y0], [x1, y1]], i) => {
      b.move("blink", [x1, y1, 2], (ray) => ray.beam(p.amber, [x0, y0, 2], [x1, y1, 2], 0.22), {
        period: 1.2 + i * 0.2,
      });
    });
  },
};

const powerStrip: Gadget = {
  size: [10, 2, 3],
  draw(b, p) {
    b.box(p.body, [0.5, 0, 0], [10, 1.3, 3], { bevel: 0.35 });
    b.box(p.metal, [1, 1.25, 0.25], [8.6, 1.4, 2.75], { bevel: 0.05 });
    for (let i = 0; i < 4; i++) {
      const x = 1.2 + i * 1.8;
      b.box(p.dark, [x, 1.35, 0.6], [x + 1.4, 1.45, 2.4], { bevel: 0.05 });
      // Two are taken by plugs, their leads running off the back.
      if (i % 2 === 0) {
        b.box(i === 0 ? p.white : p.accent, [x + 0.2, 1.4, 0.85], [x + 1.2, 2, 2.15], { bevel: 0.2 });
        b.beam(p.dark, [x + 0.7, 1.75, 0.85], [x + 1.1, 0.4, 0.2], 0.22);
      } else {
        for (const z of [1.1, 1.9]) b.box(p.metal, [x + 0.5, 1.4, z - 0.1], [x + 0.9, 1.5, z + 0.1], { bevel: 0 });
      }
      lamp(b, p.green, [x + 0.5, 0.5, 2.95], [x + 0.9, 0.8, 3], 1.3 + i * 0.4);
    }
    b.box(p.dark, [8.75, 1.25, 0.8], [9.8, 1.45, 2.2], { bevel: 0.1 });
    lamp(b, p.red, [8.9, 1.4, 1], [9.65, 1.75, 1.6], 2);
    b.cylinder(p.dark, [0.35, 0.65, 1.5], 0.45, 0.7, { axis: "x" });
  },
};

const speaker: Gadget = {
  size: [5, 9, 5],
  draw(b, p) {
    feet(b, p.dark, 0.3, 0.3, 4.7, 4.4, 0.4);
    b.box(p.body, [0, 0.35, 0], [5, 9, 4.2], { bevel: 0.45 });
    b.box(p.dark, [0.35, 0.7, 4.15], [4.65, 8.65, 4.35], { bevel: 0.1 });
    b.ring(p.metal, [2.5, 3, 4.35], 1.75, 0.18, { axis: "z" });
    b.move(
      "throb",
      [2.5, 3, 4.5],
      (cone) => {
        cone.cylinder(p.accent, [2.5, 3, 4.45], 1.45, 0.2, { axis: "z" });
        cone.cylinder(p.dark, [2.5, 3, 4.6], 0.65, 0.15, { axis: "z" });
        cone.ball(p.metal, [2.5, 3, 4.55], 0.35);
      },
      { period: 0.6 },
    );
    b.ring(p.metal, [2.5, 6.3, 4.35], 0.85, 0.13, { axis: "z" });
    b.move("throb", [2.5, 6.3, 4.45], (dome) => dome.ball(p.amber, [2.5, 6.3, 4.4], 0.5), { period: 0.35 });
    for (let i = 0; i < 5; i++) {
      const x = 0.9 + i * 0.68;
      lamp(b, i < 3 ? p.green : i < 4 ? p.amber : p.red, [x, 7.8, 4.3], [x + 0.45, 8.3, 4.5], 0.4 + i * 0.17);
    }
    for (const [x, y] of [
      [0.6, 1],
      [4.4, 1],
      [0.6, 7.3],
      [4.4, 7.3],
    ] as const)
      b.cylinder(p.metal, [x, y, 4.35], 0.14, 0.15, { axis: "z" });
    b.box(p.accent, [1, 8.8, 1], [4, 9, 3.2], { bevel: 0.08 });
  },
};

const modem: Gadget = {
  size: [7, 3, 5],
  draw(b, p) {
    feet(b, p.dark, 0.3, 0.3, 6.7, 4.5, 0.3);
    b.box(p.body, [0, 0.25, 0], [7, 2.4, 4.6], { bevel: 0.45 });
    b.box(p.accent, [0.05, 2.1, 0.05], [6.95, 2.55, 1.6], { bevel: 0.2 });
    b.box(p.dark, [0.6, 0.6, 4.55], [6.4, 1.9, 4.85], { bevel: 0.1 });
    for (let i = 0; i < 5; i++) {
      const x = 1 + i * 1.05;
      b.box(p.metal, [x, 0.75, 4.8], [x + 0.5, 0.95, 4.9], { bevel: 0 });
      lamp(
        b,
        i === 0 ? p.blue : i === 4 ? p.amber : p.green,
        [x + 0.05, 1.2, 4.85],
        [x + 0.45, 1.6, 5],
        0.45 + i * 0.29,
      );
    }
    vents(b, p.dark, [1, 2.38, 2], [1.3, 2.46, 4], 9, 0.6);
    // The line coming in at the back corner.
    b.cylinder(p.metal, [5.8, 2.75, 0.8], 0.4, 0.4);
    b.cylinder(p.amber, [5.8, 2.95, 0.8], 0.2, 0.1);
    b.move(
      "blink",
      [3, 2.6, 0.8],
      (badge) => badge.box(p.light, [1.6, 2.5, 0.6], [4.4, 2.62, 1], { glow: true, bevel: 0 }),
      { period: 2.6 },
    );
  },
};

export const home: Readonly<Record<string, Gadget>> = {
  nas,
  "wifi-hotspot": wifiHotspot,
  camera,
  tv,
  tablet,
  lightbulb,
  "power-strip": powerStrip,
  speaker,
  modem,
};
