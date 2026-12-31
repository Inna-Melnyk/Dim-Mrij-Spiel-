/**
 * Dogs and cats with fur, a skeleton and feet that stay where they are set. The shapes come from
 * `figuren/tiere.bin`; colours, stripes and hair are worked out here from the two colours of a pet.
 */
import * as THREE from 'three';
import type { Pet, PetKind } from '../types/game';

type Ref = [offset: number, count: number, type: string];
interface Head {
  knochen: string[];
  eltern: number[];
  lage: Array<[number, number, number]>;
  /** One eye: middle and radius */
  auge: [number, number, number, number];
  nase: [number, number, number];
  p: Ref; n: Ref; i: Ref; b: Ref; w: Ref; a: Ref; f: Ref;
}
interface Kit {
  head: Head;
  body: THREE.BufferGeometry;
  fur: THREE.InstancedBufferGeometry;
  collar: THREE.BufferGeometry;
  rest: THREE.Vector3[];
}
const LAYERS = 14;
const TYPES = { uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array } as const;
let kits: Record<PetKind, Kit> | null = null;
let loading: Promise<void> | null = null;
export const petsReady = (): boolean => kits !== null;

/** Starts loading once. Without the file the simple animals stay */
export function loadPets(): Promise<void> {
  return (loading ??= (async () => {
    const file = await fetch(`${import.meta.env.BASE_URL}figuren/tiere.bin`);
    if (!file.ok) return;
    let raw = await file.arrayBuffer();
    const magic = new Uint8Array(raw, 0, 2);
    if (magic[0] === 0x1f && magic[1] === 0x8b) raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
    const n = new DataView(raw).getUint32(0, true);
    const all = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as { hund: Head; katze: Head };
    kits = { dog: prepare(all.hund, raw, 4 + n), cat: prepare(all.katze, raw, 4 + n) };
  })().catch(() => {}));
}

function prepare(head: Head, raw: ArrayBuffer, from: number): Kit {
  const get = ([o, c, t]: Ref) => new TYPES[t as keyof typeof TYPES](raw, from + o, c);
  const p = Float32Array.from(get(head.p), (v) => v / 2e4);
  const body = new THREE.BufferGeometry();
  const fur = new THREE.InstancedBufferGeometry();
  const n = new THREE.BufferAttribute(get(head.n), 3, true);
  for (const g of [body, fur]) {
    g.setAttribute('position', new THREE.BufferAttribute(p, 3));
    g.setAttribute('normal', n);
    g.setAttribute('skinIndex', new THREE.BufferAttribute(get(head.b), 4));
    g.setAttribute('skinWeight', new THREE.BufferAttribute(get(head.w), 4, true));
    g.setAttribute('look', new THREE.BufferAttribute(get(head.a), 4, true));
    g.setAttribute('flow', new THREE.BufferAttribute(get(head.f), 4, true));
    g.setIndex(new THREE.BufferAttribute(get(head.i), 1));
    // Large enough for every pose
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(0, 0.25, 0), 0.75);
  }
  fur.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: LAYERS }, (_, i) => (i + 1) / LAYERS), 1));
  fur.instanceCount = LAYERS;
  const rest = head.lage.map((v) => new THREE.Vector3(...v));
  return { head, body, fur, rest, collar: collarOf(p, get(head.f), rest[3], rest[4]) };
}

/** A band that follows the outline of the neck; its points are relative to the neck's joint */
function collarOf(p: Float32Array, _: ArrayLike<number>, neck: THREE.Vector3, top: THREE.Vector3): THREE.BufferGeometry {
  const axis = top.clone().sub(neck);
  const long = axis.length();
  axis.normalize();
  const mid = neck.clone().addScaledVector(axis, long * 0.42);
  const front = new THREE.Vector3(1, 0, 0).cross(axis).normalize();
  const N = 28;
  const r = new Float32Array(N);
  const v = new THREE.Vector3();
  for (let i = 0; i < p.length; i += 3) {
    v.fromArray(p, i).sub(mid);
    if (Math.abs(v.dot(axis)) > long * 0.14) continue;
    const [x, y] = [v.x, v.dot(front)];
    const d = Math.hypot(x, y);
    if (d > long * 0.8) continue;
    const c = Math.round(((Math.atan2(x, y) / Math.PI / 2 + 1) % 1) * N) % N;
    for (const q of [c - 1, c, c + 1]) r[(q + N) % N] = Math.max(r[(q + N) % N], d);
  }
  const size = long / 0.14;
  const ring = Array.from({ length: N }, (_, i) => (r[(i + N - 1) % N] + 2 * r[i] + r[(i + 1) % N]) / 4 + 0.0085 * size);
  const curve = new THREE.CatmullRomCurve3(
    ring.map((d, i) => {
      const a = (i / N) * Math.PI * 2;
      return new THREE.Vector3(Math.sin(a) * d, 0, 0).addScaledVector(front, Math.cos(a) * d).add(mid).sub(neck);
    }),
    true
  );
  const g = new THREE.TubeGeometry(curve, 56, 0.0085 * size, 8, true);
  const at = ring[N / 2];
  g.userData.tag = front.clone().multiplyScalar(at < ring[0] ? ring[0] : -at).add(mid).sub(neck);
  return g;
}

