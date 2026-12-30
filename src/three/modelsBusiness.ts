import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BIZ_KINDS, type BizKind } from '../data/business';
import { addContactShadow, addPart, makeCeramicMat, makeMetalMat, makeStandard, makeWoodMat } from './models';

/** The shop at home: counter, shelves and the board at the gate. `look` is "kind:open:fullness" */
const rb = (w: number, h: number, d: number, r = 0.012) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cyl = (a: number, b: number, h: number, seg = 16) => new THREE.CylinderGeometry(a, b, h, seg);
const ball = (r: number) => new THREE.SphereGeometry(r, 12, 9);

const boards = new Map<string, THREE.CanvasTexture>();
function board(lines: string[], paper: string, ink: string, w = 256, h = 128): THREE.CanvasTexture {
  const id = [w, h, paper, ...lines].join('|');
  const old = boards.get(id);
  if (old) return old;
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  const x = c.getContext('2d')!;
  x.fillStyle = paper;
  x.fillRect(0, 0, w, h);
  x.fillStyle = ink;
  x.textAlign = 'center';
  x.textBaseline = 'middle';
  const step = h / (lines.length + 0.4);
  lines.forEach((line, i) => {
    let size = step * 0.7;
    do x.font = `800 ${size}px system-ui, sans-serif`;
    while (x.measureText(line).width > w * 0.88 && (size -= 2) > 8);
    x.fillText(line, w / 2, step * (i + 0.7));
  });
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  // Shared by every model: disposing of one must not take it from the others
  t.dispose = () => undefined;
  boards.set(id, t);
  return t;
}

/** One thing for sale, standing on y = 0 */
function ware(kind: BizKind, i: number): THREE.Group {
  const g = new THREE.Group();
  const { colors } = BIZ_KINDS[kind];
  const main = makeStandard(colors[i % colors.length], 0.6);
  const wood = makeStandard('#b8844c', 0.6);
  if (kind === 'bakery') {
    if (i % 3 === 0) {
      const t = addPart(g, new THREE.TorusGeometry(0.045, 0.024, 8, 14, Math.PI * 1.3), main, 0, 0.026, 0);
      t.rotation.x = Math.PI / 2;
    } else if (i % 3 === 1) {
      addPart(g, ball(0.05), main, 0, 0.035, 0).scale.y = 0.75;
    } else {
      addPart(g, cyl(0.045, 0.034, 0.05), makeStandard('#f1f5f9', 0.7), 0, 0.025, 0);
      addPart(g, ball(0.048), main, 0, 0.055, 0).scale.y = 0.7;
      addPart(g, ball(0.013), makeStandard('#e11d48', 0.4), 0, 0.095, 0);
    }
  } else if (kind === 'gallery') {
    if (i % 3 === 2) {
      addPart(g, cyl(0.036, 0.032, 0.08), makeCeramicMat(colors[i % 4]), 0, 0.04, 0);
      addPart(g, new THREE.TorusGeometry(0.022, 0.007, 6, 12), makeCeramicMat(colors[i % 4]), 0.042, 0.042, 0);
    } else {
      const f = new THREE.Group();
      f.rotation.x = -0.25;
      g.add(f);
      addPart(f, rb(0.12, 0.15, 0.012, 0.004), wood, 0, 0.075, 0);
      addPart(f, rb(0.1, 0.13, 0.004, 0.001), makeStandard('#f8fafc', 0.7), 0, 0.075, 0.006);
      addPart(f, ball(0.025), main, -0.012, 0.09, 0.009).scale.z = 0.12;
      addPart(f, rb(0.08, 0.03, 0.002, 0.0008), makeStandard(colors[(i + 1) % 4], 0.7), 0, 0.045, 0.009);
    }
  } else if (kind === 'garden') {
    addPart(g, cyl(0.04, 0.03, 0.06), makeStandard('#c2714a', 0.75), 0, 0.03, 0);
    const leaf = makeStandard('#4d9a55', 0.65);
    addPart(g, ball(0.045), leaf, 0, 0.085, 0).scale.y = 0.8;
    for (let k = 0; k < 5; k++) addPart(g, ball(0.017), main, Math.cos(k * 1.26) * 0.034, 0.115 + (k % 2) * 0.012, Math.sin(k * 1.26) * 0.034);
  } else if (i % 3 === 0) {
    // A little wooden car
    addPart(g, rb(0.12, 0.03, 0.055), main, 0, 0.035, 0);
    addPart(g, rb(0.06, 0.035, 0.05), wood, -0.01, 0.065, 0);
    for (const x of [-0.037, 0.037]) addPart(g, cyl(0.018, 0.018, 0.068, 12), makeStandard('#3b2a1a', 0.6), x, 0.018, 0).rotation.x = Math.PI / 2;
  } else if (i % 3 === 1) {
    addPart(g, rb(0.11, 0.06, 0.08), wood, 0, 0.03, 0);
    addPart(g, rb(0.115, 0.018, 0.085), main, 0, 0.066, 0);
    addPart(g, ball(0.01), makeMetalMat('#d4a94e', 0.3), 0, 0.05, 0.043);
  } else {
    addPart(g, cyl(0.03, 0.036, 0.014), wood, 0, 0.007, 0);
    addPart(g, cyl(0.007, 0.007, 0.07, 8), wood, 0, 0.045, 0);
    addPart(g, cyl(0.025, 0.045, 0.05), main, 0, 0.095, 0);
  }
  return g;
}

