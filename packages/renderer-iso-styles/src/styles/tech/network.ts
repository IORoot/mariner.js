/** Load balancer, firewall, router, switch, gateway, DNS, CDN and cloud. */
import { ExtrudeGeometry, Shape, TorusGeometry } from "three";
import { toCreasedNormals } from "three/addons/utils/BufferGeometryUtils.js";
import type { Point } from "../../kit.ts";
import { mix } from "../../mix.ts";
import type { Model } from "../../style.ts";
import { screen } from "./compute.ts";
import {
  CYAN,
  DARK,
  glass,
  lamps,
  MAGENTA,
  onFront,
  onRight,
  onTop,
  pins,
  puck,
  RECESS,
  SILVER,
  slab,
  tray,
  upright,
  violet,
  well,
  WHITE,
} from "./parts.ts";

/** One way in at the back, a hub, and three ways out to the front. */
export const loadBalancer: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const base = tray(kit, body!, width, depth, 1.2);
  const cx = width / 2;
  const [hubZ, outZ] = [4.2, depth - 2.6];
  const way = (colour: string, points: [number, number][]) =>
    onTop(kit, [0, base, 0], (draw) => {
      draw.path(
        mix(colour, WHITE, 0.55),
        points.map(([x, z]) => [x, -z]),
        0.75,
        0,
      );
      draw.path(
        colour,
        points.map(([x, z]) => [x, -z]),
        0.34,
        1,
      );
    });
  way(violet(light!), [
    [cx, 1],
    [cx, hubZ],
  ]);
  [2.6, cx, width - 2.6].forEach((x, i) => {
    const colour = mix(violet(light!), light!, i / 2);
    way(
      colour,
      x === cx
        ? [
            [cx, hubZ],
            [cx, outZ],
          ]
        : [
            [cx, hubZ],
            [x, hubZ + Math.min(2, outZ - hubZ - 0.5)],
            [x, outZ],
          ],
    );
    slab(kit, body!, [x - 1.3, base, outZ - 1], [x + 1.3, base + 1.1, outZ + 1.3], { r: 0.45, b: 0.3 });
    glass(kit, light!, [x - 0.8, base + 1.1, outZ - 0.55], [x + 0.8, base + 1.6, outZ + 0.85], { r: 0.3, b: 0.2 });
  });
  kit.animate(
    "slide",
    [0, base, hubZ],
    (requests) =>
      onTop(requests, [0, base, 0], (draw) => {
        for (const [x, z] of [
          [2.6, hubZ + 2],
          [cx, hubZ + 2.7],
          [width - 2.6, hubZ + 2],
        ] as const)
          draw.dot(CYAN, x, -z, 0.38, 3);
      }),
    { by: [0, 0, outZ - 1.3 - hubZ - 2.7], period: 1.5 },
  );
  puck(kit, body!, [cx, base, hubZ], 2.7, 2.2, { b: 0.6 });
  puck(kit, violet(light!), [cx, base + 2.2, hubZ], 1.9, height - base - 2.2, {
    b: 0.4,
    fade: { colour: light!, along: [1, 0, -1] },
  });
  kit.animate(
    "throb",
    [cx, height, hubZ],
    (crown) =>
      onTop(crown, [cx, height, hubZ], (draw) => {
        draw.dot(WHITE, 0, 0.6, 0.28, 0);
        for (const u of [-0.8, 0, 0.8]) {
          draw.path(
            WHITE,
            [
              [0, 0.6],
              [u, -0.55],
            ],
            0.14,
            0,
          );
          draw.dot(CYAN, u, -0.65, 0.24, 1);
        }
      }),
    { period: 2 },
  );
  kit.animate(
    "blink",
    [width - 3, 0.65, depth - 0.6],
    (part) => lamps(part, light!, [width - 3, 0.65, depth - 0.6], 3),
    { period: 1.8 },
  );
  onFront(kit, [2.4, 0.65, depth - 0.6], (draw) => draw.tile(screen(accent!), 0, -0.28, 2.4, 0.28, 0.25, 0, "solid"));
};