// ---------------------------------------------------------------------------------------------
// Colours and hair
// ---------------------------------------------------------------------------------------------

const VERT = /* glsl */ `
attribute vec4 look; attribute vec4 flow;
varying vec3 vRest, vRestN; varying vec4 vLook; varying vec4 vPart; varying vec3 vFlow;
float share( float a, float b ) { vec4 s = step( vec4( a - .5 ), skinIndex ) * step( skinIndex, vec4( b + .5 ) ); return dot( s, skinWeight ); }
`;
const VERT_MAIN = /* glsl */ `
vRest = position; vRestN = normal; vLook = look; vFlow = flow.xyz;
vPart = vec4( share( 6., 7. ), share( 8., 11. ), share( 0., 3. ), flow.w );
`;
const FRAG = /* glsl */ `
uniform vec3 uCoat, uMark, uEar, uBare, uPink; uniform float uStripes, uPoints, uSize;
varying vec3 vRest, vRestN; varying vec4 vLook; varying vec4 vPart; varying vec3 vFlow;
float h13( vec3 p ) { p = fract( p * .1031 ); p += dot( p, p.zyx + 31.32 ); return fract( ( p.x + p.y ) * p.z ); }
float soft( vec3 p ) { vec3 i = floor( p ), f = fract( p ); f = f * f * ( 3. - 2. * f );
  return mix( mix( mix( h13( i ), h13( i + vec3( 1, 0, 0 ) ), f.x ), mix( h13( i + vec3( 0, 1, 0 ) ), h13( i + vec3( 1, 1, 0 ) ), f.x ), f.y ),
    mix( mix( h13( i + vec3( 0, 0, 1 ) ), h13( i + vec3( 1, 0, 1 ) ), f.x ), mix( h13( i + vec3( 0, 1, 1 ) ), h13( i + vec3( 1, 1, 1 ) ), f.x ), f.y ), f.z ); }
vec3 coatAt() {
  vec3 q = vRest / uSize;
  float rough = soft( vRest * 190. ) - .5;
  float mark = smoothstep( .32, .68, vLook.x * ( 1. - uPoints * vPart.z ) + rough * .55 );
  mark = max( mark, uPoints * smoothstep( .3, .8, max( vPart.x, vPart.y ) + rough * .3 ) );
  vec3 c = uCoat;
  // Darker along the back, lighter below
  c *= mix( 1., mix( 1.12, .86, smoothstep( .75, 1.12, q.y ) ), vPart.z );
  float wave = ( soft( q * vec3( 5., 7., 5. ) ) - .5 ) * 2.4;
  float bars = mix( q.y * 26., q.z * 21. + q.y * 5., vPart.z );
  bars = mix( bars, q.z * 24., vPart.y );
  // Lines on the forehead
  float brow = smoothstep( 1.36, 1.44, q.y ) * smoothstep( .5, .62, q.z ) * ( 1. - vPart.x );
  bars = mix( bars, abs( q.x ) * 74. + 1.6, brow );
  float s = smoothstep( .12, .62, sin( bars + wave ) );
  c *= 1. - uStripes * s * .55;
  c = mix( c, uEar, vPart.x * .85 );
  c = mix( c, uMark, mark );
  return c * ( .9 + .2 * soft( vRest * 70. ) );
}
`;
interface Colours {
  uniforms: Record<string, THREE.IUniform>;
  skin: THREE.Color;
}
function coloursOf(pet: Pick<Pet, 'kind' | 'coat' | 'mark'>, size: number): Colours {
  const coat = new THREE.Color(pet.coat);
  const mark = new THREE.Color(pet.mark);
  const light = (c: THREE.Color) => c.getHSL({ h: 0, s: 0, l: 0 }).l;
  const cat = pet.kind === 'cat';
  const points = cat && light(mark) < light(coat) - 0.12;
  // Pure black swallows every shape
  const lift = (c: THREE.Color) => c.clone().lerp(new THREE.Color('#5a4a42'), light(c) < 0.2 ? 0.12 : 0);
  const ear = light(mark) < light(coat) - 0.05 ? mark.clone() : coat.clone().multiplyScalar(cat ? 0.85 : 0.62);
  return {
    skin: lift(coat),
    uniforms: {
      uCoat: { value: lift(coat) },
      uMark: { value: lift(mark) },
      uEar: { value: lift(ear) },
      uBare: { value: new THREE.Color(cat ? '#2a1f1e' : '#17130f') },
      uPink: { value: new THREE.Color(cat && light(coat) > 0.3 ? '#c9837c' : '#6d4a48') },
      uStripes: { value: cat && !points && light(coat) > 0.2 ? (light(coat) > 0.4 ? 0.8 : 0.6) : 0 },
      uPoints: { value: points ? 1 : 0 },
      uSize: { value: size },
    },
  };
}

