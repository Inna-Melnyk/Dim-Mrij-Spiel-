import * as THREE from 'three';
import { makeFabricMat, makeStandard, makeWoodMat } from './models';
import { books, box, CEIL, cloth, CREAM, DBL, flat, jug, lathe, OAK, rnd, shadowed, small, clay, type Build, type EthnoHit } from './modelsEthno';
import { block, turned } from './modelsFolk';
import { ball, cyl, rb, type Kit } from './modelsVariants';
import { ornament } from './textiles';

/** Children's beds, toys and desks of the second country collection. Seats and tops keep the places of their base pieces. */
type P2 = [number, number];
type P3 = [number, number, number];
const TAU = Math.PI * 2;
const oak = () => makeWoodMat(OAK, 4, 0.3);
const path = (pts: P3[], r: number, seg = 40) => new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)), false, 'catmullrom', 0.2), seg, r, 8);

// ---- Beds ----
/** A cone under the ceiling with two curtains that open towards the foot of the bed */
function tent(k: Kit, color: string) {
  const linen = makeStandard(color, 0.95, 0, DBL);
  const [zc, ring, foot] = [-0.52, 1.93, 0.02];
  k.rod(makeStandard('#c9ad83', 0.8), [0, CEIL, zc], [0, 2.22, zc], 0.006);
  k.put(lathe([[0.012, 0.3], [0.05, 0.2], [0.14, 0.09], [0.255, 0.0], [0.262, -0.05]], 36), linen, 0, ring, zc);
  const soft = (t: number) => t * t * (3 - 2 * t);
  for (const s of [-1, 1]) {
    const [nu, nv] = [64, 22];
    const geo = new THREE.PlaneGeometry(1, 1, nu, nv);
    const p = geo.attributes.position;
    for (let i = 0; i < p.count; i++) {
      const [u, t] = [p.getX(i) + 0.5, 0.5 - p.getY(i)];
      const open = 0.1 + 1.3 * soft(Math.min(1, t * 1.7));
      const a = open + (Math.PI - open) * u;
      const wide = soft(Math.min(1, t * 1.9));
      const fold = 1 + Math.sin(u * 46) * 0.022 * (0.3 + t);
      p.setXYZ(i, s * Math.sin(a) * (0.255 + 0.228 * wide) * fold, ring - 0.03 - (ring - 0.03 - foot) * t, zc + Math.cos(a) * (0.255 + 0.16 * wide) * fold);
    }
    geo.computeVertexNormals();
    k.put(geo, linen, 0, 0, 0);
    // Tied back at the side of the bed
    k.put(new THREE.TorusGeometry(0.02, 0.009, 6, 12), makeStandard('#c98563', 0.9), s * 0.47, 0.86, zc + 0.1).rotation.y = Math.PI / 2;
  }
}
/** Round-cornered end with upright slats */
function railEnd(k: Kit, m: THREE.Material, z: number, h: number) {
  const [x, r] = [0.43, 0.13];
  k.put(path([[-x, 0, z], [-x, h * 0.5, z], [-x, h - r, z], [-x + r * 0.3, h - r * 0.3, z], [-x + r, h, z], [0, h, z], [x - r, h, z], [x - r * 0.3, h - r * 0.3, z], [x, h - r, z], [x, h * 0.5, z], [x, 0, z]], 0.026, 90), m, 0, 0, 0);
  for (let i = -3; i <= 3; i++) k.rod(m, [i * 0.107, 0.22, z], [i * 0.107, h - 0.005, z], 0.011);
}
/** Slatted rail at the side from z0 to z1 */
function railSide(k: Kit, m: THREE.Material, x: number, z0: number, z1: number, h: number) {
  k.put(rb(0.036, 0.036, z1 - z0, 0.012), m, x, h, (z0 + z1) / 2);
  k.put(rb(0.036, h - 0.12, 0.036, 0.012), m, x, (h + 0.12) / 2, Math.abs(z1) > 0.8 ? z0 : z1);
  const n = Math.round((z1 - z0) / 0.11);
  for (let i = 1; i < n; i++) k.rod(m, [x, 0.2, z0 + ((z1 - z0) * i) / n], [x, h, z0 + ((z1 - z0) * i) / n], 0.009);
}
const patch = (g: THREE.Group, k: Kit) => {
  const quilt = cloth('patchwork', k.color);
  for (const name of ['duvetResting', 'duvetSleeping']) {
    const layer = g.userData[name] as THREE.Group | undefined;
    const main = (layer?.children as THREE.Mesh[] | undefined)?.slice(0, name === 'duvetResting' ? 1 : 2);
    main?.forEach((m) => (m.material = quilt));
  }
};
export function kidsBed(id: string, g: THREE.Group, k: Kit): boolean {
  const m = oak();
  const { put } = k;
  /** Small pillows leave the bed together with the made cover */
  const lay: Kit['put'] = (...a) => {
    const o = put(...a);
    (g.userData.duvetResting as THREE.Group).add(o);
    return o;
  };
  if (id === 'bed_c_tent' || id === 'bed_c_rails') {
    patch(g, k);
    // Linen in place of the yellow pillow of the plain bed
    g.traverse((o) => {
      const mat = (o as THREE.Mesh).material as THREE.MeshStandardMaterial | undefined;
      if (mat?.color && /fef08a|fef9c3/.test(mat.color.getHexString())) (o as THREE.Mesh).material = makeFabricMat('#efe6d6', 4);
    });
    railEnd(k, m, -0.9, 0.96);
    railEnd(k, m, 0.9, 0.72);
    for (const x of [-0.43, 0.43]) put(rb(0.04, 0.15, 1.78, 0.012), m, x, 0.19, 0);
    railSide(k, m, -0.43, -0.88, 0.88, 0.62);
    railSide(k, m, 0.43, -0.88, -0.12, 0.62);
    lay(rb(0.34, 0.2, 0.11, 0.045), cloth('patchwork', k.color), 0.04, 0.56, -0.5).rotation.x = -0.75;
    if (id === 'bed_c_tent') tent(k, '#efe6d6');
    return true;
  }
  if (id === 'bed_s_tent') {
    patch(g, k);
    const s = new THREE.Shape();
    s.moveTo(-0.46, 0);
    s.lineTo(-0.46, 0.78);
    s.bezierCurveTo(-0.44, 0.94, -0.3, 0.95, 0, 0.95);
    s.bezierCurveTo(0.3, 0.95, 0.44, 0.94, 0.46, 0.78);
    s.lineTo(0.46, 0);
    put(new THREE.ExtrudeGeometry(s, { depth: 0.03, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), m, 0, 0.16, -0.945);
    put(rb(0.94, 0.38, 0.05, 0.03), m, 0, 0.34, 0.92);
    for (const x of [-0.45, 0.45]) put(rb(0.04, 0.2, 1.84, 0.012), m, x, 0.26, 0);
    k.legs(m, 0.4, 0.86, 0.2, 0.035, 0.015, 0.025);
    lay(rb(0.36, 0.22, 0.12, 0.05), makeFabricMat('#e9dcc6', 4), 0.03, 0.67, -0.5).rotation.x = -0.7;
    for (const x of [-0.16, 0.22]) for (let i = 0; i < 4; i++) lay(ball(0.016, 8), makeStandard('#c98563', 0.95), x, 0.6 + i * 0.04, -0.46 - i * 0.034);
    tent(k, '#efe6d6');
    return true;
  }
  return false;
}

// ---- Toys ----
type Beast = (k: Kit) => void;
const at = (g: THREE.Group, k: Kit, x: number, y: number, z: number, ry: number, s: number, draw: Beast) => {
  turned(g, k, x, z, ry, draw);
  const sub = g.children[g.children.length - 1];
  sub.position.y = y;
  sub.scale.setScalar(s);
};
const legs4 = (k: Kit, m: THREE.Material, hx: number, hz: number, h: number, r: number) => {
  for (const x of [-hx, hx]) for (const z of [-hz, hz]) k.put(cyl(r * 0.9, r * 1.05, h, 12), m, x, h / 2, z);
};
const egg = (k: Kit, m: THREE.Material, r: number, x: number, y: number, z: number, sx: number, sy: number, sz: number, rz = 0) => {
  const o = k.put(ball(r, 18), m, x, y, z);
  o.scale.set(sx, sy, sz);
  o.rotation.z = rz;
};
const horse = (mane: string): Beast => (k) => {
  const m = makeStandard('#efe6d8', 0.7);
  const hair = makeStandard(mane, 0.8);
  legs4(k, m, 0.04, 0.02, 0.07, 0.013);
  egg(k, m, 0.036, 0, 0.088, 0, 1.75, 0.95, 0.95);
  egg(k, m, 0.024, 0.062, 0.125, 0, 0.9, 1.9, 0.8, -0.5);
  egg(k, m, 0.018, 0.094, 0.157, 0, 1.6, 0.95, 0.85, -0.35);
  for (const z of [-0.009, 0.009]) k.put(new THREE.ConeGeometry(0.006, 0.02, 8), m, 0.077, 0.182, z);
  for (let i = 0; i < 6; i++) egg(k, hair, 0.011, 0.07 - i * 0.008, 0.174 - i * 0.013, 0, 1.2, 0.8, 0.7);
  k.put(path([[-0.058, 0.1, 0], [-0.08, 0.105, 0], [-0.09, 0.08, 0], [-0.085, 0.055, 0]], 0.009, 14), hair, 0, 0, 0);
  for (let i = 0; i < 6; i++) for (const s of [-1, 1]) egg(k, hair, 0.005, -0.045 + (i % 3) * 0.02, 0.1 - Math.floor(i / 3) * 0.018, s * 0.032, 1, 1, 0.4);
  for (const z of [-0.013, 0.013]) k.put(ball(0.0026, 6), k.black, 0.1, 0.163, z);
};
const birdie: Beast = (k) => {
  const m = makeStandard('#d9b98c', 0.75);
  egg(k, m, 0.03, 0, 0.032, 0, 1.45, 0.95, 1);
  egg(k, m, 0.018, 0.038, 0.066, 0, 1, 1, 1);
  k.put(new THREE.ConeGeometry(0.006, 0.018, 8), makeStandard('#b5532f', 0.7), 0.06, 0.065, 0).rotation.z = -Math.PI / 2;
  egg(k, m, 0.014, -0.05, 0.048, 0, 1.7, 0.6, 1, -0.6);
  for (const s of [-1, 1]) egg(k, makeStandard('#a9713f', 0.8), 0.018, -0.006, 0.038, s * 0.026, 1.3, 0.75, 0.35, -0.2);
  for (const z of [-0.012, 0.012]) k.put(ball(0.0026, 6), k.black, 0.05, 0.07, z);
};
const ram: Beast = (k) => {
  const m = makeStandard('#efe6d8', 0.75);
  const mark = makeStandard('#b3603c', 0.8);
  legs4(k, m, 0.026, 0.02, 0.05, 0.014);
  egg(k, m, 0.04, 0, 0.078, 0, 1.2, 1, 1);
  egg(k, m, 0.022, 0.05, 0.118, 0, 1, 1.05, 0.9);
  egg(k, m, 0.013, 0.07, 0.11, 0, 1.2, 0.8, 0.9);
  for (const s of [-1, 1]) {
    k.put(new THREE.TorusGeometry(0.02, 0.0075, 8, 20, 5), mark, 0.045, 0.122, s * 0.024);
    k.put(ball(0.0026, 6), k.black, 0.069, 0.122, s * 0.011);
    for (let i = 0; i < 5; i++) egg(k, mark, 0.008, -0.004 + Math.cos((i / 5) * TAU) * 0.011, 0.082 + Math.sin((i / 5) * TAU) * 0.011, s * 0.0395, 1, 1, 0.35);
  }
};
const cart = (c: string): Beast => (k) => {
  const m = makeWoodMat(c, 4, 0.35);
  k.put(rb(0.17, 0.022, 0.07, 0.006), m, 0, 0.034, 0);
  for (const x of [-0.055, 0.055]) for (const z of [-0.041, 0.041]) {
    k.put(cyl(0.024, 0.024, 0.014, 20), makeWoodMat('#8a5c34', 4, 0.35), x, 0.024, z).rotation.x = Math.PI / 2;
    k.put(cyl(0.006, 0.006, 0.02, 10), k.gold, x, 0.024, z).rotation.x = Math.PI / 2;
  }
  k.put(rb(0.1, 0.045, 0.045, 0.012), m, -0.01, 0.09, 0);
  for (const x of [-0.045, 0.025]) k.put(rb(0.022, 0.05, 0.042, 0.006), m, x, 0.062, 0);
  k.put(rb(0.032, 0.075, 0.04, 0.01), m, 0.045, 0.13, 0).rotation.z = -0.3;
  k.put(rb(0.06, 0.03, 0.036, 0.01), m, 0.072, 0.162, 0).rotation.z = -0.25;
  for (const z of [-0.0185, 0.0185]) k.put(ball(0.0035, 8), k.black, 0.075, 0.167, z);
  k.put(path([[0.09, 0.036, 0], [0.12, 0.03, 0.02], [0.13, 0.006, 0.05], [0.1, 0.004, 0.08]], 0.002, 20), makeStandard('#b3282d', 0.9), 0, 0, 0);
};
const arch = (k: Kit, m: THREE.Material, x: number, y: number, z: number, r: number, thick: number, deep: number) => {
  const s = new THREE.Shape();
  s.absarc(0, 0, r, 0, Math.PI, false);
  s.absarc(0, 0, r - thick, Math.PI, 0, true);
  k.put(new THREE.ExtrudeGeometry(s, { depth: deep - 0.004, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1, curveSegments: 22 }), m, x, y, z - deep / 2);
};
const doll = (skirt: string, hair: string, braids: boolean): Beast => (k) => {
  const skin = makeStandard('#f0d3b8', 0.95);
  const shirt = makeStandard('#f5efe4', 0.95);
  const wool = makeStandard(hair, 0.95);
  const red = makeStandard('#b3282d', 0.95);
  for (const x of [-0.02, 0.02]) {
    k.put(cyl(0.011, 0.011, 0.07, 10), skin, x, 0.04, 0);
    egg(k, makeStandard('#7a4a2c', 0.8), 0.014, x, 0.01, 0.006, 1, 0.75, 1.4);
  }
  k.put(lathe([[0.062, 0.062], [0.056, 0.09], [0.03, 0.15], [0.022, 0.16]], 24), makeStandard(skirt, 0.95, 0, DBL), 0, 0, 0);
  k.put(new THREE.TorusGeometry(0.0575, 0.0035, 6, 26), red, 0, 0.082, 0).rotation.x = Math.PI / 2;
  k.put(rb(0.056, 0.075, 0.003, 0.001), shirt, 0, 0.108, 0.047).rotation.x = -0.42;
  for (let i = -2; i <= 2; i++) k.put(ball(0.0035, 6), red, i * 0.011, 0.085, 0.0575);
  k.put(lathe([[0.024, 0.15], [0.027, 0.18], [0.02, 0.205], [0.008, 0.212]], 18), shirt, 0, 0, 0);
  for (let i = 0; i < 3; i++) k.put(ball(0.003, 6), red, 0, 0.196 - i * 0.012, 0.0245);
  for (const s of [-1, 1]) {
    k.rod(shirt, [s * 0.02, 0.198, 0], [s * 0.052, 0.14, 0.008], 0.0105, 0.009);
    k.put(ball(0.009, 8), skin, s * 0.054, 0.134, 0.008);
  }
  k.put(ball(0.036, 20), skin, 0, 0.243, 0);
  egg(k, wool, 0.0385, 0, 0.248, -0.006, 1, 1, 0.95);
  for (const s of [-1, 1]) {
    k.put(ball(0.0034, 8), k.black, s * 0.012, 0.245, 0.0345);
    egg(k, makeStandard('#e8a596', 0.95), 0.0055, s * 0.021, 0.234, 0.0285, 1, 0.8, 0.4);
    if (braids) for (let i = 0; i < 4; i++) k.put(ball(0.0105 - i * 0.001, 8), wool, s * 0.035, 0.228 - i * 0.017, 0.006);
  }
  k.put(new THREE.TorusGeometry(0.0055, 0.0011, 5, 10, Math.PI), red, 0, 0.231, 0.035).rotation.z = Math.PI;
  // A wreath of small flowers
  for (let i = 0; i < 14; i++) {
    const a = (i / 14) * TAU;
    k.put(ball(0.0065, 7), makeStandard(['#c0392b', '#e0a13c', '#f5efe4'][i % 3], 0.8), Math.cos(a) * 0.033, 0.269 + Math.sin(a) * 0.006, Math.sin(a) * 0.033);
  }
};
const KIDBOOKS = ['#5b9aa0', '#e0a13c', '#f0e6d2', '#c0653a', '#3f7d6b', '#d98a6a', '#4f7cac'];
const pile = (k: Kit, x: number, z: number, n: number, from: number) => {
  const page = makeStandard('#f4ecdc', 0.95);
  for (let i = 0; i < n; i++) {
    const [w, d, ry] = [0.17 - rnd(i, from) * 0.02, 0.13 - rnd(i, from + 1) * 0.012, (rnd(i, from + 2) - 0.5) * 0.35];
    const y = 0.013 + i * 0.024;
    const cover = makeStandard(KIDBOOKS[(i + from) % 7], 0.6);
    for (const q of [-0.0095, 0.0095]) k.put(box(w, 0.003, d), cover, x, y + q, z).rotation.y = ry;
    k.put(box(w - 0.006, 0.016, d - 0.008), page, x, y, z).rotation.y = ry;
    k.put(box(w, 0.022, 0.003), cover, x + Math.sin(ry) * (d / 2), y, z + Math.cos(ry) * (d / 2)).rotation.y = ry;
    if (i === n - 1) {
      k.put(box(w * 0.62, 0.001, d * 0.6), makeStandard('#fbf5e8', 0.8), x, y + 0.0116, z).rotation.y = ry;
      egg(k, makeStandard('#d9843b', 0.8), 0.018, x - 0.015, y + 0.012, z, 1.4, 0.08, 1);
      egg(k, makeStandard('#6f9a5b', 0.8), 0.014, x + 0.025, y + 0.012, z + 0.012, 1.2, 0.08, 1);
    }
  }
};

// ---- Desks ----
const PENS = ['#c0392b', '#e0a13c', '#4f7cac', '#5d8a53', '#8a5c34'];
function pens(k: Kit, x: number, y: number, z: number) {
  k.put(cyl(0.034, 0.032, 0.085, 18), makeStandard('#b9b7b0', 0.6), x, y + 0.0425, z);
  PENS.forEach((c, i) => {
    const a = i * 1.26;
    k.rod(makeStandard(c, 0.6), [x + Math.cos(a) * 0.012, y + 0.04, z + Math.sin(a) * 0.012], [x + Math.cos(a) * 0.028, y + 0.15 + rnd(i, 7) * 0.02, z + Math.sin(a) * 0.028], 0.0035);
  });
}
function openBook(k: Kit, x: number, y: number, z: number, ry = 0) {
  const page = makeStandard('#fbf6ea', 0.9);
  const line = makeStandard('#b9b3a6', 0.9);
  const [c, s] = [Math.cos(ry), Math.sin(ry)];
  for (const q of [-1, 1]) {
    const m = k.put(rb(0.125, 0.012, 0.175, 0.004), page, x + c * q * 0.062, y + 0.009, z - s * q * 0.062);
    m.rotation.set(0, ry, -q * 0.05, 'YXZ');
    for (let i = 0; i < 6; i++) {
      const [u, v] = [q * 0.062, -0.06 + i * 0.022];
      k.put(box(0.085, 0.0006, 0.004), line, x + c * u + s * v, y + 0.0158, z - s * u + c * v, false).rotation.y = ry;
    }
  }
}
/** Wooden chair in front of the desk, its seat at .475 */
function chair(k: Kit, m: THREE.Material, x: number, z = 0.28) {
  k.put(rb(0.4, 0.035, 0.38, 0.014), m, x, 0.457, z);
  for (const s of [-1, 1]) {
    k.rod(m, [x + s * 0.175, 0, z - 0.17], [x + s * 0.165, 0.445, z - 0.15], 0.013, 0.017);
    k.rod(m, [x + s * 0.175, 0, z + 0.19], [x + s * 0.17, 0.84, z + 0.19], 0.015, 0.015);
    k.put(rb(0.02, 0.025, 0.32, 0.006), m, x + s * 0.17, 0.25, z + 0.015);
  }
  k.put(rb(0.36, 0.12, 0.022, 0.01), m, x, 0.77, z + 0.19);
  k.put(rb(0.33, 0.035, 0.02, 0.008), m, x, 0.62, z + 0.19);
}
/** Office chair on castors */
function swivel(k: Kit, m: THREE.Material, z = 0.28) {
  const grey = makeStandard('#a9a59d', 0.5);
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    const [x, zz] = [Math.cos(a) * 0.19, z + Math.sin(a) * 0.19];
    k.rod(grey, [0, 0.1, z], [x, 0.065, zz], 0.014, 0.011);
    k.put(ball(0.026, 12), makeStandard('#4b4a48', 0.6), x, 0.026, zz);
  }
  k.put(cyl(0.02, 0.026, 0.33, 14), grey, 0, 0.26, z);
  k.put(cyl(0.2, 0.19, 0.05, 30), m, 0, 0.45, z);
  k.put(path([[0, 0.43, z + 0.06], [0, 0.43, z + 0.2], [0, 0.55, z + 0.23], [0, 0.7, z + 0.22]], 0.012, 24), grey, 0, 0, 0);
  const s = new THREE.Shape();
  s.absellipse(0, 0, 0.17, 0.11, 0, TAU, false, 0);
  k.put(new THREE.ExtrudeGeometry(s, { depth: 0.014, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2, curveSegments: 26 }), m, 0, 0.74, z + 0.185);
}
const ZC = -0.18;
const top = (k: Kit, w = 0.92) => k.put(rb(w, 0.04, 0.56, 0.012), k.wood, 0, 0.741, ZC);
const drawer = (k: Kit, x: number, y: number, w: number, h: number, z = 0.075) => {
  k.put(rb(w, h, 0.02, 0.006), k.wood, x, y, z);
  k.put(rb(Math.min(0.09, w * 0.4), 0.016, 0.012, 0.005), makeStandard(k.shade(-0.22), 0.6), x, y + h * 0.18, z + 0.013);
};
const paper = (k: Kit, x: number, y: number, z: number, w: number, h: number, c = '#fbf5e8', rz = 0) => {
  k.put(box(w, h, 0.002), makeStandard(c, 0.9), x, y, z).rotation.z = rz;
  k.put(ball(0.006, 8), makeStandard('#c0392b', 0.5), x, y + h / 2 - 0.01, z + 0.004);
};
const plantlet = (k: Kit, x: number, y: number, z: number) => {
  k.put(cyl(0.03, 0.023, 0.045, 14), makeStandard('#f1ebdf', 0.8), x, y + 0.0225, z);
  for (let i = 0; i < 9; i++) k.rod(makeStandard('#5d8a53', 0.7), [x, y + 0.04, z], [x + Math.cos(i * 0.7) * 0.03, y + 0.075 + (i % 3) * 0.01, z + Math.sin(i * 0.7) * 0.03], 0.006, 0.001);
};
const linenDoor = (k: Kit, x: number, y: number, w: number, h: number, z: number, side: number) => {
  k.put(rb(w, h, 0.02, 0.005), k.wood, x, y, z);
  k.put(new THREE.PlaneGeometry(w - 0.05, h - 0.05), flat('#e9dfcc', ornament('knit', '#fff', 4, [9, 9]), 0.95), x, y, z + 0.0112, false);
  // Half-moon handle
  const s = new THREE.Shape();
  s.absarc(0, 0, 0.035, side > 0 ? Math.PI / 2 : -Math.PI / 2, side > 0 ? (Math.PI * 3) / 2 : Math.PI / 2, false);
  k.put(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelEnabled: false, curveSegments: 14 }), makeWoodMat(k.shade(-0.12), 4, 0.3), x + side * (w / 2), y, z + 0.011);
};

