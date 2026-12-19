/**
 * Unlit and soft: a tone each for the top, the front and the side, blended over
 * the bevels, which also catch a little light.
 */
import { Color, MeshBasicMaterial, ShaderMaterial } from "three";

const solid = () =>
  new ShaderMaterial({
    vertexColors: true,
    uniforms: { warm: { value: new Color("#5d4a3c") }, cool: { value: new Color("#1f355e") } },
    vertexShader: `
      varying vec3 vColor;
      varying vec3 vNormalWorld;
      void main() {
        vColor = color;
        vNormalWorld = normalize(mat3(modelMatrix) * normal);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }`,
    fragmentShader: `
      uniform vec3 warm, cool;
      varying vec3 vColor;
      varying vec3 vNormalWorld;
      void main() {
        vec3 n = normalize(vNormalWorld);
        vec3 w = n * n;
        float up = step(0.0, n.y) * w.y;
        float under = w.y - up;
        float tone = up * 1.0 + w.z * 0.73 + (w.x + under) * 0.5;
        vec3 lean = mix(warm, cool, smoothstep(0.0, 0.12, vColor.b - vColor.r));
        vec3 paint = mix(lean, vColor, tone);
        // The bevels between faces catch the light from above.
        float edge = 1.0 - max(w.x, max(w.y, w.z));
        paint = mix(paint, vec3(1.0), 0.35 * edge * smoothstep(0.0, 0.5, n.y));
        gl_FragColor = vec4(paint, 1.0);
        #include <colorspace_fragment>
      }`,
  });

export const materials = () => {
  const glow = new MeshBasicMaterial({ vertexColors: true });
  // Only the contact shadows are see-through.
  const glass = new MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.05, depthWrite: false });
  const lit = solid();
  return { solid: lit, glow, glass };
};
