import * as THREE from 'three';
import { LOT } from '../engine/lot';
import type { HouseLayout } from '../types/game';
import { UP_Y } from '../engine/levels';
import { computeRoomIds, roomIdAt } from '../engine/rooms';

/**
 * Lamps light only the room they stand in.
 *
 * Point lights in three.js shine through walls (they cast no shadows: shadowed point lights are far
 * too expensive on tablets). Instead, every lot cell gets a room id in a small texture: each room
 * enclosed by walls, doors or windows gets its own id (also a floored room with a gap in its walls),
 * and everything else connected to the lot edge (the yard, paths) shares id 0. Lit materials are patched so that a point light
 * adds nothing to a surface whose room differs from the room the light is in.
 */
export interface RoomLightMask {
  /** Patch lit materials in the scene that are not patched yet (cheap when nothing is new). */
  patchScene(scene: THREE.Object3D): void;
  /** The same for one material */
  patch(m: THREE.Material): void;
  /** The patch itself, for a material with more changes of its own */
  compile(shader: THREE.WebGLProgramParametersWithUniforms): void;
  /** Has this material a shader of its own (snow on the grass)? */
  hasOwnShader(m: THREE.Material): boolean;
  /** Rebuild the room map when the walls change. */
  update(walls: HouseLayout['walls'], floorTiles?: HouseLayout['floorTiles']): void;
  /** Room id at a world position (0: yard or a room open to it). */
  roomAt(x: number, z: number): number;
  /** Call every frame before rendering: light positions reach the shader in view space. */
  setCamera(camera: THREE.Camera): void;
  dispose(): void;
}

const W = LOT.maxX - LOT.minX;
const D = LOT.maxZ - LOT.minZ;

export { computeRoomIds };

const VERTEX_COMMON = /* glsl */ `#include <common>
varying vec3 vRoomWorldPos;`;

const VERTEX_WORLDPOS = /* glsl */ `#include <project_vertex>
{
  vec4 roomWp = vec4( transformed, 1.0 );
  #ifdef USE_BATCHING
    roomWp = batchingMatrix * roomWp;
  #endif
  #ifdef USE_INSTANCING
    roomWp = instanceMatrix * roomWp;
  #endif
  vRoomWorldPos = ( modelMatrix * roomWp ).xyz;
}`;

const FRAGMENT_COMMON = /* glsl */ `#include <common>
varying vec3 vRoomWorldPos;
uniform sampler2D uRoomMask;
uniform vec4 uRoomMaskRect;
uniform mat4 uRoomViewToWorld;
uniform float uRoomUpY;
// The texture holds both floors: the lower one in its first half
float roomIdAt( vec3 at, float upY ) {
  vec2 uv = clamp( ( at.xz - uRoomMaskRect.xy ) / uRoomMaskRect.zw, vec2( 0.001 ), vec2( 0.999 ) );
  uv.y = uv.y * 0.5 + ( at.y > upY ? 0.5 : 0.0 );
  return texture2D( uRoomMask, uv ).r;
}
float roomLightFactor( vec3 lightViewPos ) {
  vec3 lightWorld = ( uRoomViewToWorld * vec4( lightViewPos, 1.0 ) ).xyz;
  // Ceiling lights of the lower floor sit a little above its ceiling
  return abs( roomIdAt( lightWorld, uRoomUpY + 0.3 ) - roomIdAt( vRoomWorldPos, uRoomUpY ) ) < 0.002 ? 1.0 : 0.0;
}`;

const POINT_LIGHT_LINE = 'getPointLightInfo( pointLight, geometryPosition, directLight );';
const POINT_BLOCK_START = '#if ( NUM_POINT_LIGHTS > 0 ) && defined( RE_Direct )';
const SPOT_BLOCK_START = '#if ( NUM_SPOT_LIGHTS > 0 ) && defined( RE_Direct )';
/**
 * Lamps give soft, diffuse light: no glossy hotspot that slides over the floor as the camera
 * turns (also from a varnish clearcoat). Only the point lights see a rougher (or less shiny) surface; sun and moon keep the real one.
 */
const SOFTEN_BEGIN = `#if defined( STANDARD )
  float roomSavedRoughness = material.roughness;
  material.roughness = max( material.roughness, 0.95 );
  #ifdef USE_CLEARCOAT
  float roomSavedCoatRoughness = material.clearcoatRoughness;
  material.clearcoatRoughness = max( material.clearcoatRoughness, 0.95 );
  #endif
#elif defined( PHONG )
  float roomSavedSpecular = material.specularStrength;
  material.specularStrength *= 0.08;
#endif`;
const SOFTEN_END = `#if defined( STANDARD )
  material.roughness = roomSavedRoughness;
  #ifdef USE_CLEARCOAT
  material.clearcoatRoughness = roomSavedCoatRoughness;
  #endif
#elif defined( PHONG )
  material.specularStrength = roomSavedSpecular;
#endif`;