export const FOLK_KIDS: Record<string, Build> = {
  // ---- Cradle: the sleeping baby keeps its place, the head lies at the left ----
  cradle_wood: (g, k) => {
    shadowed(g, 0.96, 0.7);
    const m = k.wood;
    const [y0, y1] = [0.42, 0.74];
    for (const s of [-1, 1]) {
      // Runner, spread legs and the round hook the basket hangs on
      k.put(path([[s * 0.4, 0.09, -0.33], [s * 0.4, 0.03, -0.17], [s * 0.4, 0.016, 0], [s * 0.4, 0.03, 0.17], [s * 0.4, 0.09, 0.33]], 0.019, 30), m, 0, 0, 0);
      for (const z of [-1, 1]) k.rod(m, [s * 0.4, 0.03, z * 0.2], [s * 0.43, 0.8, z * 0.045], 0.018, 0.016);
      k.put(new THREE.TorusGeometry(0.047, 0.016, 8, 20, Math.PI), m, s * 0.43, 0.8, 0).rotation.y = Math.PI / 2;
      k.rod(k.gold, [s * 0.38, 0.75, 0], [s * 0.44, 0.75, 0], 0.01);
    }
    k.rod(m, [-0.4, 0.17, 0], [0.4, 0.17, 0], 0.013);
    k.put(rb(0.74, 0.04, 0.42, 0.012), m, 0, y0, 0);
    const rim = (y: number, w: number, d: number, t: number) => {
      for (const z of [-1, 1]) k.put(rb(w, t, t, 0.01), m, 0, y, (z * d) / 2);
      for (const x of [-1, 1]) k.put(rb(t, t, d, 0.01), m, (x * w) / 2, y, 0);
    };
    rim(y1, 0.8, 0.54, 0.034);
    for (let i = 0; i <= 10; i++) for (const z of [-1, 1]) k.rod(m, [-0.35 + i * 0.07, y0, z * 0.2], [-0.38 + i * 0.076, y1, z * 0.27], 0.0075);
    for (let i = 1; i < 6; i++) for (const x of [-1, 1]) k.rod(m, [x * 0.36, y0, -0.2 + (i * 0.4) / 6], [x * 0.4, y1, -0.27 + (i * 0.54) / 6], 0.0075);
    k.put(rb(0.7, 0.085, 0.4, 0.034), makeFabricMat('#fffbeb', 4), 0, 0.477, 0);
    k.put(rb(0.18, 0.05, 0.3, 0.024), makeFabricMat('#ffffff', 4), -0.245, 0.532, 0);
    k.put(rb(0.42, 0.045, 0.39, 0.02), cloth('patchwork', '#b5654d'), 0.12, 0.535, 0);
    return [0.92, 0.92, 0.68];
  },
  night_soft: (g, k) => {
    shadowed(g, 0.55, 0.5);
    k.legs(k.wood, 0.17, 0.13, 0.13, 0.02, 0.02, 0.013);
    // Round-cornered case with an open niche
    const r = (w: number, h: number, c: number) => {
      const s = new THREE.Shape();
      s.moveTo(-w / 2 + c, 0);
      s.lineTo(w / 2 - c, 0);
      s.quadraticCurveTo(w / 2, 0, w / 2, c);
      s.lineTo(w / 2, h - c);
      s.quadraticCurveTo(w / 2, h, w / 2 - c, h);
      s.lineTo(-w / 2 + c, h);
      s.quadraticCurveTo(-w / 2, h, -w / 2, h - c);
      s.lineTo(-w / 2, c);
      s.quadraticCurveTo(-w / 2, 0, -w / 2 + c, 0);
      return s;
    };
    const s = r(0.48, 0.41, 0.09);
    s.holes.push(new THREE.Path(r(0.42, 0.35, 0.065).getPoints(12).map((p) => new THREE.Vector2(p.x, p.y + 0.03))));
    k.put(new THREE.ExtrudeGeometry(s, { depth: 0.4, bevelEnabled: false, curveSegments: 12 }), k.wood, 0, 0.13, -0.2);
    k.put(box(0.43, 0.36, 0.015), k.wood, 0, 0.335, -0.185);
    k.put(rb(0.415, 0.15, 0.36, 0.05), k.wood, 0, 0.435, 0.0);
    k.put(rb(0.09, 0.016, 0.014, 0.006), makeStandard(k.shade(-0.2), 0.6), 0, 0.46, 0.185);
    turned(g, k, -0.05, 0.03, 0.1, (q) => pile(q, 0, 0, 2, 3));
    g.children[g.children.length - 1].position.y = 0.16;
    return [0.52, 0.58, 0.44];
  },
  toy_chest: (g, k) => {
    shadowed(g, 0.86, 0.56);
    const dark = makeStandard('#3a2618', 0.9);
    k.put(rb(0.8, 0.38, 0.46, 0.014), k.wood, 0, 0.235, 0);
    for (const x of [-0.37, 0.37]) for (const z of [-0.2, 0.2]) k.put(rb(0.05, 0.05, 0.05, 0.008), k.wood, x, 0.025, z);
    k.put(rb(0.83, 0.035, 0.49, 0.012), k.wood, 0, 0.445, 0);
    for (const x of [-0.4, 0.4]) k.put(rb(0.004, 0.026, 0.13, 0.001), dark, x, 0.34, 0);
    k.put(rb(0.17, 0.024, 0.004, 0.001), dark, 0, 0.412, 0.2305);
    return [0.84, 0.5, 0.52];
  },
  shelf_kids: (g, k) => {
    shadowed(g, 1.0, 0.5);
    const inner = makeWoodMat(k.shade(-0.07), 4, 0.3);
    k.put(box(0.92, 1.78, 0.02), inner, 0, 0.98, -0.2);
    for (const x of [-0.45, 0, 0.45]) k.put(rb(x ? 0.028 : 0.04, 1.78, 0.4, 0.006), k.wood, x, 0.98, 0);
    k.put(rb(0.95, 0.035, 0.42, 0.01), k.wood, 0, 1.88, 0);
    k.legs(k.wood, 0.41, 0.16, 0.1, 0.024, 0.01, 0.018);
    for (const y of [0.1, 0.62, 1.03, 1.44]) k.put(rb(0.9, 0.026, 0.39, 0.005), k.wood, 0, y, 0);
    linenDoor(k, -0.225, 0.36, 0.42, 0.48, 0.19, 1);
    linenDoor(k, 0.225, 0.36, 0.42, 0.48, 0.19, -1);
    linenDoor(k, -0.225, 1.235, 0.42, 0.37, 0.19, 1);
    at(g, k, -0.31, 0.633, 0.02, 0.4, 1.25, horse('#b3603c'));
    at(g, k, -0.12, 0.633, 0.03, -0.5, 1.2, ram);
    at(g, k, -0.32, 1.453, 0.02, 0.3, 1.2, ram);
    at(g, k, -0.13, 1.453, 0.03, 0.2, 1.3, birdie);
    books(k, 0.07, 1.043, -0.03, [['#3f7d6b', 0.03, 0.24], ['#e0a13c', 0.034, 0.22], ['#c0653a', 0.028, 0.25], ['#f0e6d2', 0.03, 0.21], ['#4f7cac', 0.03, 0.24]]);
    at(g, k, 0.33, 1.043, 0.03, -0.4, 1.15, horse('#8a5c34'));
    turned(g, k, 0.17, 0.02, 0.2, (q) => pile(q, 0, 0, 4, 2));
    g.children[g.children.length - 1].position.y = 0.633;
    at(g, k, 0.35, 0.633, 0.04, 0, 0.95, doll('#7a4a2c', '#5b3a22', true));
    k.put(cyl(0.085, 0.07, 0.15, 24), flat('#c99a5b', ornament('weave', '#fff', 4, [6, 4]), 0.9), 0.32, 1.53, 0);
    at(g, k, 0.13, 1.453, 0.02, 0.4, 1.1, cart('#c08f4e'));
    return [0.96, 1.92, 0.44];
  },
  doll_house: (g, k) => {
    shadowed(g, 0.86, 0.5);
    const inner = makeWoodMat(k.shade(0.08), 4, 0.4);
    const [w, d, h] = [0.76, 0.36, 0.72];
    k.put(rb(w + 0.04, 0.03, d + 0.04, 0.008), k.wood, 0, 0.015, 0);
    k.put(box(w, h, 0.018), inner, 0, 0.03 + h / 2, -d / 2 + 0.009);
    // Side walls with cut-out windows
    for (const x of [-1, 1]) {
      const s = new THREE.Shape([new THREE.Vector2(-d / 2, 0), new THREE.Vector2(d / 2, 0), new THREE.Vector2(d / 2, h), new THREE.Vector2(-d / 2, h)]);
      for (const y of [0.13, 0.49]) s.holes.push(new THREE.Path([new THREE.Vector2(-0.05, y), new THREE.Vector2(0.05, y), new THREE.Vector2(0.05, y + 0.14), new THREE.Vector2(-0.05, y + 0.14)]));
      k.put(new THREE.ExtrudeGeometry(s, { depth: 0.02, bevelEnabled: false }).rotateY(Math.PI / 2), k.wood, x > 0 ? w / 2 - 0.02 : -w / 2, 0.03, 0);
    }
    k.put(box(w - 0.02, 0.02, d), k.wood, 0, 0.39, 0);
    k.put(box(0.02, h, d), k.wood, 0, 0.03 + h / 2, 0);
    // Gable at the back and the roof
    const gable = new THREE.Shape([new THREE.Vector2(-w / 2, 0), new THREE.Vector2(w / 2, 0), new THREE.Vector2(0, 0.27)]);
    k.put(new THREE.ExtrudeGeometry(gable, { depth: 0.018, bevelEnabled: false }), inner, 0, 0.03 + h, -d / 2);
    k.put(box(w, 0.02, d), k.wood, 0, 0.03 + h, 0);
    const slope = Math.atan2(0.27, w / 2);
    for (const s of [-1, 1]) k.put(rb(0.52, 0.024, d + 0.09, 0.006), makeWoodMat(k.shade(-0.06), 4, 0.35), s * 0.208, 0.905, 0).rotation.z = -s * slope;
    k.put(rb(0.075, 0.18, 0.075, 0.006), k.wood, 0.22, 0.95, -0.04);
    k.put(rb(0.095, 0.02, 0.095, 0.005), k.wood, 0.22, 1.04, -0.04);
    // Small furniture in four rooms
    const c = makeStandard('#f3ebdc', 0.95);
    const rust = makeStandard('#c0653a', 0.95);
    const bed = (x: number, y: number, quilt: THREE.Material) => {
      k.put(rb(0.2, 0.05, 0.13, 0.008), k.wood, x, y + 0.035, -0.04);
      k.put(rb(0.18, 0.025, 0.115, 0.01), c, x, y + 0.068, -0.04);
      k.put(rb(0.11, 0.02, 0.12, 0.008), quilt, x + 0.035, y + 0.082, -0.04);
      k.put(rb(0.016, 0.12, 0.13, 0.005), k.wood, x - 0.1, y + 0.07, -0.04);
    };
    const seat = (x: number, y: number) => {
      k.put(rb(0.08, 0.012, 0.08, 0.003), k.wood, x, y + 0.06, 0);
      k.put(rb(0.08, 0.08, 0.012, 0.003), k.wood, x, y + 0.1, -0.036);
      for (const q of [-0.03, 0.03]) for (const z of [-0.03, 0.03]) k.put(box(0.01, 0.06, 0.01), k.wood, x + q, y + 0.03, z);
    };
    bed(-0.2, 0.4, rust);
    bed(-0.2, 0.03, makeStandard('#8f9a86', 0.95));
    seat(0.29, 0.4);
    seat(0.29, 0.03);
    for (const y of [0.4, 0.03]) {
      k.put(cyl(0.055, 0.055, 0.012, 20), k.wood, 0.14, y + 0.09, -0.02);
      k.put(cyl(0.01, 0.016, 0.085, 10), k.wood, 0.14, y + 0.045, -0.02);
      k.put(cyl(0.09, 0.09, 0.003, 24), y > 0.2 ? c : rust, 0.19, y + 0.003, 0.03);
    }
    k.put(rb(0.09, 0.065, 0.005, 0.002), rust, 0.19, 0.62, -d / 2 + 0.021);
    return [0.86, 1.08, 0.48];
  },
  toy_animals: (g, k) =>
    small(g, () => {
      at(g, k, -0.055, 0, -0.035, 0.35, 0.95, horse(k.color));
      at(g, k, 0.085, 0, -0.03, -0.5, 0.95, ram);
      at(g, k, 0.03, 0, 0.07, 0.3, 0.9, birdie);
      return [0.32, 0.24, 0.28];
    }),
  toy_rainbow: (g, k) =>
    small(g, () => {
      [k.color, k.shade(0.1), k.shade(-0.08), k.shade(0.16), k.shade(0.02)].forEach((c, i) => arch(k, makeWoodMat(c, 4, 0.4), 0.02, 0, -0.03, 0.115 - i * 0.021, 0.018, 0.05));
      [k.shade(0.1), k.color, k.shade(-0.06)].forEach((c, i) => arch(k, makeWoodMat(c, 4, 0.4), -0.075, 0, 0.06, 0.068 - i * 0.021, 0.018, 0.045));
      k.put(rb(0.04, 0.04, 0.04, 0.004), makeWoodMat(k.color, 4, 0.4), 0.08, 0.02, 0.07).rotation.y = 0.5;
      return [0.3, 0.16, 0.24];
    }),
  toy_castle: (g, k) =>
    small(g, () => {
      const woods = [k.color, k.shade(0.08), k.shade(-0.07)].map((c) => makeWoodMat(c, 4, 0.4));
      const cube = (x: number, y: number, z: number, s: number, i: number, ry = 0) => (k.put(rb(s, s, s, 0.004), woods[i], x, y + s / 2, z).rotation.y = ry);
      for (const x of [-0.055, 0.055]) {
        cube(x, 0, 0, 0.055, 0, 0.05);
        cube(x, 0.055, 0, 0.05, 1, -0.06);
      }
      // Bridge with a round arch
      const s = new THREE.Shape();
      s.moveTo(-0.085, 0);
      s.lineTo(-0.034, 0);
      s.absarc(0, 0, 0.034, Math.PI, 0, true);
      s.lineTo(0.085, 0);
      s.lineTo(0.085, 0.06);
      s.lineTo(-0.085, 0.06);
      s.closePath();
      k.put(new THREE.ExtrudeGeometry(s, { depth: 0.046, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), woods[2], 0, 0.106, -0.023);
      for (const x of [-0.032, 0.032]) k.put(cyl(0.014, 0.014, 0.05, 16), woods[1], x, 0.193, 0);
      const roof = new THREE.Shape([new THREE.Vector2(-0.06, 0), new THREE.Vector2(0.06, 0), new THREE.Vector2(0, 0.055)]);
      k.put(new THREE.ExtrudeGeometry(roof, { depth: 0.046, bevelSize: 0.002, bevelThickness: 0.002, bevelSegments: 1 }), woods[0], 0, 0.22, -0.023);
      cube(0.105, 0, 0.075, 0.045, 1, 0.5);
      cube(-0.03, 0, 0.09, 0.04, 2, -0.3);
      return [0.3, 0.3, 0.24];
    }),
  toy_dolls: (g, k) =>
    small(g, () => {
      at(g, k, -0.062, 0, 0, 0.2, 1, doll(k.color, '#4a2c1b', true));
      at(g, k, 0.062, 0, -0.01, -0.2, 1.08, doll('#b9a68c', '#b5532f', false));
      return [0.3, 0.32, 0.2];
    }),
  toy_cart: (g, k) =>
    small(g, () => {
      at(g, k, 0, 0, 0, 0.4, 1.15, cart(k.color));
      return [0.26, 0.24, 0.2];
    }),
  books_kids: (g, k) =>
    small(g, () => {
      pile(k, -0.055, -0.04, 6, 0);
      pile(k, 0.05, 0.075, 3, 4);
      return [0.3, 0.18, 0.3];
    }),
  // ---- Desks ----
  desk_hutch: (g, k) => {
    shadowed(g, 0.95, 0.95);
    top(k);
    k.legs(k.wood, 0.41, 0.22, 0.72, 0.024, 0, 0.018, ZC);
    k.put(rb(0.84, 0.1, 0.5, 0.008), k.wood, 0, 0.675, ZC);
    for (const x of [-0.27, 0.27]) drawer(k, x, 0.672, 0.27, 0.075);
    drawer(k, 0, 0.672, 0.25, 0.075);
    // Low hutch: drawers at the sides, open in the middle
    k.put(box(0.88, 0.17, 0.012), k.wood, 0, 0.845, -0.45);
    k.put(rb(0.9, 0.02, 0.17, 0.006), k.wood, 0, 0.935, -0.375);
    for (const x of [-0.44, -0.2, 0.2, 0.44]) k.put(rb(0.016, 0.17, 0.16, 0.004), k.wood, x, 0.845, -0.375);
    for (const x of [-0.32, 0.32]) drawer(k, x, 0.845, 0.22, 0.14, -0.3);
    k.put(rb(0.88, 0.05, 0.014, 0.005), k.wood, 0, 0.965, -0.45);
    openBook(k, -0.02, 0.761, -0.13, 0.06);
    pens(k, 0.33, 0.761, -0.18);
    chair(k, k.wood, 0);
    return [0.94, 1.0, 0.94];
  },
  desk_shelves: (g, k) => {
    shadowed(g, 0.95, 0.95);
    top(k);
    for (const x of [-0.445, 0.445]) k.put(rb(0.03, 0.73, 0.52, 0.006), k.wood, x, 0.365, ZC);
    k.put(rb(0.88, 0.11, 0.03, 0.005), k.wood, 0, 0.24, -0.36);
    k.put(rb(0.86, 0.1, 0.5, 0.008), k.wood, 0, 0.67, ZC);
    drawer(k, 0, 0.67, 0.8, 0.08);
    for (const x of [-0.445, 0.445]) k.put(rb(0.03, 1.2, 0.24, 0.006), k.wood, x, 1.36, -0.335);
    k.put(box(0.88, 1.2, 0.014), makeWoodMat(k.shade(-0.05), 4, 0.3), 0, 1.36, -0.447);
    for (const y of [1.12, 1.42, 1.72]) k.put(rb(0.88, 0.024, 0.23, 0.004), k.wood, 0, y, -0.335);
    k.put(rb(0.94, 0.03, 0.27, 0.006), k.wood, 0, 1.965, -0.335);
    k.put(rb(0.02, 0.28, 0.22, 0.004), k.wood, 0.02, 1.57, -0.335);
    books(k, -0.41, 1.734, -0.33, [['#3f7d6b', 0.03, 0.18], ['#c0653a', 0.034, 0.2], ['#e9dfcc', 0.028, 0.17], ['#4f7cac', 0.03, 0.19]]);
    books(k, -0.41, 1.434, -0.33, [['#e0a13c', 0.03, 0.22], ['#4a5d6e', 0.034, 0.24], ['#b9b3a6', 0.028, 0.21], ['#7f2f39', 0.03, 0.23], ['#8f9a86', 0.03, 0.2]]);
    books(k, -0.41, 1.134, -0.33, [['#4a5d6e', 0.032, 0.23], ['#8a5c34', 0.03, 0.21], ['#d98a6a', 0.028, 0.24], ['#e9dfcc', 0.03, 0.22]]);
    jug(k, 0.28, 1.734, -0.33, 0.7, clay('#e4d6c0'), false);
    jug(k, 0.13, 1.434, -0.33, 0.62, clay('#f1ebdf'), false);
    k.put(rb(0.13, 0.1, 0.13, 0.006), k.wood, 0.32, 1.484, -0.33);
    plantlet(k, 0.33, 1.132, -0.32);
    openBook(k, -0.05, 0.761, -0.06, 0.08);
    pens(k, 0.34, 0.761, -0.14);
    chair(k, k.wood, 0);
    return [0.94, 1.98, 0.94];
  },
  desk_cork: (g, k) => {
    shadowed(g, 0.95, 0.95);
    top(k);
    for (const x of [-0.41, 0.41]) {
      for (const z of [-0.41, 0.05]) k.put(rb(0.045, 0.72, 0.045, 0.008), k.wood, x, 0.36, z);
      k.put(rb(0.03, 0.035, 0.44, 0.006), k.wood, x, 0.2, ZC);
      // Slanting cheeks hold the shelf
      const s = new THREE.Shape([new THREE.Vector2(0.45, 0), new THREE.Vector2(0.2, 0), new THREE.Vector2(0.27, 0.62), new THREE.Vector2(0.45, 0.62)]);
      k.put(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelEnabled: false }).rotateY(Math.PI / 2), k.wood, x - 0.011 + Math.sign(x) * 0.026, 0.76, 0);
    }
    k.put(rb(0.8, 0.03, 0.03, 0.006), k.wood, 0, 0.2, -0.38);
    for (const x of [-0.2, 0.2]) drawer(k, x, 0.672, 0.37, 0.08);
    k.put(rb(0.82, 0.1, 0.48, 0.008), k.wood, 0, 0.67, ZC);
    k.put(rb(0.88, 0.024, 0.19, 0.005), k.wood, 0, 1.21, -0.36);
    k.put(box(0.86, 0.62, 0.012), k.wood, 0, 1.07, -0.447);
    k.put(box(0.84, 0.4, 0.008), makeStandard('#c99b63', 0.98), 0, 0.99, -0.438);
    for (let i = 0; i < 60; i++) k.put(ball(0.004, 5), makeStandard(i % 2 ? '#a87b46' : '#dcb47e', 0.98), (rnd(i) - 0.5) * 0.8, 0.82 + rnd(i, 3) * 0.34, -0.4345, false).scale.z = 0.2;
    paper(k, -0.28, 1.05, -0.432, 0.09, 0.12, '#fbf5e8', 0.05);
    paper(k, -0.12, 0.98, -0.432, 0.1, 0.13, '#e9c894', -0.06);
    paper(k, 0.05, 1.06, -0.432, 0.08, 0.11, '#fbf5e8', -0.03);
    paper(k, 0.2, 1.0, -0.432, 0.07, 0.07, '#d9e3d2', 0.08);
    paper(k, 0.32, 1.07, -0.432, 0.08, 0.1, '#fbf5e8', 0.03);
    books(k, -0.41, 1.222, -0.36, [['#4f7cac', 0.028, 0.18], ['#e0a13c', 0.026, 0.16], ['#3f7d6b', 0.03, 0.19], ['#c0653a', 0.026, 0.17], ['#f0e6d2', 0.028, 0.18]]);
    plantlet(k, 0.24, 1.222, -0.35);
    k.put(cyl(0.03, 0.03, 0.07, 16), makeStandard('#f1ebdf', 0.8), 0.35, 1.257, -0.35);
    openBook(k, 0, 0.761, -0.1, 0.05);
    pens(k, -0.34, 0.761, -0.24);
    pens(k, 0.35, 0.761, -0.24);
    chair(k, k.wood, 0);
    return [0.94, 1.42, 0.94];
  },
  desk_peg: (g, k) => {
    shadowed(g, 0.95, 0.95);
    top(k, 0.94);
    // Trestles
    for (const x of [-0.4, 0.4]) {
      for (const s of [-1, 1]) k.rod(k.wood, [x, 0, ZC + s * 0.24], [x, 0.72, ZC + s * 0.05], 0.02, 0.018);
      k.put(rb(0.03, 0.035, 0.32, 0.006), k.wood, x, 0.28, ZC);
      k.put(rb(0.05, 0.03, 0.42, 0.006), k.wood, x, 0.71, ZC);
    }
    k.put(rb(0.94, 0.52, 0.02, 0.012), k.wood, 0, 1.02, -0.44);
    const hole = makeStandard('#6b4526', 0.95);
    for (let i = 0; i < 18; i++) for (let j = 0; j < 9; j++) k.put(new THREE.CircleGeometry(0.0052, 8), hole, -0.425 + i * 0.05, 0.82 + j * 0.05, -0.4295, false);
    k.put(rb(0.26, 0.016, 0.09, 0.004), k.wood, -0.27, 1.06, -0.39);
    plantlet(k, -0.34, 1.068, -0.385);
    k.put(cyl(0.02, 0.014, 0.05, 12), clay(), -0.22, 1.093, -0.385);
    paper(k, -0.04, 1.14, -0.427, 0.08, 0.1);
    paper(k, 0.1, 1.08, -0.427, 0.1, 0.13, '#e9dfcc', 0.04);
    paper(k, 0.09, 0.92, -0.427, 0.08, 0.1, '#fbf5e8', -0.05);
    // Tools on hooks
    PENS.slice(0, 3).forEach((c, i) => k.rod(makeStandard(c, 0.6), [0.24 + i * 0.035, 1.2, -0.42], [0.24 + i * 0.035, 1.08, -0.42], 0.005));
    k.put(new THREE.TorusGeometry(0.03, 0.009, 8, 20), makeStandard('#e4d6c0', 0.8), 0.39, 1.12, -0.415);
    k.put(rb(0.16, 0.08, 0.1, 0.006), k.wood, 0.33, 0.801, -0.36);
    paper(k, 0.33, 0.87, -0.36, 0.09, 0.09);
    pens(k, -0.38, 0.761, -0.3);
    openBook(k, -0.02, 0.761, -0.1, 0.05);
    // Drawers on castors
    k.put(rb(0.2, 0.44, 0.36, 0.01), k.wood, 0.275, 0.28, -0.16);
    for (let i = 0; i < 3; i++) drawer(k, 0.275, 0.14 + i * 0.14, 0.18, 0.12, 0.025);
    for (const x of [0.2, 0.35]) for (const z of [-0.3, -0.02]) k.put(ball(0.024, 10), makeStandard('#4b4a48', 0.6), x, 0.024, z);
    swivel(k, k.wood);
    return [0.96, 1.3, 0.94];
  },
  desk_double: (g, k) => {
    shadowed(g, 1.92, 0.95);
    k.put(rb(1.88, 0.04, 0.56, 0.012), k.wood, 0, 0.741, ZC);
    for (const x of [-0.9, 0.9]) for (const z of [-0.42, 0.06]) k.put(rb(0.055, 0.72, 0.055, 0.008), k.wood, x, 0.36, z);
    k.put(rb(1.8, 0.08, 0.02, 0.005), k.wood, 0, 0.68, -0.42);
    k.put(rb(0.32, 0.68, 0.48, 0.008), k.wood, 0, 0.38, ZC - 0.02);
    for (let i = 0; i < 4; i++) drawer(k, 0, 0.13 + i * 0.165, 0.29, 0.15);
    for (const s of [-1, 1]) {
      openBook(k, s * 0.5, 0.761, -0.1, s * -0.05);
      chair(k, k.wood, s * 0.5);
    }
    pens(k, -0.16, 0.761, -0.3);
    pens(k, 0.82, 0.761, -0.28);
    turned(g, k, 0.16, -0.27, 0.2, (q) => pile(q, 0, 0, 3, 1));
    g.children[g.children.length - 1].position.y = 0.761;
    turned(g, k, -0.76, -0.3, -0.15, (q) => pile(q, 0, 0, 1, 5));
    g.children[g.children.length - 1].position.y = 0.761;
    return [1.9, 0.92, 0.95] as EthnoHit;
  },
  desk_corner: (g, k) => {
    shadowed(g, 1.95, 1.95);
    const back = -0.95;
    const e = -0.38;
    const curve = new THREE.QuadraticBezierCurve(new THREE.Vector2(0.62, e), new THREE.Vector2(-0.14, -0.14), new THREE.Vector2(e, 0.62)).getPoints(22).map((p): P2 => [p.x, p.y]);
    block(k, k.wood, [[back, back], [0.95, back], [0.95, e], ...curve, [e, 0.95], [back, 0.95]], 0.721, 0.04, 0.006);
    // Along the back wall: baskets and drawers
    const inner = makeWoodMat(k.shade(-0.06), 4, 0.3);
    k.put(box(0.95, 0.68, 0.014), inner, 0.46, 0.38, -0.93);
    for (const x of [-0.02, 0.5, 0.925]) k.put(rb(0.025, 0.7, 0.5, 0.005), k.wood, x, 0.36, -0.68);
    for (const y of [0.06, 0.4]) k.put(rb(0.93, 0.022, 0.5, 0.005), k.wood, 0.455, y, -0.68);
    drawer(k, 0.712, 0.23, 0.4, 0.31, -0.435);
    for (const x of [0.12, 0.36]) {
      k.put(rb(0.2, 0.2, 0.36, 0.02), flat('#c99a5b', ornament('weave', '#fff', 4, [6, 4]), 0.9), x, 0.175, -0.66);
      k.put(rb(0.07, 0.022, 0.01, 0.004), makeStandard('#5c3a21', 0.9), x, 0.23, -0.478);
    }
    k.put(rb(0.26, 0.16, 0.3, 0.01), makeStandard(CREAM, 0.9), 0.7, 0.491, -0.66);
    turned(g, k, 0.22, -0.64, 0.1, (q) => pile(q, 0, 0, 4, 2));
    g.children[g.children.length - 1].position.y = 0.411;
    // Along the left wall: open shelves with a round end
    const round: P2[] = [[-0.93, 0.42], [-0.41, 0.42], [-0.41, 0.7], ...Array.from({ length: 9 }, (_, i): P2 => [-0.61 + Math.cos((i / 8) * (Math.PI / 2)) * 0.2, 0.72 + Math.sin((i / 8) * (Math.PI / 2)) * 0.2]), [-0.93, 0.92]];
    for (const y of [0.05, 0.38]) block(k, k.wood, round, y, 0.024, 0.003);
    k.put(rb(0.5, 0.7, 0.025, 0.005), k.wood, -0.68, 0.36, 0.42);
    k.put(rb(0.014, 0.68, 0.5, 0.004), inner, -0.93, 0.38, 0.67);
    k.put(rb(0.03, 0.7, 0.03, 0.006), k.wood, -0.46, 0.36, 0.87);
    turned(g, k, -0.68, 0.66, 1.4, (q) => pile(q, 0, 0, 4, 3));
    g.children[g.children.length - 1].position.y = 0.404;
    k.put(rb(0.22, 0.15, 0.2, 0.008), makeStandard('#d9b98c', 0.9), -0.68, 0.15, 0.66);
    k.put(rb(0.04, 0.72, 0.04, 0.006), k.wood, -0.9, 0.36, -0.9);
    // On the top
    openBook(k, -0.4, 0.761, -0.4, Math.PI / 4);
    pens(k, -0.72, 0.761, 0.62);
    for (const [x, z, ry] of [[-0.72, -0.72, Math.PI / 4], [0.7, -0.7, 0]]) {
      turned(g, k, x, z, ry, (q) => {
        q.put(rb(0.26, 0.014, 0.16, 0.003), k.wood, 0, 0.768, 0);
        q.put(rb(0.26, 0.17, 0.012, 0.003), k.wood, 0, 0.846, -0.074);
        q.put(rb(0.26, 0.085, 0.012, 0.003), k.wood, 0, 0.803, 0.074);
        for (const s of [-0.125, 0, 0.125]) q.put(rb(0.012, 0.12, 0.15, 0.003), k.wood, s, 0.825, 0);
        q.put(box(0.1, 0.13, 0.004), makeStandard('#fbf5e8', 0.9), -0.06, 0.85, -0.03);
        q.put(box(0.09, 0.1, 0.03), makeStandard('#5b9aa0', 0.7), 0.06, 0.83, 0.01);
      });
    }
    // The chair looks into the corner
    turned(g, k, 0.12, 0.12, Math.PI / 4, (q) => swivel(q, k.wood, 0));
    return [1.96, 0.95, 1.96];
  },
};
