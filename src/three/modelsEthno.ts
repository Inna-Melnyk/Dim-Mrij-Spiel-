import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { addContactShadow, addServedMealDisplay, addSizzle, addTvScreen, makeStandard, makeWoodMat, type FurnitureDynamicState } from './models';
import { ball, cyl, rb, type Kit } from './modelsVariants';
import { FOLK, folkBed } from './modelsFolk';
import { FOLK_DECOR } from './modelsFolkDecor';
import { FOLK_KIDS, kidsBed } from './modelsFolkKids';
import { DESKS } from './modelsDesks';
import { ornament } from './textiles';

/**
 * Oak, clay, straw and woven cloth: the collection in Ukrainian country style. Seats, beds and tops keep
 * the places of their base pieces, so people use them the same way.
 */
type V3 = [number, number, number];
/** Width, height, depth of the touch area; its foot and its middle in depth when it does not stand on the floor */
export type EthnoHit = [number, number, number, number?, number?];
export type Build = (g: THREE.Group, k: Kit, dyn?: FurnitureDynamicState) => EthnoHit;

export const OAK = '#b98549';
export const CREAM = '#ece2d0';
export const RUST = '#b5532f';
export const CLAY = '#b3603c';
const TAU = Math.PI * 2;
export const DBL = { side: THREE.DoubleSide };
/** The face of a wall, seen from the middle of the cell in front of it */
export const WALL = -0.4;
export const CEIL = 2.4;

export const flat = (color: string, map: THREE.Texture, rough = 0.9, extra: Partial<THREE.MeshStandardMaterialParameters> = {}) => makeStandard(color, rough, 0, { map, ...extra });
export const cloth = (kind: string, main = RUST) => flat('#ffffff', ornament(kind, main));
export const carved = (k: Kit, kind = 'carve', repeat: [number, number] = [1, 1]) => {
  const map = ornament(kind, RUST, 4, repeat);
  return flat(k.shade(0.06), map, 0.62, { bumpMap: map, bumpScale: 0.6 });
};
export const cane = (repeat: [number, number], color = '#c99a5b') => {
  const map = ornament('weave', RUST, 4, repeat);
  return flat(color, map, 0.85, { bumpMap: map, bumpScale: 0.8, ...DBL });
};
export const lathe = (pts: Array<[number, number]>, seg = 28) => new THREE.LatheGeometry(pts.map(([r, y]) => new THREE.Vector2(r, y)), seg);
export const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
export const clay = (c = CLAY) => makeStandard(c, 0.78, 0, DBL);
export const painted = (c: string, kind = 'pot') => flat('#ffffff', ornament(kind, c), 0.72, DBL);

/** A leaf along +z, folded along its middle */
function leafShape(len: number, wide: number, sag = 0.12): THREE.BufferGeometry {
  const g = new THREE.BufferGeometry();
  const [m, y] = [len * 0.42, -len * sag];
  const p = [0, 0, 0, -wide, 0.02 * len, m, 0, -0.03 * len, m, 0, 0, 0, 0, -0.03 * len, m, wide, 0.02 * len, m, -wide, 0.02 * len, m, 0, y, len, 0, -0.03 * len, m, 0, -0.03 * len, m, 0, y, len, wide, 0.02 * len, m];
  g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(new Array((p.length / 3) * 2).fill(0), 2));
  g.computeVertexNormals();
  return g;
}
const greens = () => ['#3f8a4a', '#5aa354', '#2f7040'].map((c) => makeStandard(c, 0.65, 0, DBL));
export const rnd = (i: number, k = 1) => {
  const v = Math.sin(i * 127.1 * k + 11.3) * 43758.5453;
  return v - Math.floor(v);
};
/** Puts a leaf at a point, turned by `yaw`, raised by `pitch` */
export function leaf(k: Kit, mat: THREE.Material, at: V3, yaw: number, pitch: number, len: number, wide: number, roll = 0) {
  const m = k.put(leafShape(len, wide), mat, ...at);
  m.rotation.set(-pitch, yaw, roll, 'YXZ');
  return m;
}
export function clayPot(k: Kit, r: number, h: number, mat: THREE.Material, y = 0, saucer = true) {
  k.put(lathe([[r * 0.62, 0], [r * 0.68, h * 0.16], [r * 0.76, h * 0.34], [r * 0.83, h * 0.5], [r * 0.88, h * 0.64], [r * 0.92, h * 0.76], [r * 0.92, h * 0.8], [r * 1.04, h * 0.82], [r * 1.04, h], [r * 0.9, h]]), mat, 0, y, 0);
  k.put(cyl(r * 0.9, r * 0.9, 0.01, 22), makeStandard('#46301f', 0.96), 0, y + h * 0.92, 0);
  if (saucer) k.put(cyl(r * 0.95, r * 0.8, h * 0.07, 24), clay(), 0, y + h * 0.035, 0);
}
function trail(k: Kit, mats: THREE.Material[], r: number, y: number, drop: number, strands: number, size = 0.05) {
  for (let i = 0; i < strands; i++) {
    const a = (i / strands) * TAU + rnd(i) * 0.4;
    const n = 4 + Math.floor(rnd(i, 2) * 4);
    const len = drop * (0.35 + rnd(i, 3) * 0.65);
    for (let q = 0; q < n; q++) {
      const t = q / (n - 1);
      const out = r * (0.7 + Math.min(1, t * 3) * 0.45) + Math.sin(i + q) * 0.012;
      leaf(k, mats[(i + q) % 3], [Math.cos(a) * out, y + 0.03 - t * len, Math.sin(a) * out], -a + Math.PI / 2 + (q % 2 ? 0.9 : -0.9), -0.3 - rnd(i * 9 + q) * 0.6, size * (1.15 - t * 0.35), size * 0.38);
    }
  }
  for (let i = 0; i < 22; i++) {
    const a = rnd(i, 5) * TAU;
    const d = rnd(i, 6) * r;
    leaf(k, mats[i % 3], [Math.cos(a) * d, y + 0.03 + rnd(i, 7) * 0.05, Math.sin(a) * d], -a + Math.PI / 2, 0.2 + rnd(i, 8) * 0.5, size * 1.2, size * 0.42);
  }
}
export function wheat(k: Kit, x: number, y: number, z: number, h: number, n: number, spread: number, flowers = false) {
  const stem = makeStandard('#c8a052', 0.9);
  const ear = makeStandard('#d9b362', 0.85);
  for (let i = 0; i < n; i++) {
    const a = i * 2.39996;
    const d = Math.sqrt((i + 0.5) / n) * spread;
    const top: V3 = [x + Math.cos(a) * d, y + h * (0.82 + rnd(i, 4) * 0.2 - (d / spread) * 0.12), z + Math.sin(a) * d];
    const foot: V3 = [x + Math.cos(a) * d * 0.12, y, z + Math.sin(a) * d * 0.12];
    k.rod(stem, foot, top, 0.0022);
    const dir = new THREE.Vector3(top[0] - foot[0], top[1] - foot[1], top[2] - foot[2]).normalize();
    if (flowers && i % 4 === 1) {
      k.put(ball(0.016, 8), makeStandard(['#e58a2f', '#7a83c9', '#f0c13c'][i % 3], 0.7), ...top).scale.y = 0.6;
      continue;
    }
    for (let q = 0; q < 4; q++) {
      const s = k.put(new THREE.ConeGeometry(0.0085, 0.03, 5), ear, top[0] + dir.x * q * 0.015, top[1] + dir.y * q * 0.015, top[2] + dir.z * q * 0.015);
      s.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir);
      s.rotateY(q * 1.5);
    }
    if (i % 2) k.rod(stem, top, [top[0] + dir.x * 0.1, top[1] + dir.y * 0.1, top[2] + dir.z * 0.1], 0.0007);
  }
}
/** A cushion that leans back */
export function cushion(k: Kit, kind: string, x: number, y: number, z: number, size = 0.34, ry = 0, main?: string) {
  const m = k.put(rb(size, size, size * 0.34, size * 0.15), cloth(kind, main), x, y, z);
  m.rotation.set(-0.28, ry, 0);
  return m;
}
/** On a sofa or a bed: one cushion leaning on the back, a smaller one half in front of it. z = 0 is the back */
export const softPair = (k: Kit, big: string, small: string, smallColour = k.color) => {
  const set = (kind: string, x: number, size: number, z: number, lean: number, ry: number, col: string) => {
    const m = cushion(k, kind, x, 0, 0, size, ry, col);
    m.rotation.set(-lean, ry, 0, 'YXZ');
    // Its lower edge rests on the seat, its back on what is behind
    m.position.set(x, (size / 2) * Math.cos(lean) + size * 0.12 * Math.sin(lean) - 0.01, z + (size / 2) * Math.sin(lean) + size * 0.17);
    return m;
  };
  return [set(big, -0.09, 0.37, 0, 0.24, 0.1, k.color), set(small, 0.13, 0.29, 0.1, 0.34, -0.16, smallColour)];
};
export const knob = (k: Kit, x: number, y: number, z: number, r = 0.018) => k.put(ball(r, 10), makeStandard(k.shade(-0.18), 0.5), x, y, z);
/** A door or drawer front with a frame, and carving in it when asked */
export function front(k: Kit, x: number, y: number, z: number, w: number, h: number, carve?: 'carve' | 'meander', frame = 0.045) {
  k.put(rb(w, h, 0.02, 0.005), k.wood, x, y, z);
  const inner = carve ? carved(k, carve, carve === 'meander' ? [Math.max(0.3, w / h / 5.3), 1] : [1, 1]) : makeWoodMat(k.shade(-0.035), 4, 0.25);
  k.put(box(w - frame * 2, h - frame * 2, 0.006), inner, x, y, z + 0.0115);
}
export const fringe = (k: Kit, x0: number, x1: number, y: number, z: number, len: number, down: boolean, n = 22) => {
  const m = makeStandard('#e8dcc4', 0.95);
  for (let i = 0; i < n; i++) k.put(box(0.006, down ? len : 0.006, down ? 0.006 : len), m, x0 + ((x1 - x0) * (i + 0.5)) / n, y - (down ? len / 2 : 0), z, false);
};
export const shadowed = (g: THREE.Group, w: number, d: number) => addContactShadow(g, w, d);
export const mealOn = (dyn?: FurnitureDynamicState) => (dyn?.servedMeal && dyn.servedMeal.servingsLeft > 0 ? dyn.servedMeal : undefined);

/** Lower cupboard of the kitchen line with its tiled top at 0.914 */
export function cupboard(g: THREE.Group, k: Kit, doors: 'drawer' | 'carved' | 'none') {
  shadowed(g, 1.02, 0.96);
  k.put(box(0.94, 0.08, 0.76), k.dark, 0, 0.04, -0.02);
  k.put(rb(0.96, 0.76, 0.82, 0.01), k.wood, 0, 0.46, -0.01);
  k.put(rb(1.0, 0.07, 0.9, 0.012), k.wood, 0, 0.872, 0);
  k.put(box(1.0, 0.012, 0.9), flat('#ffffff', ornament('tiles'), 0.35), 0, 0.908, 0);
  if (doors === 'none') return;
  if (doors === 'carved') front(k, 0, 0.755, 0.405, 0.9, 0.13, 'meander', 0.018);
  else {
    front(k, 0, 0.755, 0.405, 0.9, 0.13);
    k.put(rb(0.16, 0.014, 0.018, 0.006), k.black, 0, 0.76, 0.43);
  }
  for (const s of [-1, 1]) {
    front(k, s * 0.228, 0.39, 0.405, 0.44, 0.56);
    knob(k, s * 0.045, 0.56, 0.425, 0.014);
  }
}
/** Body of an upper cabinet */
export function cabinet(k: Kit, open: boolean, y0 = 1.42, h = 0.68, d = 0.33) {
  const z = WALL + d / 2;
  k.put(box(0.98, h, 0.015), k.wood, 0, y0 + h / 2, WALL + 0.008);
  for (const s of [-1, 1]) k.put(box(0.022, h, d), k.wood, s * 0.479, y0 + h / 2, z);
  for (const y of [y0 + 0.011, y0 + h - 0.011]) k.put(box(0.98, 0.022, d), k.wood, 0, y, z);
  if (open) k.put(box(0.94, 0.018, d - 0.02), k.wood, 0, y0 + h * 0.5, z);
  return { z, y0, h, mid: y0 + h * 0.5 + 0.01, low: y0 + 0.022, face: WALL + d };
}
export const jug = (k: Kit, x: number, y: number, z: number, s: number, mat: THREE.Material, handle = true) => {
  k.put(lathe([[0.05 * s, 0], [0.07 * s, 0.025 * s], [0.086 * s, 0.06 * s], [0.088 * s, 0.09 * s], [0.074 * s, 0.13 * s], [0.052 * s, 0.16 * s], [0.045 * s, 0.185 * s], [0.052 * s, 0.215 * s], [0.045 * s, 0.215 * s]], 22), mat, x, y, z);
  if (handle) {
    const h = k.put(new THREE.TorusGeometry(0.045 * s, 0.009 * s, 7, 16, Math.PI * 1.05), mat, x + 0.062 * s, y + 0.155 * s, z);
    h.rotation.z = -Math.PI / 2 - 0.25;
  }
};
export const bowl = (k: Kit, x: number, y: number, z: number, r: number, mat: THREE.Material) =>
  k.put(lathe([[r * 0.42, 0], [r * 0.5, r * 0.06], [r * 0.78, r * 0.26], [r * 0.95, r * 0.52], [r, r * 0.68], [r * 0.93, r * 0.68], [r * 0.74, r * 0.32], [0.001, r * 0.12]], 26), mat, x, y, z);
