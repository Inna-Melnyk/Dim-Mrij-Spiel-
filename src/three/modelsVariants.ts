import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { MaterialFinishId } from '../types/game';
import {
  addContactShadow,
  addHitBox,
  addPart,
  addServedMealDisplay,
  addSizzle,
  addTvScreen,
  applyMaterialFinish,
  buildFurnitureModel,
  makeCeramicMat,
  makeFabricMat,
  makeMetalMat,
  makeStandard,
  makeWoodMat,
  type FurnitureDynamicState,
} from './models';
import { buildEthno, ethnoBed } from './modelsEthno';

/**
 * Models of data/variants.ts and of the tables that go with loose chairs. A seat or a mattress sits
 * exactly where it does on the base piece, so people sit and lie on every model the same way.
 */
export const rb = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const cyl = (a: number, b: number, h: number, seg = 16) => new THREE.CylinderGeometry(a, b, h, seg);
export const ball = (r: number, seg = 18) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7));
type V3 = [number, number, number];

function kit(g: THREE.Group, color: string, aniso: number, finish?: MaterialFinishId) {
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number, shadow = true) => addPart(g, geo, mat, x, y, z, shadow);
  const shade = (l: number, s = 0) => `#${new THREE.Color(color).offsetHSL(0, s, l).getHexString()}`;
  return {
    color,
    put,
    shade,
    wood: applyMaterialFinish(color, 'wood', finish, aniso),
    cloth: applyMaterialFinish(color, 'fabric', finish, aniso),
    enamel: applyMaterialFinish(color, 'ceramic', finish, aniso),
    metal: applyMaterialFinish(color, 'metal', finish, aniso),
    fabric: (c: string) => makeFabricMat(c, aniso),
    oak: makeWoodMat('#c79a63', aniso, 0.3),
    dark: makeWoodMat('#4a311e', aniso, 0.3),
    black: makeMetalMat('#1f2937', 0.38),
    gold: makeMetalMat('#d4a94e', 0.24),
    chrome: makeMetalMat('#e2e8f0', 0.16),
    white: makeCeramicMat('#f8fafc'),
    mirror: makeMetalMat('#dceefa', 0.05),
    glow: (c: string, i = 0.9) => makeStandard(c, 0.4, 0, { emissive: c, emissiveIntensity: i }),
    glass: (c = '#d8f3ff', o = 0.34) => new THREE.MeshPhysicalMaterial({ color: c, roughness: 0.06, metalness: 0.1, clearcoat: 1, transparent: true, opacity: o, depthWrite: false }),
    rod(mat: THREE.Material, a: V3, b: V3, r: number, r2 = r) {
      const from = new THREE.Vector3(...a);
      const dir = new THREE.Vector3(...b).sub(from);
      const m = put(cyl(r2, r, dir.length(), 10), mat, (a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2);
      m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
      return m;
    },
    /** Four legs, their feet spread by `out` */
    legs(mat: THREE.Material, hx: number, hz: number, top: number, r: number, out = 0, r2 = r * 0.7, cz = 0) {
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) this.rod(mat, [sx * (hx + out), 0, cz + sz * (hz + out)], [sx * hx, top, cz + sz * hz], r2, r);
    },
  };
}
export type Kit = ReturnType<typeof kit>;

/** The base piece without the parts from..to, counted as they were put in */
function without(base: string, color: string, aniso: number, dyn: FurnitureDynamicState | undefined, finish: MaterialFinishId | undefined, gone: number[]): THREE.Group {
  const g = buildFurnitureModel(base, color, aniso, dyn, finish);
  for (const o of gone.map((i) => g.children[i])) {
    o.removeFromParent();
    (o as THREE.Mesh).geometry?.dispose();
  }
  return g;
}
const range = (a: number, b: number) => Array.from({ length: b - a + 1 }, (_, i) => a + i);

/** Upholstery in upright channels */
function channels(k: Kit, w: number, h: number, y: number, z: number, n: number, mat: THREE.Material, d = 0.12) {
  for (let i = 0; i < n; i++) k.put(rb(w / n - 0.008, h, d, 0.05), mat, -w / 2 + (w / n) * (i + 0.5), y, z);
}

/** Posts, beams and light curtains around a bed */
function canopy(k: Kit, hx: number, hz: number, h: number, mat: THREE.Material, drape: string, finial: boolean) {
  for (const x of [-hx, hx])
    for (const z of [-hz, hz]) {
      k.put(cyl(0.024, 0.032, h, 12), mat, x, h / 2, z);
      if (finial) k.put(ball(0.045, 14), k.gold, x, h + 0.03, z);
      const cloth = makeStandard(drape, 0.9, 0, { transparent: true, opacity: 0.72, side: THREE.DoubleSide });
      // A gathered curtain at each post
      k.put(cyl(0.035, 0.075, h - 0.35, 9), cloth, x, h / 2 + 0.1, z * 0.955, false);
    }
  for (const z of [-hz, hz]) k.put(rb(hx * 2, 0.05, 0.05, 0.02), mat, 0, h - 0.03, z);
  for (const x of [-hx, hx]) k.put(rb(0.05, 0.05, hz * 2, 0.02), mat, x, h - 0.03, 0);
}