/** A wall of hardened blocks, a shield alight on it. */
export const firewall: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.1, 0, 0.1], [width - 0.1, 0.8, depth - 0.1], { r: 0.6, b: 0.25 });
  const courses = 4;
  const each = (height - 1.1) / courses;
  const [x0, x1] = [0.5, width - 0.5];
  // The light behind the joints.
  upright(kit, violet(light!), [x0 + 0.3, 0.8, 1], [x1 - 0.3, height - 0.6, depth - 1], {
    r: 0.2,
    b: 0.05,
    surface: "glow",
    fade: { colour: light!, along: [1, 0, 0] },
  });
  for (let course = 0; course < courses; course++) {
    const y = 0.85 + course * each;
    const joints = course % 2 ? [x0, x0 + 1.7, x0 + 5, x0 + 8.3, x1] : [x0, x0 + 3.35, x0 + 6.65, x1];
    for (let i = 1; i < joints.length; i++) {
      slab(kit, body!, [joints[i - 1]! + 0.1, y, 0.6], [joints[i]! - 0.1, y + each - 0.18, depth - 0.6], {
        r: 0.3,
        b: 0.22,
      });
    }
  }
  slab(kit, violet(light!), [x0, height - 0.3, 0.55], [x1, height, depth - 0.55], {
    r: 0.25,
    b: 0.15,
    fade: { colour: light!, along: [1, 0, 0] },
  });
  // The shield.
  const [cx, cy] = [width / 2, height * 0.5];
  const shield = (s: number): [number, number][] => [
    [0, 2.5 * s],
    [2 * s, 1.7 * s],
    [1.8 * s, -0.5 * s],
    [0, -2.5 * s],
    [-1.8 * s, -0.5 * s],
    [-2 * s, 1.7 * s],
  ];
  kit.animate(
    "throb",
    [cx, cy, depth - 0.55],
    (part) =>
      onFront(part, [cx, cy, depth - 0.55], (draw) => {
        draw.poly(WHITE, shield(1.12), 0);
        draw.poly(screen(accent!), shield(0.94), 1, "solid");
        draw.path(CYAN, [...shield(0.66), shield(0.66)[0]!], 0.18, 2);
        draw.path(
          MAGENTA,
          [
            [-0.6, 0.1],
            [-0.1, -0.45],
            [0.75, 0.6],
          ],
          0.3,
          3,
        );
      }),
    { period: 2.5 },
  );
};

/** A round hub with arrows on its crown and two aerials. */
export const router: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const r = Math.min(width, depth) / 2 - 0.3;
  pins(kit, "front", depth - 0.8, cx - 1, cx + 1, 3);
  puck(kit, body!, [cx, 0, cz], r, 2.2, { b: 0.6 });
  puck(kit, violet(light!), [cx, 2.2, cz], r - 0.55, 0.35, {
    surface: "glow",
    fade: { colour: light!, along: [1, 0, -1] },
  });
  puck(kit, body!, [cx, 2.5, cz], r - 0.3, 1, { b: 0.45 });
  onTop(kit, [cx, 3.5, cz], (draw) => {
    draw.dot(screen(accent!), 0, 0, r - 0.8, 0);
    draw.ring(violet(light!), 0, 0, r - 1.05, r - 0.85, 1);
    draw.dot(WHITE, 0, 0, 0.3, 2);
  });
  kit.animate(
    "spin",
    [cx, 3.5, cz],
    (arrows) =>
      onTop(arrows, [cx, 3.5, cz], (draw) => {
        // Two arrows in, two out.
        for (const [u, v, out] of [
          [1, 0, true],
          [-1, 0, true],
          [0, 1, false],
          [0, -1, false],
        ] as const) {
          const at = (along: number, side: number): [number, number] => [u * along - v * side, v * along + u * side];
          const [tail, tip] = out ? [0.55, 2.35] : [2.35, 0.55];
          const back = tip + (out ? -0.75 : 0.75);
          draw.path(out ? CYAN : MAGENTA, [at(tail, 0), at(back, 0)], 0.34, 2);
          draw.poly(out ? CYAN : MAGENTA, [at(tip, 0), at(back, 0.55), at(back, -0.55)], 2, "glow");
        }
      }),
    { period: 6 },
  );
  for (const x of [cx - r + 0.9, cx + r - 0.9]) {
    puck(kit, SILVER, [x, 2, cz - r * 0.55], 0.45, 0.5);
    kit.cylinder(SILVER, [x, (2.4 + height) / 2, cz - r * 0.55], 0.14, height - 2.4, { sides: 8 });
  }
  kit.animate(
    "blink",
    [cx, height, cz - r * 0.55],
    (tips) => {
      for (const x of [cx - r + 0.9, cx + r - 0.9])
        tips.sphere(light!, [x, height, cz - r * 0.55], 0.36, { surface: "glow" });
    },
    { period: 2 },
  );
  lamps(kit, light!, [cx - 0.55, 1.1, cz + r + 0.02], 3);
};