export const mug = (k: Kit, x: number, y: number, z: number, mat: THREE.Material, ry = 0) => {
  k.put(lathe([[0.03, 0], [0.036, 0.006], [0.037, 0.04], [0.038, 0.078], [0.033, 0.078], [0.031, 0.01], [0.001, 0.01]], 20), mat, x, y, z);
  const h = k.put(new THREE.TorusGeometry(0.021, 0.005, 6, 14), mat, x + Math.cos(ry) * 0.045, y + 0.042, z - Math.sin(ry) * 0.045);
  h.rotation.y = ry;
};
const lidded = (k: Kit, x: number, y: number, z: number, s: number, mat: THREE.Material, lid: THREE.Material) => {
  k.put(lathe([[0.05 * s, 0], [0.08 * s, 0.02 * s], [0.1 * s, 0.055 * s], [0.103 * s, 0.09 * s], [0.092 * s, 0.125 * s], [0.07 * s, 0.15 * s], [0.07 * s, 0.158 * s]]), mat, x, y, z);
  k.put(lathe([[0.08 * s, 0.155 * s], [0.074 * s, 0.17 * s], [0.045 * s, 0.187 * s], [0.012 * s, 0.195 * s], [0.018 * s, 0.21 * s], [0.012 * s, 0.226 * s], [0.001, 0.228 * s]]), lid, x, y, z);
};
/** A board on the wall for small things */
function wallShelf(k: Kit) {
  k.put(rb(0.92, 0.035, 0.22, 0.008), k.wood, 0, 1.5, WALL + 0.11);
  return { y: 1.518, z: WALL + 0.11 };
}
export const books = (k: Kit, x: number, y: number, z: number, list: Array<[string, number, number]>, lean = 0) => {
  let at = x;
  list.forEach(([c, w, h], i) => {
    const m = k.put(rb(w, h, 0.14, 0.004), makeStandard(c, 0.7), at + w / 2, y + h / 2, z);
    if (lean && i === list.length - 1) m.rotation.z = lean;
    at += w + 0.002;
  });
};
/** Tapestry on a stick, held by a cord */
export function tapestry(k: Kit, kind: string, w: number, h: number, top: number, tail: number): EthnoHit {
  const main = k.color;
  const z = WALL + 0.025;
  k.put(cyl(0.012, 0.012, w + 0.1, 12), k.oak, 0, top, z).rotation.z = Math.PI / 2;
  for (const s of [-1, 1]) {
    k.put(ball(0.019, 10), k.oak, s * (w / 2 + 0.05), top, z);
    k.rod(makeStandard('#d9c6a3', 0.95), [s * (w / 2 + 0.03), top, z], [0, top + w * 0.42, WALL + 0.012], 0.003);
  }
  k.put(box(w, h, 0.012), cloth(kind, main), 0, top - h / 2, z);
  fringe(k, -w / 2, w / 2, top - h, z, tail, true, Math.round(w / 0.02));
  return [w + 0.12, h + tail + w * 0.42, 0.12, top - h - tail, WALL + 0.06];
}
export function glowing(g: THREE.Group, mat: THREE.MeshStandardMaterial, night: number) {
  g.userData.lampGlowMat = mat;
  g.userData.lampGlowNight = night;
}
export const shade = (c: string, rough = 0.7) => makeStandard(c, rough, 0, { emissive: c, emissiveIntensity: 0.1, ...DBL });
export function hanging(g: THREE.Group, size: number, drop: number): EthnoHit {
  g.userData.isCeiling = true;
  return [size, drop, size, CEIL - drop];
}
/** Rows of little pleats around a lamp shade */
export const pleats = (k: Kit, mat: THREE.Material, r0: number, r1: number, h: number, y: number, n = 26) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    k.rod(mat, [Math.cos(a) * r1, y - h / 2, Math.sin(a) * r1], [Math.cos(a) * r0, y + h / 2, Math.sin(a) * r0], 0.011, 0.007);
  }
};

