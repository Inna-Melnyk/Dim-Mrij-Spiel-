import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { surfaceOf, isCushion, topFor } from '../engine/surfaces';
import type { PlacedFurniture } from '../types/game';
import { addContactShadow, addPart, makeCeramicMat, makeFabricMat, makeMetalMat, makeStandard, makeWoodMat } from './models';

/** Small things for tables, nightstands and the mantelpiece */
const cyl = (a: number, b: number, h: number, seg = 18) => new THREE.CylinderGeometry(a, b, h, seg);
const ball = (r: number, seg = 16) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
const rb = (w: number, h: number, d: number, r = 0.01) => new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));

export function buildDecor(g: THREE.Group, id: string, color: string, aniso: number): [number, number, number] | null {
  if (!id.startsWith('decor_')) return null;
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => addPart(g, geo, mat, x, y, z);
  const brass = makeMetalMat('#d4a94e', 0.24);
  const white = makeCeramicMat('#f8fafc');
  const main = makeCeramicMat(color);
  const dark = makeWoodMat('#4a311e', aniso, 0.35);
  const leaf = makeStandard('#3f8a4f', 0.6, 0.02);
  addContactShadow(g, 0.3, 0.3);
  switch (id) {
    case 'decor_candles': {
      put(cyl(0.13, 0.115, 0.014, 28), brass, 0, 0.007, 0);
      const wax = makeStandard(color, 0.6);
      const flame = makeStandard('#fde047', 0.3, 0, { emissive: '#f59e0b', emissiveIntensity: 0.15 });
      for (const [x, z, h] of [[-0.05, 0.02, 0.2], [0.05, 0.035, 0.13], [0.015, -0.055, 0.16]]) {
        put(cyl(0.032, 0.034, h), wax, x, 0.014 + h / 2, z);
        put(cyl(0.003, 0.003, 0.02, 5), dark, x, h + 0.022, z);
        put(ball(0.011, 8), flame, x, h + 0.042, z).scale.y = 1.8;
      }
      g.userData.lampGlowMat = flame;
      g.userData.lampGlowNight = 2.4;
      return [0.28, 0.3, 0.28];
    }
    case 'decor_frame': {
      const frame = new THREE.Group();
      frame.rotation.x = -0.2;
      g.add(frame);
      addPart(frame, rb(0.2, 0.25, 0.018, 0.006), main, 0, 0.125, 0);
      addPart(frame, rb(0.16, 0.21, 0.004, 0.002), makeStandard('#a7d3ea', 0.6), 0, 0.125, 0.0095);
      addPart(frame, rb(0.16, 0.07, 0.004, 0.002), makeStandard('#7cb36b', 0.7), 0, 0.055, 0.011);
      // Two of them, and somebody small
      for (const [x, y, s, c] of [[-0.032, 0.115, 1, '#e2553d'], [0.034, 0.12, 1.08, '#1d3557'], [0.002, 0.082, 0.66, '#facc15']] as const) {
        addPart(frame, rb(0.05 * s, 0.075 * s, 0.006, 0.003), makeStandard(c, 0.7), x, y - 0.03 * s, 0.014);
        addPart(frame, ball(0.02 * s, 10), makeStandard('#e8b48f', 0.6), x, y + 0.024 * s, 0.014).scale.z = 0.3;
      }
      const leg = put(rb(0.04, 0.2, 0.008, 0.003), dark, 0, 0.095, -0.075);
      leg.rotation.x = 0.3;
      return [0.24, 0.28, 0.2];
    }
    case 'decor_clock':
      put(cyl(0.095, 0.095, 0.06, 30), main, 0, 0.125, 0).rotation.x = Math.PI / 2;
      put(cyl(0.08, 0.08, 0.064, 30), white, 0, 0.125, 0).rotation.x = Math.PI / 2;
      put(rb(0.008, 0.055, 0.004, 0.001), dark, 0.012, 0.145, 0.035).rotation.z = -0.5;
      put(rb(0.008, 0.04, 0.004, 0.001), dark, -0.016, 0.136, 0.035).rotation.z = 0.95;
      for (const s of [-1, 1]) {
        put(ball(0.036), brass, s * 0.058, 0.226, 0).scale.y = 0.7;
        put(cyl(0.009, 0.006, 0.05, 8), brass, s * 0.055, 0.024, 0).rotation.z = s * 0.35;
      }
      put(new THREE.TorusGeometry(0.03, 0.005, 6, 14, Math.PI), brass, 0, 0.245, 0);
      return [0.24, 0.3, 0.16];
    case 'decor_books':
      [['#e9dcc3', 0], [color, 0.12], ['#e07a5f', -0.16], ['#334155', 0.06]].forEach(([c, ry], i) => {
        const w = 0.24 - i * 0.018;
        const y = 0.02 + i * 0.038;
        put(rb(w, 0.034, 0.17 - i * 0.008, 0.004), makeStandard(c as string, 0.65), 0, y, 0).rotation.y = ry as number;
        put(rb(w - 0.012, 0.024, 0.172 - i * 0.008, 0.002), makeStandard('#fbf6ea', 0.9), 0.008, y, 0).rotation.y = ry as number;
      });
      put(rb(0.018, 0.002, 0.07, 0.001), makeStandard('#dc2626', 0.6), 0.03, 0.154, 0.1);
      return [0.28, 0.2, 0.22];
    case 'decor_cactus': {
      put(cyl(0.065, 0.048, 0.09), main, 0, 0.045, 0);
      put(cyl(0.057, 0.057, 0.006), makeStandard('#5b4028', 0.95), 0, 0.089, 0);
      put(new THREE.CapsuleGeometry(0.04, 0.1, 6, 14), leaf, 0, 0.17, 0);
      const arm = put(new THREE.CapsuleGeometry(0.02, 0.045, 5, 10), leaf, 0.06, 0.19, 0);
      arm.rotation.z = -0.35;
      put(new THREE.CapsuleGeometry(0.017, 0.03, 5, 10), leaf, -0.052, 0.17, 0.005).rotation.z = 0.5;
      const thorn = makeStandard('#f5f0d8', 0.8);
      for (let i = 0; i < 18; i++) put(cyl(0.0008, 0.002, 0.014, 4), thorn, Math.cos(i * 2.4) * 0.041, 0.12 + (i / 18) * 0.11, Math.sin(i * 2.4) * 0.041).rotation.set(Math.sin(i * 2.4) * 1.5, 0, -Math.cos(i * 2.4) * 1.5);
      for (let i = 0; i < 5; i++) put(ball(0.012, 8), makeStandard('#f472b6', 0.6), Math.cos((i / 5) * 6.28) * 0.014, 0.265, Math.sin((i / 5) * 6.28) * 0.014);
      put(ball(0.009, 8), makeStandard('#fde047', 0.6), 0, 0.272, 0);
      return [0.2, 0.3, 0.2];
    }
    case 'decor_ivy': {
      put(cyl(0.08, 0.06, 0.12), main, 0, 0.06, 0);
      put(cyl(0.071, 0.071, 0.006), makeStandard('#5b4028', 0.95), 0, 0.118, 0);
      const light = makeStandard('#6cae5a', 0.6);
      for (let i = 0; i < 9; i++) {
        const a = i * 2.4;
        const long = 3 + (i % 3);
        for (let j = 0; j < long; j++) {
          const r = 0.03 + j * 0.026;
          const y = 0.17 + 0.03 * Math.sin((j / long) * Math.PI) - j * j * 0.0085 + (i % 2) * 0.015;
          const m = put(ball(0.024, 8), (i + j) % 3 ? leaf : light, Math.cos(a + j * 0.12) * r, Math.max(0.02, y), Math.sin(a + j * 0.12) * r);
          m.scale.set(1, 0.32, 0.75);
          m.rotation.set(0.3 * Math.sin(a), -a, -0.25 * j);
        }
      }
      return [0.3, 0.26, 0.3];
    }
    case 'decor_cat': {
      put(ball(0.062), main, 0, 0.066, -0.01).scale.set(0.95, 1.08, 1.05);
      put(cyl(0.034, 0.05, 0.1), main, 0, 0.13, 0.012);
      put(ball(0.047), main, 0, 0.208, 0.02);
      for (const s of [-1, 1]) {
        const ear = put(new THREE.ConeGeometry(0.018, 0.036, 4), main, s * 0.027, 0.255, 0.014);
        ear.rotation.z = -s * 0.2;
        put(ball(0.0065, 8), makeStandard('#0f172a', 0.2), s * 0.017, 0.214, 0.063);
        put(cyl(0.013, 0.015, 0.09, 10), main, s * 0.02, 0.045, 0.05);
      }
      put(ball(0.005, 6), makeStandard('#f472b6', 0.4), 0, 0.201, 0.068);
      const tail = put(new THREE.TorusGeometry(0.052, 0.011, 8, 18, Math.PI * 1.1), main, 0.035, 0.014, 0.015);
      tail.rotation.set(Math.PI / 2, 0, -1.6);
      put(new THREE.TorusGeometry(0.036, 0.005, 6, 20), brass, 0, 0.168, 0.017).rotation.x = Math.PI / 2;
      return [0.18, 0.3, 0.18];
    }
    case 'decor_jewels': {
      const box = makeStandard(color, 0.35);
      put(rb(0.22, 0.08, 0.15, 0.012), box, 0, 0.045, 0);
      put(rb(0.2, 0.006, 0.13, 0.002), makeFabricMat('#f3ead8', aniso), 0, 0.086, 0);
      const lid = put(rb(0.22, 0.03, 0.15, 0.01), box, 0, 0.15, -0.105);
      lid.rotation.x = -1.25;
      const pearl = makeCeramicMat('#fffaf0');
      for (let i = 0; i < 16; i++) {
        const a = (i / 16) * Math.PI * 1.7;
        put(ball(0.0085, 8), pearl, -0.03 + Math.cos(a) * 0.045, i < 12 ? 0.095 : 0.095 - (i - 12) * 0.012, 0.01 + Math.sin(a) * 0.04 + (i < 12 ? 0 : 0.03));
      }
      put(new THREE.TorusGeometry(0.014, 0.004, 6, 16), brass, 0.06, 0.094, 0.02).rotation.x = Math.PI / 2;
      put(new THREE.OctahedronGeometry(0.011), makeStandard('#38bdf8', 0.05, 0.3), 0.06, 0.104, 0.034);
      put(rb(0.03, 0.026, 0.008, 0.003), brass, 0, 0.062, 0.077);
      return [0.26, 0.24, 0.24];
    }
    case 'decor_radio': {
      put(rb(0.32, 0.19, 0.14, 0.035), makeWoodMat('#a9713f', aniso, 0.35), 0, 0.105, 0);
      put(rb(0.29, 0.16, 0.012, 0.02), main, 0, 0.105, 0.067);
      put(cyl(0.055, 0.055, 0.008, 24), makeFabricMat('#e9dcc3', aniso), -0.075, 0.105, 0.075).rotation.x = Math.PI / 2;
      put(rb(0.11, 0.035, 0.008, 0.006), makeStandard('#fff3c9', 0.4, 0, { emissive: '#fbbf24', emissiveIntensity: 0.3 }), 0.07, 0.142, 0.073);
      for (const x of [0.04, 0.1]) put(cyl(0.017, 0.019, 0.02, 14), brass, x, 0.075, 0.08).rotation.x = Math.PI / 2;
      const aerial = put(cyl(0.002, 0.003, 0.24, 6), makeMetalMat('#e2e8f0', 0.16), 0.17, 0.3, -0.04);
      aerial.rotation.z = -0.35;
      for (const x of [-0.12, 0.12]) put(rb(0.03, 0.014, 0.1, 0.004), dark, x, 0.007, 0);
      return [0.36, 0.3, 0.2];
    }
    case 'decor_tea': {
      put(cyl(0.17, 0.16, 0.014, 32), makeWoodMat('#b8844c', aniso, 0.3), 0, 0.007, 0);
      put(ball(0.066), main, -0.045, 0.075, -0.035).scale.y = 0.88;
      put(cyl(0.026, 0.034, 0.012), main, -0.045, 0.134, -0.035);
      put(ball(0.012, 10), brass, -0.045, 0.147, -0.035);
      const spout = put(cyl(0.008, 0.016, 0.075, 10), main, 0.034, 0.092, -0.035);
      spout.rotation.z = -0.85;
      put(new THREE.TorusGeometry(0.032, 0.007, 8, 18, Math.PI), main, -0.105, 0.078, -0.035).rotation.z = Math.PI / 2;
      for (const [x, z] of [[0.08, 0.06], [-0.045, 0.095]]) {
        put(cyl(0.04, 0.028, 0.006), main, x, 0.017, z);
        put(cyl(0.028, 0.019, 0.034), main, x, 0.037, z);
        put(cyl(0.024, 0.024, 0.002), makeStandard('#9a5a24', 0.2), x, 0.054, z);
        put(new THREE.TorusGeometry(0.011, 0.003, 6, 12), main, x + 0.031, 0.037, z);
      }
      return [0.36, 0.2, 0.36];
    }
    case 'decor_fish': {
      const glass = (c: string, o: number) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.04, clearcoat: 1, transparent: true, opacity: o, depthWrite: false });
      for (let i = 0; i < 26; i++) put(ball(0.012, 6), makeStandard(['#e8dcc0', '#7dd3fc', '#f8fafc'][i % 3], 0.8), Math.cos(i * 2.4) * 0.013 * Math.sqrt(i), 0.02, Math.sin(i * 2.4) * 0.013 * Math.sqrt(i));
      const fish = makeStandard(color, 0.35);
      put(ball(0.027), fish, 0.015, 0.115, 0.01).scale.set(1.3, 0.85, 0.55);
      const fin = put(new THREE.ConeGeometry(0.022, 0.035, 8), fish, -0.03, 0.117, 0.01);
      fin.rotation.z = -Math.PI / 2;
      fin.scale.z = 0.25;
      put(ball(0.005, 6), makeStandard('#0f172a', 0.2), 0.04, 0.121, 0.021);
      for (const [x, z, h] of [[-0.055, -0.03, 0.09], [-0.04, -0.045, 0.12], [0.055, -0.04, 0.07]]) put(rb(0.012, h, 0.004, 0.002), leaf, x, 0.02 + h / 2, z).rotation.z = 0.12;
      const water = addPart(g, new THREE.SphereGeometry(0.126, 28, 20, 0, Math.PI * 2, Math.PI * 0.34, Math.PI * 0.56), glass('#7cc8ee', 0.36), 0, 0.126, 0, false);
      water.scale.y = 0.95;
      addPart(g, new THREE.SphereGeometry(0.134, 28, 20, 0, Math.PI * 2, Math.PI * 0.2, Math.PI * 0.72), glass('#e6f6ff', 0.24), 0, 0.128, 0, false);
      put(new THREE.TorusGeometry(0.079, 0.006, 8, 30), glass('#e6f6ff', 0.75), 0, 0.236, 0).rotation.x = Math.PI / 2;
      return [0.28, 0.26, 0.28];
    }
    case 'decor_ship': {
      for (const x of [-0.07, 0.07]) put(rb(0.012, 0.05, 0.07, 0.003), dark, x, 0.025, 0);
      put(rb(0.2, 0.012, 0.05, 0.003), dark, 0, 0.006, 0);
      const hull = put(ball(0.1, 22), makeWoodMat('#8a5a33', aniso, 0.4), 0, 0.085, 0);
      hull.scale.set(1.45, 0.46, 0.42);
      put(rb(0.25, 0.01, 0.06, 0.004), makeWoodMat('#c79a63', aniso, 0.4), 0, 0.11, 0);
      const cloth = makeStandard(color, 0.85, 0, { side: THREE.DoubleSide });
      for (const [x, h, w] of [[-0.075, 0.19, 0.075], [0.01, 0.25, 0.1], [0.09, 0.18, 0.07]]) {
        put(cyl(0.003, 0.005, h, 8), dark, x, 0.11 + h / 2, 0);
        for (const [f, s] of [[0.34, 1], [0.72, 0.72]]) {
          const sail = put(new THREE.CylinderGeometry(0.09, 0.09, h * 0.33, 12, 1, true, -0.55 * s, 1.1 * s), cloth, x - 0.07, 0.11 + h * f, 0);
          sail.rotation.y = Math.PI / 2;
          sail.position.x = x - 0.076;
          sail.scale.x = w / 0.1;
        }
      }
      put(cyl(0.002, 0.004, 0.09, 6), dark, 0.165, 0.135, 0).rotation.z = -1.1;
      put(rb(0.03, 0.014, 0.002, 0.001), makeStandard('#dc2626', 0.7), 0.024, 0.372, 0);
      return [0.36, 0.4, 0.18];
    }
  }
  return null;
}

