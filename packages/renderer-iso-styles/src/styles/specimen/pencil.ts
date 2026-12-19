/** Graphite on white: the two shaders, pencilled solids and tinted glass. */
import { DoubleSide, type Material, ShaderMaterial } from "three";

const vertexShader = `
  varying vec3 vColor;
  varying vec3 vNormalWorld;
  void main() {
    vColor = color;
    vNormalWorld = normalize(mat3(modelMatrix) * normal);
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }`;

/** Worked in sRGB, as pencil on paper is; grain and hatching are fixed to the screen. */
const common = `
  varying vec3 vColor;
  varying vec3 vNormalWorld;
  float speck(vec2 p) { return fract(sin(dot(p, vec2(12.9898, 78.233))) * 43758.5453); }
`;

/** The darker the paint, the more the strokes show in it. */
export const graphite = (): Material =>
  new ShaderMaterial({
    vertexColors: true,
    polygonOffset: true,
    polygonOffsetFactor: 1,
    polygonOffsetUnits: 1,
    vertexShader,
    fragmentShader: `
      ${common}
      void main() {
        vec3 n = normalize(vNormalWorld);
        float up = clamp(n.y, 0.0, 1.0);
        float right = step(abs(n.z), abs(n.x));
        float tone = mix(mix(0.92, 0.8, right), 1.03, smoothstep(0.2, 0.8, up));
        vec3 paint = pow(vColor, vec3(1.0 / 2.2)) * tone;
        float dark = 1.0 - dot(paint, vec3(0.3, 0.59, 0.11));
        vec2 p = gl_FragCoord.xy;
        vec3 lead = vec3(0.17, 0.15, 0.14);
        float across = p.x * 0.8 - p.y * 0.6;
        float column = floor(across / 1.7);
        float stroke = speck(vec2(column, floor((p.x * 0.6 + p.y * 0.8) / 9.0 + speck(vec2(column, 3.0)))));
        paint = mix(paint, lead, smoothstep(0.45, 1.0, stroke) * (dark * 0.62));
        paint = mix(paint, vec3(1.0), step(0.86, speck(floor(p / 1.6) + 7.0)) * dark * 0.35);
        float hatch = 1.0 - smoothstep(0.7, 1.7, mod(p.x + p.y + speck(floor(p / 11.0)) * 1.5, 4.5));
        paint = mix(paint, lead, hatch * (1.0 - up) * (0.04 + right * 0.2) * (0.4 + dark));
        paint = mix(paint, lead, step(0.987, speck(floor(p / 2.0))) * 0.35);
        gl_FragColor = vec4(paint, 1.0);
      }`,
  });

/** A thin wash of the vertex colour: barely there from above, fuller at the sides. */
export const pane = (): Material =>
  new ShaderMaterial({
    vertexColors: true,
    transparent: true,
    depthWrite: false,
    side: DoubleSide,
    vertexShader,
    fragmentShader: `
      ${common}
      void main() {
        vec3 n = normalize(vNormalWorld);
        float alpha = abs(n.y) > 0.5 ? 0.1 : abs(n.x) > abs(n.z) ? 0.3 : 0.22;
        if (!gl_FrontFacing) alpha *= 0.55;
        alpha *= 0.9 + 0.2 * speck(floor(gl_FragCoord.xy / 2.0));
        gl_FragColor = vec4(pow(vColor, vec3(1.0 / 2.2)), alpha);
      }`,
  });