export const ETHNO: Record<string, Build> = {
  // ---- Seats ----
  sofa_oak: (g, k) => {
    shadowed(g, 2, 1.02);
    const { put } = k;
    const oak = makeWoodMat(OAK, 4, 0.3);
    put(rb(1.8, 0.06, 0.7, 0.012), oak, 0, 0.245, -0.02);
    k.legs(oak, 0.84, 0.28, 0.62, 0.026, 0.02, 0.022);
    for (const s of [-1, 1]) {
      put(rb(0.085, 0.035, 0.8, 0.014), oak, s * 0.885, 0.63, 0);
      for (const y of [0.35, 0.49]) put(rb(0.025, 0.045, 0.62, 0.008), oak, s * 0.88, y, -0.01);
    }
    for (const y of [0.52, 0.72]) put(rb(1.72, 0.05, 0.03, 0.01), oak, 0, y, -0.38).rotation.x = -0.12;
    for (const x of [-0.565, 0, 0.565]) {
      put(rb(0.56, 0.19, 0.68, 0.055), k.cloth, x, 0.37, 0.02);
      put(rb(0.56, 0.46, 0.16, 0.06), k.cloth, x, 0.68, -0.27).rotation.x = -0.12;
    }
    cushion(k, 'cushionC', -0.72, 0.62, -0.12, 0.33, 0.35);
    cushion(k, 'cushionB', -0.5, 0.59, -0.02, 0.29, 0.15, '#8f4630');
    cushion(k, 'cushionC', 0.72, 0.63, -0.12, 0.33, -0.3);
    cushion(k, 'cushionA', 0.52, 0.6, -0.02, 0.31, -0.12);
    return [1.94, 0.95, 0.92];
  },
  arm_wicker: (g, k) => {
    shadowed(g, 0.88, 0.86);
    const { put } = k;
    const w = cane([16, 7]);
    const rim = makeStandard('#b98549', 0.8);
    k.legs(rim, 0.24, 0.24, 0.22, 0.024, 0.03);
    put(new THREE.CylinderGeometry(0.34, 0.29, 0.3, 30, 1, true), cane([14, 5]), 0, 0.27, 0);
    put(cyl(0.34, 0.34, 0.03, 30), w, 0, 0.4, 0);
    // The shell: low at the arms, high behind
    const n = 26;
    const pos: number[] = [];
    const uv: number[] = [];
    const idx: number[] = [];
    const edge: THREE.Vector3[] = [];
    for (let i = 0; i <= n; i++) {
      const t = -1 + (2 * i) / n;
      const a = -Math.PI / 2 + t * 2.15;
      const top = 0.68 + 0.36 * Math.pow(Math.cos((t * Math.PI) / 2), 0.9);
      for (let q = 0; q <= 5; q++) {
        const f = q / 5;
        const r = 0.33 + f * 0.075;
        pos.push(Math.cos(a) * r, 0.38 + (top - 0.38) * f, Math.sin(a) * r);
        uv.push((i / n) * 1.0, f);
        if (i < n && q < 5) {
          const b = i * 6 + q;
          idx.push(b, b + 6, b + 1, b + 1, b + 6, b + 7);
        }
      }
      edge.push(new THREE.Vector3(Math.cos(a) * 0.405, top, Math.sin(a) * 0.405));
    }
    const shell = new THREE.BufferGeometry();
    shell.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    shell.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
    shell.setIndex(idx);
    shell.computeVertexNormals();
    put(shell, w, 0, 0, 0);
    put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(edge), 60, 0.022, 8), rim, 0, 0, 0);
    for (const e of [edge[0], edge[edge.length - 1]]) k.rod(rim, [e.x * 0.82, 0.38, e.z * 0.82], [e.x, e.y, e.z], 0.02);
    put(cyl(0.3, 0.3, 0.1, 30), k.cloth, 0, 0.45, 0.01);
    return [0.86, 1.05, 0.84];
  },
  arm_slat: (g, k) => {
    shadowed(g, 0.85, 0.85);
    const { put } = k;
    const oak = makeWoodMat(OAK, 4, 0.3);
    for (const s of [-1, 1]) {
      put(cyl(0.028, 0.02, 0.62, 12), oak, s * 0.35, 0.31, 0.32);
      k.rod(oak, [s * 0.35, 0, -0.34], [s * 0.35, 0.62, -0.3], 0.024);
      put(rb(0.085, 0.032, 0.76, 0.014), oak, s * 0.355, 0.635, 0);
      put(rb(0.03, 0.07, 0.62, 0.01), oak, s * 0.35, 0.3, 0);
      for (let i = 0; i < 5; i++) put(rb(0.016, 0.3, 0.035, 0.005), oak, s * 0.35, 0.48, -0.18 + i * 0.095);
    }
    put(rb(0.68, 0.08, 0.04, 0.01), oak, 0, 0.3, 0.32);
    put(rb(0.66, 0.05, 0.62, 0.01), oak, 0, 0.32, 0);
    put(rb(0.6, 0.15, 0.62, 0.05), k.cloth, 0, 0.42, 0.02);
    put(rb(0.6, 0.56, 0.14, 0.055), k.cloth, 0, 0.74, -0.27).rotation.x = -0.2;
    put(rb(0.64, 0.6, 0.025, 0.01), oak, 0, 0.7, -0.345).rotation.x = -0.2;
    return [0.84, 1.05, 0.86];
  },
  chair_carved: (g, k) => {
    shadowed(g, 0.55, 0.55);
    const { put } = k;
    for (const s of [-1, 1]) {
      put(cyl(0.022, 0.019, 0.47, 12), k.wood, s * 0.19, 0.235, 0.18);
      for (const y of [0.12, 0.34]) put(ball(0.029, 12), k.wood, s * 0.19, y, 0.18).scale.y = 0.6;
      k.rod(k.wood, [s * 0.18, 0, -0.18], [s * 0.18, 0.5, -0.18], 0.02);
      k.rod(k.wood, [s * 0.18, 0.5, -0.18], [s * 0.185, 1.02, -0.25], 0.02);
      put(rb(0.022, 0.022, 0.36, 0.006), k.wood, s * 0.185, 0.18, 0);
    }
    put(rb(0.38, 0.022, 0.022, 0.006), k.wood, 0, 0.2, 0.18);
    put(rb(0.45, 0.05, 0.43, 0.018), flat('#e6c98d', ornament('straw'), 0.95), 0, 0.48, 0);
    put(rb(0.4, 0.12, 0.03, 0.012), carved(k, 'meander', [0.7, 1]), 0, 0.98, -0.245).rotation.x = -0.13;
    put(cyl(0.16, 0.16, 0.028, 26, ), k.wood, 0, 1.0, -0.247).rotation.x = Math.PI / 2 - 0.13;
    put(rb(0.36, 0.035, 0.026, 0.01), k.wood, 0, 0.62, -0.2).rotation.x = -0.13;
    for (const x of [-0.11, 0, 0.11]) k.rod(k.wood, [x, 0.62, -0.2], [x, 0.94, -0.24], x ? 0.012 : 0.026);
    return [0.5, 1.14, 0.52];
  },
  chair_ladder: (g, k) => {
    shadowed(g, 0.55, 0.55);
    const { put } = k;
    for (const s of [-1, 1]) {
      k.rod(k.wood, [s * 0.2, 0, 0.19], [s * 0.19, 0.47, 0.18], 0.019);
      k.rod(k.wood, [s * 0.18, 0, -0.2], [s * 0.18, 0.5, -0.18], 0.019);
      k.rod(k.wood, [s * 0.18, 0.5, -0.18], [s * 0.19, 1.0, -0.27], 0.018);
      for (const y of [0.16, 0.3]) put(rb(0.018, 0.02, 0.37, 0.006), k.wood, s * 0.19, y, 0);
    }
    put(rb(0.38, 0.02, 0.018, 0.006), k.wood, 0, 0.24, 0.188);
    put(rb(0.45, 0.05, 0.43, 0.018), flat('#e6c98d', ornament('straw'), 0.95), 0, 0.48, 0);
    for (const [y, z] of [[0.66, -0.212], [0.79, -0.236], [0.92, -0.262]]) put(rb(0.36, 0.055, 0.018, 0.008), k.wood, 0, y, z).rotation.x = -0.17;
    return [0.5, 1.02, 0.54];
  },
  chair_oak_round: (g, k) => {
    shadowed(g, 0.58, 0.56);
    const { put } = k;
    for (const s of [-1, 1]) {
      k.rod(k.wood, [s * 0.25, 0, 0.21], [s * 0.21, 0.66, 0.1], 0.016, 0.02);
      k.rod(k.wood, [s * 0.22, 0, -0.23], [s * 0.19, 0.7, -0.17], 0.016, 0.02);
    }
    put(rb(0.45, 0.035, 0.42, 0.015), k.wood, 0, 0.44, 0);
    put(rb(0.43, 0.055, 0.4, 0.026), k.fabric(CREAM), 0, 0.478, 0.005);
    const arc = new THREE.CatmullRomCurve3([[-0.23, 0.665, 0.12], [-0.245, 0.68, -0.05], [-0.17, 0.72, -0.19], [0, 0.74, -0.24], [0.17, 0.72, -0.19], [0.245, 0.68, -0.05], [0.23, 0.665, 0.12]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    put(new THREE.TubeGeometry(arc, 40, 0.02, 8), k.wood, 0, 0, 0);
    put(new THREE.CylinderGeometry(0.245, 0.235, 0.16, 26, 1, true, Math.PI * 0.72, Math.PI * 0.56), makeStandard(k.color, 0.55, 0, DBL), 0, 0.79, 0);
    return [0.54, 0.9, 0.54];
  },
  stool_oak: (g, k) => {
    shadowed(g, 0.46, 0.46);
    k.legs(k.wood, 0.1, 0.09, 0.48, 0.018, 0.06, 0.015);
    k.put(rb(0.37, 0.045, 0.28, 0.022), k.wood, 0, 0.484, 0);
    for (const s of [-1, 1]) {
      k.rod(k.wood, [-0.13, 0.17, s * 0.13], [0.13, 0.17, s * 0.13], 0.01);
      k.rod(k.wood, [s * 0.125, 0.25, -0.125], [s * 0.125, 0.25, 0.125], 0.01);
    }
    return [0.44, 0.52, 0.42];
  },
  bench_ethno: (g, k) => {
    shadowed(g, 1.75, 0.6);
    const { put } = k;
    const oak = makeWoodMat(OAK, 4, 0.3);
    for (const x of [-0.76, 0.76]) {
      for (const z of [-0.18, 0.18]) put(rb(0.055, 0.42, 0.055, 0.01), oak, x, 0.21, z);
      put(rb(0.045, 0.045, 0.34, 0.008), oak, x, 0.16, 0);
    }
    put(rb(1.5, 0.045, 0.04, 0.008), oak, 0, 0.16, 0);
    for (const z of [-0.18, 0.18]) put(rb(1.5, 0.05, 0.035, 0.008), oak, 0, 0.375, z);
    put(rb(1.62, 0.03, 0.44, 0.008), oak, 0, 0.405, 0);
    put(rb(1.56, 0.06, 0.42, 0.028), k.fabric(CREAM), 0, 0.445, 0);
    for (const x of [-0.5, 0, 0.5]) {
      const band = put(box(0.42, 0.003, 0.2), cloth('throw', k.color), x, 0.4765, 0, false);
      band.rotation.y = Math.PI / 2;
    }
    return [1.7, 0.55, 0.55];
  },

  // ---- Tables ----
  table_trestle: (g, k, dyn) => {
    shadowed(g, 1.95, 1);
    const { put } = k;
    for (let i = 0; i < 4; i++) put(rb(1.56, 0.05, 0.224, 0.006), k.wood, 0, 0.745, -0.337 + i * 0.2247);
    for (const s of [-1, 1]) {
      put(rb(0.14, 0.052, 0.9, 0.006), k.wood, s * 0.85, 0.745, 0);
      for (const z of [-0.35, 0.35]) put(rb(0.09, 0.72, 0.09, 0.012), k.wood, s * 0.76, 0.36, z);
      put(rb(0.06, 0.08, 0.66, 0.01), k.wood, s * 0.76, 0.16, 0);
    }
    for (const z of [-0.35, 0.35]) put(rb(1.46, 0.08, 0.04, 0.008), k.wood, 0, 0.675, z);
    put(rb(1.6, 0.07, 0.05, 0.01), k.wood, 0, 0.16, 0);
    const meal = mealOn(dyn);
    if (meal) addServedMealDisplay(g, meal, 0.785, 0, 0, true);
    return [1.86, 0.9, 0.92];
  },
  coffee_mosaic: (g, k) => {
    shadowed(g, 0.95, 0.95);
    k.put(cyl(0.43, 0.42, 0.045, 48), k.wood, 0, 0.386, 0);
    k.put(new THREE.CircleGeometry(0.385, 48).rotateX(-Math.PI / 2), flat('#ffffff', ornament('mosaic'), 0.5), 0, 0.4105, 0, false);
    k.legs(k.wood, 0.21, 0.21, 0.37, 0.03, 0.05, 0.024);
    for (const s of [-1, 1]) k.rod(k.wood, [-0.235, 0.14, s * 0.235], [0.235, 0.14, -s * 0.235], 0.018);
    return [0.88, 0.5, 0.88];
  },
  console_ethno: (g, k) => {
    shadowed(g, 1.6, 0.6);
    const { put } = k;
    const z = -0.18;
    put(rb(1.52, 0.04, 0.46, 0.01), k.wood, 0, 0.8, z);
    for (const x of [-0.7, 0.7]) for (const s of [-1, 1]) put(rb(0.055, 0.78, 0.055, 0.008), k.wood, x, 0.39, z + s * 0.18);
    put(box(1.4, 0.17, 0.37), k.wood, 0, 0.69, z);
    for (const s of [-1, 1]) {
      front(k, s * 0.34, 0.69, z + 0.195, 0.64, 0.15, 'meander', 0.014);
      put(rb(0.12, 0.022, 0.02, 0.006), k.black, s * 0.34, 0.71, z + 0.212);
    }
    put(box(1.36, 0.03, 0.36), cane([26, 7]), 0, 0.2, z);
    return [1.56, 0.86, 0.56, 0, z];
  },
  tv_carved: (g, k) => {
    shadowed(g, 1.95, 0.72);
    const { put } = k;
    k.legs(k.wood, 0.8, 0.17, 0.12, 0.03, 0, 0.02);
    put(rb(1.86, 0.035, 0.52, 0.01), k.wood, 0, 0.525, 0);
    put(box(1.78, 0.06, 0.46), k.wood, 0, 0.13, 0);
    put(box(1.78, 0.38, 0.02), k.wood, 0, 0.32, -0.22);
    for (const x of [-0.88, -0.32, 0.32, 0.88]) put(box(0.024, 0.38, 0.46), k.wood, x, 0.32, 0);
    put(box(0.62, 0.018, 0.44), k.wood, 0, 0.345, 0);
    for (const s of [-1, 1]) {
      front(k, s * 0.6, 0.335, 0.232, 0.53, 0.35, 'carve');
      knob(k, s * 0.37, 0.34, 0.25);
    }
    front(k, 0, 0.25, 0.232, 0.6, 0.17, 'meander', 0.02);
    knob(k, 0, 0.25, 0.25);
    put(rb(0.4, 0.05, 0.24, 0.01), k.black, 0, 0.385, 0.03);
    put(rb(0.5, 0.02, 0.2, 0.006), k.black, 0, 0.55, -0.04);
    put(rb(0.08, 0.12, 0.04, 0.01), k.black, 0, 0.61, -0.05);
    put(rb(1.4, 0.8, 0.045, 0.012), k.black, 0, 1.05, -0.04);
    addTvScreen(g, 1.34, 0.74, 1.05, -0.012);
    return [1.9, 1.48, 0.7];
  },
  night_carved: (g, k) => nightstand(g, k, false),
  night_carved2: (g, k) => nightstand(g, k, true),

  // ---- Cupboards ----
  wardrobe_carved: (g, k) => {
    shadowed(g, 1.95, 0.85);
    const { put } = k;
    put(rb(1.7, 1.76, 0.6, 0.012), k.wood, 0, 1.0, 0);
    put(rb(1.84, 0.06, 0.7, 0.015), k.wood, 0, 1.91, 0);
    put(rb(1.76, 0.03, 0.65, 0.01), k.wood, 0, 1.865, 0);
    for (const x of [-0.8, 0.8]) for (const z of [-0.26, 0.26]) put(rb(0.08, 0.14, 0.08, 0.012), k.wood, x, 0.07, z);
    front(k, 0, 0.29, 0.305, 1.6, 0.28);
    for (const x of [-0.45, 0.45]) knob(k, x, 0.29, 0.325, 0.022);
    for (const s of [-1, 1]) {
      put(rb(0.78, 1.36, 0.022, 0.006), k.wood, s * 0.402, 1.13, 0.305);
      for (const y of [1.65, 0.6]) front(k, s * 0.402, y, 0.313, 0.64, 0.24, 'meander', 0.014);
      for (const [y, h] of [[1.33, 0.34], [0.93, 0.34]]) put(box(0.6, h, 0.006), makeWoodMat(k.shade(-0.04), 4, 0.25), s * 0.402, y, 0.3175);
      knob(k, s * 0.05, 1.12, 0.33, 0.02);
    }
    return [1.86, 1.96, 0.74];
  },
  counter_ethno: (g, k, dyn) => {
    cupboard(g, k, 'drawer');
    if (dyn?.servedMeal) addServedMealDisplay(g, dyn.servedMeal, 0.915, 0.14, 0.1, false);
    return [1, 1.0, 0.94];
  },
  sink_ethno: (g, k) => {
    cupboard(g, k, 'carved');
    k.put(rb(0.6, 0.012, 0.46, 0.004), k.chrome, 0, 0.916, 0.04);
    k.put(box(0.5, 0.004, 0.36), makeStandard('#7b858f', 0.35, 0.6), 0, 0.9235, 0.04);
    k.put(cyl(0.022, 0.022, 0.005, 16), k.black, 0, 0.926, 0.04);
    const tap = new THREE.CatmullRomCurve3([[0, 0.91, -0.27], [0, 1.16, -0.27], [0, 1.24, -0.2], [0, 1.2, -0.1], [0, 1.15, -0.09]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    k.put(new THREE.TubeGeometry(tap, 30, 0.013, 8), k.chrome, 0, 0, 0);
    k.rod(k.chrome, [0.02, 0.98, -0.27], [0.09, 1.02, -0.27], 0.008);
    return [1, 1.25, 0.94];
  },
  stove_ethno: (g, k, dyn) => {
    cupboard(g, k, 'none');
    front(k, 0, 0.755, 0.405, 0.9, 0.13);
    k.put(rb(0.78, 0.46, 0.02, 0.01), k.black, 0, 0.42, 0.41);
    k.put(rb(0.6, 0.28, 0.006, 0.01), makeStandard('#1f2733', 0.15, 0.3), 0, 0.39, 0.422);
    k.put(cyl(0.01, 0.01, 0.62, 10), k.chrome, 0, 0.61, 0.44).rotation.z = Math.PI / 2;
    for (let i = 0; i < 4; i++) k.put(cyl(0.022, 0.022, 0.025, 14), k.wood, -0.24 + i * 0.16, 0.755, 0.425).rotation.x = Math.PI / 2;
    k.put(rb(0.74, 0.008, 0.6, 0.003), makeStandard('#11151c', 0.16, 0.2), 0, 0.918, 0.02);
    const cooks = dyn?.activeCookingColor;
    ([[-0.18, -0.13, 0.1], [0.18, -0.13, 0.08], [-0.18, 0.17, 0.08], [0.2, 0.17, 0.11]] as const).forEach(([x, z, r], i) => {
      k.put(new THREE.TorusGeometry(r, 0.004, 6, 34), cooks && i === 3 ? k.glow('#f97316', 1.6) : makeStandard('#6b7480', 0.4), x, 0.923, z, false).rotation.x = Math.PI / 2;
    });
    if (cooks) addSizzle(g, cooks);
    return [1, 1.0, 0.94];
  },
  island_ethno: (g, k, dyn) => {
    shadowed(g, 1.95, 1.15);
    const { put } = k;
    put(box(1.7, 0.08, 0.56), k.dark, 0, 0.04, -0.12);
    put(rb(1.76, 0.78, 0.64, 0.01), k.wood, 0, 0.47, -0.12);
    put(rb(1.86, 0.07, 0.84, 0.012), k.wood, 0, 0.8925, -0.05);
    for (const x of [-0.86, -0.29, 0.29, 0.86]) put(rb(0.05, 0.78, 0.03, 0.006), k.wood, x, 0.47, 0.205);
    for (const x of [-0.575, 0, 0.575]) put(box(0.5, 0.62, 0.012), carved(k, 'carve', [1, 1.2]), x, 0.47, 0.203);
    for (const x of [-0.45, 0.45]) {
      put(rb(0.36, 0.045, 0.28, 0.022), k.wood, x, 0.6275, 0.55);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rod(k.wood, [x + sx * 0.16, 0, 0.55 + sz * 0.13], [x + sx * 0.1, 0.62, 0.55 + sz * 0.08], 0.015);
      for (const sz of [-1, 1]) k.rod(k.wood, [x - 0.14, 0.2, 0.55 + sz * 0.11], [x + 0.14, 0.2, 0.55 + sz * 0.11], 0.01);
    }
    if (dyn?.servedMeal) addServedMealDisplay(g, dyn.servedMeal, 0.93, 0, -0.04);
    return [1.88, 1.05, 1.05];
  },
  cab_doors: (g, k) => {
    const c = cabinet(k, false);
    for (const s of [-1, 1]) {
      front(k, s * 0.244, c.y0 + c.h / 2, c.face + 0.005, 0.475, c.h - 0.02);
      knob(k, s * 0.045, c.y0 + 0.1, c.face + 0.024, 0.014);
    }
    return [0.98, c.h, 0.36, c.y0, c.z];
  },
  cab_open: (g, k) => {
    const c = cabinet(k, true);
    const pot = clay();
    [-0.3, -0.02, 0.26].forEach((x, i) => {
      k.put(lathe([[0.05, 0], [0.075, 0.03], [0.08, 0.08], [0.066, 0.13], [0.07, 0.14]], 20), pot, x, c.mid, c.z);
      if (i !== 1) k.put(cyl(0.072, 0.074, 0.016, 20), pot, x, c.mid + 0.147, c.z);
    });
    for (let i = 0; i < 3; i++) bowl(k, -0.22, c.low + i * 0.022, c.z, 0.13, i === 2 ? clay('#8f4a2e') : pot);
    for (let i = 0; i < 2; i++) bowl(k, 0.2, c.low + i * 0.026, c.z, 0.13, clay('#eadfcb'));
    return [0.98, c.h, 0.36, c.y0, c.z];
  },
  cab_jugs: (g, k) => {
    // Two open boards
    for (const y of [1.44, 1.8]) {
      k.put(rb(0.98, 0.03, 0.26, 0.006), k.wood, 0, y, WALL + 0.13);
      for (const x of [-0.4, 0.4]) k.put(rb(0.03, 0.12, 0.2, 0.006), k.wood, x, y - 0.07, WALL + 0.1);
    }
    const z = WALL + 0.13;
    const pale = clay('#d9b89a');
    jug(k, -0.32, 1.815, z, 1, clay(), false);
    jug(k, 0.02, 1.815, z, 0.75, clay('#c98a62'));
    jug(k, 0.32, 1.815, z, 1.15, clay('#eadfcb'));
    [-0.36, -0.14, 0.09, 0.32].forEach((x, i) => jug(k, x, 1.455, z, i % 2 ? 0.75 : 0.85, i % 2 ? clay('#eadfcb') : pale, i > 0));
    return [0.98, 0.72, 0.3, 1.36, z];
  },
  cab_glass: (g, k) => {
    const c = cabinet(k, true);
    const dish = clay('#f0e8da');
    for (const [x, y] of [[-0.24, c.low], [0.24, c.low], [-0.24, c.mid], [0.24, c.mid]]) {
      for (let i = 0; i < 4; i++) k.put(cyl(0.09, 0.06, 0.012, 22), dish, x - 0.07, y + 0.008 + i * 0.014, c.z);
      bowl(k, x + 0.12, y, c.z, 0.065, dish);
      bowl(k, x + 0.12, y + 0.02, c.z, 0.065, dish);
    }
    const pane = k.glass('#e4f0ee', 0.22);
    for (const s of [-1, 1]) {
      const x = s * 0.244;
      const y = c.y0 + c.h / 2;
      for (const q of [-1, 1]) {
        k.put(box(0.05, c.h - 0.02, 0.02), k.wood, x + q * 0.212, y, c.face + 0.008);
        k.put(box(0.42, 0.05, 0.02), k.wood, x, y + q * (c.h / 2 - 0.035), c.face + 0.008);
      }
      k.put(box(0.38, 0.018, 0.016), k.wood, x, y, c.face + 0.008);
      k.put(box(0.38, c.h - 0.11, 0.004), pane, x, y, c.face + 0.006, false);
      knob(k, s * 0.03, c.y0 + 0.14, c.face + 0.024, 0.013);
    }
    return [0.98, c.h, 0.36, c.y0, c.z];
  },

  // ---- Rugs: nobody does anything on them, everything may stand on them ----
  rug_ethno: (g, k) => {
    k.put(box(2.7, 0.012, 1.8), makeStandard('#6b4a38', 0.95), 0, 0.01, 0, false);
    k.put(new THREE.PlaneGeometry(2.7, 1.8).rotateX(-Math.PI / 2), cloth('rug', k.color), 0, 0.0175, 0, false);
    sideFringe(k, 1.35, 1.8);
    return [2.86, 0.06, 1.82];
  },
  rug_runner: (g, k) => {
    k.put(box(0.86, 0.012, 2.6), makeStandard('#6b4a38', 0.95), 0, 0.01, 0, false);
    k.put(new THREE.PlaneGeometry(0.86, 2.6).rotateX(-Math.PI / 2), cloth('runner', k.color), 0, 0.0175, 0, false);
    for (const s of [-1, 1]) fringe(k, -0.43, 0.43, 0.012, s * 1.35, 0.1, false, 34);
    return [0.9, 0.06, 2.8];
  },

  // ---- Plants ----
  plant_ficus: (g, k) => {
    shadowed(g, 0.7, 0.7);
    clayPot(k, 0.23, 0.34, painted(k.color));
    const bark = makeStandard('#6b4a2c', 0.9);
    const m = [makeStandard('#2c5d35', 0.32, 0.05, DBL), makeStandard('#3a7341', 0.34, 0.05, DBL), makeStandard('#4d8a4c', 0.36, 0.05, DBL)];
    const stems: Array<[V3, V3, number]> = [[[0, 0.3, 0], [0.02, 1.32, 0.01], 16], [[0.02, 0.62, 0], [0.24, 1.16, 0.07], 9], [[0, 0.56, 0], [-0.2, 1.04, -0.1], 9], [[0, 0.7, 0], [-0.04, 1.12, 0.21], 7]];
    stems.forEach(([a, b, n], s) => {
      k.rod(bark, a, b, 0.017, 0.008);
      for (let i = 0; i < n; i++) {
        const t = (s ? 0.35 : 0.42) + (i / (n - 1)) * (s ? 0.65 : 0.58);
        const at: V3 = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
        leaf(k, m[(i + s) % 3], at, i * 2.4 + s, i === n - 1 ? 1.3 : 0.25 + t * 0.5, 0.2 + rnd(i + s * 20) * 0.07, 0.062);
      }
    });
    return [0.72, 1.5, 0.72];
  },
  plant_fern: (g, k) => {
    shadowed(g, 0.7, 0.7);
    clayPot(k, 0.2, 0.28, painted(k.color));
    const m = greens();
    for (let i = 0; i < 24; i++) {
      const a = i * 2.39996;
      const inner = i < 9;
      const len = (inner ? 0.36 : 0.44) + rnd(i) * 0.08;
      const lift = inner ? 1.25 : 0.75 + rnd(i, 3) * 0.3;
      // Every frond is an arc with leaflets on both sides, shorter to the tip
      for (let q = 1; q < 11; q++) {
        const t = q / 10;
        const out = Math.cos(lift) * len * t + t * t * 0.1;
        const y = 0.27 + Math.sin(lift) * len * t - t * t * len * (inner ? 0.15 : 0.45);
        const at: V3 = [Math.cos(a) * out, y, Math.sin(a) * out];
        for (const s of [-1, 1]) leaf(k, m[i % 3], at, -a + Math.PI / 2 + s * 1.15, 0.05 - t * 0.5, 0.1 * (1.1 - t * 0.8), 0.014);
      }
    }
    return [0.75, 0.85, 0.75];
  },
  basket_wicker: (g, k) => {
    shadowed(g, 0.9, 0.7);
    for (const [x, z, s] of [[-0.21, 0.06, 0.82], [0.19, -0.04, 1]]) {
      const m = cane([14, 7], k.color);
      k.put(lathe([[0.001, 0.01], [0.17 * s, 0.01], [0.195 * s, 0.1 * s], [0.21 * s, 0.2 * s], [0.205 * s, 0.3 * s], [0.195 * s, 0.34 * s]], 30), m, x, 0, z);
      const rim = makeStandard(k.shade(-0.08), 0.85);
      k.put(new THREE.TorusGeometry(0.197 * s, 0.014, 8, 32), rim, x, 0.34 * s, z).rotation.x = Math.PI / 2;
      for (const q of [-1, 1]) k.put(new THREE.TorusGeometry(0.05, 0.011, 7, 16, Math.PI), rim, x + q * 0.197 * s, 0.34 * s, z).rotation.y = Math.PI / 2;
    }
    return [0.86, 0.45, 0.6];
  },
  cushions_ethno: (g, k) => {
    shadowed(g, 0.95, 0.7);
    const a = cushion(k, 'hangBig', -0.22, 0.21, -0.1, 0.42, 0.25, k.color);
    a.rotation.x = -0.35;
    cushion(k, 'cushionD', 0.23, 0.21, -0.12, 0.43, -0.22, k.color).rotation.x = -0.35;
    cushion(k, 'cushionA', 0.02, 0.185, 0.1, 0.37, 0.05, k.color).rotation.x = -0.42;
    return [0.9, 0.48, 0.65];
  },
  cushions_ethno_soft: (_g, k) => {
    softPair(k, 'hangBig', 'cushionD');
    return [0.56, 0.4, 0.3];
  },
  plant_hang_ivy: (g, k) => hangPlant(g, k, 0.62, false),
  plant_hang_white: (g, k) => hangPlant(g, k, 0.5, true),

  // ---- Lamps ----
  ceiling_rattan: (g, k) => {
    const cord = makeStandard('#3a332c', 0.6);
    k.put(cyl(0.06, 0.06, 0.03, 18), cord, 0, CEIL - 0.015, 0);
    k.put(cyl(0.005, 0.005, 0.34, 6), cord, 0, CEIL - 0.19, 0);
    const rib = makeStandard(k.color, 0.75);
    const y = 1.86;
    const r = 0.27;
    for (let i = 0; i < 26; i++) {
      const arc = new THREE.TorusGeometry(r, 0.0045, 5, 24, Math.PI * 0.74);
      const m = k.put(arc, rib, 0, y, 0);
      m.rotation.set(0, (i / 26) * TAU, Math.PI * 0.5 - Math.PI * 0.74 - 0.12, 'YXZ');
    }
    for (const t of [0.2, 0.55, 0.62, 0.95, 1.3, 1.37, 1.7, 2.05, 2.35]) k.put(new THREE.TorusGeometry(Math.sin(t) * r, t === 2.35 ? 0.011 : 0.006, 6, 40), rib, 0, y + Math.cos(t) * r, 0).rotation.x = Math.PI / 2;
    const bulb = shade('#ffe6b8', 0.5);
    k.put(ball(0.075, 16), bulb, 0, y + 0.02, 0, false);
    glowing(g, bulb, 1.7);
    return hanging(g, 0.58, 0.85);
  },
  ceiling_clay_pink: (g, k) => {
    const rod = makeStandard('#4a3f38', 0.5);
    k.put(cyl(0.05, 0.05, 0.025, 18), rod, 0, CEIL - 0.012, 0);
    k.put(cyl(0.006, 0.006, 0.4, 6), rod, 0, CEIL - 0.21, 0);
    k.put(lathe([[0.018, 0.27], [0.022, 0.22], [0.05, 0.17], [0.13, 0.13], [0.19, 0.085], [0.2, 0.05], [0.17, 0.01], [0.13, 0]], 36), makeStandard(k.color, 0.7, 0, DBL), 0, 1.76, 0);
    const bulb = shade('#fff0cf', 0.5);
    k.put(cyl(0.125, 0.11, 0.025, 28), bulb, 0, 1.757, 0, false);
    glowing(g, bulb, 1.7);
    return hanging(g, 0.48, 0.75);
  },
  ceiling_clay_bell: (g, k) => {
    const m = makeStandard(k.color, 0.75, 0, DBL);
    k.put(cyl(0.055, 0.055, 0.03, 18), m, 0, CEIL - 0.015, 0);
    k.put(cyl(0.005, 0.005, 0.4, 6), makeStandard('#7d4027', 0.7), 0, CEIL - 0.21, 0);
    k.put(lathe([[0.02, 0.32], [0.03, 0.24], [0.045, 0.2], [0.11, 0.15], [0.135, 0.09], [0.13, 0.03], [0.115, 0]], 34), m, 0, 1.73, 0);
    const bulb = shade('#ffe9bf', 0.5);
    k.put(ball(0.06, 14), bulb, 0, 1.755, 0, false);
    glowing(g, bulb, 1.7);
    return hanging(g, 0.4, 0.75);
  },
  ceiling_brass_globes: (g, k) => {
    k.put(cyl(0.07, 0.07, 0.03, 20), k.metal, 0, CEIL - 0.015, 0);
    k.put(cyl(0.011, 0.011, 0.48, 10), k.metal, 0, CEIL - 0.25, 0);
    k.put(cyl(0.03, 0.022, 0.09, 14), k.metal, 0, 1.87, 0);
    const bulb = shade('#fff3da', 0.4);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * TAU;
      const r = i % 2 ? 0.4 : 0.26;
      const [x, z] = [Math.cos(a) * r, Math.sin(a) * r];
      k.rod(k.metal, [0, 1.87, 0], [x, 1.87, z], 0.008);
      k.rod(k.metal, [x, 1.865, z], [x, i % 2 ? 1.92 : 1.97, z], 0.009);
      k.put(ball(0.068, 18), bulb, x, i % 2 ? 1.98 : 2.03, z, false);
    }
    glowing(g, bulb, 1.35);
    return hanging(g, 0.94, 0.6);
  },
  ceiling_line: (g, k) => {
    k.put(rb(0.34, 0.04, 0.07, 0.006), k.metal, 0, CEIL - 0.02, 0);
    for (const x of [-0.13, 0.13]) k.put(cyl(0.004, 0.004, 0.5, 6), k.metal, x, CEIL - 0.29, 0);
    k.put(rb(0.94, 0.05, 0.055, 0.006), k.metal, 0, 1.85, 0);
    const led = shade('#fff4dc', 0.4);
    k.put(rb(0.9, 0.016, 0.04, 0.004), led, 0, 1.82, 0, false);
    glowing(g, led, 2);
    return hanging(g, 0.95, 0.65);
  },
  ceiling_spots: (g, k) => {
    k.put(cyl(0.07, 0.07, 0.03, 20), k.metal, 0, CEIL - 0.015, 0);
    k.put(cyl(0.012, 0.012, 0.08, 8), k.metal, 0, CEIL - 0.06, 0);
    k.put(cyl(0.012, 0.012, 0.86, 10), k.metal, 0, CEIL - 0.1, 0).rotation.z = Math.PI / 2;
    const led = shade('#fff0cf', 0.4);
    [-0.34, 0, 0.34].forEach((x, i) => {
      const tilt = (i - 1) * 0.45;
      k.put(cyl(0.008, 0.008, 0.06, 8), k.metal, x, CEIL - 0.13, 0);
      const can = k.put(cyl(0.04, 0.045, 0.15, 20), k.metal, x + Math.sin(tilt) * 0.05, CEIL - 0.22, 0);
      can.rotation.z = tilt;
      const end = k.put(cyl(0.038, 0.038, 0.01, 18), led, x + Math.sin(tilt) * 0.126, CEIL - 0.22 - Math.cos(tilt) * 0.077, 0, false);
      end.rotation.z = tilt;
    });
    glowing(g, led, 2);
    return hanging(g, 0.9, 0.4);
  },
  floor_lamp_linen: (g, k) => {
    shadowed(g, 0.6, 0.6);
    const oak = makeWoodMat(OAK, 4, 0.3);
    k.put(cyl(0.18, 0.19, 0.035, 32), oak, 0, 0.018, 0);
    k.put(cyl(0.018, 0.02, 1.4, 14), oak, 0, 0.72, 0);
    const linen = shade(k.color, 0.9);
    k.put(new THREE.CylinderGeometry(0.21, 0.235, 0.34, 36, 1, true), linen, 0, 1.56, 0);
    for (const [y, r] of [[1.73, 0.211], [1.39, 0.236]]) k.put(new THREE.TorusGeometry(r, 0.004, 6, 36), k.gold, 0, y, 0).rotation.x = Math.PI / 2;
    k.put(ball(0.04, 12), k.gold, 0, 1.74, 0).scale.y = 0.4;
    k.put(cyl(0.002, 0.002, 0.2, 5), k.gold, 0.12, 1.3, 0.05);
    k.put(ball(0.009, 8), k.gold, 0.12, 1.2, 0.05);
    glowing(g, linen, 1.3);
    return [0.55, 1.78, 0.55];
  },
  lamp_linen: (g, k) => {
    shadowed(g, 0.36, 0.36);
    k.put(lathe([[0.055, 0], [0.06, 0.02], [0.05, 0.03], [0.085, 0.09], [0.09, 0.13], [0.07, 0.185], [0.028, 0.215], [0.022, 0.26]], 28), makeStandard(k.color, 0.55), 0, 0, 0);
    const linen = shade('#efe4cf', 0.9);
    k.put(new THREE.CylinderGeometry(0.115, 0.15, 0.2, 32, 1, true), linen, 0, 0.36, 0);
    glowing(g, linen, 1.4);
    return [0.34, 0.5, 0.34];
  },
  lamp_pleated: (g, k) => {
    shadowed(g, 0.36, 0.36);
    k.put(lathe([[0.05, 0], [0.06, 0.012], [0.095, 0.07], [0.1, 0.115], [0.08, 0.17], [0.035, 0.205], [0.025, 0.24]], 28), makeStandard(k.color, 0.75), 0, 0, 0);
    const linen = shade('#efe1c8', 0.9);
    pleats(k, linen, 0.08, 0.16, 0.19, 0.335);
    k.put(new THREE.CylinderGeometry(0.076, 0.155, 0.19, 26, 1, true), linen, 0, 0.335, 0);
    glowing(g, linen, 1.4);
    return [0.36, 0.48, 0.36];
  },
  sconce_brass: (g, k) => {
    const y = 1.72;
    k.put(cyl(0.055, 0.055, 0.02, 24), k.metal, 0, y, WALL + 0.01).rotation.x = Math.PI / 2;
    k.rod(k.metal, [0, y, WALL + 0.02], [0, y + 0.02, WALL + 0.13], 0.008);
    k.put(cyl(0.018, 0.022, 0.05, 14), k.metal, 0, y, WALL + 0.14);
    const glass = shade('#fff1d3', 0.35);
    k.put(new THREE.CylinderGeometry(0.035, 0.085, 0.15, 26, 1, true), glass, 0, y - 0.1, WALL + 0.14, false);
    k.put(ball(0.03, 12), glass, 0, y - 0.1, WALL + 0.14, false);
    glowing(g, glass, 1.5);
    return [0.3, 0.36, 0.26, y - 0.24, WALL + 0.12];
  },
  sconce_hourglass: (g, k) => {
    const y = 1.72;
    k.put(cyl(0.05, 0.05, 0.02, 24), k.metal, 0, y, WALL + 0.01).rotation.x = Math.PI / 2;
    k.rod(k.metal, [0, y, WALL + 0.02], [0, y, WALL + 0.08], 0.01);
    const led = shade('#fff1d3', 0.35);
    for (const s of [-1, 1]) {
      k.put(new THREE.CylinderGeometry(s > 0 ? 0.055 : 0.022, s > 0 ? 0.022 : 0.055, 0.16, 24, 1, true), makeStandard(k.color, 0.5, 0.3, DBL), 0, y + s * 0.08, WALL + 0.09);
      k.put(cyl(0.05, 0.05, 0.006, 20), led, 0, y + s * 0.152, WALL + 0.09, false);
    }
    glowing(g, led, 2);
    return [0.3, 0.42, 0.22, y - 0.21, WALL + 0.1];
  },
  sconce_fluted: (g, k) => {
    const y = 1.72;
    const m = shade(k.color, 0.6);
    for (let i = 0; i < 9; i++) {
      const a = (i / 8) * Math.PI;
      const h = 0.27 + Math.sin(i * 2.1) * 0.02;
      k.put(cyl(0.022, 0.022, h, 12), m, Math.cos(a) * 0.09, y, WALL + 0.02 + Math.sin(a) * 0.09);
    }
    glowing(g, m, 0.9);
    return [0.3, 0.4, 0.22, y - 0.2, WALL + 0.08];
  },

  // ---- On the wall ----
  tv_wall: (g, k) => {
    const y = 1.45;
    k.put(rb(0.5, 0.34, 0.03, 0.006), k.black, 0, y, WALL + 0.015);
    k.put(rb(1.5, 0.87, 0.035, 0.008), k.black, 0, y, WALL + 0.047);
    const rim = k.color === OAK || k.color === '#5c3a21' ? k.wood : k.metal;
    for (const s of [-1, 1]) {
      k.put(rb(1.54, 0.022, 0.05, 0.005), rim, 0, y + s * 0.434, WALL + 0.048);
      k.put(rb(0.022, 0.87, 0.05, 0.005), rim, s * 0.759, y, WALL + 0.048);
    }
    addTvScreen(g, 1.46, 0.82, y, WALL + 0.058);
    return [1.56, 0.92, 0.12, y - 0.46, WALL + 0.06];
  },
  wall_kilim: (_g, k) => tapestry(k, 'hangBig', 0.72, 1.0, 1.92, 0.12),
  wall_kilim_small: (_g, k) => tapestry(k, 'hangSmall', 0.52, 0.56, 1.82, 0.1),
  wall_kilim_tri: (_g, k) => tapestry(k, 'hangTri', 0.46, 0.84, 1.88, 0.1),
  wall_mirror_sun: (_g, k) => {
    const y = 1.6;
    const straw = [makeStandard(k.color, 0.85, 0, DBL), makeStandard(k.shade(-0.07), 0.85, 0, DBL)];
    for (let ring = 0; ring < 2; ring++)
      for (let i = 0; i < 40; i++) {
        const a = ((i + ring * 0.5) / 40) * TAU;
        const m = k.put(leafShape(0.17 + (ring ? 0 : 0.03) + rnd(i) * 0.02, 0.017, 0), straw[(i + ring) % 2], Math.cos(a) * 0.19, y + Math.sin(a) * 0.19, WALL + 0.016 + ring * 0.012);
        m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(new THREE.Vector3(-Math.sin(a), Math.cos(a), 0), new THREE.Vector3(0, 0, 1), new THREE.Vector3(Math.cos(a), Math.sin(a), 0).multiplyScalar(1)));
      }
    k.put(new THREE.TorusGeometry(0.2, 0.016, 8, 44), straw[1], 0, y, WALL + 0.04);
    k.put(cyl(0.195, 0.195, 0.02, 44), k.mirror, 0, y, WALL + 0.035).rotation.x = Math.PI / 2;
    return [0.82, 0.82, 0.12, y - 0.41, WALL + 0.06];
  },
  wall_mirror_arch: (_g, k) => {
    const [w, y0, y1] = [0.24, 1.08, 1.66];
    const pts: THREE.Vector3[] = [new THREE.Vector3(-w, y0, 0), new THREE.Vector3(-w, (y0 + y1) / 2, 0)];
    for (let i = 0; i <= 16; i++) pts.push(new THREE.Vector3(-Math.cos((i / 16) * Math.PI) * w, y1 + Math.sin((i / 16) * Math.PI) * w, 0));
    pts.push(new THREE.Vector3(w, (y0 + y1) / 2, 0), new THREE.Vector3(w, y0, 0));
    k.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 90, 0.032, 8), k.wood, 0, 0, WALL + 0.032);
    const bead = makeStandard(k.shade(0.08), 0.5);
    for (let i = 0; i < 46; i++) k.put(ball(0.011, 8), bead, ...(new THREE.CatmullRomCurve3(pts).getPointAt(i / 45).add(new THREE.Vector3(0, 0, WALL + 0.063)).toArray() as V3));
    k.put(rb(w * 2 + 0.09, 0.05, 0.06, 0.01), k.wood, 0, y0, WALL + 0.034);
    k.put(box(w * 2, y1 - y0, 0.012), k.mirror, 0, (y0 + y1) / 2, WALL + 0.02);
    k.put(new THREE.CircleGeometry(w, 32, 0, Math.PI), k.mirror, 0, y1, WALL + 0.026);
    return [0.6, 0.94, 0.12, 1.04, WALL + 0.06];
  },
  wall_clock_clay: (_g, k) => {
    const y = 1.72;
    k.put(cyl(0.235, 0.235, 0.035, 48), k.wood, 0, y, WALL + 0.018).rotation.x = Math.PI / 2;
    k.put(new THREE.TorusGeometry(0.225, 0.017, 8, 48), k.wood, 0, y, WALL + 0.036);
    k.put(new THREE.CircleGeometry(0.212, 48), flat('#ffffff', ornament('clock', '#c98d68'), 0.8), 0, y, WALL + 0.037, false);
    for (const [len, a, r] of [[0.11, -0.95, 0.006], [0.16, 0.85, 0.0045]]) k.rod(k.black, [0, y, WALL + 0.045], [Math.sin(a) * len, y + Math.cos(a) * len, WALL + 0.045], r);
    k.put(ball(0.014, 10), k.gold, 0, y, WALL + 0.046);
    return [0.5, 0.5, 0.1, y - 0.25, WALL + 0.05];
  },
  wall_plates: (_g, k) => {
    for (const [i, x, y, r] of [[0, -0.27, 1.6, 0.135], [1, 0.02, 1.82, 0.135], [2, 0.29, 1.64, 0.12], [3, 0.03, 1.46, 0.12]]) {
      k.put(lathe([[0.001, 0], [r * 0.6, 0], [r * 0.72, 0.012], [r, 0.022]], 34), makeStandard('#efe6d8', 0.4, 0, DBL), x, y, WALL + 0.008).rotation.x = Math.PI / 2;
      k.put(new THREE.CircleGeometry(r * 0.99, 34), flat('#ffffff', ornament(`plate${i}`), 0.4), x, y, WALL + 0.031, false);
    }
    return [0.88, 0.72, 0.1, 1.3, WALL + 0.05];
  },
  wall_wreath: (_g, k) => wreath(k, 0.21, 90, true),
  wall_wreath_small: (_g, k) => wreath(k, 0.16, 60, false),
  wall_wheat: (g, k) => {
    // Tied with its ears down
    const t = new THREE.Group();
    const inner = { ...k, put: (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, s = true) => { const m = k.put(geo, mat, x, y, z, s); t.add(m); return m; } } as Kit;
    inner.rod = (mat, a, b, r, r2 = r) => {
      const m = k.rod(mat, a, b, r, r2);
      t.add(m);
      return m;
    };
    wheat(inner, 0, 0, 0, 0.42, 34, 0.13);
    inner.put(cyl(0.022, 0.022, 0.05, 14), makeStandard(k.color, 0.9), 0, 0.07, 0);
    t.scale.z = 0.4;
    t.rotation.z = Math.PI;
    t.position.set(0, 1.9, WALL + 0.06);
    g.add(t);
    k.put(ball(0.012, 8), k.gold, 0, 1.94, WALL + 0.012);
    k.rod(k.gold, [0, 1.94, WALL + 0.02], [0, 1.85, WALL + 0.06], 0.003);
    return [0.4, 0.6, 0.14, 1.36, WALL + 0.07];
  },
  shelf_wall_vases: (_g, k) => {
    const { y, z } = wallShelf(k);
    k.put(lathe([[0.04, 0], [0.065, 0.04], [0.07, 0.09], [0.05, 0.13], [0.032, 0.15], [0.04, 0.175]], 24), clay('#a8674a'), -0.33, y, z);
    k.put(new THREE.TorusGeometry(0.052, 0.022, 10, 24), clay('#e6d9c4'), -0.13, y + 0.075, z);
    k.put(cyl(0.02, 0.024, 0.03, 12), clay('#e6d9c4'), -0.13, y + 0.14, z);
    k.put(new THREE.TorusGeometry(0.04, 0.02, 10, 20, Math.PI), clay('#5d4236'), 0.1, y + 0.08, z);
    for (const s of [-1, 1]) k.put(cyl(0.02, 0.02, 0.08, 12), clay('#5d4236'), 0.1 + s * 0.04, y + 0.04, z);
    k.put(cyl(0.015, 0.018, 0.06, 12), clay('#5d4236'), 0.1, y + 0.15, z);
    k.put(lathe([[0.035, 0], [0.066, 0.035], [0.07, 0.075], [0.045, 0.11], [0.022, 0.125], [0.026, 0.14]], 24), clay('#efe7db'), 0.32, y, z);
    const twig = makeStandard('#7b5a3a', 0.9);
    const m = makeStandard('#c39a72', 0.85, 0, DBL);
    for (let i = 0; i < 4; i++) {
      const a = -0.5 + i * 0.33;
      k.rod(twig, [0.32, y + 0.12, z], [0.32 + Math.sin(a) * 0.24, y + 0.12 + Math.cos(a) * 0.24, z], 0.003);
      for (let q = 1; q < 5; q++) leaf(k, m, [0.32 + Math.sin(a) * 0.055 * q, y + 0.13 + Math.cos(a) * 0.055 * q, z], q % 2 ? 1.3 : -1.3, 0.5, 0.045, 0.014);
    }
    return [0.94, 0.5, 0.26, 1.46, z];
  },
  shelf_wall_candles: (_g, k) => {
    const { y, z } = wallShelf(k);
    const wax = makeStandard('#f4ead6', 0.6);
    for (const [x, h] of [[-0.34, 0.13], [-0.2, 0.09]]) {
      k.put(lathe([[0.034, 0], [0.036, 0.01], [0.012, 0.025], [0.018, h * 0.5], [0.011, h * 0.75], [0.022, h], [0.001, h]], 18), k.wood, x, y, z);
      k.put(cyl(0.009, 0.011, 0.17, 10), wax, x, y + h + 0.085, z);
    }
    const cup = clay('#e8dcc8');
    k.put(cyl(0.075, 0.055, 0.012, 24), cup, 0.05, y + 0.006, z);
    mug(k, 0.05, y + 0.012, z, cup, 0.4);
    const fig = clay('#a56443');
    k.put(ball(0.052, 16), fig, 0.31, y + 0.045, z).scale.set(1, 0.95, 0.85);
    k.put(ball(0.042, 16), fig, 0.31, y + 0.12, z);
    k.put(ball(0.03, 14), fig, 0.31, y + 0.185, z);
    return [0.94, 0.42, 0.26, 1.46, z];
  },
  shelf_wall_books: (_g, k) => {
    const { y, z } = wallShelf(k);
    k.put(lathe([[0.04, 0], [0.062, 0.05], [0.062, 0.12], [0.045, 0.17], [0.034, 0.185], [0.04, 0.2]], 22), clay('#d9d0c0'), -0.36, y, z);
    k.put(rb(0.07, 0.11, 0.05, 0.012), clay('#efe6d8'), -0.22, y + 0.055, z);
    k.put(cyl(0.016, 0.018, 0.04, 12), clay('#efe6d8'), -0.22, y + 0.13, z);
    [['#7d9198', 0], ['#5f747b', 0.12], ['#c9b28d', -0.08]].forEach(([c, ry], i) => (k.put(rb(0.2, 0.024, 0.15, 0.004), makeStandard(c as string, 0.7), -0.02, y + 0.013 + i * 0.026, z).rotation.y = ry as number));
    k.put(ball(0.04, 16), clay('#b98a62'), -0.02, y + 0.115, z);
    books(k, 0.13, y, z, [['#8f4c38', 0.032, 0.2], ['#c98963', 0.028, 0.18], ['#4f6b6f', 0.036, 0.22], ['#d9c49a', 0.026, 0.19], ['#6b4a3a', 0.034, 0.21], ['#7f9a92', 0.03, 0.185]], -0.12);
    return [0.94, 0.42, 0.26, 1.46, z];
  },
  curtain_linen: (_g, k) => {
    const z = WALL + 0.09;
    const y = 2.24;
    k.put(cyl(0.013, 0.013, 1.02, 12), k.gold, 0, y, z).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      k.put(ball(0.026, 12), k.gold, s * 0.52, y, z);
      k.rod(k.gold, [s * 0.46, y, z], [s * 0.46, y, WALL], 0.007);
      for (let i = 0; i < 7; i++) {
        const x = s * (0.475 - i * 0.043);
        k.put(cyl(0.024, 0.03, 2.1, 9), k.cloth, x, 1.13, z + (i % 2 ? 0.014 : -0.014));
        if (i % 2 === 0) k.put(new THREE.TorusGeometry(0.018, 0.0045, 6, 14), k.gold, x, y, z).rotation.y = Math.PI / 2;
      }
    }
    return [1.04, 2.25, 0.2, 0.05, z];
  },

  // ---- Small things (engine/surfaces.ts) ----
  decor_jug_tall: (g, k) => small(g, () => (jug(k, 0, 0, 0, 1.45, painted(k.color)), [0.28, 0.33, 0.26])),
  decor_jug_small: (g, k) => small(g, () => (jug(k, 0, 0, 0, 1.05, clay(k.color)), [0.22, 0.25, 0.2])),
  decor_pot_wide: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.06, 0], [0.09, 0.02], [0.118, 0.06], [0.122, 0.1], [0.108, 0.14], [0.085, 0.165], [0.078, 0.185], [0.095, 0.215], [0.085, 0.215]]), painted(k.color), 0, 0, 0);
      k.put(new THREE.TorusGeometry(0.045, 0.01, 7, 16, Math.PI * 1.05), clay(k.color), 0.1, 0.155, 0).rotation.z = -Math.PI / 2 - 0.2;
      return [0.3, 0.24, 0.26];
    }),
  decor_bowl_clay: (g, k) => small(g, () => (bowl(k, 0, 0, 0, 0.15, painted(k.color)), [0.32, 0.13, 0.32])),
  decor_bowls: (g, k) =>
    small(g, () => {
      for (let i = 0; i < 3; i++) bowl(k, 0, i * 0.03, 0, 0.1, painted(k.color, i % 2 ? 'pot' : 'potWhite'));
      return [0.24, 0.16, 0.24];
    }),
  decor_blender: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.085, 0], [0.085, 0.02], [0.075, 0.1], [0.055, 0.125], [0.001, 0.125]], 24), k.metal, 0, 0, 0);
      k.put(cyl(0.024, 0.024, 0.012, 18), k.black, 0, 0.06, 0.077).rotation.x = Math.PI / 2;
      k.put(new THREE.CylinderGeometry(0.066, 0.05, 0.19, 24), k.glass('#d8ecef', 0.4), 0, 0.225, 0, false);
      k.put(cyl(0.05, 0.047, 0.07, 20), makeStandard('#d98aa0', 0.6), 0, 0.17, 0, false);
      k.put(cyl(0.068, 0.068, 0.025, 24), k.black, 0, 0.332, 0);
      k.put(cyl(0.025, 0.03, 0.02, 14), k.black, 0, 0.352, 0);
      k.put(new THREE.TorusGeometry(0.05, 0.008, 6, 14, Math.PI), k.black, 0.06, 0.23, 0).rotation.z = -Math.PI / 2;
      return [0.24, 0.38, 0.2];
    }),
  decor_kettle: (g, k) =>
    small(g, () => {
      const oak = makeWoodMat(OAK, 4, 0.3);
      k.put(cyl(0.085, 0.09, 0.025, 26), oak, 0, 0.013, 0);
      k.put(lathe([[0.085, 0.025], [0.084, 0.09], [0.074, 0.16], [0.062, 0.2], [0.058, 0.206], [0.03, 0.216], [0.001, 0.218]], 28), k.enamel, 0, 0, 0);
      k.put(ball(0.014, 10), oak, 0, 0.226, 0);
      k.put(cyl(0.012, 0.028, 0.06, 12), k.enamel, -0.075, 0.18, 0).rotation.z = 0.85;
      const h = new THREE.CatmullRomCurve3([[0.055, 0.195, 0], [0.12, 0.19, 0], [0.13, 0.13, 0], [0.11, 0.06, 0], [0.08, 0.05, 0]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      k.put(new THREE.TubeGeometry(h, 22, 0.011, 8), oak, 0, 0, 0);
      k.put(rb(0.012, 0.08, 0.006, 0.002), makeStandard('#9fb6bf', 0.2), 0, 0.11, 0.083);
      return [0.28, 0.25, 0.2];
    }),
  decor_boards: (g, k) =>
    small(g, () => {
      for (const [x, z, w, h, l] of [[-0.03, -0.03, 0.17, 0.25, 0], [0.05, 0.015, 0.14, 0.19, -0.04]]) {
        const m = makeWoodMat(k.shade(l), 4, 0.25);
        const t = -0.13;
        k.put(rb(w, h, 0.018, 0.008), m, x, h / 2, z).rotation.x = t;
        k.put(rb(0.04, 0.09, 0.018, 0.008), m, x, h + 0.03, z - (h / 2 + 0.03) * 0.13).rotation.x = t;
        k.put(new THREE.TorusGeometry(0.014, 0.006, 6, 14), m, x, h + 0.078, z - (h / 2 + 0.078) * 0.13).rotation.x = t;
      }
      k.put(rb(0.2, 0.02, 0.09, 0.006), k.wood, 0, 0.01, 0);
      return [0.26, 0.36, 0.18];
    }),
  decor_spoons: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.055, 0], [0.08, 0.025], [0.092, 0.06], [0.09, 0.095], [0.07, 0.13], [0.052, 0.15], [0.05, 0.17], [0.06, 0.185], [0.05, 0.185]]), painted(k.color), 0, 0, 0);
      const wood = makeWoodMat('#b98549', 4, 0.2);
      for (const [x, z, h] of [[-0.055, 0.01, 0.32], [0.06, 0.015, 0.3], [0.03, -0.045, 0.34], [-0.025, -0.04, 0.29]]) {
        k.rod(wood, [x * 0.3, 0.05, z * 0.3], [x, h - 0.03, z], 0.006);
        k.put(ball(0.024, 12), wood, x * 1.1, h, z * 1.1).scale.set(0.85, 1.4, 0.4);
      }
      wheat(k, 0, 0.12, 0, 0.27, 7, 0.035);
      return [0.24, 0.4, 0.22];
    }),
  decor_wheat: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.05, 0], [0.075, 0.03], [0.09, 0.08], [0.085, 0.13], [0.055, 0.17], [0.036, 0.19], [0.045, 0.21]]), clay(k.color), 0, 0, 0);
      wheat(k, 0, 0.17, 0, 0.32, 30, 0.13, true);
      return [0.3, 0.55, 0.3];
    }),
  decor_espresso: (g, k) =>
    small(g, () => {
      k.put(rb(0.22, 0.03, 0.26, 0.008), k.metal, 0, 0.015, 0);
      k.put(rb(0.22, 0.27, 0.11, 0.012), k.metal, 0, 0.16, -0.07);
      k.put(rb(0.22, 0.1, 0.24, 0.012), k.metal, 0, 0.255, -0.01);
      k.put(rb(0.18, 0.006, 0.12, 0.002), k.black, 0, 0.034, 0.055);
      k.put(cyl(0.032, 0.032, 0.03, 20), k.chrome, 0, 0.192, 0.055);
      k.rod(k.black, [0, 0.185, 0.07], [0.015, 0.175, 0.17], 0.009);
      k.put(cyl(0.024, 0.024, 0.008, 20), k.white, 0, 0.26, 0.112).rotation.x = Math.PI / 2;
      for (const x of [-0.075, -0.045, 0.045, 0.075]) k.put(cyl(0.008, 0.008, 0.01, 12), k.chrome, x, 0.26, 0.112).rotation.x = Math.PI / 2;
      k.rod(k.chrome, [0.095, 0.21, 0.06], [0.095, 0.08, 0.09], 0.004);
      k.put(cyl(0.045, 0.04, 0.05, 20), k.chrome, 0, 0.33, -0.02);
      k.put(cyl(0.026, 0.02, 0.04, 16), k.white, 0, 0.057, 0.055);
      return [0.26, 0.38, 0.3];
    }),
  decor_toaster: (g, k) =>
    small(g, () => {
      k.put(rb(0.27, 0.16, 0.16, 0.045), k.enamel, 0, 0.095, 0);
      for (const z of [-0.03, 0.03]) k.put(rb(0.19, 0.006, 0.026, 0.003), k.black, 0, 0.174, z);
      for (const z of [-0.03, 0.03]) k.put(rb(0.12, 0.05, 0.016, 0.01), makeStandard('#c98f4e', 0.9), 0, 0.18, z);
      k.put(rb(0.006, 0.07, 0.012, 0.002), k.black, 0, 0.1, 0.081);
      k.put(rb(0.035, 0.012, 0.02, 0.004), k.chrome, 0, 0.12, 0.085);
      k.put(cyl(0.013, 0.013, 0.012, 14), k.chrome, 0.07, 0.07, 0.083).rotation.x = Math.PI / 2;
      k.put(rb(0.24, 0.016, 0.13, 0.004), k.black, 0, 0.008, 0);
      return [0.3, 0.22, 0.2];
    }),
  decor_microwave: (g, k) =>
    small(g, () => {
      k.put(rb(0.42, 0.24, 0.3, 0.015), k.enamel, 0, 0.13, 0);
      k.put(rb(0.28, 0.18, 0.008, 0.006), makeStandard('#1b2129', 0.18, 0.2), -0.05, 0.13, 0.152);
      k.put(rb(0.3, 0.2, 0.006, 0.006), k.chrome, -0.05, 0.13, 0.1495);
      k.put(rb(0.01, 0.17, 0.016, 0.004), k.chrome, 0.115, 0.13, 0.162);
      k.put(rb(0.06, 0.03, 0.004, 0.002), k.glow('#7de0c8', 0.7), 0.165, 0.205, 0.152, false);
      for (let i = 0; i < 9; i++) k.put(rb(0.014, 0.01, 0.004, 0.002), makeStandard('#8f959b', 0.5), 0.147 + (i % 3) * 0.018, 0.17 - Math.floor(i / 3) * 0.018, 0.152);
      k.put(rb(0.05, 0.02, 0.004, 0.002), makeStandard('#b8bec4', 0.4), 0.165, 0.06, 0.152);
      return [0.44, 0.27, 0.34];
    }),
  decor_laptop: (g, k) =>
    small(g, () => {
      k.put(rb(0.32, 0.014, 0.21, 0.006), k.metal, 0, 0.007, 0.02);
      for (let r = 0; r < 4; r++) for (let i = 0; i < 11; i++) k.put(box(0.02, 0.002, 0.018), k.black, -0.125 + i * 0.025, 0.015, -0.055 + r * 0.023, false);
      k.put(rb(0.09, 0.002, 0.055, 0.001), makeStandard('#9aa3ab', 0.4), 0, 0.015, 0.08);
      const lid = k.put(rb(0.32, 0.2, 0.01, 0.005), k.metal, 0, 0.105, -0.115);
      lid.rotation.x = -0.28;
      const scr = k.put(box(0.3, 0.18, 0.002), makeStandard('#16202c', 0.2, 0.1, { emissive: '#23415e', emissiveIntensity: 0.5 }), 0, 0.106, -0.109);
      scr.rotation.x = -0.28;
      return [0.34, 0.22, 0.3];
    }),
  decor_cup: (g, k) =>
    small(g, () => {
      mug(k, 0, 0, 0, painted(k.color, 'potWhite'));
      return [0.16, 0.12, 0.16];
    }),
  decor_mugs: (g) =>
    small(g, () => {
      const k = lastKit!;
      mug(k, -0.055, 0, -0.01, painted('#3f7f97'), 2.6);
      mug(k, 0.03, 0, -0.055, painted('#d3a02f'), 0.5);
      mug(k, 0.05, 0, 0.05, painted('#b3472f'), 0.1);
      return [0.26, 0.12, 0.24];
    }),
  decor_pot_lid: (g, k) => small(g, () => (lidded(k, 0, 0, 0, 1, painted(k.color), clay(k.color)), [0.24, 0.24, 0.24])),
  decor_pot_white: (g, k) => small(g, () => (lidded(k, 0, 0, 0, 0.95, painted(k.color, 'potWhite'), clay('#f3ebdd')), [0.23, 0.23, 0.23])),
  decor_fruit_basket: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.001, 0.008], [0.09, 0.008], [0.12, 0.04], [0.14, 0.085], [0.145, 0.095]], 30), cane([20, 3], k.color), 0, 0, 0);
      k.put(new THREE.TorusGeometry(0.144, 0.01, 8, 32), makeStandard(k.shade(-0.08), 0.85), 0, 0.096, 0).rotation.x = Math.PI / 2;
      const fruit: Array<[number, number, number, number, string]> = [[-0.07, 0.09, 0.03, 0.042, '#e2862d'], [0.01, 0.09, 0.075, 0.042, '#e2862d'], [0.08, 0.09, 0.02, 0.043, '#c8322b'], [0, 0.125, 0, 0.043, '#cf3b2e'], [-0.05, 0.1, -0.06, 0.04, '#d9b43a'], [0.055, 0.1, -0.06, 0.04, '#8fae3c']];
      for (const [x, y, z, r, c] of fruit) k.put(ball(r, 14), makeStandard(c, 0.45), x, y, z);
      const pear = makeStandard('#a8b83e', 0.5);
      k.put(ball(0.037, 14), pear, -0.09, 0.12, -0.02);
      k.put(ball(0.024, 12), pear, -0.105, 0.16, -0.025);
      return [0.32, 0.2, 0.32];
    }),
  decor_vases_clay: (g, k) =>
    small(g, () => {
      k.put(lathe([[0.03, 0], [0.045, 0.03], [0.05, 0.07], [0.035, 0.11], [0.02, 0.135], [0.026, 0.165]], 22), clay(k.color), -0.055, 0, 0);
      for (const s of [-1, 1]) k.put(new THREE.TorusGeometry(0.026, 0.007, 7, 14, Math.PI), clay(k.color), -0.055 + s * 0.028, 0.115, 0).rotation.z = -s * Math.PI / 2;
      k.put(lathe([[0.035, 0], [0.047, 0.018], [0.044, 0.045], [0.014, 0.07], [0.011, 0.12], [0.02, 0.135]], 22), clay('#efe6d8'), 0.055, 0, 0.015);
      return [0.24, 0.2, 0.16];
    }),
  decor_sheaf: (g, k) =>
    small(g, () => {
      wheat(k, 0, 0.09, 0, 0.27, 40, 0.12);
      const stem = makeStandard('#c8a052', 0.9);
      for (let i = 0; i < 22; i++) {
        const a = i * 2.4;
        const r = Math.sqrt((i + 1) / 22);
        k.rod(stem, [Math.cos(a) * r * 0.062, 0, Math.sin(a) * r * 0.062], [Math.cos(a) * r * 0.02, 0.12, Math.sin(a) * r * 0.02], 0.0035);
      }
      k.put(cyl(0.03, 0.032, 0.03, 16), makeStandard(k.color, 0.9), 0, 0.115, 0);
      return [0.28, 0.4, 0.28];
    }),
  decor_candle_clay: (g, k) =>
    small(g, () => {
      const wax = makeStandard('#f4ead6', 0.6);
      const flame = makeStandard('#fde047', 0.3, 0, { emissive: '#f59e0b', emissiveIntensity: 0.15 });
      ([[-0.085, 0.02, k.color, false], [0, -0.015, '#efe6d8', true], [0.085, 0.02, k.shade(-0.1), true]] as const).forEach(([x, z, c, ring], i) => {
        const m = clay(c);
        k.put(cyl(0.032, 0.036, 0.014, 20), m, x, 0.007, z);
        if (ring) k.put(new THREE.TorusGeometry(0.03, 0.013, 10, 22), m, x, 0.054, z);
        else k.put(ball(0.024, 14), m, x, 0.034, z);
        const y = ring ? 0.095 : 0.062;
        k.put(cyl(0.018, 0.013, 0.025, 16), m, x, y, z);
        const h = 0.14 - i * 0.012;
        k.put(cyl(0.008, 0.01, h, 10), wax, x, y + h / 2, z);
        k.put(ball(0.009, 8), flame, x, y + h + 0.014, z, false).scale.y = 1.8;
      });
      glowing(g, flame, 2.4);
      return [0.28, 0.28, 0.16];
    }),
  decor_geranium: (g, k) =>
    small(g, () => {
      clayPot(k, 0.09, 0.13, clay(k.color));
      const m = greens();
      for (let i = 0; i < 34; i++) {
        const a = i * 2.4;
        const r = 0.03 + rnd(i) * 0.08;
        const y = 0.15 + rnd(i, 2) * 0.1;
        k.put(new THREE.CircleGeometry(0.026 + rnd(i, 3) * 0.012, 8), m[i % 3], Math.cos(a) * r, y, Math.sin(a) * r).rotation.set(-1.1 + rnd(i, 4) * 0.7, a, 0, 'YXZ');
      }
      const pink = [makeStandard('#e8526f', 0.7), makeStandard('#f27d93', 0.7)];
      for (let i = 0; i < 6; i++) {
        const a = i * 1.05 + 0.3;
        const [x, y, z] = [Math.cos(a) * (i ? 0.075 : 0), 0.3 + rnd(i, 6) * 0.045, Math.sin(a) * (i ? 0.075 : 0)];
        k.rod(m[1], [x * 0.3, 0.14, z * 0.3], [x, y, z], 0.0028);
        for (let q = 0; q < 9; q++) k.put(ball(0.013, 7), pink[q % 2], x + Math.cos(q * 2.4) * 0.02, y + (q % 3) * 0.009, z + Math.sin(q * 2.4) * 0.02);
      }
      return [0.28, 0.4, 0.28];
    }),
  decor_trailing: (g, k) =>
    small(g, () => {
      clayPot(k, 0.09, 0.14, clay(k.color));
      trail(k, greens(), 0.085, 0.14, 0.13, 13, 0.042);
      return [0.3, 0.26, 0.3];
    }),
  decor_sansevieria: (g, k) =>
    small(g, () => {
      clayPot(k, 0.085, 0.13, painted(k.color));
      const [mid, rim] = [makeStandard('#3d7347', 0.5, 0, DBL), makeStandard('#c9c46a', 0.5, 0, DBL)];
      for (let i = 0; i < 11; i++) {
        const a = i * 2.4;
        const r = 0.012 + (i / 11) * 0.036;
        const h = 0.32 - (i / 11) * 0.14;
        const at: V3 = [Math.cos(a) * r, 0.11, Math.sin(a) * r];
        for (const [m, w, d] of [[rim, 0.0165, 0], [mid, 0.0135, 0.002]] as const) leaf(k, m, [at[0], at[1] + d, at[2]], -a + Math.PI / 2, 1.42 - (i / 11) * 0.22, h, w);
      }
      return [0.22, 0.45, 0.22];
    }),
};

