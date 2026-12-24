/**
 * Unlit shading for the drawn styles: a tone per face direction, with optional
 * hatching in the shade and paper grain, both fixed to the screen like a drawing.
 */
import { BackSide, Color, DoubleSide, type Material, ShaderMaterial } from "three";

export interface Cel {
  /** How bright faces that look up, to the front left and to the front right are. */
  readonly tones?: readonly [number, number, number];
  /** What the shade leans towards. */
  readonly shadow?: string;
  /** What the shade of yellows and oranges leans towards instead, so that it doesn't turn muddy. */
  readonly warmShadow?: string;
  /** Hatch lines: their colour, strength (0 to 1) and spacing in rendered px. */
  readonly hatch?: { readonly colour: string; readonly strength: number; readonly spacing: number };
  /** Paper grain, 0 to 1. */
  readonly grain?: number;
  /** Pale streaks where a crayon has missed the paper, 0 to 1. */
  readonly streaks?: number;
  readonly opacity?: number;
}

export const cel = ({
  tones = [1, 0.86, 0.7],
  shadow = "#000000",
  warmShadow = shadow,
  hatch,
  grain = 0,
  streaks = 0,
  opacity = 1,
}: Cel = {}): Material =>
  new ShaderMaterial({
    vertexColors: true,
    transparent: opacity < 1,
    depthWrite: opacity >= 1,
    side: opacity < 1 ? DoubleSide : 0,
    // Keeps inked edges from sinking into the faces they outline.
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    uniforms: {
      tones: { value: [...tones] },
      shadow: { value: new Color(shadow) },
      warmShadow: { value: new Color(warmShadow) },
      ink: { value: new Color(hatch?.colour ?? "#000000") },
      strength: { value: hatch?.strength ?? 0 },
      spacing: { value: hatch?.spacing ?? 6 },
      grain: { value: grain },
      streaks: { value: streaks },
      opacity: { value: opacity },
      // Rendered px for each one counted below: a large picture has more of them.
      pixel: { value: 1 },
    },
    vertexShader: `
      varying vec3 vColor;
      varying vec3 vNormalWorld;
      void main() {
        vColor = color;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform float tones[3];
      uniform vec3 shadow, warmShadow;
      uniform vec3 ink;
      uniform float strength, spacing, grain, streaks, opacity, pixel;
      varying vec3 vColor;
      varying vec3 vNormalWorld;
      float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
      void main() {
        vec3 n = normalize(vNormalWorld) * (gl_FrontFacing ? 1.0 : -1.0);
        float up = clamp(n.y, 0.0, 1.0);
        float side = abs(n.x) > abs(n.z) ? tones[2] : tones[1];
        float tone = mix(side, tones[0], smoothstep(0.2, 0.8, up));
        vec3 lean = mix(shadow, warmShadow, smoothstep(0.15, 0.4, vColor.r - vColor.b));
        vec3 paint = mix(lean, vColor, tone);
        float shade = clamp((tones[0] - tone) * 3.0, 0.0, 1.0);
        vec2 p = gl_FragCoord.xy / pixel;
        float one = 1.0 - smoothstep(0.8, 1.8, mod(p.x + p.y + speck(floor(p / 9.0)) * 1.5, spacing));
        float two = shade > 0.75 ? 1.0 - smoothstep(0.8, 1.8, mod(p.x - p.y, spacing)) : 0.0;
        paint = mix(paint, ink, max(one, two) * shade * strength);
        float across = p.x * 0.8 - p.y * 0.6;
        float crayon = speck(vec2(floor(across / 2.0), floor((p.x * 0.6 + p.y * 0.8) / 23.0 + speck(vec2(floor(across / 2.0), 1.0)))));
        paint = mix(paint, vec3(1.0), streaks * smoothstep(0.35, 1.0, crayon));
        paint *= 1.0 - grain * speck(floor(p / 2.0));
        gl_FragColor = vec4(paint, opacity);
        #include <colorspace_fragment>
      }`,
  });

/** The back faces pushed out by `width` units: a silhouette line round smooth shapes. */
export const shell = (colour: string, width: number): Material =>
  new ShaderMaterial({
    side: BackSide,
    // For an SVG, which has to draw what the shader does.
    userData: { shell: true },
    uniforms: { colour: { value: new Color(colour) }, width: { value: width } },
    vertexShader: `
      uniform float width;
      void main() {
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position + normal * width, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 colour;
      void main() {
        gl_FragColor = vec4(colour, 1.0);
        #include <colorspace_fragment>
      }`,
  });
