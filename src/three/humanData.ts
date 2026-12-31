import * as THREE from 'three';
import type { AgeGroupId, ShapeKey, SimAppearance } from '../types/game';

/**
 * The realistic people: one body mesh for everybody, mixed on the CPU into the shape of one person.
 * Hair, clothes and shoes hang on points of that body and so fit every shape.
 * Files: public/figuren, made by figuren/spiel.py. Until they are here the older model is shown.
 */

type Ref = [offset: number, count: number, type: string];
type Sparse = [Ref, Ref, number];
interface PartHead {
  idx: Ref;
  g: Ref;
  ab: Ref;
  v: Ref;
  uv: Ref;
  i: Ref;
  b: Ref;
  w: Ref;
  mass?: Array<[number, number, number] | null>;
  weg?: Ref;
  sohle?: number;
  kopfhaut?: Ref;
  /** Sewn onto this piece of clothing instead of the body */
  auf?: string;
}
interface Head {
  knochen: string[];
  koerper: { punkte: number; v: Ref; uv: Ref; i: Ref; kopf: number; b: Ref; w: Ref };
  basis: Ref;
  gestalten: Record<string, { p: Ref; k: Ref }>;
  formen: Record<string, [Sparse, Sparse]>;
  mimik: Record<string, Sparse>;
  lippen: Ref;
  teile: Record<string, PartHead>;
  haare: Record<string, { p: Ref; n: Ref; uv: Ref; i: Ref; b: Ref; w: Ref; kopfhaut: Ref }>;
  haarpunkte: Ref;
}

export interface HumanKit {
  head: Head;
  get: (r: Ref) => Float32Array | Uint16Array | Int16Array | Uint8Array | Int8Array;
  tex: (name: string, color?: boolean) => THREE.Texture;
  image: (name: string) => HTMLImageElement;
}

let kit: HumanKit | null = null;
let loading: Promise<void> | null = null;
let failed = false;
const waiting = new Set<() => void>();

const IMAGES = [
  'haut_hell', 'haut_dunkel', 'haut_mann_hell', 'haut_mann_dunkel', 'falten', 'bart', 'haar_neu', 'haar_afro01', 'haar_ponytail01', 'haar_short01', 'haar_short04',
  'braue_1', 'braue_2', 'braue_9', 'braue_10', 'wimpern', 'zaehne', 'augen', 'schuhe', 'schuhe_relief',
];
const TYPES = { float32: Float32Array, uint16: Uint16Array, int16: Int16Array, uint8: Uint8Array, int8: Int8Array } as const;

async function load(): Promise<void> {
  const base = `${import.meta.env.BASE_URL}figuren/`;
  const picture = (n: string) =>
    new Promise<[string, HTMLImageElement]>((ok, no) => {
      const im = new Image();
      im.onload = () => ok([n, im]);
      im.onerror = () => no(new Error(n));
      im.src = `${base}${n}.webp`;
    });
  const [file, pictures] = await Promise.all([fetch(`${base}mensch.bin`), Promise.all(IMAGES.map(picture))]);
  if (!file.ok || !file.body) throw new Error('mensch.bin');
  let raw = await file.arrayBuffer();
  // Some servers unpack the file on the way
  const magic = new Uint8Array(raw, 0, 2);
  if (magic[0] === 0x1f && magic[1] === 0x8b)
    raw = await new Response(new Blob([raw]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer();
  const n = new DataView(raw).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(raw, 4, n))) as Head;
  const images = new Map(pictures);
  const textures = new Map<string, THREE.Texture>();
  kit = {
    head,
    get: ([o, c, t]) => new TYPES[t as keyof typeof TYPES](raw, 4 + n + o, c),
    image: (name) => images.get(name)!,
    tex: (name, color = true) => {
      let t = textures.get(name);
      if (!t) {
        t = new THREE.Texture(images.get(name)!);
        if (color) t.colorSpace = THREE.SRGBColorSpace;
        t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = 4;
        t.needsUpdate = true;
        textures.set(name, t);
      }
      return t;
    },
  };
}