let lastKit: Kit | undefined;
export const small = (g: THREE.Group, build: () => EthnoHit): EthnoHit => {
  addContactShadow(g, 0.28, 0.28);
  return build();
};
function sideFringe(k: Kit, x: number, d: number) {
  const m = makeStandard('#e8dcc4', 0.95);
  const n = 56;
  for (const s of [-1, 1]) for (let i = 0; i < n; i++) k.put(box(0.1, 0.006, 0.01), m, s * (x + 0.05), 0.012, -d / 2 + (d * (i + 0.5)) / n, false);
}
function nightstand(g: THREE.Group, k: Kit, tall: boolean): EthnoHit {
  shadowed(g, 0.55, 0.5);
  for (const x of [-0.2, 0.2]) for (const z of [-0.16, 0.16]) k.rod(k.wood, [x * 1.08, 0, z * 1.08], [x, 0.14, z], 0.016, 0.022);
  k.put(rb(0.46, 0.4, 0.4, 0.008), k.wood, 0, 0.31, 0);
  k.put(rb(0.52, 0.026, 0.45, 0.008), k.wood, 0, 0.522, 0);
  const [a, b] = tall ? [0.13, 0.22] : [0.17, 0.17];
  front(k, 0, 0.5 - a / 2, 0.205, 0.41, a, undefined, 0.025);
  front(k, 0, 0.485 - a - b / 2, 0.205, 0.41, b, tall ? 'carve' : 'meander', 0.02);
  knob(k, 0, 0.5 - a / 2, 0.222, 0.015);
  knob(k, 0, 0.485 - a - b / 2, 0.222, 0.015);
  return [0.52, 0.58, 0.48];
}
function hangPlant(g: THREE.Group, k: Kit, drop: number, white: boolean): EthnoHit {
  const rope = makeStandard('#d5bd92', 0.95);
  const y = CEIL - drop - 0.18;
  k.put(new THREE.TorusGeometry(0.02, 0.005, 6, 14), rope, 0, CEIL - 0.03, 0);
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * TAU + 0.4;
    k.rod(rope, [0, CEIL - 0.05, 0], [Math.cos(a) * 0.125, y + 0.13, Math.sin(a) * 0.125], 0.004);
    k.rod(rope, [Math.cos(a) * 0.125, y + 0.13, Math.sin(a) * 0.125], [0, y - 0.035, 0], 0.004);
    k.put(ball(0.011, 8), rope, Math.cos(a) * 0.125, y + 0.13, Math.sin(a) * 0.125);
  }
  k.put(cyl(0.012, 0.022, 0.09, 8), rope, 0, y - 0.07, 0);
  k.put(lathe([[0.001, 0], [0.06, 0.005], [0.1, 0.05], [0.115, 0.1], [0.115, 0.14], [0.1, 0.14]], 26), white ? clay('#e9dfd0') : clay(k.color), 0, y, 0);
  trail(k, greens(), 0.115, y + 0.14, white ? 0.26 : 0.42, white ? 12 : 16, 0.055);
  return hanging(g, 0.5, drop + 0.55);
}
export function wreath(k: Kit, r: number, n: number, blossoms: boolean): EthnoHit {
  const y = 1.66;
  const m = ['#b99b62', '#a5854c', '#cdb57f'].map((c) => makeStandard(c, 0.9, 0, DBL));
  k.put(new THREE.TorusGeometry(r, 0.016, 7, 40), makeStandard('#7d5b36', 0.95), 0, y, WALL + 0.03);
  for (let i = 0; i < n * 2; i++) {
    const a = (i / (n * 2)) * TAU;
    const side = i % 3 === 0 ? 0.75 : i % 3 === 1 ? -0.75 : 0;
    const l = leaf(k, m[i % 3], [Math.cos(a) * r, y + Math.sin(a) * r, WALL + 0.035], 0, 0, 0.075 + rnd(i) * 0.025, 0.012);
    // Along the ring, a little outwards or inwards
    const dir = new THREE.Vector3(-Math.sin(a + side), Math.cos(a + side), 0.25 + rnd(i, 2) * 0.35).normalize();
    const across = new THREE.Vector3(0, 0, 1).cross(dir).normalize();
    l.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(across, dir.clone().cross(across), dir));
  }
  if (blossoms) for (let i = 0; i < 12; i++) k.put(ball(0.016, 8), makeStandard(i % 2 ? '#efe4cc' : k.color, 0.8), Math.cos(i * 0.55) * (r + 0.015), y + Math.sin(i * 0.55) * (r + 0.015), WALL + 0.065);
  else k.put(new THREE.TorusGeometry(0.02, 0.004, 6, 14), makeStandard(k.color, 0.9), 0, y + r + 0.04, WALL + 0.02);
  return [r * 2 + 0.16, r * 2 + 0.16, 0.12, y - r - 0.08, WALL + 0.06];
}