function bed(id: string, color: string, aniso: number, finish?: MaterialFinishId): THREE.Group | null {
  if (!/^bed_[sdc]_/.test(id)) return null;
  const kind = id[4];
  // Cream linen under the woven cover
  const linen = /_(carved|rattan|terra|tent|rails)$/.test(id) ? '#ece2d0' : color;
  const g =
    kind === 's'
      ? without('bed_single', linen, aniso, undefined, finish, [1, 2])
      : kind === 'd'
        ? without('bed_double', linen, aniso, undefined, finish, range(1, 7))
        : without('bed_child', linen, aniso, undefined, finish, [1, ...range(6, 15)]);
  const k = kit(g, color, aniso, finish);
  const { put } = k;
  const w = kind === 'd' ? 1.84 : 0.88;
  if (ethnoBed(id, g, k)) return g;
  switch (id) {
    case 'bed_s_cot':
      for (const x of [-0.4, 0.4]) k.rod(k.chrome, [x, 0.29, -0.88], [x, 0.29, 0.88], 0.018);
      for (const z of [-0.55, 0.55]) for (const x of [-0.4, 0.4]) {
        k.rod(k.chrome, [x, 0, z - 0.24], [x, 0.29, z + 0.16], 0.014);
        k.rod(k.chrome, [x, 0, z + 0.24], [x, 0.29, z - 0.16], 0.014);
      }
      k.rod(k.chrome, [-0.4, 0.29, -0.88], [-0.4, 0.72, -0.9], 0.018);
      k.rod(k.chrome, [0.4, 0.29, -0.88], [0.4, 0.72, -0.9], 0.018);
      k.rod(k.chrome, [-0.4, 0.72, -0.9], [0.4, 0.72, -0.9], 0.018);
      break;
    case 'bed_s_iron':
      for (const [z, h] of [[-0.9, 1.05], [0.9, 0.66]]) {
        for (const x of [-0.42, 0.42]) {
          put(cyl(0.022, 0.022, h, 12), k.black, x, h / 2, z);
          put(ball(0.036, 14), k.gold, x, h + 0.02, z);
        }
        const arch = put(new THREE.TorusGeometry(0.42, 0.014, 8, 28, Math.PI), k.black, 0, h - 0.14, z);
        arch.scale.y = 0.42;
        for (let i = -2; i <= 2; i++) k.rod(k.black, [i * 0.14, 0.24, z], [i * 0.14, h - 0.15 + Math.sqrt(1 - (i / 3) ** 2) * 0.17, z], 0.009);
        k.rod(k.black, [-0.42, h - 0.18, z], [0.42, h - 0.18, z], 0.012);
      }
      for (const x of [-0.42, 0.42]) k.rod(k.black, [x, 0.27, -0.9], [x, 0.27, 0.9], 0.02);
      break;
    case 'bed_s_storage': {
      const white = makeWoodMat('#f4f1ea', aniso, 0.35);
      put(rb(0.9, 0.3, 1.86, 0.015), white, 0, 0.17, 0);
      for (const x of [-0.455, 0.455]) for (const z of [-0.44, 0.44]) {
        put(rb(0.015, 0.2, 0.8, 0.006), k.oak, x, 0.17, z);
        put(rb(0.02, 0.018, 0.22, 0.006), k.black, x * 1.02, 0.22, z);
      }
      put(rb(0.92, 0.92, 0.14, 0.02), white, 0, 0.46, -0.88);
      put(rb(0.8, 0.24, 0.02, 0.01), k.oak, 0, 0.72, -0.805);
      break;
    }
    case 'bed_s_ortho':
      put(rb(0.92, 0.26, 1.88, 0.07), k.fabric(k.shade(-0.06)), 0, 0.22, 0);
      k.legs(k.oak, 0.38, 0.84, 0.1, 0.03);
      channels(k, 0.94, 0.98, 0.6, -0.88, 5, k.fabric(k.shade(-0.06)));
      break;
    case 'bed_s_royal':
      put(rb(0.9, 0.24, 1.84, 0.03), k.dark, 0, 0.2, 0);
      channels(k, 0.8, 0.86, 0.72, -0.86, 4, k.cloth);
      put(rb(0.88, 0.05, 0.1, 0.02), k.gold, 0, 1.17, -0.86);
      canopy(k, 0.43, 0.88, 1.98, k.dark, '#fff7ec', true);
      break;
    case 'bed_d_pallet':
      for (let i = 0; i < 7; i++) put(rb(1.92, 0.035, 0.2, 0.008), k.oak, 0, 0.27, -0.8 + i * 0.27);
      for (const x of [-0.85, 0, 0.85]) for (const z of [-0.75, 0, 0.75]) put(rb(0.16, 0.2, 0.2, 0.01), k.oak, x, 0.14, z);
      for (const x of [-0.85, 0, 0.85]) put(rb(0.12, 0.04, 1.86, 0.008), k.oak, x, 0.03, 0);
      for (let i = 0; i < 4; i++) put(rb(1.9, 0.17, 0.05, 0.01), k.oak, 0, 0.46 + i * 0.19, -0.92);
      break;
    case 'bed_d_scandi':
      put(rb(1.88, 0.16, 1.9, 0.04), k.oak, 0, 0.26, 0);
      k.legs(k.oak, 0.82, 0.82, 0.2, 0.045, 0.04, 0.026);
      put(rb(1.9, 0.07, 0.07, 0.03), k.oak, 0, 1.12, -0.9);
      put(rb(1.9, 0.07, 0.07, 0.03), k.oak, 0, 0.5, -0.9);
      for (let i = 0; i <= 12; i++) put(cyl(0.014, 0.014, 0.6, 8), k.oak, -0.9 + i * 0.15, 0.81, -0.9);
      break;
    case 'bed_d_canopy':
      put(rb(1.84, 0.24, 1.86, 0.03), k.dark, 0, 0.22, 0);
      channels(k, 1.76, 0.9, 0.74, -0.86, 8, k.cloth);
      put(rb(1.84, 0.06, 0.1, 0.02), k.dark, 0, 1.22, -0.86);
      canopy(k, 0.93, 0.91, 2.06, k.dark, '#fff7ec', false);
      break;
    case 'bed_d_cloud': {
      const soft = k.fabric(k.shade(-0.05));
      put(rb(1.96, 0.24, 1.94, 0.1), soft, 0, 0.24, 0);
      put(rb(1.7, 0.03, 1.68, 0.01), k.glow('#ffe3b0', 0.8), 0, 0.09, 0, false);
      put(rb(1.5, 0.1, 1.5, 0.02), k.black, 0, 0.05, 0);
      channels(k, 1.98, 1.02, 0.78, -0.9, 9, soft, 0.16);
      for (const x of [-0.95, 0.95]) put(rb(0.1, 0.9, 0.3, 0.05), soft, x, 0.72, -0.78);
      break;
    }
    case 'bed_c_cloud': {
      const white = k.fabric('#ffffff');
      put(rb(0.92, 0.22, 1.86, 0.08), white, 0, 0.15, 0);
      for (const x of [-0.44, 0.44]) for (const [z, r] of [[-0.55, 0.13], [-0.3, 0.1], [0.75, 0.1]]) put(ball(r), white, x, 0.3, z).scale.x = 0.45;
      for (const [x, y, r] of [[-0.3, 0.62, 0.17], [0, 0.78, 0.22], [0.3, 0.62, 0.17], [-0.17, 0.48, 0.2], [0.17, 0.48, 0.2]]) put(ball(r), white, x, y, -0.88).scale.z = 0.38;
      for (const [x, y] of [[-0.32, 1.12], [0.02, 1.26], [0.32, 1.08]]) {
        k.rod(k.gold, [x, 0.7, -0.9], [x, y, -0.88], 0.006);
        put(new THREE.OctahedronGeometry(0.055, 0), k.glow('#fde68a', 0.5), x, y, -0.88);
      }
      break;
    }
    case 'bed_c_car': {
      put(rb(0.9, 0.12, 1.86, 0.03), k.black, 0, 0.16, 0);
      for (const x of [-0.435, 0.435]) {
        put(rb(0.07, 0.32, 1.88, 0.03), k.enamel, x, 0.32, 0);
        put(rb(0.012, 0.05, 1.5, 0.004), k.white, x * 1.085, 0.36, 0);
        for (const z of [-0.6, 0.6]) {
          put(cyl(0.17, 0.17, 0.07, 26), makeStandard('#1b1f27', 0.9), x * 1.02, 0.17, z).rotation.z = Math.PI / 2;
          put(cyl(0.085, 0.085, 0.076, 18), k.chrome, x * 1.02, 0.17, z).rotation.z = Math.PI / 2;
        }
      }
      put(rb(0.94, 0.38, 0.1, 0.04), k.enamel, 0, 0.33, 0.92);
      put(rb(0.4, 0.1, 0.02, 0.01), k.black, 0, 0.28, 0.975);
      for (const x of [-0.33, 0.33]) put(cyl(0.065, 0.065, 0.03, 20), k.glow('#fff4c2', 0.5), x, 0.4, 0.975).rotation.x = Math.PI / 2;
      put(rb(0.94, 0.56, 0.1, 0.05), k.enamel, 0, 0.42, -0.92);
      put(rb(0.98, 0.04, 0.2, 0.015), k.enamel, 0, 0.84, -0.9);
      for (const x of [-0.34, 0.34]) put(rb(0.04, 0.16, 0.06, 0.01), k.black, x, 0.75, -0.92);
      break;
    }
  }
  return g;
}

