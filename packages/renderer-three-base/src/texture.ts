/**
 * The ground textures behind the diagram: grass, fields, sea, sand, forest, snow
 * and tarmac. Each is painted once, in code, onto a small square that tiles
 * seamlessly, so no image files are needed.
 */
import { CanvasTexture, RepeatWrapping, SRGBColorSpace } from "three";

export type GroundTexture = "grass" | "fields" | "sea" | "sand" | "forest" | "snow" | "tarmac";

/** Size of one painted tile, in ground units: the texture repeats every this many. */
export const TILE_UNITS = 8;

const SIZE = 256;

/** A small seeded random, so a texture comes out the same every time it is painted. */
const seeded = (seed: number) => () => {
  seed = (seed * 16807) % 2147483647;
  return seed / 2147483647;
};

/** Draws a mark at the tile's position and at its neighbours, so it crosses the edges without a seam. */
const wrapped = (x: number, y: number, draw: (x: number, y: number) => void) => {
  for (const dx of [-SIZE, 0, SIZE]) for (const dy of [-SIZE, 0, SIZE]) draw(x + dx, y + dy);
};

const paintGrass = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#5f9a3e";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const tufts = ["#4c8232", "#6fae4a", "#7fbb55", "#52893a"];
  ctx.lineWidth = 1.2;
  for (let i = 0; i < 1400; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const lean = (random() - 0.5) * 4;
    const length = 3 + random() * 4;
    ctx.strokeStyle = tufts[Math.floor(random() * tufts.length)]!;
    wrapped(x, y, (px, py) => {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + lean, py - length);
      ctx.stroke();
    });
  }
};

const paintFields = (ctx: CanvasRenderingContext2D, random: () => number) => {
  // Strips of crop and tilled earth, with furrows across the earth.
  const strip = SIZE / 8;
  for (let i = 0; i < 8; i++) {
    ctx.fillStyle = i % 2 === 0 ? "#c9a45c" : "#a9793f";
    ctx.fillRect(0, i * strip, SIZE, strip);
  }
  ctx.strokeStyle = "#8a5f30";
  ctx.lineWidth = 1;
  for (let i = 1; i < 8; i += 2) {
    for (let row = 1; row < 6; row++) {
      const y = i * strip + (row * strip) / 6;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(SIZE, y);
      ctx.stroke();
    }
  }
  ctx.fillStyle = "#d8b872";
  for (let i = 0; i < 500; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    wrapped(x, y, (px, py) => ctx.fillRect(px, py, 1.5, 1.5));
  }
};

const paintSea = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#1d5f8c";
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Deeper and shallower patches, so the water is not one flat blue.
  for (let i = 0; i < 40; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = 20 + random() * 40;
    const shade = random() < 0.5 ? "10, 45, 80" : "60, 140, 180";
    wrapped(x, y, (px, py) => {
      const glow = ctx.createRadialGradient(px, py, 0, px, py, r);
      glow.addColorStop(0, `rgba(${shade}, 0.22)`);
      glow.addColorStop(1, `rgba(${shade}, 0)`);
      ctx.fillStyle = glow;
      ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
    });
  }
  // Long gentle waves: each is a sine with a whole number of periods across the tile, so it meets itself at the edge.
  const rows = 22;
  for (let row = 0; row < rows; row++) {
    const base = ((row + random() * 0.6) * SIZE) / rows;
    const amplitude = 2 + random() * 2.5;
    const periods = random() < 0.5 ? 1 : 2;
    const phase = random() * Math.PI * 2;
    ctx.strokeStyle = `rgba(160, 220, 240, ${0.35 + random() * 0.3})`;
    ctx.lineWidth = 1.6;
    for (const dy of [-SIZE, 0, SIZE]) {
      ctx.beginPath();
      for (let x = 0; x <= SIZE; x += 2) {
        const y = base + dy + amplitude * Math.sin((2 * Math.PI * periods * x) / SIZE + phase);
        if (x === 0) ctx.moveTo(x, y);
        else ctx.lineTo(x, y);
      }
      ctx.stroke();
    }
  }
  // White foam crests, short arcs on the waves.
  ctx.strokeStyle = "rgba(255, 255, 255, 0.9)";
  ctx.lineWidth = 2;
  for (let i = 0; i < 60; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const span = 10 + random() * 10;
    ctx.globalAlpha = 0.5 + random() * 0.5;
    wrapped(x, y, (px, py) => {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.quadraticCurveTo(px + span / 2, py - 2.5, px + span, py);
      ctx.stroke();
    });
  }
  ctx.globalAlpha = 1;
};