export function createRoomLightMask(): RoomLightMask {
  const data = new Uint8Array(W * D * 2 * 4);
  const texture = new THREE.DataTexture(data, W, D * 2, THREE.RGBAFormat);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  // Shared by every patched material: updating these updates them all
  const uniforms = {
    uRoomMask: { value: texture },
    uRoomMaskRect: { value: new THREE.Vector4(LOT.minX, LOT.minZ, W, D) },
    uRoomViewToWorld: { value: new THREE.Matrix4() },
    // Out of reach while the house has one floor: its roof belongs to the rooms under it
    uRoomUpY: { value: 1000 },
  };

  const patched = new WeakSet<THREE.Material>();
  const onBeforeCompile = (shader: THREE.WebGLProgramParametersWithUniforms) => {
    if (!shader.fragmentShader.includes('#include <lights_fragment_begin>')) return;
    Object.assign(shader.uniforms, uniforms);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', VERTEX_COMMON)
      .replace('#include <project_vertex>', VERTEX_WORLDPOS);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', FRAGMENT_COMMON)
      .replace(
        '#include <lights_fragment_begin>',
        THREE.ShaderChunk.lights_fragment_begin
          .replace(
            POINT_LIGHT_LINE,
            // Lamps that are off, far away or in another room cost nothing
            `${POINT_LIGHT_LINE}\n\t\tif ( directLight.visible ) directLight.color *= roomLightFactor( pointLight.position );`
          )
          .replace('RE_Direct( directLight', 'if ( directLight.color != vec3( 0.0 ) ) RE_Direct( directLight')
          .replace(POINT_BLOCK_START, `${SOFTEN_BEGIN}\n${POINT_BLOCK_START}`)
          .replace(SPOT_BLOCK_START, `${SOFTEN_END}\n${SPOT_BLOCK_START}`)
      );
  };

  const isLit = (m: THREE.Material) =>
    (m as THREE.MeshStandardMaterial).isMeshStandardMaterial ||
    (m as THREE.MeshLambertMaterial).isMeshLambertMaterial ||
    (m as THREE.MeshPhongMaterial).isMeshPhongMaterial ||
    (m as THREE.MeshToonMaterial).isMeshToonMaterial;

  const patchMaterial = (m: THREE.Material) => {
    if (patched.has(m)) return;
    patched.add(m);
    if (!isLit(m) || m.onBeforeCompile.toString() !== THREE.Material.prototype.onBeforeCompile.toString()) return;
    m.onBeforeCompile = onBeforeCompile;
    m.customProgramCacheKey = () => 'room-light-mask';
    m.needsUpdate = true;
  };

  let lastWalls: HouseLayout['walls'] | null = null;
  let lastFloor: HouseLayout['floorTiles'] | null = null;
  let roomIds: Uint8Array = new Uint8Array(W * D * 2);

  return {
    patch: patchMaterial,
    compile: onBeforeCompile,
    hasOwnShader: (m) => m.onBeforeCompile !== onBeforeCompile && m.onBeforeCompile.toString() !== THREE.Material.prototype.onBeforeCompile.toString(),
    patchScene(scene) {
      scene.traverse((o) => {
        const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
        if (!m) return;
        if (Array.isArray(m)) m.forEach(patchMaterial);
        else patchMaterial(m);
      });
    },
    update(walls, floorTiles = {}) {
      if (walls === lastWalls && floorTiles === lastFloor) return;
      lastWalls = walls;
      lastFloor = floorTiles;
      const ids = computeRoomIds(walls, floorTiles);
      roomIds = ids;
      uniforms.uRoomUpY.value = walls.some((w) => w.x > LOT.maxX) ? UP_Y - 0.1 : 1000;
      for (let i = 0; i < ids.length; i++) data[i * 4] = ids[i];
      texture.needsUpdate = true;
    },
    roomAt(x, z) {
      return roomIdAt(roomIds, x, z);
    },
    setCamera(camera) {
      uniforms.uRoomViewToWorld.value.copy(camera.matrixWorld);
    },
    dispose() {
      texture.dispose();
    },
  };
}