/** Sofas and chairs with arms: `w` between the arms, seat height `top` */
function seats(g: THREE.Group, k: Kit, id: string): V3 | null {
  const { put } = k;
  const cream = k.fabric('#f3ead8');
  switch (id) {
    case 'sofa_plain': {
      addContactShadow(g, 1.9, 1);
      put(rb(1.7, 0.08, 0.68, 0.02), k.oak, 0, 0.21, -0.02);
      k.legs(k.oak, 0.76, 0.27, 0.2, 0.03);
      for (const x of [-0.41, 0.41]) {
        put(rb(0.8, 0.2, 0.66, 0.04), k.cloth, x, 0.355, 0);
        put(rb(0.8, 0.42, 0.14, 0.04), k.cloth, x, 0.62, -0.28).rotation.x = -0.12;
      }
      for (const x of [-0.88, 0.88]) {
        put(rb(0.05, 0.05, 0.66, 0.015), k.oak, x, 0.62, -0.02);
        for (const z of [-0.29, 0.25]) put(rb(0.05, 0.6, 0.05, 0.01), k.oak, x, 0.31, z);
      }
      return [1.88, 0.9, 0.9];
    }
    case 'sofa_scandi': {
      addContactShadow(g, 2, 1.02);
      k.legs(k.oak, 0.74, 0.24, 0.24, 0.034, 0.05, 0.02, -0.03);
      put(rb(1.8, 0.07, 0.72, 0.03), k.oak, 0, 0.25, -0.03);
      for (const x of [-0.4, 0.4]) {
        put(rb(0.79, 0.18, 0.66, 0.05), k.cloth, x, 0.375, 0);
        put(rb(0.79, 0.4, 0.15, 0.05), k.cloth, x, 0.64, -0.26).rotation.x = -0.1;
      }
      for (const x of [-0.86, 0.86]) put(rb(0.1, 0.32, 0.74, 0.045), k.cloth, x, 0.45, -0.03);
      put(rb(1.8, 0.3, 0.08, 0.03), k.cloth, 0, 0.5, -0.37);
      put(rb(0.34, 0.3, 0.12, 0.05), k.fabric('#e9c46a'), -0.6, 0.6, -0.1).rotation.set(-0.2, 0.2, 0.12);
      return [1.9, 0.92, 0.9];
    }
    case 'sofa_chester': {
      addContactShadow(g, 2.05, 1.08);
      const hide = leather(k);
      k.legs(k.dark, 0.8, 0.28, 0.1, 0.04, 0, 0.03);
      put(rb(1.8, 0.2, 0.78, 0.05), hide, 0, 0.2, -0.03);
      for (const x of [-0.39, 0.39]) put(rb(0.77, 0.18, 0.62, 0.06), hide, x, 0.38, 0.02);
      put(rb(1.66, 0.42, 0.16, 0.05), hide, 0, 0.52, -0.31);
      for (const [x, len, turn] of [[-0.85, 0.78, 1], [0.85, 0.78, 1], [0, 1.72, 0]]) {
        const roll = put(cyl(0.115, 0.115, len, 20), hide, x, 0.66, turn ? -0.02 : -0.34);
        roll.rotation.set(turn ? Math.PI / 2 : 0, 0, turn ? 0 : Math.PI / 2);
        if (turn) put(rb(0.16, 0.46, 0.76, 0.05), hide, x, 0.42, -0.02);
      }
      const dot = makeStandard(k.shade(-0.12), 0.4);
      for (let i = 0; i < 9; i++) for (let j = 0; j < 2; j++) put(ball(0.016, 8), dot, -0.7 + i * 0.172 + (j ? 0.08 : 0), 0.52 + j * 0.12, -0.228, false);
      return [1.96, 0.85, 0.92];
    }
    case 'sofa_cloud': {
      addContactShadow(g, 2.05, 1.08);
      put(rb(1.7, 0.1, 0.7, 0.03), k.gold, 0, 0.07, -0.02);
      put(rb(1.86, 0.2, 0.84, 0.1), k.cloth, 0, 0.2, -0.02);
      for (const x of [-0.41, 0.41]) {
        put(rb(0.82, 0.24, 0.72, 0.11), k.cloth, x, 0.35, 0.02);
        put(rb(0.84, 0.5, 0.24, 0.12), k.cloth, x, 0.66, -0.29).rotation.x = -0.08;
      }
      for (const x of [-0.86, 0.86]) put(rb(0.2, 0.42, 0.82, 0.1), k.cloth, x, 0.46, 0);
      put(rb(0.36, 0.34, 0.15, 0.07), cream, -0.56, 0.62, -0.08).rotation.set(-0.2, 0.25, 0.15);
      put(rb(0.36, 0.34, 0.15, 0.07), k.fabric(k.shade(0.14)), 0.56, 0.62, -0.08).rotation.set(-0.2, -0.25, -0.15);
      put(ball(0.11), k.fabric('#d4a94e'), 0.24, 0.57, -0.04);
      return [1.96, 0.95, 0.94];
    }
    case 'loveseat_rattan': {
      addContactShadow(g, 1.8, 0.95);
      const cane = makeStandard('#b98a55', 0.85);
      k.legs(cane, 0.74, 0.28, 0.3, 0.028, 0.02);
      put(rb(1.6, 0.05, 0.68, 0.02), cane, 0, 0.27, -0.02);
      for (const x of [-0.37, 0.37]) put(rb(0.73, 0.16, 0.62, 0.06), k.cloth, x, 0.38, 0);
      for (const y of [0.55, 0.68, 0.84]) k.rod(cane, [-0.8, y, -0.34], [0.8, y, -0.34], y > 0.8 ? 0.026 : 0.012);
      for (let i = 0; i <= 14; i++) k.rod(cane, [-0.8 + i * 0.114, 0.28, -0.32], [-0.8 + i * 0.114, 0.84, -0.35], 0.009);
      for (const x of [-0.8, 0.8]) {
        k.rod(cane, [x, 0.6, -0.34], [x, 0.6, 0.32], 0.026);
        for (let i = 0; i <= 5; i++) k.rod(cane, [x, 0.28, -0.3 + i * 0.12], [x, 0.6, -0.3 + i * 0.12], 0.009);
      }
      put(rb(0.34, 0.3, 0.12, 0.05), cream, -0.44, 0.6, -0.2).rotation.set(-0.2, 0.15, 0.1);
      return [1.8, 0.92, 0.86];
    }
    case 'loveseat_velvet': {
      addContactShadow(g, 1.8, 0.95);
      k.legs(k.gold, 0.66, 0.26, 0.2, 0.022, 0.03, 0.014);
      put(rb(1.62, 0.14, 0.7, 0.06), k.cloth, 0, 0.26, -0.01);
      put(rb(1.5, 0.16, 0.64, 0.07), k.cloth, 0, 0.385, 0.02);
      // The back opens like a shell
      const n = 9;
      for (let i = 0; i < n; i++) {
        const t = -1 + (2 * i) / (n - 1);
        const h = 0.62 - Math.abs(t) * 0.26;
        const m = put(rb(0.2, h, 0.13, 0.06), k.cloth, t * 0.76, 0.32 + h / 2, -0.32 + t * t * 0.2);
        m.rotation.set(-0.1, -t * 0.55, -t * 0.16);
      }
      return [1.76, 0.95, 0.86];
    }
    case 'arm_rocker': {
      addContactShadow(g, 0.85, 1);
      for (const x of [-0.32, 0.32]) {
        const rail = put(new THREE.TorusGeometry(1.1, 0.022, 8, 28, 0.86), k.oak, x, 1.115, 0.02);
        rail.rotation.set(0, Math.PI / 2, 0);
        rail.rotateZ(-Math.PI / 2 - 0.43);
        for (const z of [-0.26, 0.26]) k.rod(k.oak, [x, 0.05, z], [x, 0.64, z * 1.05], 0.02);
        put(rb(0.06, 0.035, 0.66, 0.015), k.oak, x, 0.66, 0);
      }
      put(rb(0.62, 0.05, 0.58, 0.02), k.oak, 0, 0.38, 0);
      put(rb(0.58, 0.1, 0.56, 0.045), k.cloth, 0, 0.45, 0.01);
      for (let i = -3; i <= 3; i++) k.rod(k.oak, [i * 0.09, 0.4, -0.27], [i * 0.095, 1.08, -0.4], 0.012);
      put(rb(0.68, 0.1, 0.05, 0.02), k.oak, 0, 1.1, -0.405).rotation.x = -0.18;
      put(rb(0.5, 0.42, 0.09, 0.04), k.cloth, 0, 0.74, -0.28).rotation.x = -0.18;
      return [0.8, 1.15, 0.9];
    }
    case 'arm_wing': {
      addContactShadow(g, 0.95, 0.9);
      k.legs(k.dark, 0.3, 0.26, 0.2, 0.032, 0.02, 0.018);
      put(rb(0.78, 0.2, 0.68, 0.06), k.cloth, 0, 0.29, 0);
      put(rb(0.58, 0.14, 0.58, 0.06), k.cloth, 0, 0.43, 0.03);
      put(rb(0.72, 0.78, 0.15, 0.07), k.cloth, 0, 0.78, -0.3).rotation.x = -0.08;
      for (const s of [-1, 1]) {
        put(rb(0.12, 0.46, 0.34, 0.06), k.cloth, s * 0.36, 0.9, -0.19).rotation.y = s * 0.12;
        put(rb(0.13, 0.32, 0.64, 0.06), k.cloth, s * 0.36, 0.5, 0.02);
      }
      put(rb(0.34, 0.24, 0.1, 0.045), cream, 0, 0.62, -0.17).rotation.x = -0.15;
      return [0.88, 1.2, 0.86];
    }
    case 'arm_egg': {
      addContactShadow(g, 0.9, 0.9);
      put(cyl(0.26, 0.28, 0.03, 28), k.chrome, 0, 0.015, 0);
      put(cyl(0.03, 0.03, 0.26, 12), k.chrome, 0, 0.15, 0);
      const shellMat = applyDouble(k.enamel);
      const shell = put(new THREE.SphereGeometry(0.46, 32, 24, Math.PI * 0.94, Math.PI * 1.12, 0.12, Math.PI * 0.72), shellMat, 0, 0.7, 0.0);
      shell.scale.set(0.95, 1.05, 0.86);
      const bowl = put(new THREE.SphereGeometry(0.44, 32, 12, 0, Math.PI * 2, Math.PI * 0.62, Math.PI * 0.38), shellMat, 0, 0.66, 0.0);
      bowl.scale.set(0.98, 1, 0.88);
      put(cyl(0.34, 0.28, 0.14, 28), k.fabric('#f3ead8'), 0, 0.43, 0.02);
      put(rb(0.5, 0.5, 0.12, 0.06), k.fabric('#f3ead8'), 0, 0.78, -0.27).rotation.x = -0.12;
      return [0.88, 1.2, 0.84];
    }
    case 'arm_baron': {
      addContactShadow(g, 1, 0.95);
      const hide = leather(k);
      k.legs(k.dark, 0.32, 0.27, 0.08, 0.035);
      put(rb(0.86, 0.24, 0.76, 0.06), hide, 0, 0.21, 0);
      put(rb(0.56, 0.17, 0.6, 0.07), hide, 0, 0.415, 0.04);
      put(rb(0.8, 0.58, 0.2, 0.09), hide, 0, 0.62, -0.3);
      for (const x of [-0.36, 0.36]) {
        put(rb(0.18, 0.4, 0.76, 0.07), hide, x, 0.42, 0.01);
        put(cyl(0.1, 0.1, 0.76, 18), hide, x, 0.6, 0.01).rotation.x = Math.PI / 2;
      }
      const dot = makeStandard(k.shade(-0.12), 0.4);
      for (const x of [-0.2, 0, 0.2]) for (const y of [0.62, 0.78]) put(ball(0.016, 8), dot, x, y, -0.2, false);
      return [0.94, 0.95, 0.88];
    }

    // ---- Chairs at the table: the seat is 0.505 high ----
    case 'chair_stool':
      addContactShadow(g, 0.46, 0.46);
      k.legs(k.wood, 0.13, 0.13, 0.46, 0.022, 0.04, 0.017);
      put(cyl(0.19, 0.185, 0.045, 26), k.wood, 0, 0.482, 0);
      for (const y of [0.18]) k.rod(k.wood, [-0.155, y, 0], [0.155, y, 0], 0.01);
      return [0.44, 0.52, 0.44];
    case 'chair_shell': {
      addContactShadow(g, 0.55, 0.55);
      k.legs(k.oak, 0.14, 0.13, 0.44, 0.02, 0.06, 0.013);
      put(rb(0.43, 0.05, 0.42, 0.025), k.enamel, 0, 0.475, 0.0);
      const back = put(new THREE.CylinderGeometry(0.235, 0.21, 0.36, 28, 1, true, Math.PI * 0.62, Math.PI * 0.76), applyDouble(k.enamel), 0, 0.67, 0.0);
      back.scale.z = 0.98;
      return [0.5, 0.88, 0.5];
    }
    case 'chair_metal':
      addContactShadow(g, 0.5, 0.5);
      k.legs(k.metal, 0.16, 0.16, 0.48, 0.016, 0.03, 0.013);
      put(rb(0.4, 0.035, 0.4, 0.015), k.metal, 0, 0.488, 0);
      for (const x of [-0.17, 0.17]) k.rod(k.metal, [x, 0.48, -0.17], [x, 0.88, -0.22], 0.014);
      put(rb(0.38, 0.07, 0.03, 0.012), k.metal, 0, 0.87, -0.218);
      put(rb(0.1, 0.36, 0.02, 0.008), k.metal, 0, 0.68, -0.2).rotation.x = -0.12;
      k.rod(k.metal, [-0.17, 0.2, 0.17], [0.17, 0.2, 0.17], 0.009);
      return [0.46, 0.92, 0.5];
    case 'chair_scandi': {
      addContactShadow(g, 0.55, 0.55);
      k.legs(k.wood, 0.18, 0.17, 0.46, 0.022, 0.02, 0.016);
      put(rb(0.46, 0.035, 0.44, 0.02), k.wood, 0, 0.462, 0);
      put(rb(0.4, 0.045, 0.38, 0.02), makeStandard('#dcc79a', 0.95), 0, 0.484, 0.005);
      const hoop = put(new THREE.TorusGeometry(0.235, 0.02, 10, 30, Math.PI * 1.08), k.wood, 0, 0.8, -0.01);
      hoop.rotation.set(Math.PI / 2, 0, Math.PI * 0.96);
      for (const x of [-0.2, 0.2]) k.rod(k.wood, [x, 0.46, -0.17], [x * 1.02, 0.8, -0.12], 0.015);
      for (const x of [-0.07, 0.07]) k.rod(k.wood, [x * 0.5, 0.47, -0.2], [x, 0.8, -0.235], 0.01);
      return [0.52, 0.86, 0.52];
    }
    case 'chair_velvet':
      addContactShadow(g, 0.55, 0.55);
      k.legs(k.gold, 0.15, 0.14, 0.42, 0.014, 0.05, 0.01);
      put(rb(0.46, 0.1, 0.44, 0.045), k.cloth, 0, 0.455, 0.01);
      put(rb(0.36, 0.26, 0.05, 0.02), k.cloth, 0, 0.6, -0.19).rotation.x = -0.08;
      for (let i = -2; i <= 2; i++) {
        const m = put(rb(0.105, 0.44 - Math.abs(i) * 0.05, 0.075, 0.035), k.cloth, i * 0.098, 0.7 - Math.abs(i) * 0.025, -0.2 + i * i * 0.022);
        m.rotation.set(-0.08, -i * 0.2, 0);
      }
      return [0.52, 0.95, 0.52];
    case 'chair_royal':
      addContactShadow(g, 0.6, 0.58);
      k.legs(k.dark, 0.2, 0.18, 0.42, 0.028, 0.01, 0.018);
      put(rb(0.5, 0.06, 0.48, 0.02), k.dark, 0, 0.425, 0);
      put(rb(0.46, 0.08, 0.44, 0.04), k.cloth, 0, 0.47, 0.01);
      put(rb(0.5, 0.74, 0.06, 0.03), k.dark, 0, 0.82, -0.22);
      put(rb(0.4, 0.58, 0.06, 0.03), k.cloth, 0, 0.82, -0.2);
      for (const x of [-0.23, 0.23]) {
        put(ball(0.03, 12), k.gold, x, 1.2, -0.22);
        k.rod(k.dark, [x, 0.44, 0.16], [x, 0.66, 0.16], 0.018);
        put(rb(0.05, 0.035, 0.4, 0.015), k.dark, x, 0.67, -0.01);
      }
      return [0.56, 1.25, 0.54];
    case 'stool_wood':
      addContactShadow(g, 0.46, 0.46);
      k.legs(k.wood, 0.12, 0.12, 0.48, 0.022, 0.06, 0.018);
      put(rb(0.36, 0.045, 0.34, 0.02), k.wood, 0, 0.484, 0);
      for (const s of [-1, 1]) {
        k.rod(k.wood, [-0.15, 0.2, s * 0.15], [0.15, 0.2, s * 0.15], 0.012);
        k.rod(k.wood, [s * 0.15, 0.24, -0.15], [s * 0.15, 0.24, 0.15], 0.012);
      }
      return [0.44, 0.52, 0.44];
    case 'stool_velvet':
      addContactShadow(g, 0.46, 0.46);
      put(cyl(0.2, 0.22, 0.02, 28), k.gold, 0, 0.012, 0);
      put(cyl(0.024, 0.024, 0.42, 12), k.gold, 0, 0.22, 0);
      put(new THREE.TorusGeometry(0.14, 0.01, 8, 24), k.gold, 0, 0.17, 0).rotation.x = Math.PI / 2;
      put(cyl(0.21, 0.19, 0.09, 28), k.cloth, 0, 0.46, 0);
      put(new THREE.CylinderGeometry(0.215, 0.205, 0.22, 26, 1, true, Math.PI * 0.66, Math.PI * 0.68), applyDouble(k.cloth), 0, 0.6, 0);
      return [0.46, 0.74, 0.46];
  }
  return null;
}
const applyDouble = <T extends THREE.Material>(m: T): T => {
  m.side = THREE.DoubleSide;
  return m;
};
/** Shiny and a little worn */
const leather = (k: Kit) => {
  const m = k.cloth as THREE.MeshPhysicalMaterial;
  m.map = null;
  m.bumpMap = null;
  m.normalMap = null;
  m.roughness = 0.42;
  m.sheen = 0;
  m.clearcoat = 0.25;
  m.clearcoatRoughness = 0.5;
  return m;
};