/** A long box of ports. */
export const networkSwitch: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.2, 0, 0.4], [width - 0.2, height - 0.5, depth - 0.6], { r: 0.8, b: 0.4 });
  pins(kit, "front", depth - 0.6, 2.2, width - 2.2, 8, 0.4);
  const front = depth - 0.6;
  onFront(kit, [width / 2, (height - 0.5) / 2 + 0.2, front], (draw) => {
    draw.tile(screen(accent!), -6, -0.9, 6, 0.9, 0.3, 0, "solid");
    for (let i = 0; i < 8; i++) {
      const u = -5.6 + i * 1.42;
      draw.tile(RECESS, u, -0.65, u + 1.05, 0.25, 0.12, 1, "solid");
      draw.rect(DARK, u + 0.16, -0.5, u + 0.89, 0.08, 2);
      draw.dot(light!, u + 0.75, 0.55, 0.14, 2);
    }
  });
  kit.animate(
    "blink",
    [width / 2, height / 2, front],
    (part) =>
      onFront(part, [width / 2, (height - 0.5) / 2 + 0.2, front], (draw) => {
        for (let i = 0; i < 8; i++) draw.dot(i % 3 === 0 ? MAGENTA : CYAN, -5.3 + i * 1.42, 0.55, 0.16, 2);
      }),
    { period: 1.6 },
  );
  glass(kit, light!, [1.2, height - 0.55, 1.2], [width - 5.4, height, depth - 1.5], { r: 0.5, b: 0.25 });
  well(kit, screen(accent!), width - 4.8, 1.3, width - 1.2, depth - 1.6, height - 0.5, 0.4);
  const at = [width - 3, height - 0.5, (depth - 0.3) / 2] as const;
  for (const [v, way] of [
    [0.55, 1],
    [-0.55, -1],
  ] as const) {
    kit.animate(
      "slide",
      at,
      (arrow) =>
        onTop(arrow, at, (draw) => {
          draw.path(
            way > 0 ? CYAN : MAGENTA,
            [
              [-1.4 * way, v],
              [0.1 * way, v],
            ],
            0.22,
            2,
          );
          draw.poly(
            way > 0 ? CYAN : MAGENTA,
            [
              [0.7 * way, v],
              [0, v + 0.4],
              [0, v - 0.4],
            ],
            2,
            "glow",
          );
        }),
      { by: [0.7 * way, 0, 0], period: 1.5 },
    );
  }
  onRight(kit, [width - 0.2, (height - 0.5) / 2, (depth - 0.2) / 2], (draw) => {
    for (let k = -2; k <= 2; k++) draw.tile(RECESS, k * 0.6 - 0.14, -0.8, k * 0.6 + 0.14, 0.8, 0.14, 0, "solid");
  });
};