function bodyMaterial(c: Colours, cat: boolean): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.82 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, c.uniforms);
    s.vertexShader = s.vertexShader.replace('#include <common>', `#include <common>\n${VERT}`).replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG}`)
      .replace(
        '#include <map_fragment>',
        `vec3 coat = coatAt();
        float bare = smoothstep( .35, .65, vLook.y );
        // Fine tufts, where no hair is drawn
        coat *= .88 + .24 * soft( vRest * 420. );
        vec3 naked = uBare;
        ${cat ? 'naked = mix( uBare, uPink, max( smoothstep( .795, .81, vRest.z / uSize ), smoothstep( .02, .012, vRest.y ) ) );' : ''}
        coat = mix( coat, naked, bare );
        coat = mix( coat, uPink * 1.1, vPart.w * .75 );
        diffuseColor.rgb = coat * mix( .42, 1., vLook.w );`
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = mix( roughnessFactor, .38, bare );');
  };
  m.customProgramCacheKey = () => `pet-body-${cat}`;
  return m;
}

/** Hair in layers over the skin: every layer keeps only the hairs that are longer */
function furMaterial(c: Colours): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ roughness: 0.78 });
  m.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, c.uniforms);
    s.vertexShader = s.vertexShader
      .replace('#include <common>', `#include <common>\n${VERT}\nattribute float layer; varying float vLayer;`)
      .replace('#include <begin_vertex>', `#include <begin_vertex>\n${VERT_MAIN}\nvLayer = layer;\ntransformed += ( normal * ( .85 - .35 * layer ) + flow.xyz * layer * .9 ) * layer * look.z * .02;`);
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', `#include <common>\n${FRAG}\nvarying float vLayer;`)
      .replace(
        '#include <map_fragment>',
        `if ( vLook.z < .04 ) discard;
        vec3 side = abs( vRestN );
        vec2 cell = side.x > side.y && side.x > side.z ? vRest.zy : side.y > side.z ? vRest.xz : vRest.xy;
        cell *= 820.;
        vec2 id = floor( cell );
        float chance = fract( sin( dot( id, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        float other = fract( chance * 57.31 );
        vec2 off = fract( cell ) - .5 - ( vec2( chance, other ) - .5 ) * .5;
        if ( vLayer > .4 + .6 * chance || length( off ) > .74 * ( 1.06 - vLayer * .72 ) ) discard;
        diffuseColor.rgb = coatAt() * mix( .5, 1., vLook.w ) * ( .62 + .52 * vLayer ) * ( .84 + .32 * other );`
      );
  };
  m.customProgramCacheKey = () => 'pet-fur';
  return m;
}

const eyes = new Map<string, THREE.Texture>();
/** An eye drawn round its pole: across is the way round, down is the way out */
function eyeTexture(kind: PetKind, iris: string): THREE.Texture {
  const key = kind + iris;
  let t = eyes.get(key);
  if (t) return t;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const edge = kind === 'dog' ? 0.31 : 0.4;
  const main = new THREE.Color(iris);
  for (let y = 0; y < 256; y++)
    for (let x = 0; x < 256; x += 2) {
      const out = y / 255;
      const a = (x / 256) * Math.PI * 2;
      // Upright and narrow for a cat
      const pupil = kind === 'dog' ? 0.17 : 0.26 / Math.sqrt((Math.sin(a) * 1) ** 2 + (Math.cos(a) * 2.6) ** 2);
      const f = out / edge;
      const ray = 0.86 + 0.2 * Math.sin(x * 0.9) * Math.sin(x * 2.3);
      const col = main.clone().multiplyScalar((f > 0.86 ? 0.35 : 0.7 + 0.5 * f) * ray);
      if (out < pupil) col.set('#050506');
      else if (f > 1) col.set(kind === 'dog' ? '#1b120d' : '#1a1512');
      // The light of a window
      if (Math.hypot(out * Math.cos(a) + 0.13, out * Math.sin(a) - 0.15) < 0.055) col.set('#ffffff');
      g.fillStyle = `#${col.getHexString()}`;
      g.fillRect(x, y, 2, 1);
    }
  t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = THREE.RepeatWrapping;
  eyes.set(key, t);
  return t;
}

