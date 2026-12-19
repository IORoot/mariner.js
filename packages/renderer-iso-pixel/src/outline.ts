/**
 * The 1px outline: the scene is drawn into a low-resolution target, then copied
 * to the canvas, painting any pixel that lies well behind one of its four
 * neighbours, by more than the slope on its other side accounts for: a floor
 * seen at a low angle is steep, not edged. Outlines so fall just outside each silhouette, exactly one
 * rendered pixel wide at any zoom.
 */
import type { Frame } from "@infrastructuremap/renderer-three-base";
import {
  Color,
  DepthTexture,
  Mesh,
  NearestFilter,
  type OrthographicCamera,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  type WebGLRenderer,
  WebGLRenderTarget,
} from "three";

/**
 * Smallest depth step, in units, that gets an outline. Also never less than a
 * few pixels' worth, so that steeply slanted faces don't outline themselves.
 */
const MIN_STEP = 0.75;
const MIN_STEP_PIXELS = 3;

const vertexShader = /* glsl */ `
  varying vec2 vUv;
  void main() {
    vUv = uv;
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const fragmentShader = /* glsl */ `
  uniform sampler2D colourMap;
  uniform sampler2D depthMap;
  uniform vec2 texel;
  uniform vec3 outline;
  uniform float step_;
  varying vec2 vUv;

  float depthAt(vec2 offset) {
    return texture2D(depthMap, vUv + offset * texel).x;
  }

  // How much farther this pixel is than one neighbour, beyond what the other explains.
  float stepTo(float here, vec2 side) {
    return (here - depthAt(side)) - max(depthAt(-side) - here, 0.0);
  }

  void main() {
    float here = depthAt(vec2(0.0));
    float most = max(
      max(stepTo(here, vec2(1.0, 0.0)), stepTo(here, vec2(-1.0, 0.0))),
      max(stepTo(here, vec2(0.0, 1.0)), stepTo(here, vec2(0.0, -1.0)))
    );
    bool edge = most > step_;
    gl_FragColor = vec4(edge ? outline : texture2D(colourMap, vUv).rgb, 1.0);
    #include <colorspace_fragment>
  }
`;

export const createOutlinePass = () => {
  // sRGB storage keeps palette colours byte-exact through the extra pass.
  const target = new WebGLRenderTarget(1, 1, {
    colorSpace: SRGBColorSpace,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
    depthTexture: new DepthTexture(1, 1),
  });
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      colourMap: { value: target.texture },
      depthMap: { value: target.depthTexture },
      texel: { value: new Vector2() },
      outline: { value: new Color() },
      step_: { value: 0 },
    },
  });
  const screen = new Mesh(new PlaneGeometry(2, 2), material);
  // The shader ignores the camera, so the quad must not be culled by it.
  screen.frustumCulled = false;
  const size = new Vector2();

  return {
    render(gl: WebGLRenderer, scene: Scene, camera: OrthographicCamera, { theme, unitsPerPixel }: Frame) {
      gl.getDrawingBufferSize(size);
      target.setSize(size.x, size.y);
      material.uniforms.texel!.value.set(1 / size.x, 1 / size.y);
      material.uniforms.outline!.value.set(theme.outline);
      material.uniforms.step_!.value = Math.max(MIN_STEP, MIN_STEP_PIXELS * unitsPerPixel) / (camera.far - camera.near);
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      gl.setRenderTarget(null);
      gl.render(screen, camera);
    },

    dispose() {
      // Freed on the GPU only; three re-allocates them if rendered again.
      target.dispose();
      material.dispose();
      screen.geometry.dispose();
    },
  };
};
