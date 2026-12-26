/**
 * The 1px outline: the scene is drawn into a low-resolution target, then copied
 * to the canvas, painting any pixel that lies well behind one of its four
 * neighbours, by more than the slope on its other side accounts for: a floor
 * seen at a low angle is steep, not edged. Outlines so fall just outside each silhouette, exactly one
 * rendered pixel wide at any zoom.
 *
 * A connection can have a border of its own. Where any does, the scene is drawn a second time into a
 * target that holds each pixel's border, and an outline pixel takes the border of the neighbour nearest
 * the camera: the one the edge belongs to.
 *
 * Flat text can't be read in large pixels, so it is drawn last, smooth, on a canvas finer than the target. The
 * copy leaves the canvas each pixel's depth, an outline's being its object's, so that objects still hide it.
 */
import { type Frame, WORDS_LAYER } from "@mariner/renderer-three-base";
import {
  Color,
  DepthTexture,
  DoubleSide,
  type Material,
  Mesh,
  NearestFilter,
  type Object3D,
  type OrthographicCamera,
  PlaneGeometry,
  type Scene,
  ShaderMaterial,
  SRGBColorSpace,
  Vector2,
  Vector4,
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
  uniform sampler2D borderMap;
  uniform bool bordered;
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
    vec2 right = vec2(1.0, 0.0);
    vec2 up = vec2(0.0, 1.0);
    float stepRight = stepTo(here, right);
    float stepLeft = stepTo(here, -right);
    float stepUp = stepTo(here, up);
    float stepDown = stepTo(here, -up);
    float most = max(max(stepRight, stepLeft), max(stepUp, stepDown));
    // The edge belongs to the neighbour it is the biggest step from.
    vec2 nearest = stepRight == most ? right : stepLeft == most ? -right : stepUp == most ? up : -up;
    bool edge = most > step_;
    vec4 border = bordered ? texture2D(borderMap, vUv + nearest * texel) : vec4(outline, 1.0);
    vec3 colour = texture2D(colourMap, vUv).rgb;
    gl_FragColor = vec4(edge ? mix(colour, border.rgb, border.a) : colour, 1.0);
    #include <colorspace_fragment>
    gl_FragDepth = edge ? depthAt(nearest) : here;
  }
`;

/** Draws each object as its border, in the same place as the scene draws it. */
const borderVertexShader = /* glsl */ `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const borderFragmentShader = /* glsl */ `
  uniform vec4 border;
  void main() {
    gl_FragColor = border;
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
  const borders = new WebGLRenderTarget(1, 1, {
    colorSpace: SRGBColorSpace,
    minFilter: NearestFilter,
    magFilter: NearestFilter,
  });
  const material = new ShaderMaterial({
    vertexShader,
    fragmentShader,
    uniforms: {
      colourMap: { value: target.texture },
      depthMap: { value: target.depthTexture },
      borderMap: { value: borders.texture },
      bordered: { value: false },
      texel: { value: new Vector2() },
      outline: { value: new Color() },
      step_: { value: 0 },
    },
  });
  // Polygon offset as the cables have, so that a border lying on a floor is not lost to it.
  const borderMaterial = new ShaderMaterial({
    vertexShader: borderVertexShader,
    fragmentShader: borderFragmentShader,
    uniforms: { border: { value: new Vector4(0, 0, 0, 1) } },
    side: DoubleSide,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  });
  const screen = new Mesh(new PlaneGeometry(2, 2), material);
  // The shader ignores the camera, so the quad must not be culled by it.
  screen.frustumCulled = false;
  const size = new Vector2();

  /** Each object's border as the border pass draws it: its own, else the theme's outline, solid. */
  const paint = (object: Object3D) => {
    const own = object.userData.border as Vector4 | undefined;
    const outline = material.uniforms.outline!.value as Color;
    if (own) borderMaterial.uniforms.border!.value.copy(own);
    else borderMaterial.uniforms.border!.value.set(outline.r, outline.g, outline.b, 1);
  };

  /** Over the copy, which has the depth of a floor only as finely as its large pixels go. */
  const drawWords = (
    gl: WebGLRenderer,
    scene: Scene,
    camera: OrthographicCamera,
    words: readonly Mesh[],
    magnified: number,
  ) => {
    // Nearer by as much as a floor may slope within one of them, or it would show through the words.
    for (const { material, userData } of words)
      Object.assign(material as Material, {
        polygonOffset: true,
        polygonOffsetFactor: -magnified * ((userData.slope as number | undefined) ?? 1),
      });
    const { background } = scene;
    // Or it would be painted over the copy.
    scene.background = null;
    gl.autoClear = false;
    camera.layers.set(WORDS_LAYER);
    gl.render(scene, camera);
    camera.layers.set(0);
    gl.autoClear = true;
    scene.background = background;
  };

  return {
    render(gl: WebGLRenderer, scene: Scene, camera: OrthographicCamera, { theme, unitsPerPixel, magnified }: Frame) {
      gl.getDrawingBufferSize(size).divideScalar(magnified);
      target.setSize(size.x, size.y);
      borders.setSize(size.x, size.y);
      material.uniforms.texel!.value.set(1 / size.x, 1 / size.y);
      material.uniforms.outline!.value.set(theme.outline);
      material.uniforms.step_!.value = Math.max(MIN_STEP, MIN_STEP_PIXELS * unitsPerPixel) / (camera.far - camera.near);

      let bordered = false;
      const words: Mesh[] = [];
      scene.traverse((object) => {
        if (object.layers.isEnabled(WORDS_LAYER)) words.push(object as Mesh);
        if (object.userData.border) bordered = true;
        if ((object as Mesh).material) object.onBeforeRender = () => paint(object);
      });
      material.uniforms.bordered!.value = bordered;

      camera.layers.disable(WORDS_LAYER);
      gl.setRenderTarget(target);
      gl.render(scene, camera);
      if (bordered) {
        scene.overrideMaterial = borderMaterial;
        gl.setRenderTarget(borders);
        gl.render(scene, camera);
        scene.overrideMaterial = null;
      }
      gl.setRenderTarget(null);
      gl.render(screen, camera);
      if (words.length) drawWords(gl, scene, camera, words, magnified);
      camera.layers.enable(WORDS_LAYER);
    },

    dispose() {
      // Freed on the GPU only; three re-allocates them if rendered again.
      target.dispose();
      borders.dispose();
      material.dispose();
      borderMaterial.dispose();
      screen.geometry.dispose();
    },
  };
};