/** Tops of the tables one can put things on are listed in data/surfaces.ts */
function tables(g: THREE.Group, k: Kit, id: string, dyn?: FurnitureDynamicState): V3 | null {
  const { put } = k;
  const meal = dyn?.servedMeal && dyn.servedMeal.servingsLeft > 0 ? dyn.servedMeal : undefined;
  switch (id) {
    case 'table_square':
      addContactShadow(g, 1, 1);
      put(rb(0.9, 0.05, 0.9, 0.015), k.wood, 0, 0.745, 0);
      put(rb(0.78, 0.07, 0.78, 0.01), k.wood, 0, 0.69, 0);
      k.legs(k.wood, 0.37, 0.37, 0.7, 0.032, 0, 0.022);
      break;
    case 'table_round':
      addContactShadow(g, 1, 1);
      put(cyl(0.47, 0.46, 0.045, 48), k.wood, 0, 0.748, 0);
      put(cyl(0.05, 0.075, 0.66, 18), k.wood, 0, 0.39, 0);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        k.rod(k.wood, [Math.cos(a) * 0.3, 0.02, Math.sin(a) * 0.3], [Math.cos(a) * 0.03, 0.2, Math.sin(a) * 0.03], 0.024, 0.03);
      }
      break;
    case 'table_glass':
      addContactShadow(g, 1, 1);
      put(cyl(0.47, 0.47, 0.022, 48), k.glass('#cfe9f2', 0.42), 0, 0.76, 0);
      put(new THREE.TorusGeometry(0.47, 0.012, 8, 48), k.metal, 0, 0.76, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        k.rod(k.metal, [Math.cos(a) * 0.27, 0, Math.sin(a) * 0.27], [Math.cos(a + 1.3) * 0.27, 0.75, Math.sin(a + 1.3) * 0.27], 0.009);
      }
      put(new THREE.TorusGeometry(0.27, 0.012, 8, 40), k.metal, 0, 0.012, 0).rotation.x = Math.PI / 2;
      break;
    case 'table_round_big':
      addContactShadow(g, 2, 2);
      put(cyl(0.92, 0.9, 0.05, 64), k.wood, 0, 0.745, 0);
      put(cyl(0.3, 0.3, 0.016, 40), makeStandard(k.shade(0.08), 0.5), 0, 0.775, 0);
      put(cyl(0.12, 0.2, 0.64, 24), k.wood, 0, 0.4, 0);
      put(cyl(0.42, 0.46, 0.06, 36), k.wood, 0, 0.03, 0);
      break;
    case 'table_rect':
      addContactShadow(g, 1.95, 1);
      put(rb(1.84, 0.05, 0.9, 0.018), k.wood, 0, 0.745, 0);
      put(rb(1.6, 0.06, 0.7, 0.01), k.wood, 0, 0.69, 0);
      k.legs(k.wood, 0.78, 0.33, 0.7, 0.036, 0.05, 0.022);
      break;
    case 'table_rect_long':
      addContactShadow(g, 2.95, 1);
      for (const z of [-0.3, 0, 0.3]) put(rb(2.84, 0.055, 0.294, 0.012), k.wood, 0, 0.745, z);
      for (const x of [-1.05, 1.05]) {
        k.rod(k.wood, [x, 0, -0.34], [x, 0.71, 0.26], 0.036);
        k.rod(k.wood, [x, 0, 0.34], [x, 0.71, -0.26], 0.036);
      }
      put(rb(2.1, 0.07, 0.06, 0.015), k.wood, 0, 0.36, 0);
      break;
    case 'table_marble': {
      addContactShadow(g, 1.95, 1);
      const stone = marble(k);
      put(rb(1.84, 0.045, 0.9, 0.02), stone, 0, 0.75, 0);
      for (const x of [-0.5, 0.5]) {
        put(cyl(0.2, 0.2, 0.7, 28), k.gold, x, 0.38, 0);
        for (let i = 0; i < 14; i++) put(cyl(0.012, 0.012, 0.7, 6), k.gold, x + Math.cos((i / 14) * Math.PI * 2) * 0.2, 0.38, Math.sin((i / 14) * Math.PI * 2) * 0.2, false);
        put(cyl(0.27, 0.29, 0.04, 32), k.gold, x, 0.02, 0);
      }
      break;
    }
    case 'dining_table_long':
      addContactShadow(g, 1.9, 0.95);
      put(rb(1.8, 0.06, 0.86, 0.02), k.wood, 0, 0.74, 0);
      k.legs(k.wood, 0.8, 0.36, 0.72, 0.035);
      put(rb(1.2, 0.01, 0.3, 0.005), k.fabric('#e9e2d6'), 0, 0.775, 0);
      break;
    default:
      return null;
  }
  const w = id === 'table_rect_long' ? 2.86 : /rect|marble|long/.test(id) ? 1.86 : id === 'table_round_big' ? 1.86 : 0.92;
  if (meal) addServedMealDisplay(g, meal, 0.785, 0, 0, w > 1);
  return [w, 0.9, id === 'table_round_big' ? 1.86 : 0.92];
}
export function marble(k: Kit) {
  const m = k.enamel as THREE.MeshPhysicalMaterial;
  m.roughness = 0.18;
  m.map = veins();
  return m;
}
let veinMap: THREE.CanvasTexture | undefined;
function veins() {
  if (veinMap) return veinMap;
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const x = c.getContext('2d')!;
  x.fillStyle = '#ffffff';
  x.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 16; i++) {
    x.strokeStyle = `rgba(90,96,110,${0.1 + (i % 4) * 0.07})`;
    x.lineWidth = 0.6 + (i % 3) * 0.9;
    x.beginPath();
    let px = (i * 53) % 256;
    let py = 0;
    x.moveTo(px, py);
    while (py < 256) {
      px += Math.sin(i * 7.3 + py * 0.05) * 16 + 7;
      py += 17;
      x.lineTo(px, py);
    }
    x.stroke();
  }
  veinMap = new THREE.CanvasTexture(c);
  veinMap.colorSpace = THREE.SRGBColorSpace;
  veinMap.wrapS = veinMap.wrapT = THREE.RepeatWrapping;
  return veinMap;
}

