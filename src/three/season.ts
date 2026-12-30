import * as THREE from 'three';
import { SEASON_TINT, seasonOf } from '../engine/seasons';

/** One set of values for every green thing in view: changing the season is only a change of numbers */
const uniforms = {
  uSeasonGrass: { value: new THREE.Color('#ffffff') },
  uSeasonLeaves: { value: new THREE.Color('#ffffff') },
  uSeasonMix: { value: 0 },
  uSeasonSnow: { value: 0 },
};

/** `snowing` lays a thicker cover than a clear winter day */
export function setSeason(day: number, snowing: boolean) {
  const season = seasonOf(day);
  const tint = SEASON_TINT[season];
  uniforms.uSeasonGrass.value.set(tint.grass);
  uniforms.uSeasonLeaves.value.set(tint.leaves);
  uniforms.uSeasonMix.value = tint.leafMix;
  uniforms.uSeasonSnow.value = season === 'winter' ? (snowing ? 0.92 : 0.74) : 0;
}

/**
 * Makes a material follow the seasons.
 * `leaves`: crowns of trees · `pine`: green all year, white in the snow · `ground`: lawns · `roof`: only snow, only on top ·
 * `mixed`: a town mesh with many colours, where whatever is green counts as plants
 */
export function followSeason<M extends THREE.MeshStandardMaterial>(material: M, kind: 'leaves' | 'pine' | 'ground' | 'roof' | 'mixed'): M {
  const body = {
    leaves: 'diffuseColor.rgb = mix(diffuseColor.rgb, uSeasonLeaves, uSeasonMix);',
    pine: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.97), uSeasonSnow * smoothstep(0.1, 0.55, vSeasonUp));',
    ground: 'diffuseColor.rgb = mix(diffuseColor.rgb * uSeasonGrass, vec3(0.86, 0.91, 0.96), uSeasonSnow);',
    roof: 'diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.88, 0.92, 0.97), uSeasonSnow * smoothstep(0.35, 0.75, vSeasonUp));',
    mixed: `float green = smoothstep(0.02, 0.1, diffuseColor.g - max(diffuseColor.b * 1.3, diffuseColor.r * 0.82));
      float high = smoothstep(0.35, 1.2, vSeasonY);
      diffuseColor.rgb = mix(diffuseColor.rgb, mix(diffuseColor.rgb * uSeasonGrass, uSeasonLeaves, high * uSeasonMix), green);
      float lie = max(green * (1.0 - high), high * smoothstep(0.35, 0.75, vSeasonUp));
      diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.86, 0.91, 0.96), uSeasonSnow * lie);`,
  }[kind];
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = `varying float vSeasonUp;\nvarying float vSeasonY;\n${shader.vertexShader}`
      .replace(
        '#include <beginnormal_vertex>',
        `#include <beginnormal_vertex>
        vec3 seasonN = objectNormal;
        #ifdef USE_INSTANCING
          seasonN = mat3(instanceMatrix) * seasonN;
        #endif
        vSeasonUp = normalize(mat3(modelMatrix) * seasonN).y;`
      )
      .replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
        vec4 seasonP = vec4(transformed, 1.0);
        #ifdef USE_INSTANCING
          seasonP = instanceMatrix * seasonP;
        #endif
        vSeasonY = (modelMatrix * seasonP).y;`
      );
    shader.fragmentShader = `uniform vec3 uSeasonGrass;\nuniform vec3 uSeasonLeaves;\nuniform float uSeasonMix;\nuniform float uSeasonSnow;\nvarying float vSeasonUp;\nvarying float vSeasonY;\n${shader.fragmentShader}`.replace(
      '#include <color_fragment>',
      `#include <color_fragment>\n${body}`
    );
  };
  material.customProgramCacheKey = () => `season-${kind}`;
  // The batcher may join meshes with this shader: it asks only for the direction and height in the world
  material.userData.canBatch = true;
  return material;
}

export const underRoof = (floors: Record<string, string>, x: number, z: number): boolean =>
  floors[`${Math.floor(x)},${Math.floor(z)}`] !== undefined;

const FLAKES = 420;

/** Soft snowfall around the home */
export class Snowfall {
  readonly points: THREE.Points;
  private pos = new Float32Array(FLAKES * 3);
  private attr = new THREE.BufferAttribute(this.pos, 3);

  constructor() {
    const dot = document.createElement('canvas');
    dot.width = dot.height = 32;
    const ctx = dot.getContext('2d')!;
    const glow = ctx.createRadialGradient(16, 16, 2, 16, 16, 15);
    glow.addColorStop(0, '#ffffff');
    glow.addColorStop(0.55, 'rgba(255,255,255,0.85)');
    glow.addColorStop(1, 'rgba(255,255,255,0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, 32, 32);
    for (let i = 0; i < FLAKES; i++) {
      this.pos[i * 3] = -8 + Math.random() * 28;
      this.pos[i * 3 + 1] = Math.random() * 13;
      this.pos[i * 3 + 2] = -8 + Math.random() * 28;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', this.attr);
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map: new THREE.CanvasTexture(dot), color: '#ffffff', size: 0.12, transparent: true, opacity: 0.9, depthWrite: false })
    );
    this.points.visible = false;
    this.points.frustumCulled = false;
  }

  update(on: boolean, dt: number, elapsed: number, floors: Record<string, string>) {
    this.points.visible = on;
    if (!on) return;
    for (let i = 0; i < FLAKES; i++) {
      this.pos[i * 3] += Math.sin(elapsed * 0.9 + i) * dt * 0.35;
      this.pos[i * 3 + 1] -= dt * (0.9 + (i % 7) * 0.09);
      const y = this.pos[i * 3 + 1];
      // The roof keeps the rooms dry even while it is hidden
      if (y < 0.05 || (y < 2.6 && underRoof(floors, this.pos[i * 3], this.pos[i * 3 + 2]))) this.pos[i * 3 + 1] = 12.5;
    }
    this.attr.needsUpdate = true;
  }
}