/** Beds keep the mattress and the blankets of their base; these are the frame and the cloth over it */
export function ethnoBed(id: string, g: THREE.Group, k: Kit): boolean {
  if (folkBed(id, g, k) || kidsBed(id, g, k)) return true;
  const { put } = k;
  const oak = makeWoodMat(OAK, 4, 0.3);
  const c = { ...k, wood: oak, shade: (l: number, s = 0) => `#${new THREE.Color(OAK).offsetHSL(0, s, l).getHexString()}` } as Kit;
  const spread = (kind: string, w: number, d: number, x: number, y: number, z: number, drop: number, turned = false) => {
    // Lies on the made bed, and goes away with it when somebody sleeps here
    const rest = g.userData.duvetResting as THREE.Group;
    const top = new THREE.Mesh(new THREE.PlaneGeometry(w, d).rotateX(-Math.PI / 2), cloth(kind, k.color));
    top.position.set(x, y, z);
    top.receiveShadow = true;
    rest.add(top);
    for (const s of [-1, 1]) {
      const side = new THREE.Mesh(box(0.012, drop, d), flat('#ffffff', ornament(turned ? kind : 'throw', k.color)));
      side.position.set(x + s * (w / 2), y - drop / 2 + 0.002, z);
      side.receiveShadow = true;
      rest.add(side);
    }
  };
  switch (id) {
    case 'bed_d_carved':
      put(rb(1.88, 0.14, 1.86, 0.02), oak, 0, 0.26, 0.01);
      for (const x of [-0.93, 0.93]) {
        put(rb(0.09, 1.22, 0.1, 0.012), oak, x, 0.61, -0.89);
        put(rb(0.09, 0.36, 0.09, 0.012), oak, x, 0.18, 0.9);
      }
      put(rb(1.8, 0.78, 0.05, 0.01), oak, 0, 0.72, -0.9);
      put(rb(1.86, 0.06, 0.09, 0.012), oak, 0, 1.13, -0.89);
      put(box(1.76, 0.17, 0.012), carved(c, 'meander', [2, 1]), 0, 0.97, -0.87);
      spread('blanket', 1.8, 0.86, 0, 0.592, 0.44, 0.2);
      for (const x of [-0.42, 0.42]) put(rb(0.62, 0.36, 0.15, 0.07), cloth('stitch', k.color), x, 0.68, -0.72).rotation.x = -0.5;
      put(rb(0.46, 0.27, 0.13, 0.055), cloth('stitch', k.color), 0, 0.64, -0.52).rotation.x = -0.6;
      return true;
    case 'bed_s_rattan': {
      put(rb(0.9, 0.12, 1.84, 0.02), oak, 0, 0.26, 0);
      k.legs(oak, 0.41, 0.88, 0.3, 0.028);
      const rat = makeStandard('#c08f4e', 0.75);
      const arch = new THREE.CatmullRomCurve3([[-0.44, 0.05], [-0.44, 0.7], [-0.42, 1.0], [-0.3, 1.13], [0, 1.16], [0.3, 1.13], [0.42, 1.0], [0.44, 0.7], [0.44, 0.05]].map(([x, y]) => new THREE.Vector3(x, y, -0.9)));
      put(new THREE.TubeGeometry(arch, 60, 0.02, 8), rat, 0, 0, 0);
      put(cyl(0.013, 0.013, 0.86, 8), rat, 0, 0.55, -0.9).rotation.z = Math.PI / 2;
      put(cyl(0.013, 0.013, 0.84, 8), rat, 0, 1.0, -0.9).rotation.z = Math.PI / 2;
      for (let i = 0; i < 9; i++) {
        const loop = put(new THREE.TorusGeometry(0.075, 0.007, 6, 26), rat, -0.36 + i * 0.09, 0.775, -0.9);
        loop.scale.y = 3;
      }
      for (let i = 0; i < 9; i++) k.rod(rat, [-0.36 + i * 0.09, 1.0, -0.9], [-0.33 + i * 0.0825, 1.13, -0.9], 0.006);
      spread('throw', 0.87, 0.56, 0, 0.548, 0.36, 0.22, true);
      return true;
    }
    case 'bed_c_carved': {
      put(rb(0.9, 0.16, 1.84, 0.02), oak, 0, 0.17, 0);
      for (const [z, h] of [[-0.9, 0.84], [0.9, 0.52]]) {
        for (const x of [-0.43, 0.43]) put(rb(0.07, h + 0.03, 0.07, 0.014), oak, x, (h + 0.03) / 2, z);
        put(rb(0.82, h - 0.18, 0.035, 0.008), oak, 0, (h - 0.18) / 2 + 0.08, z);
        const arch = put(cyl(0.41, 0.41, 0.036, 40), oak, 0, h - 0.13, z);
        arch.rotation.x = Math.PI / 2;
        arch.scale.z = 0.4;
        put(box(0.44, 0.1, 0.044), carved(c, 'meander', [0.8, 1]), 0, h - 0.13, z);
      }
      for (const s of [-1, 1]) {
        put(rb(0.035, 0.26, 0.86, 0.014), oak, s * 0.43, 0.42, -0.44);
        put(rb(0.035, 0.14, 0.2, 0.05), oak, s * 0.43, 0.33, 0.06);
      }
      put(rb(0.4, 0.24, 0.12, 0.05), cloth('throw', k.color), -0.05, 0.54, -0.5).rotation.set(-0.5, 0.1, 0);
      put(rb(0.28, 0.26, 0.11, 0.05), cloth('cushionB', k.color), 0.2, 0.55, -0.62).rotation.set(-0.4, -0.2, 0);
      return true;
    }
  }
  return false;
}