/** A portal: two pillars, a lintel and a sheet of light to pass through. */
export const gateway: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  slab(kit, body!, [0.1, 0, 0.1], [width - 0.1, 0.9, depth - 0.1], { r: 0.8, b: 0.3 });
  pins(kit, "right", width - 0.1 - 0.7, 1, depth - 1, 2, 0.4);
  const [z0, z1] = [0.9, depth - 0.9];
  for (const x of [0.7, width - 3]) {
    slab(kit, body!, [x, 0.9, z0], [x + 2.3, height - 1.8, z1], { r: 0.5, b: 0.15 });
    onFront(kit, [x + 1.15, (height - 0.9) / 2, z1], (draw) => {
      draw.tile(screen(accent!), -0.55, -2.4, 0.55, 2.4, 0.5, 0, "solid");
      for (let i = 0; i < 5; i += 2) draw.dot(CYAN, 0, -1.6 + i * 0.8, 0.2, 1);
    });
  }
  kit.animate(
    "blink",
    [width / 2, (height - 0.9) / 2, z1],
    (part) => {
      for (const x of [0.7, width - 3]) {
        onFront(part, [x + 1.15, (height - 0.9) / 2, z1], (draw) => {
          for (const i of [1, 3]) draw.dot(i === 3 ? MAGENTA : light!, 0, -1.6 + i * 0.8, 0.2, 1);
        });
      }
    },
    { period: 1.8 },
  );
  slab(kit, body!, [0.4, height - 2, 0.6], [width - 0.4, height, depth - 0.6], { r: 0.8, b: 0.45 });
  onFront(kit, [width / 2, height - 1, depth - 0.6], (draw) => {
    draw.tile(screen(accent!), -2.6, -0.55, 2.6, 0.55, 0.5, 0, "solid");
    draw.path(
      CYAN,
      [
        [-1.6, 0],
        [1.4, 0],
      ],
      0.18,
      1,
    );
    draw.poly(
      CYAN,
      [
        [2, 0],
        [1.3, 0.35],
        [1.3, -0.35],
      ],
      1,
      "glow",
    );
  });
  glass(kit, light!, [1.6, height - 0.05, 1.1], [width - 1.6, height + 0.35, depth - 1.1], { r: 0.4, b: 0.25 });
  // The way through.
  kit.box(violet(light!), [3, 0.9, depth / 2 - 0.15], [width - 3, height - 2, depth / 2 + 0.15], {
    surface: "glass",
    edges: false,
    fade: { colour: CYAN, along: [0, -1, 0] },
  });
  const portal = [width / 2, (height - 1) / 2 + 0.2, depth / 2 + 0.15] as const;
  kit.animate(
    "throb",
    portal,
    (part) =>
      onFront(part, portal, (draw) => {
        for (let i = 0; i < 3; i++) {
          const s = 1.5 - i * 0.45;
          draw.path(
            WHITE,
            [
              [0, s],
              [s, 0],
              [0, -s],
              [-s, 0],
              [0, s],
            ],
            0.1,
            i,
          );
        }
      }),
    { period: 2 },
  );
};