// ---------------------------------------------------------------------------------------------
// Movement
// ---------------------------------------------------------------------------------------------

/** Lengths are parts of the hip's height, angles are radians; a positive pitch looks down */
interface Pose {
  y: number; z: number; pitch: number; roll: number; yaw: number;
  /** 0: feet keep their places on the floor, 1: they lie wherever the trunk has turned to */
  loose: number;
  bend: number; curl: number;
  neck: number; neckTurn: number; head: number; headTurn: number; tilt: number;
  ears: number;
  tail: number; tailBend: number; tailTurn: number; tailCurl: number;
  lids: number;
  /** Front left, front right, hind left, hind right: forward, up, out, heel, toes */
  feet: number[][];
}
const FLAT = () => [0, 0, 0, 0, 0];
const STAND = (): Pose => ({
  y: 0, z: 0, pitch: 0, roll: 0, yaw: 0, loose: 0, bend: 0, curl: 0, neck: 0, neckTurn: 0, head: 0, headTurn: 0, tilt: 0, ears: 0,
  tail: 0, tailBend: 0, tailTurn: 0, tailCurl: 0, lids: 0, feet: [FLAT(), FLAT(), FLAT(), FLAT()],
});
export type PetActId = 'stand' | 'walk' | 'sit' | 'sleep' | 'eat' | 'play' | 'trick';

const sitting = (cat: boolean): Pose => ({
  ...STAND(), y: cat ? -0.66 : -0.64, z: cat ? 0.12 : 0.02, pitch: cat ? -0.86 : -0.8, bend: cat ? 0.1 : 0.06, neck: cat ? 0.32 : 0.36, head: 0.34,
  tail: cat ? -0.92 : -0.3, tailBend: 0, tailTurn: 0.5, tailCurl: cat ? 0.62 : 0.25,
  feet: [[cat ? -0.08 : -0.02, 0, 0, 0.1, 0], [cat ? -0.08 : -0.02, 0, 0, 0.1, 0], [0.5, 0, 0.07, -1.2, 0], [0.5, 0, 0.07, -1.2, 0]],
});
function target(act: PetActId, cat: boolean, t: number, tricks: number): Pose {
  if (act === 'sit') {
    const p = sitting(cat);
    p.headTurn = Math.sin(t * 0.5) * 0.3;
    p.tilt = Math.max(0, Math.sin(t * 0.37) - 0.7) * 1.1;
    return p;
  }
  const p = STAND();
  if (act === 'sleep') {
    const b = Math.sin(t * 1.5);
    // Rolled up on one side, the nose at the hind legs, the tail around it
    Object.assign(p, { y: (cat ? -0.62 : -0.66) + b * 0.008, z: 0.25, yaw: -1.0, loose: 1, pitch: 0.02, roll: 0.55, bend: 0.03 + b * 0.006, curl: 0.62, neck: cat ? 0.95 : 1.05, neckTurn: 0.75, head: cat ? -0.1 : -0.3, headTurn: 0.45, tilt: 0.1, ears: 0.1, tail: cat ? 0.14 : 0.56, tailBend: cat ? 0.06 : 0.17, tailTurn: -0.85, tailCurl: -0.6, lids: 1 });
    p.feet = [[0.12, 0.02, 0.14, -1.15, 0], [0.2, 0.02, -0.3, -1.15, 0], [0.42, 0.02, 0.2, -1.25, 0], [0.5, 0.02, -0.34, -1.25, 0]];
  } else if (act === 'eat') {
    Object.assign(p, { y: -0.03, z: -0.05, pitch: 0.2, neck: cat ? 0.85 : 1.1, head: (cat ? 0 : -0.1) + Math.sin(t * 7) * 0.07, ears: -0.1, tail: cat ? 0.25 : 0.1, tailTurn: Math.sin(t * 1.3) * 0.2 });
    p.feet[0][0] = 0.1;
    p.feet[1][0] = -0.06;
  } else if (act === 'play') {
    // Down in front, then a leap
    const beat = (t * 0.62) % 1;
    if (beat < 0.55) {
      Object.assign(p, { y: 0.02, pitch: 0.42, neck: -0.35, head: -0.15 + Math.sin(t * 8) * 0.05, ears: -0.15, tail: -0.35 });
      for (const f of [0, 1]) p.feet[f] = [0.34, 0, 0.04, -0.95, 0];
    } else {
      const up = Math.sin(((beat - 0.55) / 0.45) * Math.PI);
      Object.assign(p, { y: up * 0.24, pitch: -0.22 * up, neck: -0.05, ears: 0.2 * up });
      for (const f of [0, 1]) p.feet[f] = [0.12 * up, up * 0.42, 0, 0.75 * up, 0.6 * up];
      for (const f of [2, 3]) p.feet[f] = [-0.16 * up, up * 0.15, 0, 0.5 * up, 0.7 * up];
    }
    p.headTurn = Math.sin(t * 2.1) * 0.2;
  } else if (act === 'trick') {
    const phase = Math.floor(t / 2.2) % Math.max(1, Math.floor(tricks));
    if (phase !== 2) {
      const s = sitting(cat);
      if (phase === 1) {
        s.feet[1] = [0.42, 0.62 + Math.sin(t * 6) * 0.06, 0, 0.35, 0.3];
        s.roll = 0.05;
      }
      s.head = 0.2;
      return s;
    }
  } else if (act === 'stand') {
    p.y = Math.sin(t * 1.6) * 0.004;
    p.neck = Math.sin(t * 0.8) * 0.05;
    p.headTurn = Math.sin(t * 0.45) * 0.35;
    p.neckTurn = Math.sin(t * 0.45 - 0.3) * 0.18;
  }
  return p;
}

