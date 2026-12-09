import * as THREE from 'three';
import { LOT } from '../engine/lot';
import type { HouseLayout } from '../types/game';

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

/** Room id per lot cell: 0 for the yard and anything open to it, 1.. for enclosed rooms. */
export function computeRoomIds(
  walls: HouseLayout['walls'],
  floorTiles: HouseLayout['floorTiles'] = {}
): Uint8Array {
  const hBounds = new Set<string>();
  const vBounds = new Set<string>();
  for (const w of walls) {
    if (w.orientation === 'h') hBounds.add(`${w.x},${w.z}`);
    else vBounds.add(`${w.x},${w.z}`);
  }
  const ids = new Int32Array(W * D).fill(-1);
  const out = new Uint8Array(W * D);
  let nextId = 1;
  const idx = (x: number, z: number) => (z - LOT.minZ) * W + (x - LOT.minX);
  for (let sz = LOT.minZ; sz < LOT.maxZ; sz++) {
    for (let sx = LOT.minX; sx < LOT.maxX; sx++) {
      if (ids[idx(sx, sz)] !== -1) continue;
      const comp: number[] = [];
      let touchesEdge = false;
      const queue: Array<[number, number]> = [[sx, sz]];
      ids[idx(sx, sz)] = 0;
      while (queue.length > 0) {
        const [cx, cz] = queue.pop()!;
        comp.push(idx(cx, cz));
        if (cx === LOT.minX || cz === LOT.minZ || cx === LOT.maxX - 1 || cz === LOT.maxZ - 1) touchesEdge = true;
        const tryGo = (nx: number, nz: number, blocked: boolean) => {
          if (blocked || nx < LOT.minX || nz < LOT.minZ || nx >= LOT.maxX || nz >= LOT.maxZ) return;
          const k = idx(nx, nz);
          if (ids[k] !== -1) return;
          ids[k] = 0;
          queue.push([nx, nz]);
        };
        tryGo(cx, cz + 1, hBounds.has(`${cx},${cz + 1}`));
        tryGo(cx, cz - 1, hBounds.has(`${cx},${cz}`));
        tryGo(cx + 1, cz, vBounds.has(`${cx + 1},${cz}`));
        tryGo(cx - 1, cz, vBounds.has(`${cx},${cz}`));
      }
      const id = touchesEdge ? 0 : Math.min(255, nextId++);
      for (const k of comp) out[k] = id;
    }
  }

  // A room with a gap in its walls is still a room: floored areas open to the yard whose border is
  // mostly walls get their own id. Paths and patios (floor with few walls around) stay yard.
  const seen = new Uint8Array(W * D);
  const floored = (x: number, z: number) =>
    x >= LOT.minX && z >= LOT.minZ && x < LOT.maxX && z < LOT.maxZ && !!floorTiles[`${x},${z}`];
  for (let sz = LOT.minZ; sz < LOT.maxZ; sz++) {
    for (let sx = LOT.minX; sx < LOT.maxX; sx++) {
      const k0 = idx(sx, sz);
      if (seen[k0] || out[k0] !== 0 || !floored(sx, sz)) continue;
      const comp: number[] = [];
      let border = 0;
      let walled = 0;
      const queue: Array<[number, number]> = [[sx, sz]];
      seen[k0] = 1;
      while (queue.length > 0) {
        const [cx, cz] = queue.pop()!;
        comp.push(idx(cx, cz));
        const tryGo = (nx: number, nz: number, blocked: boolean) => {
          if (blocked) {
            border++;
            walled++;
            return;
          }
          if (!floored(nx, nz) || out[idx(nx, nz)] !== 0) {
            border++;
            return;
          }
          const k = idx(nx, nz);
          if (seen[k]) return;
          seen[k] = 1;
          queue.push([nx, nz]);
        };
        tryGo(cx, cz + 1, hBounds.has(`${cx},${cz + 1}`));
        tryGo(cx, cz - 1, hBounds.has(`${cx},${cz}`));
        tryGo(cx + 1, cz, vBounds.has(`${cx + 1},${cz}`));
        tryGo(cx - 1, cz, vBounds.has(`${cx},${cz}`));
      }
      if (comp.length >= 2 && walled >= border * 0.6) {
        const id = Math.min(255, nextId++);
        for (const k of comp) out[k] = id;
      }
    }
  }
  return out;
}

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
float roomIdAt( vec2 xz ) {
  vec2 uv = clamp( ( xz - uRoomMaskRect.xy ) / uRoomMaskRect.zw, vec2( 0.0 ), vec2( 1.0 ) );
  return texture2D( uRoomMask, uv ).r;
}
float roomLightFactor( vec3 lightViewPos ) {
  vec3 lightWorld = ( uRoomViewToWorld * vec4( lightViewPos, 1.0 ) ).xyz;
  return abs( roomIdAt( lightWorld.xz ) - roomIdAt( vRoomWorldPos.xz ) ) < 0.002 ? 1.0 : 0.0;
}`;

const POINT_LIGHT_LINE = 'getPointLightInfo( pointLight, geometryPosition, directLight );';

export function createRoomLightMask(): RoomLightMask {
  const data = new Uint8Array(W * D * 4);
  const texture = new THREE.DataTexture(data, W, D, THREE.RGBAFormat);
  texture.magFilter = THREE.NearestFilter;
  texture.minFilter = THREE.NearestFilter;
  texture.generateMipmaps = false;
  texture.needsUpdate = true;

  // Shared by every patched material: updating these updates them all
  const uniforms = {
    uRoomMask: { value: texture },
    uRoomMaskRect: { value: new THREE.Vector4(LOT.minX, LOT.minZ, W, D) },
    uRoomViewToWorld: { value: new THREE.Matrix4() },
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
        THREE.ShaderChunk.lights_fragment_begin.replace(
          POINT_LIGHT_LINE,
          `${POINT_LIGHT_LINE}\n\t\tdirectLight.color *= roomLightFactor( pointLight.position );`
        )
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
  let roomIds: Uint8Array = new Uint8Array(W * D);

  return {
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
      for (let i = 0; i < ids.length; i++) data[i * 4] = ids[i];
      texture.needsUpdate = true;
    },
    roomAt(x, z) {
      const cx = Math.max(0, Math.min(W - 1, Math.floor(x) - LOT.minX));
      const cz = Math.max(0, Math.min(D - 1, Math.floor(z) - LOT.minZ));
      return roomIds[cz * W + cx];
    },
    setCamera(camera) {
      uniforms.uRoomViewToWorld.value.copy(camera.matrixWorld);
    },
    dispose() {
      texture.dispose();
    },
  };
}