export function buildBusiness(g: THREE.Group, id: string, color: string, aniso: number, look?: string): [number, number, number] | null {
  if (!id.startsWith('biz_')) return null;
  const [k, o, f] = (look ?? 'bakery:1:6').split(':');
  const kind = k as BizKind;
  const open = o === '1';
  const full = Number(f) / 6;
  const def = BIZ_KINDS[kind];
  const main = makeWoodMat(color, aniso, 0.3);
  const top = makeWoodMat('#c99a63', aniso, 0.45);
  const dark = makeWoodMat('#4a311e', aniso, 0.3);
  const brass = makeMetalMat('#d4a94e', 0.24);
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => addPart(g, geo, mat, x, y, z);
  const goods = (n: number, at: (i: number) => [number, number, number]) => {
    for (let i = 0; i < n; i++) {
      const w = ware(kind, i);
      w.position.set(...at(i));
      g.add(w);
    }
  };
  const sign = (lines: string[], paper: string, ink: string, w: number, h: number) =>
    new THREE.MeshStandardMaterial({ map: board(lines, paper, ink, 256, Math.round((256 * h) / w)), roughness: 0.75 });

  if (id === 'biz_counter') {
    addContactShadow(g, 2, 0.8);
    put(rb(1.84, 0.86, 0.5, 0.02), main, 0, 0.45, -0.06);
    put(rb(1.94, 0.05, 0.66, 0.018), top, 0, 0.905, -0.02);
    put(rb(1.88, 0.07, 0.54), dark, 0, 0.035, -0.06);
    // Panels on the front
    for (const x of [-0.6, 0, 0.6]) put(rb(0.5, 0.56, 0.02, 0.008), top, x, 0.47, 0.192).scale.set(1, 1, 0.8);
    for (const x of [-0.6, 0, 0.6]) put(rb(0.42, 0.48, 0.02, 0.006), main, x, 0.47, 0.2);
    put(new THREE.PlaneGeometry(0.42, 0.16), sign([open ? 'ВІДЧИНЕНО' : 'ЗАЧИНЕНО'], open ? '#2f7d5b' : '#9f3a38', '#ffffff', 0.42, 0.16), 0, 0.5, 0.2125);
    // Glass over the goods
    const glass = new THREE.MeshPhysicalMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.16, roughness: 0.05, clearcoat: 1, depthWrite: false });
    addPart(g, new THREE.BoxGeometry(1.1, 0.24, 0.012), glass, -0.32, 1.05, 0.25, false);
    addPart(g, new THREE.BoxGeometry(1.1, 0.01, 0.3), glass, -0.32, 1.17, 0.1, false);
    for (const x of [-0.87, 0.23]) put(rb(0.02, 0.24, 0.02, 0.005), brass, x, 1.05, 0.25);
    goods(Math.round(full * 12), (i) => [-0.77 + (i % 6) * 0.18, 0.93, 0.13 - Math.floor(i / 6) * 0.17]);
    // The till and a bell
    put(rb(0.3, 0.12, 0.28, 0.02), dark, 0.62, 0.99, -0.06);
    const keys = put(rb(0.26, 0.02, 0.17, 0.008), brass, 0.62, 1.07, -0.12);
    keys.rotation.x = -0.35;
    put(rb(0.22, 0.12, 0.05, 0.015), makeStandard('#1f2937', 0.4), 0.62, 1.13, 0.03);
    put(rb(0.17, 0.05, 0.01, 0.003), makeStandard('#a7f3d0', 0.4, 0, { emissive: '#34d399', emissiveIntensity: 0.25 }), 0.62, 1.14, 0.0);
    put(new THREE.SphereGeometry(0.035, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), brass, 0.35, 0.935, 0.12);
    put(ball(0.008), brass, 0.35, 0.973, 0.12);
    return [1.94, 1.2, 0.72];
  }
  if (id === 'biz_shelf') {
    addContactShadow(g, 1, 0.55);
    for (const x of [-0.44, 0.44]) put(rb(0.045, 1.62, 0.38), main, x, 0.81, -0.08);
    put(rb(0.88, 1.56, 0.02, 0.005), top, 0, 0.82, -0.26);
    const rows = [0.14, 0.55, 0.96, 1.36];
    for (const y of rows) put(rb(0.88, 0.035, 0.36), main, 0, y, -0.08);
    put(rb(0.94, 0.05, 0.42), main, 0, 1.64, -0.08);
    goods(Math.round(full * 16), (i) => [-0.3 + (i % 4) * 0.2, rows[3 - Math.floor(i / 4)] + 0.018, -0.03 - (i % 2) * 0.05]);
    return [0.94, 1.68, 0.5];
  }
  // The board by the gate: two leaves leaning against each other
  addContactShadow(g, 0.7, 0.6);
  const text = sign([def.name.split(' ')[0].toUpperCase(), open ? 'ВІДЧИНЕНО' : 'ЗАЧИНЕНО', open ? 'Заходьте!' : 'Скоро будемо'], '#26332f', '#f6efdc', 0.44, 0.6);
  for (const s of [1, -1]) {
    const leaf = new THREE.Group();
    leaf.position.set(0, 0.47, s * 0.13);
    leaf.rotation.set(s * -0.24, s > 0 ? 0 : Math.PI, 0, 'YXZ');
    if (s < 0) leaf.rotation.x = -0.24;
    g.add(leaf);
    addPart(leaf, rb(0.54, 0.88, 0.03, 0.01), main, 0, 0, 0);
    addPart(leaf, new THREE.PlaneGeometry(0.44, 0.6), text, 0, 0.08, 0.017, false);
  }
  put(cyl(0.012, 0.012, 0.5, 8), brass, 0, 0.9, 0).rotation.z = Math.PI / 2;
  return [0.56, 0.94, 0.5];
}