const X = new THREE.Vector3(1, 0, 0);
const Y = new THREE.Vector3(0, 1, 0);
const Z = new THREE.Vector3(0, 0, 1);
const blend = (a: number, b: number, e: number) => a + (b - a) * e;
const LEGS = [
  { bones: ['armL', 'foreL', 'wristL', 'toesL'], bend: -1 },
  { bones: ['armR', 'foreR', 'wristR', 'toesR'], bend: -1 },
  { bones: ['thighL', 'shinL', 'hockL', 'padL'], bend: 1 },
  { bones: ['thighR', 'shinR', 'hockR', 'padR'], bend: 1 },
] as const;

export class PetBody {
  readonly group = new THREE.Group();
  private readonly kit: Kit;
  private readonly bones: THREE.Bone[];
  private readonly at: THREE.Vector3[];
  private readonly turn: THREE.Quaternion[];
  private readonly legs: Array<{ ids: number[]; bend: number }>;
  private readonly lids: THREE.Object3D[] = [];
  private readonly mine: Array<{ dispose(): void }> = [];
  private readonly cat: boolean;
  private readonly hip: number;
  private pose: Pose = STAND();
  private stride = 0;
  private pace = 0;
  private going = 0;
  private blink = 2;

  constructor(pet: Pick<Pet, 'kind' | 'coat' | 'mark'>) {
    const kit = (this.kit = kits![pet.kind]);
    const cat = (this.cat = pet.kind === 'cat');
    const { head, rest } = kit;
    this.hip = rest[0].y;
    this.bones = rest.map((_, i) => Object.assign(new THREE.Bone(), { name: head.knochen[i] }));
    this.bones.forEach((b, i) => {
      const up = head.eltern[i];
      (up < 0 ? this.group : this.bones[up]).add(b);
      b.position.copy(rest[i]);
      if (up >= 0) b.position.sub(rest[up]);
    });
    this.at = rest.map((v) => v.clone());
    this.turn = rest.map(() => new THREE.Quaternion());
    this.legs = LEGS.map((l) => ({ ids: l.bones.map((n) => head.knochen.indexOf(n)), bend: l.bend }));
    const keep = <T extends { dispose(): void }>(x: T): T => (this.mine.push(x), x);

    const skeleton = keep(new THREE.Skeleton(this.bones, rest.map((v) => new THREE.Matrix4().makeTranslation(-v.x, -v.y, -v.z))));
    const colours = coloursOf(pet, this.hip);
    const body = new THREE.SkinnedMesh(kit.body, keep(bodyMaterial(colours, cat)));
    // How many layers of hair are drawn depends on how near this one is, so the counter is its own
    const furry = keep(new THREE.InstancedBufferGeometry().copy(kit.fur as never) as THREE.InstancedBufferGeometry);
    furry.boundingSphere = kit.fur.boundingSphere;
    const fur = new THREE.SkinnedMesh(furry, keep(furMaterial(colours)));
    for (const m of [body, fur]) {
      m.bind(skeleton, new THREE.Matrix4());
      m.boundingSphere = kit.body.boundingSphere!;
      // The box round the animal is what gets tapped
      m.raycast = () => {};
      this.group.add(m);
    }
    body.castShadow = body.receiveShadow = fur.receiveShadow = true;
    const eye = new THREE.Vector3();
    body.onBeforeRender = (_r, _s, camera) => {
      const lens = camera as THREE.PerspectiveCamera;
      const far = eye.setFromMatrixPosition(camera.matrixWorld).distanceTo(body.getWorldPosition(new THREE.Vector3())) * Math.tan(((lens.fov ?? 40) * Math.PI) / 360);
      // Close by every hair, further off none: there it would only flicker
      furry.instanceCount = lens.isPerspectiveCamera ? Math.round(LAYERS * THREE.MathUtils.clamp((1.5 - far) / 0.9, 0, 1)) : 0;
      fur.visible = true;
    };

    // Everything on the head and neck
    const [ex, ey, ez, er] = head.auge;
    const irises: Record<string, string> = { '#26282d': '#d9a51e', '#4b4f57': '#c8b53a', '#d98a3d': '#c98a1e', '#eee6da': '#5b9bd0', '#8d8f94': '#7fae4b' };
    const ball = keep(new THREE.MeshStandardMaterial({ map: eyeTexture(pet.kind, cat ? irises[pet.coat] ?? '#8fae3f' : '#5b3417'), roughness: 0.12 }));
    const lid = keep(new THREE.MeshStandardMaterial({ color: colours.skin.clone().multiplyScalar(0.8), roughness: 0.8, side: THREE.DoubleSide }));
    const sphere = keep(new THREE.SphereGeometry(er * 1.03, 32, 20).rotateX(Math.PI / 2));
    const half = keep(new THREE.SphereGeometry(er * 1.13, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2).rotateX(Math.PI / 2));
    for (const s of [1, -1]) {
      const place = new THREE.Group();
      place.position.set(ex * s, ey, ez).sub(rest[4]);
      place.rotation.y = s * (cat ? 0.28 : 0.38);
      place.add(new THREE.Mesh(sphere, ball));
      const cover = new THREE.Mesh(half, lid);
      place.add(cover);
      this.lids.push(cover);
      this.bones[4].add(place);
    }
    const band = new THREE.Mesh(kit.collar, keep(new THREE.MeshStandardMaterial({ color: cat ? '#2f8f8a' : '#c2413b', roughness: 0.55 })));
    band.castShadow = true;
    const tag = new THREE.Mesh(keep(new THREE.CylinderGeometry(0.011, 0.011, 0.002, 18).rotateX(Math.PI / 2)), keep(new THREE.MeshStandardMaterial({ color: '#e3b34a', metalness: 0.8, roughness: 0.3 })));
    tag.position.copy(kit.collar.userData.tag as THREE.Vector3).add(new THREE.Vector3(0, -0.011, 0.007));
    this.bones[3].add(band, tag);
    if (cat) {
      const hair = keep(new THREE.MeshStandardMaterial({ color: '#f4f1ea', roughness: 0.5 }));
      for (const s of [1, -1])
        for (const [i, up] of [0.004, 0.0005, -0.003].entries()) {
          const root = new THREE.Vector3(0.0165 * s, 0.3035 + up * 0.7, 0.194).sub(rest[4]);
          const line = new THREE.QuadraticBezierCurve3(root, root.clone().add(new THREE.Vector3(0.03 * s, up * 1.4 + 0.002, -0.004)), root.clone().add(new THREE.Vector3(0.056 * s, up * 4 - 0.004, -0.016 - i * 0.003)));
          this.bones[4].add(new THREE.Mesh(keep(new THREE.TubeGeometry(line, 6, 0.00035, 3)), hair));
        }
    }
    this.solve(this.pose);
  }