/** Starts loading once; `done` is called when the people are ready (not if they cannot be loaded) */
export function whenHumansReady(done: () => void): () => void {
  if (kit) {
    done();
    return () => {};
  }
  if (failed || typeof document === 'undefined') return () => {};
  waiting.add(done);
  loading ??= load().then(
    () => {
      for (const f of waiting) f();
      waiting.clear();
    },
    () => {
      // Offline or an older browser: the simple people stay
      failed = true;
      waiting.clear();
    }
  );
  return () => waiting.delete(done);
}
export const humanKit = (): HumanKit | null => kit;

/** Everybody, as soon as the files are here */
export const isRealistic = (_: SimAppearance): boolean => kit !== null;

// ---------------------------------------------------------------------------------------------
// One person: points of the body, joints
// ---------------------------------------------------------------------------------------------

export interface Body {
  /** All points of the common mesh, helpers included */
  p: Float32Array;
  joints: Float32Array;
}

const BUILDS = { average: 'mittel', slim: 'schlank', athletic: 'sportlich', curvy: 'rund' } as const;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
/** How much of a slider's shape its end means */
const FORCE: Partial<Record<ShapeKey, number>> = { belly: 0.45, waist: 0.8, eyes: 0.8, nose: 0.8, jaw: 0.8 };

const FRIENDLY: Partial<Record<ShapeKey, number>> = { eyes: 0.35, nose: -0.4, noseWidth: -0.35, jaw: -0.4, lips: 0.25, brows: 0.35, cheeks: 0.25 };

function pour(k: HumanKit, to: Float32Array, [i, d, step]: Sparse, much: number): void {
  if (!much) return;
  const at = k.get(i);
  const by = k.get(d);
  for (let n = 0; n < at.length; n++) for (let a = 0; a < 3; a++) to[at[n] * 3 + a] += by[n * 3 + a] * step * much;
}

type Sex = 'w' | 'm';
type Stage = 'baby' | 'klein' | 'kind' | 'teen' | 'jung' | 'alt';
const STAGE: Record<AgeGroupId, Stage> = { newborn: 'baby', infant: 'baby', toddler: 'klein', child: 'kind', teen: 'teen', young_adult: 'jung', adult: 'jung', elder: 'alt' };
/**
 * From metres into "body units": the older figure has the same height at every age and is scaled
 * afterwards (AGE_SCALE), so that all activities fit. Here, too, everybody is about as tall.
 */
const UNITS: Record<Sex, Record<Stage, number>> = {
  w: { baby: 2.46, klein: 1.68, kind: 1.26, teen: 1.105, jung: 1, alt: 1 },
  m: { baby: 2.46, klein: 1.62, kind: 1.19, teen: 1.055, jung: 0.965, alt: 0.97 },
};
export const isBaby = (a: SimAppearance): boolean => a.ageGroup === 'newborn' || a.ageGroup === 'infant';
export const isChild = (a: SimAppearance): boolean => isBaby(a) || a.ageGroup === 'toddler' || a.ageGroup === 'child';