/** One mesh for each material: a fern has hundreds of leaves, the screen draws three things */
export function bake(g: THREE.Group) {
  g.updateMatrixWorld(true);
  const groups = new Map<THREE.Material, THREE.Mesh[]>();
  const same = new Map<string, THREE.Material>();
  const inv = new THREE.Matrix4().copy(g.matrixWorld).invert();
  const moving = new Set<THREE.Object3D>((g.userData.fire as THREE.Group | undefined)?.children);
  g.traverse((o) => {
    const m = o as THREE.Mesh;
    if (moving.has(o)) return;
    if (!m.isMesh || Array.isArray(m.material) || m.userData.isTvScreen || (m as unknown as THREE.InstancedMesh).isInstancedMesh || !m.visible) return;
    const mat = m.material as THREE.MeshStandardMaterial;
    if (mat.transparent) return;
    // Materials made anew for every part but alike count as one
    const key = `${mat.type}|${mat.color?.getHex()}|${mat.roughness}|${mat.metalness}|${mat.map?.uuid}|${mat.emissive?.getHex()}|${mat.emissiveIntensity}|${mat.side}|${m.castShadow}`;
    if (mat === g.userData.lampGlowMat) return void groups.set(mat, [...(groups.get(mat) ?? []), m]);
    const first = same.get(key) ?? mat;
    same.set(key, first);
    groups.set(first, [...(groups.get(first) ?? []), m]);
  });
  for (const [mat, list] of groups) {
    if (list.length < 2) continue;
    const geos = list.map((m) => {
      const q = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const n of Object.keys(q.attributes)) if (n !== 'position' && n !== 'normal' && n !== 'uv') q.deleteAttribute(n);
      return q.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inv, m.matrixWorld));
    });
    const one = mergeGeometries(geos);
    geos.forEach((q) => q.dispose());
    if (!one) continue;
    const mesh = new THREE.Mesh(one, mat);
    mesh.castShadow = list[0].castShadow;
    mesh.receiveShadow = true;
    for (const m of list) {
      m.removeFromParent();
      m.geometry.dispose();
      if (m.material !== mat) (m.material as THREE.Material).dispose();
    }
    g.add(mesh);
  }
}

export function buildEthno(id: string, g: THREE.Group, k: Kit, dyn?: FurnitureDynamicState): EthnoHit | null {
  const build = ETHNO[id] ?? FOLK[id] ?? FOLK_DECOR[id] ?? FOLK_KIDS[id] ?? DESKS[id];
  if (!build) return null;
  lastKit = k;
  const hit = build(g, k, dyn);
  // A meal and a sizzling pan move on their own
  if (!dyn?.servedMeal && !dyn?.activeCookingColor) bake(g);
  return hit;
}