  /** `moved`: metres walked since the last picture */
  update(act: PetActId, dt: number, t: number, moved: number, tricks: number): void {
    const { cat, hip, pose } = this;
    const aim = target(act, cat, t, tricks);
    const dog = !cat;
    // Tails say how an animal feels
    if (dog && act !== 'sleep') {
      const glad = act === 'play' || act === 'trick' ? 1 : act === 'eat' ? 0.3 : 0.55;
      aim.tailTurn += Math.sin(t * (6 + glad * 8)) * 0.55 * glad;
      aim.tailCurl += Math.sin(t * (6 + glad * 8) - 0.7) * 0.2 * glad;
    } else if (cat && act !== 'sleep') {
      if (act === 'stand' || act === 'walk') Object.assign(aim, { tail: -0.75, tailBend: act === 'walk' ? -0.22 : -0.05 });
      aim.tailCurl += Math.sin(t * 1.3) * 0.14;
      aim.tailTurn += Math.sin(t * 0.9) * 0.12;
    }
    const e = 1 - Math.exp(-dt * (act === 'play' ? 16 : 7));
    for (const k of Object.keys(aim) as Array<keyof Pose>)
      if (k !== 'feet') (pose[k] as number) = blend(pose[k] as number, aim[k] as number, e);
    pose.feet.forEach((f, i) => f.forEach((v, j) => (f[j] = blend(v, aim.feet[i][j], e))));

    // The feet walk as far as the animal does
    if (dt > 0) this.pace = blend(this.pace, Math.min(moved / dt, 3), 1 - Math.exp(-dt * 8));
    this.going = blend(this.going, act === 'walk' ? 1 : 0, 1 - Math.exp(-dt * 9));
    const trot = THREE.MathUtils.smoothstep(this.pace / hip, 1.8, 3.2);
    const long = hip * (1.1 + 0.55 * trot);
    this.stride = (this.stride + Math.min(moved / long, dt * 3.4)) % 1;
    const step: Pose = { ...pose, feet: pose.feet.map((f) => [...f]) };
    if (this.going > 0.01) {
      const g = this.going * THREE.MathUtils.clamp(this.pace / 0.25, 0, 1);
      const stand = blend(0.66, 0.5, trot);
      const reach = (long * stand) / hip;
      // Walking, the four feet follow each other; trotting, they go in pairs across
      const phases = [blend(0.25, 0.5, trot), blend(0.75, 1, trot), 0, 0.5];
      phases.forEach((o, i) => {
        const f = step.feet[i];
        const c = (this.stride + o) % 1;
        const front = i < 2;
        if (c < stand) {
          const s = c / stand;
          f[0] += g * reach * (0.5 - s);
          f[3] += g * (front ? 0.12 : 0.3) * THREE.MathUtils.smoothstep(s, 0.6, 1);
        } else {
          const s = (c - stand) / (1 - stand);
          const lift = Math.sin(s * Math.PI);
          f[0] += g * reach * (THREE.MathUtils.smoothstep(s, 0, 1) - 0.5);
          f[1] += g * lift * (front ? 0.17 : 0.14);
          f[3] += g * (front ? 1.05 * lift : 0.3 * (1 - s) + 0.25 * lift);
          f[4] += g * lift * (front ? 1.2 : 0.8);
        }
      });
      const a = this.stride * Math.PI * 2;
      step.y += g * (0.012 * Math.cos(a * 2) - 0.02);
      step.curl += g * 0.045 * Math.sin(a) * (1 - trot * 0.5);
      step.roll += g * 0.025 * Math.sin(a);
      step.neck += g * ((cat ? 0.28 : 0.12) + 0.03 * Math.cos(a * 2));
      step.head -= g * (cat ? 0.24 : 0.1);
    }
    this.blink -= dt;
    if (this.blink < -0.14) this.blink = 1.5 + Math.random() * 4;
    const shut = Math.max(pose.lids, this.blink < 0 ? 1 : 0);
    // Open, the lid waits inside the head
    for (const l of this.lids) {
      l.visible = shut > 0.03;
      l.rotation.x = blend(-2.05, -0.3, shut);
    }
    this.solve(step);
  }