export function mixBody(k: HumanKit, a: SimAppearance, trimester: number): Body {
  const base = k.get(k.head.basis);
  const p = new Float32Array(base.length);
  const joints = new Float32Array(k.head.knochen.length * 3);
  const stage = STAGE[a.ageGroup ?? 'adult'] ?? 'jung';
  const small = isChild(a);
  const grown = stage === 'jung' || stage === 'alt';
  const build = BUILDS[a.bodyBuild ?? 'average'] ?? 'mittel';
  const dark = darkness(a.skinTone);
  const slider = clamp(a.shape?.chest ?? 0, -1, 1);
  const parts = new Map<string, number>();
  const add = (name: string, w: number) => w && parts.set(name, (parts.get(name) ?? 0) + w);
  /** What makes one shape different from another */
  const turn = (to: string, from: string, w: number) => (add(to, w), add(from, -w));
  const sexes: Array<[Sex, number]> = a.gender === 'male' ? [['m', 1]] : a.gender === 'neutral' ? [['w', 0.5], ['m', 0.5]] : [['w', 1]];
  for (const [s, share] of sexes) {
    const u = share * UNITS[s][stage];
    const plain = `${s}_jung_mittel`;
    add(`${s}_${stage}_mittel`, u);
    if (stage === 'jung' && (a.ageGroup ?? 'adult') === 'adult') turn(`${s}_reif_mittel`, plain, u * 0.55);
    // Half of the way: the ends of the body model are meant for a whole population
    if (build !== 'mittel' && stage !== 'baby') {
      if (small) build !== 'sportlich' && turn(`${s}_kind_${build}`, `${s}_kind_mittel`, u * 0.55);
      else turn(`${s}_jung_${build}`, plain, u * (build === 'rund' ? 0.5 : 0.62) * (stage === 'teen' ? 0.7 : 1));
    }
    if (grown && s === 'w' && slider) turn(slider > 0 ? 'w_jung_voll' : 'w_jung_flach', plain, u * Math.abs(slider) * 0.8);
    const face = small ? 0.6 : 1;
    turn(`${s}_jung_afrika`, plain, u * dark * 0.6 * face);
    turn(`${s}_jung_europa`, plain, u * (1 - dark) * 0.45 * face);
  }
  let all = 0;
  for (const [name, w] of parts) {
    if (!w) continue;
    all += w;
    const s = k.head.gestalten[name];
    const d = k.get(s.p);
    const j = k.get(s.k);
    for (let i = 0; i < p.length; i++) p[i] += d[i] * 1e-4 * w;
    for (let i = 0; i < joints.length; i++) joints[i] += j[i] * w;
  }
  for (let i = 0; i < p.length; i++) p[i] += base[i] * 1e-4 * all;
  // A friendly face to begin with: the plain mean of all people looks stern
  const kind = small ? 0.4 : a.gender === 'male' ? 0.5 : 1;
  for (const [key, v] of Object.entries(FRIENDLY) as Array<[ShapeKey, number]>) pour(k, p, k.head.formen[key][v > 0 ? 1 : 0], Math.abs(v) * kind);
  if (!isBaby(a))
    for (const [key, v] of Object.entries(a.shape ?? {}) as Array<[ShapeKey, number]>) {
      const f = k.head.formen[key];
      if (f && v) pour(k, p, f[v > 0 ? 1 : 0], Math.min(1, Math.abs(v)) * (FORCE[key] ?? 1));
    }
  pour(k, p, k.head.formen[`kopf_${a.faceShape ?? 'oval'}`]?.[1] ?? k.head.formen.kopf_oval[1], small ? 0.3 : 0.55);
  if (trimester) pour(k, p, k.head.formen.belly[1], [0, 0.25, 0.65, 1.05][trimester]);
  return { p, joints };
}
/** Width and depth of the skull beside the one of the plain young woman, for hats */
export function headSize(k: HumanKit, body: Body): [number, number] {
  const base = k.get(k.head.basis);
  const ext = (p: ArrayLike<number>, a: number) => {
    let lo = Infinity;
    let hi = -Infinity;
    for (let i = 0; i < k.head.koerper.punkte; i++)
      if (base[i * 3 + 1] > 15100) {
        lo = Math.min(lo, p[i * 3 + a]);
        hi = Math.max(hi, p[i * 3 + a]);
      }
    return hi - lo;
  };
  return [ext(body.p, 0) / (ext(base, 0) * 1e-4), ext(body.p, 2) / (ext(base, 2) * 1e-4)];
}
/** 0 fair .. 1 dark */
export function darkness(tone: string): number {
  const c = new THREE.Color(tone);
  const l = 0.25 * c.r + 0.65 * c.g + 0.1 * c.b;
  return clamp((0.3 - l) / 0.24, 0, 1);
}

// ---------------------------------------------------------------------------------------------
// Geometry
// ---------------------------------------------------------------------------------------------