/** A signpost of names: two pointing boards on a post. */
export const dns: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  slab(kit, body!, [2, 0, 0.1], [width - 2, 0.9, depth - 0.1], { r: 1, b: 0.35 });
  kit.cylinder(SILVER, [cx, height / 2, cz - 0.3], 0.38, height - 1, { sides: 16 });
  const beacon = [cx, height - 0.4, cz - 0.3] as const;
  kit.animate("throb", beacon, (part) => part.sphere(light!, beacon, 0.6, { surface: "glow", detail: 3 }), {
    period: 2,
  });
  for (const [y, way, colour] of [
    [height - 4.2, 1, violet(light!)],
    [height - 8, -1, light!],
  ] as const) {
    const tip = way > 0 ? width - 0.2 : 0.2;
    const tail = way > 0 ? 1 : width - 1;
    const neck = tip - way * 1.5;
    const board: [number, number][] = [
      [tail, y],
      [neck, y],
      [tip, y + 1.4],
      [neck, y + 2.8],
      [tail, y + 2.8],
    ];
    kit.slab(body!, way > 0 ? board : [...board].reverse(), cz - 0.35, cz + 0.45);
    onFront(kit, [cx - way * 0.6, y + 1.4, cz + 0.45], (draw) => {
      draw.tile(colour, -3.3, -0.95, 3.3, 0.95, 0.35, 0, "glow");
      draw.dot(WHITE, -2.6, 0, 0.3, 1);
      draw.rect(WHITE, -1.9, 0.15, 2.4, 0.42, 1);
    });
    kit.animate(
      "blink",
      [cx, y + 1.4, cz + 0.45],
      (part) =>
        onFront(part, [cx - way * 0.6, y + 1.4, cz + 0.45], (draw) => {
          for (let i = 0; i < 4; i++)
            draw.rect(mix(colour, WHITE, 0.6), -1.9 + i * 1.1, -0.45, -1.2 + i * 1.1, -0.2, 1);
        }),
      { period: way > 0 ? 1.7 : 2.6 },
    );
  }
  onTop(kit, [cx, 0.9, depth - 0.7], (draw) => draw.tile(screen(accent!), -1.8, -0.35, 1.8, 0.35, 0.3, 0));
};

/** A globe of glass in orbit, with its edge nodes round it. */
export const cdn: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  const nodes: [number, number][] = [
    [2, 2],
    [width - 2, 2],
    [2, depth - 2],
    [width - 2, depth - 2],
  ];
  onTop(kit, [0, 0, 0], (draw) => {
    for (const [x, z] of nodes)
      draw.path(
        mix(light!, WHITE, 0.3),
        [
          [x, -z],
          [cx, -cz],
        ],
        0.4,
        1,
      );
  });
  for (const [x, z] of nodes) {
    puck(kit, body!, [x, 0, z], 1.6, 1.3, { b: 0.45 });
    puck(kit, violet(light!), [x, 1.3, z], 0.85, 0.5, { b: 0.3, fade: { colour: light!, along: [1, 0, -1] } });
  }
  puck(kit, body!, [cx, 0, cz], 3.4, 1.8, { b: 0.6 });
  puck(kit, RECESS, [cx, 1.8, cz], 2, 0.6);
  const r = Math.min(3.8, height / 2 - 1.4);
  const cy = height - r - 0.1;
  kit.sphere(violet(light!), [cx, cy, cz], r, {
    detail: 8,
    fade: { colour: mix(light!, CYAN, 0.35), along: [1, 0.8, -0.3] },
  });
  const ring = (
    colour: string,
    radius: number,
    thick: number,
    tiltX: number,
    tiltZ: number,
    surface: "solid" | "glow" = "solid",
  ) => {
    const geometry = new TorusGeometry(radius, thick, 8, 64).rotateX(Math.PI / 2 + tiltX).rotateZ(tiltZ);
    kit.mesh(colour, geometry.translate(cx, cy, cz), { surface });
  };
  ring(WHITE, r + 0.02, 0.07, 0, 0, "glow");
  kit.animate(
    "spin",
    [cx, cy, cz],
    (part) => {
      for (const turn of [0.5, -1.1]) {
        const geometry = new TorusGeometry(r + 0.02, 0.07, 8, 64).rotateX(Math.PI).rotateZ(turn);
        part.mesh(WHITE, geometry.translate(cx, cy, cz), { surface: "glow" });
      }
    },
    { period: 6 },
  );
  ring(body!, r + 1.3, 0.22, 0.28, -0.25);
  // The satellite, round the tilted ring.
  kit.animate(
    "spin",
    [cx, cy, cz],
    (part) => part.sphere(CYAN, [cx + (r + 1.3) * 0.72, cy - 1, cz + (r + 1.3) * 0.65], 0.42, { surface: "glow" }),
    { period: 4 },
  );
  kit.animate(
    "blink",
    [cx, 0.9, cz + 3.4],
    (part) =>
      onFront(part, [cx, 0.9, cz + 3.4], (draw) => {
        for (let i = 0; i < 3; i++) draw.dot(i ? accent! : CYAN, -0.55 + i * 0.55, 0, 0.17, 1);
      }),
    { period: 2 },
  );
};