const paintSand = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#e6cb8f";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const grains = ["#d4b77a", "#f1ddaa", "#c9a56a", "#fbeeca"];
  for (let i = 0; i < 1800; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    ctx.fillStyle = grains[Math.floor(random() * grains.length)]!;
    wrapped(x, y, (px, py) => ctx.fillRect(px, py, 1.4, 1.4));
  }
  for (let i = 0; i < 25; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = 1.5 + random() * 1.5;
    wrapped(x, y, (px, py) => {
      ctx.fillStyle = "#9c8358";
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#c7b08a";
      ctx.beginPath();
      ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
};

const paintForest = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#2a4f26";
  ctx.fillRect(0, 0, SIZE, SIZE);
  const greens = ["#3b6b33", "#4a7d3c", "#2f5a2a", "#56903f"];
  for (let i = 0; i < 90; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = 9 + random() * 8;
    const green = greens[Math.floor(random() * greens.length)]!;
    wrapped(x, y, (px, py) => {
      // A canopy: a shadow below, the crown, and a light spot on the upper left.
      ctx.fillStyle = "rgba(10, 30, 10, 0.45)";
      ctx.beginPath();
      ctx.arc(px + 1.5, py + 2, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = green;
      ctx.beginPath();
      ctx.arc(px, py, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "rgba(190, 235, 150, 0.3)";
      ctx.beginPath();
      ctx.arc(px - r * 0.3, py - r * 0.3, r * 0.4, 0, Math.PI * 2);
      ctx.fill();
    });
  }
};

const paintSnow = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#f2f7fb";
  ctx.fillRect(0, 0, SIZE, SIZE);
  // Soft hollows, where the snow lies lower and takes the blue of the sky.
  for (let i = 0; i < 120; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const r = 6 + random() * 12;
    wrapped(x, y, (px, py) => {
      const hollow = ctx.createRadialGradient(px, py, 0, px, py, r);
      hollow.addColorStop(0, "rgba(160, 190, 215, 0.3)");
      hollow.addColorStop(1, "rgba(160, 190, 215, 0)");
      ctx.fillStyle = hollow;
      ctx.fillRect(px - r, py - r, 2 * r, 2 * r);
    });
  }
  for (let i = 0; i < 350; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    ctx.fillStyle = random() < 0.6 ? "#ffffff" : "#cfe0ec";
    wrapped(x, y, (px, py) => ctx.fillRect(px, py, 1.2, 1.2));
  }
};

const paintTarmac = (ctx: CanvasRenderingContext2D, random: () => number) => {
  ctx.fillStyle = "#4b4f55";
  ctx.fillRect(0, 0, SIZE, SIZE);
  for (let i = 0; i < 2200; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    ctx.fillStyle = random() < 0.5 ? "#60656c" : "#3a3d42";
    wrapped(x, y, (px, py) => ctx.fillRect(px, py, 1, 1));
  }
  // A few hairline cracks.
  ctx.strokeStyle = "#34373c";
  ctx.lineWidth = 0.8;
  for (let i = 0; i < 6; i++) {
    const x = random() * SIZE;
    const y = random() * SIZE;
    const dx = (random() - 0.5) * 60;
    const dy = (random() - 0.5) * 60;
    wrapped(x, y, (px, py) => {
      ctx.beginPath();
      ctx.moveTo(px, py);
      ctx.lineTo(px + dx * 0.5, py + dy * 0.5);
      ctx.lineTo(px + dx, py + dy);
      ctx.stroke();
    });
  }
};

const painted = new Map<GroundTexture, CanvasTexture>();

/** The texture for a ground kind, painted the first time it is asked for. */
export const groundTexture = (kind: GroundTexture): CanvasTexture => {
  const known = painted.get(kind);
  if (known) return known;
  const canvas = document.createElement("canvas");
  canvas.width = SIZE;
  canvas.height = SIZE;
  const ctx = canvas.getContext("2d")!;
  const random = seeded([...kind].reduce((hash, letter) => (hash * 31 + letter.charCodeAt(0)) % 2147483647, 7));
  const painters: Record<GroundTexture, (ctx: CanvasRenderingContext2D, random: () => number) => void> = {
    grass: paintGrass,
    fields: paintFields,
    sea: paintSea,
    sand: paintSand,
    forest: paintForest,
    snow: paintSnow,
    tarmac: paintTarmac,
  };
  painters[kind](ctx, random);
  const texture = new CanvasTexture(canvas);
  texture.colorSpace = SRGBColorSpace;
  texture.wrapS = RepeatWrapping;
  texture.wrapT = RepeatWrapping;
  painted.set(kind, texture);
  return texture;
};