/** Normals of the points, the same across the seams of the picture */
function normalsOf(p: Float32Array, v: ArrayLike<number>, tri: ArrayLike<number>): Float32Array {
  const n = new Float32Array(p.length);
  for (let i = 0; i < tri.length; i += 3) {
    const a = v[tri[i]] * 3;
    const b = v[tri[i + 1]] * 3;
    const c = v[tri[i + 2]] * 3;
    const ux = p[b] - p[a];
    const uy = p[b + 1] - p[a + 1];
    const uz = p[b + 2] - p[a + 2];
    const vx = p[c] - p[a];
    const vy = p[c + 1] - p[a + 1];
    const vz = p[c + 2] - p[a + 2];
    const x = uy * vz - uz * vy;
    const y = uz * vx - ux * vz;
    const z = ux * vy - uy * vx;
    for (const q of [a, b, c]) {
      n[q] += x;
      n[q + 1] += y;
      n[q + 2] += z;
    }
  }
  for (let i = 0; i < n.length; i += 3) {
    const l = Math.hypot(n[i], n[i + 1], n[i + 2]) || 1;
    n[i] /= l;
    n[i + 1] /= l;
    n[i + 2] /= l;
  }
  return n;
}
function spread(src: ArrayLike<number>, v: ArrayLike<number>, size: number, Out: typeof Float32Array | typeof Uint8Array = Float32Array) {
  const o = new Out(v.length * size);
  for (let i = 0; i < v.length; i++) for (let a = 0; a < size; a++) o[i * size + a] = src[v[i] * size + a];
  return o;
}
function skin(g: THREE.BufferGeometry, b: ArrayLike<number>, w: ArrayLike<number>, v: ArrayLike<number>) {
  g.setAttribute('skinIndex', new THREE.BufferAttribute(spread(b, v, 4, Uint8Array), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(spread(w, v, 4, Uint8Array), 4, true));
}

export const FACE = ['blinzelL', 'blinzelR', 'laecheln', 'traurig', 'mund', 'breit', 'spitz', 'brauenRunter', 'brauenInnen', 'brauenHochL', 'brauenHochR', 'gross', 'eng', 'backen'] as const;
export type FaceMove = (typeof FACE)[number];
let moves: Float32Array[] | null = null;
/** What the points do in each move of the face */
function faceMoves(k: HumanKit): Float32Array[] {
  return (moves ??= FACE.map((n) => {
    const d = new Float32Array(k.head.koerper.punkte * 3);
    pour(k, d, k.head.mimik[n], 1);
    return d;
  }));
}

export interface BodyParts {
  face: THREE.BufferGeometry;
  rest: THREE.BufferGeometry;
  /** Which points of the body a triangle has, to leave out what the clothes cover */
  restIndex: Uint16Array;
  v: Uint16Array;
}
export function bodyGeometry(k: HumanKit, body: Body, hair: string | null): BodyParts {
  const h = k.head.koerper;
  const v = k.get(h.v) as Uint16Array;
  const tri = k.get(h.i) as Uint16Array;
  const normal = normalsOf(body.p, v, tri);
  const whole = new THREE.BufferGeometry();
  whole.setAttribute('position', new THREE.BufferAttribute(spread(body.p, v, 3), 3));
  whole.setAttribute('normal', new THREE.BufferAttribute(spread(normal, v, 3), 3));
  whole.setAttribute('uv', new THREE.BufferAttribute(k.get(h.uv), 2));
  skin(whole, k.get(h.b), k.get(h.w), v);
  // Lips and the skin under the hair
  const lips = k.get(k.head.lippen);
  const under = hair ? (k.head.haare[hair] ?? k.head.teile[hair]).kopfhaut : undefined;
  const scalp = under && k.get(under);
  const mask = new Uint8Array(v.length * 2);
  for (let i = 0; i < v.length; i++) {
    mask[i * 2] = lips[v[i]];
    mask[i * 2 + 1] = scalp?.[v[i]] ?? 0;
  }
  whole.setAttribute('mask', new THREE.BufferAttribute(mask, 2, true));

  // The face has points of its own, so that the moves are not stored for the whole body
  const face = new THREE.BufferGeometry();
  const place = new Map<number, number>();
  const pick: number[] = [];
  const index = new Uint16Array(h.kopf);
  for (let i = 0; i < h.kopf; i++) {
    let q = place.get(tri[i]);
    if (q === undefined) {
      place.set(tri[i], (q = pick.length));
      pick.push(tri[i]);
    }
    index[i] = q;
  }
  for (const [name, at] of Object.entries(whole.attributes) as Array<[string, THREE.BufferAttribute]>) {
    const Out = at.array.constructor as typeof Float32Array;
    const o = new Out(pick.length * at.itemSize);
    for (let i = 0; i < pick.length; i++) for (let a = 0; a < at.itemSize; a++) o[i * at.itemSize + a] = at.array[pick[i] * at.itemSize + a];
    face.setAttribute(name, new THREE.BufferAttribute(o, at.itemSize, at.normalized));
  }
  face.setIndex(new THREE.BufferAttribute(index, 1));
  const points = pick.map((i) => v[i]);
  face.morphAttributes.position = faceMoves(k).map((d) => new THREE.BufferAttribute(spread(d, points, 3), 3));
  face.morphTargetsRelative = true;
  const restIndex = tri.slice(h.kopf);
  whole.setIndex(new THREE.BufferAttribute(restIndex, 1));
  return { face, rest: whole, restIndex, v };
}

/** Hair, clothes, eyes and shoes: three points of the body, their shares, and a distance */
/** The lower face once more, for a beard: drawn in several layers, one above the other */
export function beardGeometry(k: HumanKit, body: Body, layers: number): THREE.InstancedBufferGeometry {
  const h = k.head.koerper;
  const v = k.get(h.v) as Uint16Array;
  const tri = k.get(h.i) as Uint16Array;
  const base = k.get(k.head.basis);
  const n = normalsOf(body.p, v, tri);
  const place = new Map<number, number>();
  const pick: number[] = [];
  const index: number[] = [];
  // Between the nose and the throat, from ear to ear, in the plain shape
  const inside = (q: number) => base[v[q] * 3 + 1] > 13550 && base[v[q] * 3 + 1] < 14930 && base[v[q] * 3 + 2] > 60 && base[v[q] * 3 + 2] > 0;
  for (let i = 0; i < h.kopf; i += 3) {
    if (!inside(tri[i]) || !inside(tri[i + 1]) || !inside(tri[i + 2])) continue;
    for (let c = 0; c < 3; c++) {
      let q = place.get(tri[i + c]);
      if (q === undefined) {
        place.set(tri[i + c], (q = pick.length));
        pick.push(tri[i + c]);
      }
      index.push(q);
    }
  }
  const points = pick.map((i) => v[i]);
  const g = new THREE.InstancedBufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(spread(body.p, points, 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(spread(n, points, 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute(spread(k.get(h.uv), pick, 2), 2));
  skin(g, k.get(h.b), k.get(h.w), points);
  g.morphAttributes.position = faceMoves(k).map((d) => new THREE.BufferAttribute(spread(d, points, 3), 3));
  g.morphTargetsRelative = true;
  g.setIndex(index);
  g.instanceCount = layers;
  g.setAttribute('layer', new THREE.InstancedBufferAttribute(Float32Array.from({ length: layers }, (_, i) => (i + 1) / layers), 1));
  return g;
}

/**
 * Hair made of strands, drawn for the plain shape: some points of head, neck and shoulders say where
 * those of this person are, and everything between follows softly.
 */
export function hairGeometry(k: HumanKit, body: Body, name: string): THREE.BufferGeometry {
  const h = k.head.haare[name];
  const at = k.get(k.head.haarpunkte);
  const base = k.get(k.head.basis);
  const n = at.length;
  const size = n + 4;
  const from = new Float64Array(n * 3);
  for (let i = 0; i < n; i++) for (let a = 0; a < 3; a++) from[i * 3 + a] = base[at[i] * 3 + a] * 1e-4;
  // Rows: distances between the points | 1 x y z | where they go
  const m = Array.from({ length: size }, () => new Float64Array(size + 3));
  for (let i = 0; i < n; i++) {
    for (let j = 0; j < n; j++) m[i][j] = Math.hypot(from[i * 3] - from[j * 3], from[i * 3 + 1] - from[j * 3 + 1], from[i * 3 + 2] - from[j * 3 + 2]);
    m[i][n] = m[n][i] = 1;
    for (let a = 0; a < 3; a++) {
      m[i][n + 1 + a] = m[n + 1 + a][i] = from[i * 3 + a];
      m[i][size + a] = body.p[at[i] * 3 + a];
    }
  }
  for (let c = 0; c < size; c++) {
    let best = c;
    for (let r = c + 1; r < size; r++) if (Math.abs(m[r][c]) > Math.abs(m[best][c])) best = r;
    [m[c], m[best]] = [m[best], m[c]];
    const d = m[c][c] || 1e-9;
    for (let r = 0; r < size; r++) {
      const f = r === c ? 0 : m[r][c] / d;
      if (f) for (let q = c; q < size + 3; q++) m[r][q] -= f * m[c][q];
    }
  }
  const much = m.map((row, i) => [row[size] / row[i], row[size + 1] / row[i], row[size + 2] / row[i]]);
  const src = k.get(h.p);
  const p = new Float32Array(src.length);
  for (let i = 0; i < src.length; i += 3) {
    const [x, y, z] = [src[i] * 1e-4, src[i + 1] * 1e-4, src[i + 2] * 1e-4];
    let [ox, oy, oz] = [0, 1, 2].map((a) => much[n][a] + much[n + 1][a] * x + much[n + 2][a] * y + much[n + 3][a] * z);
    for (let j = 0; j < n; j++) {
      const d = Math.hypot(x - from[j * 3], y - from[j * 3 + 1], z - from[j * 3 + 2]);
      ox += much[j][0] * d;
      oy += much[j][1] * d;
      oz += much[j][2] * d;
    }
    p[i] = ox;
    p[i + 1] = oy;
    p[i + 2] = oz;
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(p, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(k.get(h.n), 3, true));
  g.setAttribute('uv', new THREE.BufferAttribute(k.get(h.uv), 2));
  g.setAttribute('skinIndex', new THREE.BufferAttribute(k.get(h.b), 4));
  g.setAttribute('skinWeight', new THREE.BufferAttribute(k.get(h.w), 4, true));
  g.setIndex(new THREE.BufferAttribute(k.get(h.i) as Uint16Array, 1));
  return g;
}

/** How a piece of clothing falls: heights of the hips and shoulders, half the width of the chest */
export interface Fall {
  hips: number;
  shoulder: number;
  half: number;
  /** A top hangs straight down from the belly */
  top: boolean;
  /** How often the front and back are evened out */
  even: number;
}
/** Cloth lies over the body, it does not trace it: evens out front and back, and lets the hem hang */
function fall(p: Float32Array, tri: ArrayLike<number>, v: ArrayLike<number>, f: Fall): void {
  const n = p.length / 3;
  const { smoothstep } = THREE.MathUtils;
  const free = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    const y = p[i * 3 + 1];
    const side = 1 - smoothstep(Math.abs(p[i * 3]), f.half * 0.92, f.half * 1.12);
    free[i] = f.top ? side * (1 - smoothstep(y, f.shoulder - 0.07, f.shoulder)) : smoothstep(y, f.hips - 0.09, f.hips - 0.03);
  }
  if (f.top) {
    // No tail in the middle: between the legs the hem hangs no lower than over them
    let hem = Infinity;
    for (let i = 0; i < n; i++) {
      const x = Math.abs(p[i * 3]) / f.half;
      if (x > 0.35 && x < 0.7) hem = Math.min(hem, p[i * 3 + 1]);
    }
    for (let i = 0; i < n; i++) if (Math.abs(p[i * 3]) < f.half * 0.35) p[i * 3 + 1] = Math.max(p[i * 3 + 1], hem);
    // The belly's outline, column by column, front and back
    const N = 17;
    const from = f.hips + 0.13;
    const cell = (x: number) => ((x / f.half) * 0.5 + 0.5) * (N - 1);
    for (const s of [1, -1]) {
      const out = new Float32Array(N).fill(-9);
      const legs = new Float32Array(N).fill(-9);
      const end = f.hips - 0.045;
      for (let i = 0; i < n; i++) {
        const y = p[i * 3 + 1];
        const b = Math.round(cell(p[i * 3]));
        if (b >= 0 && b < N && Math.abs(y - from) < 0.035) out[b] = Math.max(out[b], p[i * 3 + 2] * s);
        if (b >= 0 && b < N && y < end + 0.04) legs[b] = Math.max(legs[b], p[i * 3 + 2] * s);
      }
      if (out.some((z, b) => b > 1 && b < N - 2 && z < -8)) continue;
      const line = out.map((z, b) => (z < -8 ? out[b < N / 2 ? 2 : N - 3] : z));
      for (let r = 0; r < 3; r++) for (let b = 1; b < N - 1; b++) line[b] = (line[b - 1] + 2 * line[b] + line[b + 1]) / 4;
      // The hem hangs in front of both thighs and straight across between them
      const hem = legs.map((_, b) => {
        const l = Math.max(...legs.slice(0, b + 1));
        const r = Math.max(...legs.slice(b));
        return Math.max(line[b], Math.min(l, r) + (s > 0 ? 0.013 : 0.006));
      });
      for (let r = 0; r < 2; r++) for (let b = 1; b < N - 1; b++) hem[b] = Math.max(hem[b], (hem[b - 1] + 2 * hem[b] + hem[b + 1]) / 4);
      for (let i = 0; i < n; i++) {
        const y = p[i * 3 + 1];
        const c = cell(p[i * 3]);
        if (c < 1 || c > N - 2 || p[i * 3 + 2] * s < 0.01) continue;
        const down = clamp((from - y) / (from - end), 0, 1);
        const at = (l: Float32Array) => l[Math.floor(c)] * (1 - (c % 1)) + l[Math.ceil(c)] * (c % 1);
        const z = (at(line) * (1 - down) + at(hem) * down) * s;
        // Behind, the seat stays round
        const much = (s > 0 || (z - p[i * 3 + 2]) * s > 0 ? 0.94 : 0.3) * (1 - smoothstep(y, from - 0.07, from)) * smoothstep(Math.min(c, N - 1 - c), 1, 3);
        p[i * 3 + 2] += (z - p[i * 3 + 2]) * much;
      }
    }
  }
  const sum = new Float32Array(n);
  const many = new Uint16Array(n);
  for (let r = 0; r < f.even; r++) {
    sum.fill(0);
    many.fill(0);
    for (let i = 0; i < tri.length; i += 3)
      for (let c = 0; c < 3; c++) {
        const a = v[tri[i + c]];
        const b = v[tri[i + ((c + 1) % 3)]];
        sum[a] += p[b * 3 + 2];
        sum[b] += p[a * 3 + 2];
        many[a]++;
        many[b]++;
      }
    for (let i = 0; i < n; i++) if (many[i] && free[i]) p[i * 3 + 2] += (sum[i] / many[i] - p[i * 3 + 2]) * 0.7 * free[i];
  }
}

export function partGeometry(k: HumanKit, body: Body, name: string, face: boolean, push = 0, cloth?: Fall, on?: Float32Array): THREE.BufferGeometry {
  const t = k.head.teile[name];
  const idx = k.get(t.idx);
  const share = k.get(t.g);
  const off = k.get(t.ab);
  const v = k.get(t.v);
  const tri = k.get(t.i) as Uint16Array;
  const scale = [0, 1, 2].map((a) => {
    const m = t.mass?.[a];
    return m ? Math.abs(body.p[m[0] * 3 + a] - body.p[m[1] * 3 + a]) / m[2] : 1;
  });
  const follow = (from: Float32Array, add: boolean) => {
    const o = new Float32Array(idx.length);
    for (let i = 0; i < idx.length; i += 3)
      for (let a = 0; a < 3; a++)
        o[i + a] =
          from[idx[i] * 3 + a] * share[i] + from[idx[i + 1] * 3 + a] * share[i + 1] + from[idx[i + 2] * 3 + a] * share[i + 2] + (add ? off[i + a] * scale[a] : 0);
    return o;
  };
  const p = follow(on ?? body.p, true);
  if (cloth) fall(p, tri, v, cloth);
  const n = normalsOf(p, v, tri);
  if (push) for (let i = 0; i < p.length; i++) p[i] += n[i] * push;
  const g = new THREE.BufferGeometry();
  g.userData.points = p;
  g.setAttribute('position', new THREE.BufferAttribute(spread(p, v, 3), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(spread(n, v, 3), 3));
  g.setAttribute('uv', new THREE.BufferAttribute((k.get(t.uv) as Float32Array).slice(), 2));
  g.setIndex(new THREE.BufferAttribute(tri, 1));
  skin(g, k.get(t.b), k.get(t.w), v);
  if (face) {
    g.morphAttributes.position = faceMoves(k).map((d) => new THREE.BufferAttribute(spread(follow(d, false), v, 3), 3));
    g.morphTargetsRelative = true;
  }
  return g;
}
