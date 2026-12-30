import * as THREE from 'three';
import { GTAOPass } from 'three/addons/postprocessing/GTAOPass.js';

/**
 * Contact shadows in corners and under furniture, made for tablets.
 *
 * The stock pass draws the whole scene a second time to learn where surfaces face, and works on every pixel. This one
 * reads the depth the picture already has, works out the directions from it, and counts on a quarter of the pixels:
 * the shade is soft anyway.
 */
export class SoftShadePass extends GTAOPass {
  /** Part of the width and height the shade is counted at */
  private static readonly PART = 0.5;
  private gather: THREE.ShaderMaterial;

  constructor(scene: THREE.Scene, camera: THREE.PerspectiveCamera, width: number, height: number) {
    super(scene, camera, width, height);
    this.needsSwap = false;
    this.gather = new THREE.ShaderMaterial({
      uniforms: { tDepth: { value: null }, uInverse: { value: new THREE.Matrix4() } },
      vertexShader: 'varying vec2 vUv;\nvoid main() {\n  vUv = uv;\n  gl_Position = vec4( position.xy, 0.0, 1.0 );\n}',
      fragmentShader: /* glsl */ `
        varying vec2 vUv;
        uniform highp sampler2D tDepth;
        uniform mat4 uInverse;
        vec3 at( ivec2 p, vec2 size, float d ) {
          vec4 v = uInverse * vec4( vec3( ( vec2( p ) + 0.5 ) / size, d ) * 2.0 - 1.0, 1.0 );
          return v.xyz / v.w;
        }
        float depth( ivec2 p ) { return texelFetch( tDepth, p, 0 ).r; }
        void main() {
          ivec2 whole = textureSize( tDepth, 0 );
          vec2 size = vec2( whole );
          ivec2 p = clamp( ivec2( vUv * size ), ivec2( 2 ), whole - 3 );
          float c = depth( p );
          gl_FragDepth = c;
          if ( c >= 1.0 ) {
            gl_FragColor = vec4( 0.5, 0.5, 1.0, 1.0 );
            return;
          }
          // On each side the neighbour that lies on the same surface
          float l = depth( p - ivec2( 1, 0 ) ), l2 = depth( p - ivec2( 2, 0 ) );
          float r = depth( p + ivec2( 1, 0 ) ), r2 = depth( p + ivec2( 2, 0 ) );
          float b = depth( p - ivec2( 0, 1 ) ), b2 = depth( p - ivec2( 0, 2 ) );
          float t = depth( p + ivec2( 0, 1 ) ), t2 = depth( p + ivec2( 0, 2 ) );
          vec3 o = at( p, size, c );
          vec3 dx = abs( 2.0 * l - l2 - c ) < abs( 2.0 * r - r2 - c ) ? o - at( p - ivec2( 1, 0 ), size, l ) : at( p + ivec2( 1, 0 ), size, r ) - o;
          vec3 dy = abs( 2.0 * b - b2 - c ) < abs( 2.0 * t - t2 - c ) ? o - at( p - ivec2( 0, 1 ), size, b ) : at( p + ivec2( 0, 1 ), size, t ) - o;
          gl_FragColor = vec4( normalize( cross( dx, dy ) ) * 0.5 + 0.5, 1.0 );
        }`,
      blending: THREE.NoBlending,
      depthFunc: THREE.AlwaysDepth,
    });
    this.updatePdMaterial({ radius: 5 });
  }

  setSize(width: number, height: number) {
    super.setSize(Math.ceil(width * SoftShadePass.PART), Math.ceil(height * SoftShadePass.PART));
  }

  render(renderer: THREE.WebGLRenderer, _write: THREE.WebGLRenderTarget, picture: THREE.WebGLRenderTarget) {
    const camera = this.camera as THREE.PerspectiveCamera;
    this.gather.uniforms.tDepth.value = picture.depthTexture;
    this.gather.uniforms.uInverse.value.copy(camera.projectionMatrixInverse);
    const g = this.gtaoMaterial.uniforms;
    g.cameraNear.value = camera.near;
    g.cameraFar.value = camera.far;
    g.cameraProjectionMatrix.value.copy(camera.projectionMatrix);
    g.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
    g.cameraWorldMatrix.value.copy(camera.matrixWorld);
    this.pdMaterial.uniforms.cameraProjectionMatrixInverse.value.copy(camera.projectionMatrixInverse);
    this.blendMaterial.uniforms.intensity.value = this.blendIntensity;
    this.blendMaterial.uniforms.tDiffuse.value = this.pdRenderTarget.texture;
    const draw = (m: THREE.ShaderMaterial, to: THREE.WebGLRenderTarget, clear?: number) => inner(this)._renderPass(renderer, m, to, clear, 1);
    draw(this.gather, inner(this).normalRenderTarget, 0x7777ff);
    draw(this.gtaoMaterial, this.gtaoRenderTarget, 0xffffff);
    draw(this.pdMaterial, this.pdRenderTarget, 0xffffff);
    // Straight onto the picture: no copy of it is needed
    draw(this.blendMaterial, picture);
  }

  dispose() {
    this.gather.dispose();
    super.dispose();
  }
}

interface Inner {
  normalRenderTarget: THREE.WebGLRenderTarget;
  _renderPass(r: THREE.WebGLRenderer, m: THREE.Material, to: THREE.WebGLRenderTarget, clear?: number, alpha?: number): void;
}
/** The helpers of the stock pass that its types leave out */
const inner = (p: GTAOPass) => p as unknown as Inner;

/** What a picture is drawn into so that its depth can be read afterwards */
export function pictureTarget(renderer: THREE.WebGLRenderer): THREE.WebGLRenderTarget {
  const size = renderer.getDrawingBufferSize(new THREE.Vector2());
  const depthTexture = new THREE.DepthTexture(size.x, size.y, THREE.UnsignedIntType);
  return new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthTexture });
}