/** The cushions a sofa comes with make room for the ones laid on it */
function clearSeat(model: THREE.Group, f: PlacedFurniture, riders: PlacedFurniture[]) {
  const box = new THREE.Box3();
  model.updateMatrixWorld(true);
  for (const o of riders) {
    const top = topFor(o.catalogId, f);
    if (!top || !o.on || f.catalogId.startsWith('bed_')) continue;
    model.traverse((c) => {
      const m = c as THREE.Mesh;
      if (!m.isMesh || m.userData.isHitBox) return;
      box.setFromObject(m);
      const [w, h] = [box.max.x - box.min.x, box.max.y - box.min.y];
      const [x, y, z] = [(box.min.x + box.max.x) / 2, (box.min.y + box.max.y) / 2, (box.min.z + box.max.z) / 2];
      if (w < 0.5 && h < 0.5 && y > top.y + 0.02 && y < top.y + 0.42 && Math.abs(x - o.on!.x) < 0.27 + w / 2 && z > top.box![2] - 0.02 && z < top.box![2] + 0.4) m.visible = false;
    });
  }
}

/** What is painted onto a table by itself (a cup, a book) makes room for what the player put there */
export function clearTop(model: THREE.Group, f: PlacedFurniture, riders: PlacedFurniture[]) {
  if (riders.some((o) => isCushion(o.catalogId))) return clearSeat(model, f, riders);
  const top = surfaceOf(f);
  if (!top) return;
  if (f.catalogId === 'nightstand_lamp' && !f.variant) {
    for (const c of model.children) if (c.position.y > 0.6 && !c.userData.isHitBox) {
      c.position.x -= 0.14;
      c.scale.set(0.74, 1, 0.74);
    }
    return;
  }
  if (f.servedMeal && f.servedMeal.servingsLeft > 0) return;
  const box = new THREE.Box3();
  model.updateMatrixWorld(true);
  for (const c of model.children) {
    const m = c as THREE.Mesh;
    if (!m.isMesh || m.userData.isHitBox) continue;
    box.setFromObject(m);
    const r = Math.max(box.max.x - box.min.x, box.max.z - box.min.z) / 2;
    if (box.max.y <= top.y + 0.004 || box.min.y < top.y - 0.03 || r > 0.2 || box.max.y - box.min.y > 0.25) continue;
    const x = (box.min.x + box.max.x) / 2;
    const z = (box.min.z + box.max.z) / 2;
    if (riders.some((o) => Math.hypot(o.on!.x - x, o.on!.z - z) < r + 0.12)) m.visible = false;
  }
}