  private readonly q = new THREE.Quaternion();
  private readonly v = [0, 1, 2, 3, 4, 5].map(() => new THREE.Vector3());

  /** Sets a joint's direction as seen from the animal's own place, not from its neighbour */
  private set(i: number, turn: THREE.Quaternion): void {
    const up = this.kit.head.eltern[i];
    this.turn[i].copy(turn);
    if (up < 0) this.bones[i].quaternion.copy(turn);
    else this.bones[i].quaternion.copy(this.turn[up]).invert().multiply(turn);
  }
  private place(i: number): THREE.Vector3 {
    const up = this.kit.head.eltern[i];
    return this.at[i].copy(this.bones[i].position).applyQuaternion(this.turn[up]).add(this.at[up]);
  }

  private solve(p: Pose): void {
    const { rest } = this.kit;
    const { hip, bones, turn, at, q } = this;
    const go = (i: number, pitch: number, yaw = 0, roll = 0) => {
      const up = this.kit.head.eltern[i];
      q.setFromEuler(E.set(pitch, yaw, roll, 'YXZ'));
      // Head and tail do not lie on their side with the trunk
      if ((i === 3 || i === 8) && p.loose > 0.01) q.premultiply(QF.setFromAxisAngle(Z, -p.roll * p.loose));
      this.set(i, q.premultiply(up < 0 ? ONE : turn[up]));
    };
    at[0].copy(rest[0]);
    at[0].y += p.y * hip;
    at[0].z += p.z * hip;
    bones[0].position.copy(at[0]);
    go(0, p.pitch, p.yaw, p.roll);
    for (const i of [1, 2]) {
      this.place(i);
      go(i, p.bend, p.curl);
    }
    this.place(3);
    go(3, p.neck, p.neckTurn);
    this.place(4);
    go(4, p.head, p.headTurn, p.tilt);
    go(5, 0);
    for (const i of [6, 7]) go(i, p.ears, 0, 0);
    for (let i = 8; i < 12; i++) {
      this.place(i);
      go(i, (i === 8 ? -p.tail : 0) - p.tailBend, i === 8 ? p.tailTurn : p.tailCurl);
    }
    const [toe, heel, way, knee, a, b] = this.v;
    this.legs.forEach(({ ids: [i0, i1, i2, i3], bend }, n) => {
      const [z, y, out, lean, curl] = p.feet[n];
      const side = Math.sign(rest[i0].x);
      const top = this.place(i0);
      toe.copy(rest[i3]).add(a.set(side * out * hip, y * hip, z * hip));
      const tilt = QF.setFromAxisAngle(X, lean);
      const flat = QC.identity();
      if (p.loose > 0.01) {
        a.set(0, 0, 1).applyQuaternion(turn[this.kit.head.eltern[i0]]);
        flat.setFromAxisAngle(Y, Math.atan2(a.x, a.z));
        b.copy(toe).sub(rest[i0]).setY(0).applyQuaternion(flat).add(top);
        b.y = toe.y;
        toe.lerp(b, p.loose);
        flat.slerp(ONE, 1 - p.loose);
        tilt.premultiply(flat);
      }
      heel.copy(rest[i2]).sub(rest[i3]).applyQuaternion(tilt).add(toe);
      const l1 = rest[i1].distanceTo(rest[i0]);
      const l2 = rest[i2].distanceTo(rest[i1]);
      way.copy(heel).sub(top);
      const far = way.length() || 1e-6;
      const d = THREE.MathUtils.clamp(far, Math.abs(l1 - l2) + 0.002, (l1 + l2) * 0.998);
      way.divideScalar(far);
      const along = (l1 * l1 - l2 * l2 + d * d) / (2 * d);
      const high = Math.sqrt(Math.max(0, l1 * l1 - along * along));
      // Elbows point back, knees point forward
      const trunk = turn[this.kit.head.eltern[i0]];
      a.set(0, 0, bend).applyQuaternion(trunk);
      a.addScaledVector(way, -a.dot(way)).normalize();
      knee.copy(top).addScaledVector(way, along).addScaledVector(a, high);
      const end = b.copy(top).addScaledVector(way, d);
      const point = (i: number, from: THREE.Vector3, to: THREE.Vector3, next: number) => {
        const was = W1.copy(rest[next]).sub(rest[i]).normalize().applyQuaternion(trunk);
        const is = W2.copy(to).sub(from).normalize();
        this.set(i, q.setFromUnitVectors(was, is).multiply(trunk));
      };
      point(i0, top, knee, i1);
      at[i1].copy(knee);
      point(i1, knee, end, i2);
      this.set(i2, tilt);
      this.set(i3, q.setFromAxisAngle(X, curl).premultiply(flat));
    });
  }

  dispose(): void {
    for (const x of this.mine) x.dispose();
  }
}
const E = new THREE.Euler();
const ONE = new THREE.Quaternion();
const QF = new THREE.Quaternion();
const QC = new THREE.Quaternion();
const W1 = new THREE.Vector3();
const W2 = new THREE.Vector3();