/** Small tables, cupboards and rugs */
function household(g: THREE.Group, k: Kit, id: string): V3 | null {
  const { put } = k;
  switch (id) {
    case 'coffee_glass':
      addContactShadow(g, 0.9, 0.9);
      put(cyl(0.4, 0.4, 0.02, 40), k.glass('#cfe9f2', 0.42), 0, 0.4, 0);
      put(new THREE.TorusGeometry(0.4, 0.012, 8, 44), k.metal, 0, 0.4, 0).rotation.x = Math.PI / 2;
      put(new THREE.TorusGeometry(0.3, 0.01, 8, 40), k.metal, 0, 0.012, 0).rotation.x = Math.PI / 2;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + 0.4;
        k.rod(k.metal, [Math.cos(a) * 0.3, 0.01, Math.sin(a) * 0.3], [Math.cos(a) * 0.4, 0.4, Math.sin(a) * 0.4], 0.01);
      }
      return [0.84, 0.5, 0.84];
    case 'coffee_stump': {
      addContactShadow(g, 0.85, 0.85);
      put(cyl(0.36, 0.38, 0.38, 22), makeStandard('#6b4a2e', 0.95), 0, 0.2, 0);
      put(cyl(0.355, 0.36, 0.022, 22), k.wood, 0, 0.4, 0);
      const line = makeStandard(k.shade(-0.14), 0.8);
      for (const r of [0.08, 0.15, 0.22, 0.29]) put(new THREE.TorusGeometry(r, 0.004, 4, 36), line, 0, 0.411, 0, false).rotation.x = Math.PI / 2;
      return [0.78, 0.5, 0.78];
    }
    case 'coffee_marble': {
      addContactShadow(g, 0.95, 0.85);
      put(rb(0.88, 0.05, 0.72, 0.02), marble(k), 0, 0.385, 0);
      for (const x of [-0.26, 0.26]) {
        k.rod(k.gold, [x, 0, -0.26], [x, 0.36, 0.26], 0.018);
        k.rod(k.gold, [x, 0, 0.26], [x, 0.36, -0.26], 0.018);
      }
      k.rod(k.gold, [-0.26, 0.18, 0], [0.26, 0.18, 0], 0.012);
      return [0.9, 0.5, 0.76];
    }
    case 'night_scandi':
      addContactShadow(g, 0.55, 0.5);
      k.legs(k.oak, 0.18, 0.15, 0.24, 0.02, 0.03, 0.013);
      for (const y of [0.24, 0.52]) put(rb(0.48, 0.028, 0.42, 0.01), k.wood, 0, y, 0);
      for (const x of [-0.227, 0.227]) put(rb(0.028, 0.28, 0.42, 0.01), k.wood, x, 0.38, 0);
      put(rb(0.45, 0.28, 0.02, 0.005), k.wood, 0, 0.38, -0.2);
      put(rb(0.2, 0.04, 0.28, 0.01), makeStandard('#2f6f5e', 0.7), -0.06, 0.275, 0.02);
      put(rb(0.18, 0.035, 0.26, 0.01), makeStandard('#e07a5f', 0.7), -0.05, 0.312, 0.02);
      return [0.5, 0.6, 0.46];
    case 'night_round':
      addContactShadow(g, 0.55, 0.55);
      put(cyl(0.225, 0.225, 0.46, 32), k.enamel, 0, 0.27, 0);
      for (let i = 0; i < 26; i++) put(cyl(0.014, 0.014, 0.44, 6), k.enamel, Math.cos((i / 26) * Math.PI * 2) * 0.225, 0.27, Math.sin((i / 26) * Math.PI * 2) * 0.225, false);
      put(cyl(0.245, 0.245, 0.03, 36), k.gold, 0, 0.515, 0);
      put(cyl(0.21, 0.21, 0.04, 32), k.gold, 0, 0.02, 0);
      put(ball(0.018, 10), k.gold, 0, 0.36, 0.245);
      return [0.5, 0.58, 0.5];
    case 'wardrobe_white':
      addContactShadow(g, 1.95, 0.85);
      put(rb(1.76, 1.86, 0.62, 0.02), k.wood, 0, 1.0, 0);
      put(rb(1.88, 0.08, 0.72, 0.03), k.wood, 0, 1.96, 0);
      put(rb(1.82, 0.05, 0.68, 0.02), k.wood, 0, 1.9, 0);
      put(rb(1.8, 0.1, 0.66, 0.02), k.wood, 0, 0.06, 0);
      for (const x of [-0.58, 0, 0.58]) {
        put(rb(0.56, 1.66, 0.03, 0.01), k.wood, x, 1.0, 0.315);
        for (const [y, h] of [[1.4, 0.7], [0.55, 0.62]]) {
          put(rb(0.4, h, 0.012, 0.005), makeWoodMat(k.shade(-0.05), 4, 0.3), x, y, 0.332);
        }
        put(ball(0.02, 10), k.gold, x + (x > 0.1 ? -0.23 : 0.23), 0.98, 0.35);
      }
      return [1.88, 2.0, 0.76];
    case 'wardrobe_mirror':
      addContactShadow(g, 1.95, 0.85);
      put(rb(1.84, 1.98, 0.62, 0.015), k.wood, 0, 0.99, -0.02);
      for (const [x, z] of [[-0.44, 0.32], [0.44, 0.3]]) {
        put(rb(0.9, 1.84, 0.025, 0.006), k.black, x, 0.97, z);
        put(new THREE.BoxGeometry(0.84, 1.78, 0.01), k.mirror, x, 0.97, z + 0.012);
      }
      put(rb(1.7, 0.025, 0.03, 0.008), k.glow('#ffe8bf', 0.8), 0, 1.94, 0.31, false);
      return [1.88, 2.02, 0.74];
    case 'chest_retro':
      addContactShadow(g, 1.0, 0.6);
      k.legs(k.dark, 0.36, 0.17, 0.24, 0.026, 0.06, 0.014);
      put(rb(0.96, 0.66, 0.48, 0.03), k.wood, 0, 0.57, 0);
      for (const y of [0.37, 0.57, 0.77]) {
        put(rb(0.88, 0.17, 0.012, 0.005), makeWoodMat(k.shade(0.05), 4, 0.35), 0, y, 0.242);
        for (const x of [-0.24, 0.24]) put(cyl(0.022, 0.022, 0.016, 14), k.gold, x, y, 0.255).rotation.x = Math.PI / 2;
      }
      return [0.98, 0.95, 0.54];
    case 'rug_cozy':
      for (const [w, m, y] of [[1.86, k.cloth, 0.018], [1.52, k.fabric('#f3ead8'), 0.021], [1.06, k.cloth, 0.024]] as const) put(rb(w, 0.03, w, 0.01), m, 0, y, 0, false);
      return [1.92, 0.25, 1.92];
    case 'rug_round': {
      for (const [r, c, y] of [[0.94, null, 0.016], [0.74, '#f3ead8', 0.019], [0.54, null, 0.022], [0.3, '#f3ead8', 0.025]] as const)
        put(cyl(r, r, 0.022, 56), c ? k.fabric(c) : k.cloth, 0, y, 0, false);
      return [1.9, 0.2, 1.9];
    }
    case 'rug_stripes': {
      const cream = k.fabric('#f3ead8');
      for (let i = 0; i < 9; i++) put(rb(1.5, 0.028, 0.2, 0.006), i % 2 ? cream : k.cloth, 0, 0.018, -0.8 + i * 0.2, false);
      for (let i = 0; i < 15; i++) for (const z of [-0.94, 0.94]) put(rb(0.03, 0.012, 0.08, 0.005), cream, -0.7 + i * 0.1, 0.014, z, false);
      return [1.55, 0.2, 1.92];
    }
    case 'rug_fluffy': {
      put(rb(1.8, 0.05, 1.8, 0.025), k.cloth, 0, 0.03, 0, false);
      const tuft = new THREE.InstancedMesh(new THREE.ConeGeometry(0.03, 0.045, 5), k.cloth, 420);
      const m = new THREE.Matrix4();
      const q = new THREE.Quaternion();
      for (let i = 0; i < 420; i++) {
        const a = (Math.sin(i * 12.9898) * 43758.5453) % 1;
        const b = (Math.sin(i * 78.233) * 43758.5453) % 1;
        q.setFromEuler(new THREE.Euler(a * 0.5, 0, b * 0.5));
        m.compose(new THREE.Vector3(a * 0.88, 0.066, b * 0.88), q, new THREE.Vector3(1, 1, 1));
        tuft.setMatrixAt(i, m);
      }
      tuft.receiveShadow = true;
      g.add(tuft);
      return [1.86, 0.2, 1.86];
    }
    case 'rug_persian': {
      const cream = k.fabric('#ead9b8');
      const deep = k.fabric(k.shade(-0.1));
      for (const [s, m, y] of [[1.9, k.cloth, 0.015], [1.72, cream, 0.018], [1.64, deep, 0.021], [1.34, cream, 0.024], [1.28, k.cloth, 0.027]] as const) put(rb(s, 0.022, s, 0.006), m, 0, y, 0, false);
      const diamond = (x: number, z: number, r: number, mat: THREE.Material, y: number) => (put(cyl(r, r, 0.02, 4), mat, x, y, z, false));
      diamond(0, 0, 0.52, cream, 0.031);
      diamond(0, 0, 0.44, deep, 0.034);
      diamond(0, 0, 0.22, cream, 0.037);
      for (const x of [-0.44, 0.44]) for (const z of [-0.44, 0.44]) diamond(x, z, 0.12, cream, 0.031);
      for (let i = -3; i <= 3; i++) for (const s of [-0.75, 0.75]) {
        diamond(i * 0.21, s, 0.05, cream, 0.025);
        diamond(s, i * 0.21, 0.05, cream, 0.025);
      }
      return [1.92, 0.2, 1.92];
    }
  }
  return null;
}

