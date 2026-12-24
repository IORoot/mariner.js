/**
 * What moves along a line, as the still shapes it is at one moment. It is drawn by a shader (see
 * `traffic.ts`), which has no shapes to read, so each kind's pattern is written again here.
 */
import { Color, type Mesh, type ShaderMaterial } from "three";
import { shaderOpacity } from "./fade.ts";
import { clip, type Corner, type Paint } from "./svg-faces.ts";
import { KINDS, PATTERN } from "./traffic.ts";

interface Marker {
  /** How far along the line and across it, from -1 to 1, each corner is. The third number is unused. */
  readonly corners: readonly Corner[];
  readonly paint: Paint;
}

const box = (start: number, end: number, low = -1, high = 1): Corner[] => [
  [start, low, 0],
  [end, low, 0],
  [end, high, 0],
  [start, high, 0],
];

const hash = (x: number, y: number) => {
  const [a, b, c] = PATTERN.hash;
  const value = Math.sin(x * a + y * b) * c;
  return value - Math.floor(value);
};

/** Bands that stand for one swing of a gradient, and for a comet's tail. */
const BANDS = 16;

/** The markers on the stretch of a line from `low` to `high`. */
const markersOn = (material: ShaderMaterial, low: number, high: number): Marker[] => {
  const { uniforms } = material;
  const value = <T = number>(name: string) => uniforms[name]!.value as T;
  const kind = Object.keys(KINDS)[value("kind")] as keyof typeof KINDS;
  const [time, speed, repeat, reach] = [value("time"), value("speed"), value("repeat"), value("reach")];
  const [main, second] = [value<Color>("colour"), value<Color>("second")];
  const paint = (mix = 0, towards = second, opacity = 1): Paint => ({
    colour: `#${main.clone().lerp(towards, mix).getHexString()}`,
    opacity,
  });
  const plain = paint();
  const faded = shaderOpacity(material);
  const markers: Marker[] = [];
  /** Calls `draw` with where each repeat starts, of those that come within `spread` of the stretch. */
  const each = (draw: (start: number) => void, spread = repeat, rate = speed) => {
    const phase = (time * rate) % repeat;
    for (let k = Math.floor((low - spread - phase) / repeat); phase + k * repeat < high + spread; k++)
      draw(phase + k * repeat);
  };
  const add = (corners: readonly Corner[], colour = plain) => markers.push({ corners, paint: colour });

  /** A kind without a pattern here is a type error. */
  const patterns: Record<keyof typeof KINDS, () => void> = {
    pulses: () => each((x) => add(box(x, x + PATTERN.pulse))),
    dashes: () => each((x) => add(box(x, x + PATTERN.dash))),
    packets() {
      const { length, from, to, across, dark } = PATTERN.packet;
      const edge = paint(dark, new Color(0, 0, 0));
      each((x) => {
        const [outer, inner] = [box(x, x + length), box(x + from, x + to, -across, across)];
        // A whole box under the middle would show through one that is see-through, so that has a frame round it.
        if (faded === 1) add(outer, edge);
        else
          outer.forEach((corner, i) => {
            const next = (i + 1) % 4;
            add([corner, outer[next]!, inner[next]!, inner[i]!], edge);
          });
        add(inner);
      });
    },
    chevrons: () =>
      each((x) => {
        for (const side of [-1, 1])
          add([
            [x, 0, 0],
            [x + PATTERN.chevron, 0, 0],
            [x + PATTERN.chevron - reach, side, 0],
            [x - reach, side, 0],
          ]);
      }),
    dots() {
      // Soft at the rim in the shader: this is the middle of that.
      const radius = ((PATTERN.dot + 1) / 2) * reach;
      each((x) =>
        add(
          Array.from({ length: 24 }, (_, i): Corner => {
            const angle = (i / 12) * Math.PI;
            return [x + repeat / 2 + Math.cos(angle) * radius, (Math.sin(angle) * radius) / reach, 0];
          }),
        ),
      );
    },
    gradient() {
      const bands = Array.from({ length: BANDS }, (_, i) =>
        paint(0.5 + 0.5 * Math.sin(((i + 0.5) / BANDS) * 2 * Math.PI)),
      );
      each((x) => {
        for (const [i, band] of bands.entries())
          add(box(x + (i / BANDS) * repeat, x + ((i + 1) / BANDS) * repeat), band);
      });
    },
    comet() {
      const { tail, head: tip, narrow: least } = PATTERN.comet;
      const left = (behind: number) => 1 - behind / tail;
      const slices = [0, ...Array.from({ length: BANDS }, (_, i) => tip + (i / BANDS) * (tail - tip)), tail];
      each((head) => {
        for (let i = 1; i < slices.length; i++) {
          const [near, far] = [slices[i - 1]!, slices[i]!];
          const [wide, narrow] = [least + (1 - least) * left(near), least + (1 - least) * left(far)];
          const corners: Corner[] = [
            [head - near, wide, 0],
            [head - near, -wide, 0],
            [head - far, -narrow, 0],
            [head - far, narrow, 0],
          ];
          add(corners, paint(i === 1 ? 1 : 0, second, left((near + far) / 2)));
        }
      }, tail);
    },
    pixels() {
      const { lane: faintest, square, slow } = PATTERN.pixel;
      const [lanes, cells] = [value("lanes"), value("cells")];
      const cell = repeat / cells;
      for (let lane = 0; lane < lanes; lane++) {
        const across = [(2 * lane) / lanes - 1, (2 * (lane + 1)) / lanes - 1] as const;
        each(
          (x) => {
            const from = Math.max(0, Math.floor((low - x) / cell));
            for (let i = from; i < Math.min(cells, Math.ceil((high - x) / cell)); i++) {
              const opacity = (faintest + (1 - faintest) * hash(lane, 1)) * (square + (1 - square) * hash(lane, i));
              add(box(x + i * cell, x + (i + 1) * cell, ...across), paint(0, second, Math.round(opacity * 20) / 20));
            }
          },
          repeat,
          speed * (slow + hash(lane, 0)),
        );
      }
    },
  };
  patterns[kind]();
  return faded === 1
    ? markers
    : markers.map((m) => ({ ...m, paint: { ...m.paint, opacity: m.paint.opacity * faded } }));
};

/** Every marker on a ribbon, given where its corners are on screen. */
export const trafficMarkers = ({ geometry, material }: Mesh, cornerAt: (index: number) => Corner): Marker[] => {
  const flow = geometry.getAttribute("flow");
  const markers: Marker[] = [];
  // As `traffic` lays them out, six corners to a leg: the first two run along one side of it, and the third is across from the second.
  for (let i = 0; i < flow.count; i += 6) {
    const [start, end] = [flow.getX(i), flow.getX(i + 1)];
    const [low, high] = [Math.min(start, end), Math.max(start, end)];
    const [a, b, c] = [cornerAt(i), cornerAt(i + 1), cornerAt(i + 2)];
    const place = ([along, across]: Corner) =>
      a.map((v, k) => v + ((b[k]! - v) * (along - start)) / (end - start) + ((c[k]! - b[k]!) * (1 - across)) / 2);
    for (const { corners, paint } of markersOn(material as ShaderMaterial, low, high)) {
      const inside = clip(
        clip(corners, ([along]) => low - along),
        ([along]) => along - high,
      );
      if (inside.length > 2)
        markers.push({ corners: inside.map((corner) => place(corner) as unknown as Corner), paint });
    }
  }
  return markers;
};