/** A cloud of white gloss hovering over its dock, a way up glowing on it. */
export const cloud: Model = (kit, { body, accent, light }, _theme, { width, depth, height }) => {
  const [cx, cz] = [width / 2, depth / 2];
  slab(kit, body!, [3.5, 0, 0.1], [width - 3.5, 0.9, depth - 0.1], { r: 1.2, b: 0.35 });
  onTop(kit, [cx, 0.9, cz], (draw) => draw.tile(violet(light!), -2.7, -0.55, 2.7, 0.55, 0.55, 0));
  kit.animate("blink", [cx, 0.45, depth - 0.1], (part) => lamps(part, accent!, [cx - 0.55, 0.45, depth - 0.1], 3), {
    period: 2,
  });
  // Light rising to it.
  for (const x of [cx - 2, cx, cx + 2]) kit.cylinder(light!, [x, 2, cz], 0.14, 2.2, { surface: "glow", sides: 8 });
  const floor = 2.9;
  kit.animate(
    "bob",
    [cx, floor, cz],
    (puffed) => {
      // One smooth pillow of a cloud: its outline extruded, with a deep soft edge.
      const s = (height - floor) / 7.1;
      const at = (x: number, y: number): [number, number] => [cx + x, floor + y * s];
      const outline = new Shape();
      outline.moveTo(...at(-4.9, 0.9));
      outline.lineTo(...at(5.1, 0.9));
      outline.bezierCurveTo(...at(7.4, 0.9), ...at(7.2, 4.3), ...at(4.7, 4.1));
      outline.bezierCurveTo(...at(4.9, 6.5), ...at(1.2, 6.8), ...at(0.7, 5.3));
      outline.bezierCurveTo(...at(0, 7.6), ...at(-4.4, 6.9), ...at(-3.9, 4.3));
      outline.bezierCurveTo(...at(-7, 4.8), ...at(-7.3, 0.9), ...at(-4.9, 0.9));
      const thick = depth - 0.6;
      const round = 0.95;
      const pillow = new ExtrudeGeometry(outline, {
        depth: thick - 2 * round,
        curveSegments: 16,
        bevelThickness: round,
        bevelSize: 0.9,
        bevelSegments: 6,
      });
      puffed.mesh(body!, toCreasedNormals(pillow.translate(0, 0, cz - thick / 2 + round), Math.PI / 3));
      const badge: Point = [cx - 0.2, floor + 2.9 * s, depth - 0.45];
      upright(
        puffed,
        violet(light!),
        [badge[0] - 1.9, badge[1] - 1.9, badge[2]],
        [badge[0] + 1.9, badge[1] + 1.9, depth + 0.15],
        {
          r: 0.8,
          b: 0.2,
          fade: { colour: light!, along: [1, -1, 0] },
        },
      );
      puffed.animate(
        "slide",
        [badge[0], badge[1], depth + 0.15],
        (up) =>
          onFront(up, [badge[0], badge[1] - 0.3, depth + 0.15], (draw) => {
            draw.path(
              WHITE,
              [
                [0, -1.05],
                [0, 0.5],
              ],
              0.45,
              0,
            );
            draw.poly(
              WHITE,
              [
                [0, 1.3],
                [-0.95, 0.2],
                [0.95, 0.2],
              ],
              0,
            );
          }),
        { by: [0, 0.6, 0], period: 1.8 },
      );
    },
    { period: 5 },
  );
};