/** Kitchen, bathroom and screens */
function machines(g: THREE.Group, k: Kit, id: string, dyn?: FurnitureDynamicState): V3 | null {
  const { put } = k;
  const cooks = dyn?.activeCookingColor;
  const burner = (x: number, z: number, hot: boolean, y = 0.915) =>
    put(cyl(0.1, 0.11, 0.022, 20), hot ? makeStandard('#ea580c', 0.25, 0.1, { emissive: '#fb923c', emissiveIntensity: 1.55 }) : k.black, x, y, z);
  switch (id) {
    case 'fridge_plain':
      addContactShadow(g, 0.95, 0.9);
      put(rb(0.76, 1.56, 0.74, 0.03), k.metal, 0, 0.8, 0);
      put(new THREE.BoxGeometry(0.75, 0.014, 0.02), k.black, 0, 1.12, 0.365);
      for (const [y, h] of [[1.24, 0.18], [0.94, 0.26]]) put(rb(0.025, h, 0.035, 0.008), k.black, -0.31, y, 0.385);
      return [0.86, 1.6, 0.86];
    case 'fridge_retro':
      addContactShadow(g, 1, 0.96);
      k.legs(k.chrome, 0.3, 0.28, 0.1, 0.03);
      put(rb(0.84, 1.62, 0.78, 0.13), k.enamel, 0, 0.9, 0);
      put(rb(0.8, 1.06, 0.06, 0.03), k.enamel, 0, 1.12, 0.385);
      put(rb(0.8, 0.42, 0.06, 0.03), k.enamel, 0, 0.34, 0.385);
      for (const y of [1.0, 0.44]) {
        put(cyl(0.018, 0.018, 0.24, 12), k.chrome, -0.31, y, 0.45);
        for (const d of [-0.1, 0.1]) k.rod(k.chrome, [-0.31, y + d, 0.41], [-0.31, y + d, 0.45], 0.012);
      }
      put(rb(0.26, 0.05, 0.02, 0.01), k.chrome, 0.16, 1.5, 0.42);
      return [0.92, 1.76, 0.9];
    case 'fridge_french':
      addContactShadow(g, 1.02, 0.98);
      put(rb(0.92, 1.88, 0.8, 0.02), k.metal, 0, 0.95, -0.02);
      for (const x of [-0.23, 0.23]) {
        put(rb(0.45, 1.16, 0.05, 0.015), k.metal, x, 1.29, 0.4);
        put(cyl(0.014, 0.014, 0.76, 12), k.chrome, Math.sign(x) * 0.05, 1.24, 0.46);
      }
      for (const [y, h] of [[0.52, 0.3], [0.2, 0.3]]) {
        put(rb(0.91, h, 0.05, 0.015), k.metal, 0, y, 0.4);
        put(cyl(0.014, 0.014, 0.66, 12), k.chrome, 0, y + 0.09, 0.46).rotation.z = Math.PI / 2;
      }
      put(rb(0.2, 0.34, 0.015, 0.01), makeMetalMat('#0f172a', 0.2), -0.24, 1.42, 0.425);
      put(rb(0.12, 0.03, 0.006, 0.003), k.glow('#7dd3fc', 0.8), -0.24, 1.54, 0.434, false);
      return [0.95, 1.92, 0.92];
    case 'fridge_glass': {
      addContactShadow(g, 1.02, 0.98);
      put(rb(0.92, 0.42, 0.78, 0.015), k.metal, 0, 0.23, -0.01);
      put(rb(0.92, 0.12, 0.78, 0.015), k.metal, 0, 1.86, -0.01);
      put(rb(0.92, 1.4, 0.05, 0.01), k.metal, 0, 1.12, -0.375);
      for (const x of [-0.44, 0.44]) put(rb(0.045, 1.4, 0.78, 0.01), k.metal, x, 1.12, -0.01);
      put(new THREE.BoxGeometry(0.82, 1.34, 0.01), k.glow('#e8f6ff', 0.55), 0, 1.12, -0.33, false);
      const food = ['#ef4444', '#22c55e', '#f59e0b', '#f8fafc', '#a16207', '#7c3aed'];
      [0.48, 0.8, 1.12, 1.44].forEach((y, r) => {
        put(rb(0.82, 0.015, 0.56, 0.004), k.white, 0, y, -0.02);
        for (let i = 0; i < 5; i++) {
          const m = makeStandard(food[(i + r * 2) % 6], 0.5);
          const h = 0.1 + ((i * 3 + r) % 4) * 0.035;
          put((i + r) % 2 ? cyl(0.045, 0.05, h, 12) : rb(0.11, h, 0.12, 0.02), m, -0.3 + i * 0.15, y + 0.01 + h / 2, 0.08);
        }
      });
      for (const x of [-0.22, 0.22]) {
        put(new THREE.BoxGeometry(0.4, 1.36, 0.014), k.glass('#dff4ff', 0.18), x, 1.12, 0.39, false);
        put(cyl(0.012, 0.012, 0.7, 12), k.chrome, Math.sign(x) * 0.05, 1.12, 0.43);
      }
      return [0.95, 1.94, 0.92];
    }
    case 'stove_plain':
      addContactShadow(g, 0.95, 0.9);
      put(rb(0.8, 0.88, 0.76, 0.015), k.enamel, 0, 0.45, 0);
      put(rb(0.8, 0.02, 0.76, 0.006), k.enamel, 0, 0.9, 0);
      [[-0.2, -0.17], [0.2, -0.17], [-0.2, 0.18], [0.22, 0.18]].forEach(([x, z], i) => burner(x, z, !!cooks && i === 3, 0.918));
      put(rb(0.6, 0.36, 0.02, 0.01), k.black, 0, 0.42, 0.385);
      put(cyl(0.012, 0.012, 0.56, 10), k.chrome, 0, 0.65, 0.41).rotation.z = Math.PI / 2;
      for (let i = 0; i < 5; i++) put(cyl(0.022, 0.022, 0.03, 12), k.black, -0.26 + i * 0.13, 0.8, 0.39).rotation.x = Math.PI / 2;
      if (cooks) addSizzle(g, cooks);
      return [0.9, 1.05, 0.9];
    case 'stove_retro':
      addContactShadow(g, 1, 0.96);
      k.legs(k.chrome, 0.34, 0.32, 0.1, 0.03);
      put(rb(0.9, 0.78, 0.82, 0.06), k.enamel, 0, 0.49, 0);
      put(rb(0.92, 0.04, 0.84, 0.015), k.chrome, 0, 0.89, 0);
      [[-0.22, -0.16], [0.22, -0.16], [-0.22, 0.18], [0.22, 0.18]].forEach(([x, z], i) => burner(x, z, !!cooks && i === 3));
      for (const x of [-0.215, 0.215]) {
        put(rb(0.38, 0.4, 0.03, 0.03), k.enamel, x, 0.38, 0.415);
        put(rb(0.24, 0.16, 0.012, 0.02), k.black, x, 0.4, 0.43);
        put(cyl(0.012, 0.012, 0.26, 10), k.gold, x, 0.55, 0.45).rotation.z = Math.PI / 2;
      }
      for (let i = 0; i < 5; i++) put(cyl(0.028, 0.03, 0.03, 16), k.gold, -0.28 + i * 0.14, 0.73, 0.42).rotation.x = Math.PI / 2;
      put(rb(0.9, 0.3, 0.06, 0.05), k.enamel, 0, 1.04, -0.38);
      put(cyl(0.07, 0.07, 0.02, 24), k.white, 0, 1.07, -0.345).rotation.x = Math.PI / 2;
      if (cooks) addSizzle(g, cooks);
      return [0.95, 1.2, 0.92];
    case 'stove_glass': {
      addContactShadow(g, 1, 0.96);
      put(rb(0.92, 0.84, 0.84, 0.012), k.wood, 0, 0.44, 0);
      put(rb(0.94, 0.05, 0.88, 0.01), makeCeramicMat('#e7e5e4'), 0, 0.88, 0);
      put(rb(0.78, 0.012, 0.62, 0.004), makeMetalMat('#0b0f18', 0.08), 0, 0.91, 0.02);
      [[-0.2, -0.13, 0.11], [0.2, -0.13, 0.09], [-0.2, 0.17, 0.09], [0.22, 0.18, 0.12]].forEach(([x, z, r], i) =>
        put(new THREE.TorusGeometry(r, 0.005, 6, 36), cooks && i === 3 ? k.glow('#f97316', 1.6) : makeStandard('#64748b', 0.4), x, 0.918, z, false).rotation.set(Math.PI / 2, 0, 0)
      );
      put(rb(0.66, 0.42, 0.02, 0.008), makeMetalMat('#0b0f18', 0.1), 0, 0.42, 0.42);
      put(cyl(0.01, 0.01, 0.56, 10), k.chrome, 0, 0.68, 0.45).rotation.z = Math.PI / 2;
      put(rb(0.18, 0.025, 0.006, 0.003), k.glow('#7dd3fc', 0.8), 0, 0.58, 0.432, false);
      if (cooks) addSizzle(g, cooks);
      return [0.95, 1.0, 0.92];
    }
    case 'stove_chef': {
      addContactShadow(g, 1.02, 0.98);
      put(rb(0.94, 0.82, 0.84, 0.012), k.metal, 0, 0.48, 0);
      put(rb(0.96, 0.04, 0.88, 0.01), k.black, 0, 0.89, 0);
      for (const x of [-0.3, 0, 0.24]) for (const z of [-0.18, 0.18]) burner(x, z, !!cooks && x === 0.24 && z > 0).scale.set(0.85, 1, 0.85);
      for (const x of [-0.3, 0, 0.3]) for (const d of [-0.12, 0.12]) put(rb(0.014, 0.014, 0.76, 0.004), k.black, x + d * 0.9, 0.932, 0);
      put(rb(0.8, 0.42, 0.02, 0.01), makeMetalMat('#0b0f18', 0.12), 0, 0.38, 0.425);
      put(cyl(0.016, 0.016, 0.76, 12), k.chrome, 0, 0.64, 0.46).rotation.z = Math.PI / 2;
      for (let i = 0; i < 6; i++) put(cyl(0.028, 0.03, 0.036, 16), makeStandard('#b91c1c', 0.35), -0.35 + i * 0.14, 0.77, 0.43).rotation.x = Math.PI / 2;
      put(rb(0.94, 0.7, 0.03, 0.006), k.metal, 0, 1.24, -0.42);
      // The hood
      const hood = put(new THREE.CylinderGeometry(0.24, 0.66, 0.26, 4, 1), k.metal, 0, 1.72, -0.14);
      hood.rotation.y = Math.PI / 4;
      hood.scale.z = 0.72;
      hood.scale.x = 0.98;
      put(rb(0.32, 0.5, 0.26, 0.01), k.metal, 0, 2.08, -0.24);
      put(rb(0.6, 0.01, 0.06, 0.004), k.glow('#fff1c9', 0.7), 0, 1.585, -0.1, false);
      if (cooks) addSizzle(g, cooks);
      return [0.96, 2.2, 0.92];
    }
    case 'toilet_smart': {
      addContactShadow(g, 0.62, 0.78);
      put(rb(0.4, 0.4, 0.62, 0.12), k.enamel, 0, 0.22, 0.03);
      put(rb(0.43, 0.06, 0.52, 0.03), k.enamel, 0, 0.45, 0.08);
      put(rb(0.44, 0.012, 0.54, 0.006), k.glow('#67e8f9', 0.7), 0, 0.415, 0.08, false);
      put(rb(0.42, 0.42, 0.06, 0.03), k.enamel, 0, 0.68, -0.2).rotation.x = -0.1;
      put(rb(0.4, 0.2, 0.16, 0.05), k.enamel, 0, 0.5, -0.26);
      put(rb(0.07, 0.1, 0.012, 0.01), makeMetalMat('#0f172a', 0.15), 0.2, 0.56, -0.16);
      return [0.6, 0.95, 0.78];
    }
    case 'sink_stone': {
      addContactShadow(g, 0.95, 0.7);
      put(rb(0.86, 0.5, 0.52, 0.015), k.wood, 0, 0.5, -0.08);
      k.legs(k.black, 0.4, 0.22, 0.27, 0.016, 0, 0.016, -0.08);
      put(rb(0.9, 0.05, 0.58, 0.012), makeCeramicMat('#cfc8bc'), 0, 0.77, -0.08);
      const bowl = put(new THREE.SphereGeometry(0.22, 32, 14, 0, Math.PI * 2, Math.PI * 0.5, Math.PI * 0.42), applyDouble(makeStandard('#7d766b', 0.6)), 0, 0.93, -0.04);
      bowl.scale.y = 0.72;
      put(cyl(0.19, 0.19, 0.008, 28), makeStandard('#9bd3ea', 0.1), 0, 0.87, -0.04, false);
      k.rod(k.gold, [0, 0.79, -0.28], [0, 1.06, -0.28], 0.014);
      k.rod(k.gold, [0, 1.06, -0.28], [0, 1.04, -0.12], 0.012);
      put(cyl(0.36, 0.36, 0.02, 48), k.glow('#fff3d6', 0.7), 0, 1.5, -0.35, false).rotation.x = Math.PI / 2;
      put(cyl(0.33, 0.33, 0.026, 48), k.mirror, 0, 1.5, -0.345).rotation.x = Math.PI / 2;
      return [0.9, 1.9, 0.75];
    }
    case 'tv_small': {
      addContactShadow(g, 1.3, 0.7);
      k.legs(k.dark, 0.5, 0.16, 0.3, 0.024, 0.04, 0.014);
      put(rb(1.2, 0.24, 0.46, 0.02), k.wood, 0, 0.4, 0);
      put(rb(0.82, 0.62, 0.4, 0.06), k.wood, 0, 0.84, -0.03);
      put(rb(0.62, 0.5, 0.03, 0.05), k.black, -0.07, 0.85, 0.17);
      addTvScreen(g, 0.54, 0.42, 0.85, 0.182);
      g.children[g.children.length - 1].position.x = -0.07;
      for (const y of [0.98, 0.86]) put(cyl(0.028, 0.028, 0.03, 14), k.gold, 0.33, y, 0.18).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) k.rod(k.chrome, [0, 1.15, -0.05], [s * 0.26, 1.52, -0.05], 0.006);
      return [1.3, 1.5, 0.7];
    }
    case 'tv_cinema': {
      addContactShadow(g, 2, 0.72);
      put(rb(1.94, 0.3, 0.46, 0.015), k.wood, 0, 0.22, 0);
      put(rb(1.8, 0.012, 0.02, 0.004), k.glow('#8b5cf6', 1.1), 0, 0.06, 0.225, false);
      put(rb(1.94, 1.1, 0.045, 0.012), k.black, 0, 1.12, -0.06);
      put(rb(1.8, 0.98, 0.01, 0.004), k.glow('#6366f1', 0.7), 0, 1.12, -0.09, false);
      addTvScreen(g, 1.9, 1.05, 1.12, -0.03);
      put(rb(1.0, 0.07, 0.1, 0.03), k.black, 0, 0.41, 0.08);
      for (const x of [-0.85, 0.85]) {
        put(rb(0.16, 0.16, 0.2, 0.02), k.black, x, 0.45, 0.02);
        put(cyl(0.055, 0.055, 0.01, 20), k.chrome, x, 0.45, 0.123).rotation.x = Math.PI / 2;
      }
      return [1.96, 1.7, 0.7];
    }
  }
  return null;
}

export function buildVariant(id: string, color: string, aniso: number, dyn?: FurnitureDynamicState, finish?: MaterialFinishId): THREE.Group | null {
  const sleep = bed(id, color, aniso, finish);
  if (sleep) return sleep;
  // Models that keep the body of the base piece
  const over = (base: string, gone: number[], add: (k: Kit, g: THREE.Group) => void) => {
    const g = without(base, color, aniso, dyn, finish, gone);
    add(kit(g, color, aniso, finish), g);
    return g;
  };
  if (/^fridge_/.test(id) && id !== 'fridge_smart' && dyn?.isOpen) return buildFurnitureModel('fridge_smart', color, aniso, dyn, finish);
  switch (id) {
    case 'sofa_corner_lux':
      return over('sofa_lshape', [], (k) => {
        for (const [x, z, ry] of [[0.5, -0.8, 0], [0.02, -0.8, 0], [-0.46, -0.8, 0]]) k.put(rb(0.44, 0.2, 0.15, 0.06), k.cloth, x, 0.95, z).rotation.y = ry;
        k.put(rb(1.7, 0.02, 0.02, 0.006), k.glow('#ffe3b0', 0.9), 0.05, 0.1, -0.06, false);
        k.put(rb(0.02, 0.02, 1.0, 0.006), k.glow('#ffe3b0', 0.9), -0.05, 0.1, 0.38, false);
        for (const [x, z] of [[0.82, -0.12], [0.82, -0.84], [-0.84, 0.84], [-0.1, 0.84]]) k.put(cyl(0.022, 0.018, 0.1, 10), k.gold, x, 0.05, z);
        k.put(rb(0.4, 0.36, 0.15, 0.07), k.fabric(k.shade(0.14)), 0.12, 0.62, -0.6).rotation.set(-0.15, 0.15, 0.1);
      });
    case 'shower_plain':
      return over('shower_cabin', [2, 3, 4, 5, 6], (k) => {
        k.put(new THREE.BoxGeometry(0.86, 1.88, 0.03), k.white, 0, 1.04, -0.435);
        for (const x of [-0.42, 0.42]) k.rod(k.chrome, [x, 1.98, -0.42], [x, 1.98, 0.42], 0.012);
        k.rod(k.chrome, [-0.42, 1.98, 0.42], [0.42, 1.98, 0.42], 0.012);
        const curtain = makeStandard(color, 0.8, 0, { side: THREE.DoubleSide });
        for (let i = 0; i < 12; i++) {
          k.put(cyl(0.036, 0.042, 1.72, 8), curtain, -0.42 + (i % 2 ? 0.014 : -0.014), 1.08, -0.38 + i * 0.07);
          if (i < 4) k.put(cyl(0.036, 0.042, 1.72, 8), curtain, 0.42 + (i % 2 ? 0.014 : -0.014), 1.08, -0.38 + i * 0.07);
        }
      });
    case 'shower_rain':
      return over('shower_cabin', [2, 5, 6, 7, 8], (k) => {
        const tone = [color, k.shade(0.05), k.shade(-0.05)];
        for (let y = 0; y < 8; y++) for (let x = 0; x < 3; x++) k.put(rb(0.284, 0.23, 0.04, 0.006), makeStandard(tone[(x * 2 + y) % 3], 0.75), -0.286 + x * 0.286, 0.24 + y * 0.235, -0.43);
        for (const x of [-0.43, 0.43]) k.put(cyl(0.012, 0.012, 1.88, 8), k.gold, x, 1.05, 0.43);
        k.rod(k.gold, [0, 2.02, -0.41], [0, 2.02, -0.1], 0.014);
        k.put(rb(0.36, 0.022, 0.36, 0.008), k.gold, 0, 1.97, -0.06);
        k.put(rb(0.22, 0.02, 0.1, 0.006), k.gold, 0.26, 1.1, -0.37);
        k.put(cyl(0.024, 0.024, 0.12, 12), makeCeramicMat('#2f6f5e'), 0.2, 1.17, -0.37);
        k.put(cyl(0.024, 0.024, 0.09, 12), makeCeramicMat('#e2d4be'), 0.28, 1.155, -0.37);
      });
    case 'bath_claw':
      return over('bathtub_spa', [8, 9, 10], (k) => {
        const rim = k.put(new RoundedBoxGeometry(1.86, 0.05, 0.94, 4, 0.025), k.white, 0, 0.58, 0);
        rim.visible = false;
        for (const [w, d, x, z] of [[1.88, 0.13, 0, -0.4], [1.88, 0.13, 0, 0.4], [0.14, 0.9, -0.85, 0], [0.14, 0.9, 0.85, 0]]) k.put(rb(w, 0.05, d, 0.024), k.white, x, 0.58, z);
        for (const x of [-0.72, 0.72]) for (const z of [-0.42, 0.42]) {
          k.put(ball(0.075), k.gold, x, 0.1, z).scale.set(1, 1.2, 0.7);
          k.put(ball(0.055), k.gold, x, 0.035, z * 1.05).scale.y = 0.6;
        }
        k.rod(k.gold, [0.8, 0.6, -0.12], [0.8, 0.82, -0.12], 0.02);
        k.rod(k.gold, [0.8, 0.6, 0.12], [0.8, 0.82, 0.12], 0.02);
        k.rod(k.gold, [0.8, 0.82, -0.14], [0.8, 0.82, 0.14], 0.018);
        k.rod(k.gold, [0.8, 0.82, 0], [0.62, 0.76, 0], 0.018);
      });
    case 'bath_jacuzzi':
      return over('bathtub_spa', [10], (k) => {
        for (const z of [-0.46, 0.46]) for (let i = 0; i < 9; i++) k.put(rb(0.2, 0.54, 0.03, 0.006), k.oak, -0.82 + i * 0.205, 0.29, z);
        for (const x of [-0.92, 0.92]) for (let i = 0; i < 4; i++) k.put(rb(0.03, 0.54, 0.22, 0.006), k.oak, x, 0.29, -0.34 + i * 0.227);
        for (let i = 0; i < 6; i++) for (const z of [-0.325, 0.325]) k.put(ball(0.024, 10), k.glow('#38bdf8', 1.5), -0.65 + i * 0.26, 0.36, z, false);
        k.put(cyl(0.05, 0.045, 0.1, 14), k.glow('#fde68a', 0.7), -0.84, 0.63, 0.34);
        k.put(rb(0.2, 0.05, 0.14, 0.02), k.fabric('#5eead4'), -0.84, 0.6, -0.3);
      });
    case 'pc_gamer':
      return over('desk_computer', [], (k) => {
        k.put(rb(0.2, 0.44, 0.42, 0.015), k.black, 0.62, 0.99, -0.12);
        for (const y of [0.88, 1.0, 1.12]) k.put(new THREE.TorusGeometry(0.05, 0.008, 8, 24), k.glow(['#22d3ee', '#a855f7', '#f43f5e'][Math.round((y - 0.88) / 0.12)], 1.4), 0.62, y, 0.095, false);
        k.put(rb(1.62, 0.012, 0.014, 0.004), k.glow('#a855f7', 1.2), 0, 0.7, 0.335, false);
        k.put(rb(0.7, 0.012, 0.02, 0.004), k.glow('#22d3ee', 1.2), -0.1, 1.35, -0.24, false);
        for (const x of [-0.62, 0.42]) {
          k.put(rb(0.1, 0.24, 0.12, 0.015), k.black, x, 0.9, -0.2);
          k.put(cyl(0.034, 0.034, 0.01, 18), k.glow('#22d3ee', 0.6), x, 0.88, -0.138, false).rotation.x = Math.PI / 2;
        }
      });
  }
  const g = new THREE.Group();
  const k = kit(g, color, aniso, finish);
  const own = buildEthno(id, g, k, dyn);
  if (own) {
    addHitBox(g, ...own);
    return g;
  }
  const hit = seats(g, k, id) ?? tables(g, k, id, dyn) ?? household(g, k, id) ?? machines(g, k, id, dyn);
  if (!hit) return null;
  addHitBox(g, hit[0], hit[1], hit[2]);
  return g;
}
