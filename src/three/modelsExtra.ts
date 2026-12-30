import { buildDecor } from './modelsDecor';
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  addContactShadow,
  addPart,
  makeCeramicMat,
  makeFabricMat,
  makeMetalMat,
  makeStandard,
  makeWoodMat,
} from './models';

import { buildPoolThing } from './poolModel';
import { buildStairs } from './upperFloor';
import { buildBeachThing } from './lakeModel';
import { buildVenueThing } from './venueModels';

type Hit = [number, number, number];

const rb = (w: number, h: number, d: number, r = 0.03) => new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
const cyl = (rt: number, rb2: number, h: number, seg = 16) => new THREE.CylinderGeometry(rt, rb2, h, seg);

/** Four thin legs under a rectangle centred at the origin. */
function legs(g: THREE.Group, mat: THREE.Material, hx: number, hz: number, h: number, r = 0.025) {
  for (const [x, z] of [[-hx, -hz], [hx, -hz], [-hx, hz], [hx, hz]]) addPart(g, cyl(r, r * 0.8, h, 8), mat, x, h / 2, z);
}

/** Ceiling height: the top of the walls. */
const CEIL = 2.4;
/** The beam of the garden swing */
export const SWING_PIVOT_Y = 1.74;

/** Lamp shade or bulb that glows brighter at night (driven by the scene's lamp power). */
function setLampGlow(g: THREE.Group, mat: THREE.MeshStandardMaterial, nightIntensity: number) {
  g.userData.lampGlowMat = mat;
  g.userData.lampGlowNight = nightIntensity;
}

/**
 * Ceiling item: its tap box sits up at the fixture rather than on the floor, so it doesn't
 * cover the furniture standing beneath it.
 */
function ceilingHit(g: THREE.Group, size: number, drop: number): Hit {
  g.userData.isCeiling = true;
  g.userData.hitBaseY = CEIL - drop;
  return [size, drop, size];
}

/** A thin rod between two points. */
function rod(g: THREE.Group, mat: THREE.Material, from: THREE.Vector3, to: THREE.Vector3, r: number) {
  const dir = to.clone().sub(from);
  const m = addPart(g, cyl(r, r, dir.length(), 8), mat, (from.x + to.x) / 2, (from.y + to.y) / 2, (from.z + to.z) / 2);
  m.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), dir.normalize());
}

/**
 * Procedural models for the extra catalog items. Returns the hit box size,
 * or null when the id is not one of the extra items. Front of each item faces +Z.
 */
export function buildExtraFurniture(g: THREE.Group, id: string, color: string, maxAniso: number): Hit | null {
  const main = makeWoodMat(color, maxAniso, 0.3);
  const fabric = makeFabricMat(color, maxAniso);
  const dark = makeWoodMat('#4a311e', maxAniso, 0.3);
  const warm = makeWoodMat('#9f7247', maxAniso, 0.35);
  const white = makeCeramicMat('#f8fafc');
  const chrome = makeMetalMat('#e2e8f0', 0.16);
  const brass = makeMetalMat('#d4a94e', 0.24);
  const leaf = makeStandard('#3f8a4f', 0.6, 0.02);
  const glow = (c: string) => makeStandard(c, 0.6, 0, { emissive: c, emissiveIntensity: 0.55 });
  const cord = makeStandard('#1f2937', 0.6);

  if (id.startsWith('stairs_')) return buildStairs(g, id, color, maxAniso);
  const poolHit = buildPoolThing(g, id, color);
  if (poolHit) return poolHit;
  const venueHit = buildVenueThing(g, id, color, maxAniso);
  if (venueHit) return venueHit;
  const decorHit = buildDecor(g, id, color, maxAniso);
  if (decorHit) return decorHit;
  const beachHit = buildBeachThing(g, id, color, maxAniso);
  if (beachHit) return beachHit;

  switch (id) {
    case 'side_table': {
      addContactShadow(g, 0.6, 0.6);
      addPart(g, cyl(0.26, 0.26, 0.04, 24), main, 0, 0.52, 0);
      addPart(g, cyl(0.03, 0.03, 0.5, 10), dark, 0, 0.26, 0);
      addPart(g, cyl(0.16, 0.18, 0.03, 20), dark, 0, 0.015, 0);
      addPart(g, cyl(0.045, 0.04, 0.08, 12), white, 0.08, 0.58, 0.04);
      return [0.56, 0.6, 0.56];
    }
    case 'table_lamp': {
      addContactShadow(g, 0.4, 0.4);
      addPart(g, cyl(0.09, 0.11, 0.06, 18), brass, 0, 0.03, 0);
      addPart(g, cyl(0.015, 0.015, 0.36, 8), brass, 0, 0.24, 0);
      const shadeGlow = glow(color);
      shadeGlow.emissiveIntensity = 0.12;
      addPart(g, cyl(0.11, 0.17, 0.2, 20), shadeGlow, 0, 0.48, 0);
      g.userData.lampGlowMat = shadeGlow;
      g.userData.lampGlowNight = 1.5;
      return [0.36, 0.6, 0.36];
    }
    // ---- Ceiling lights: hang from the ceiling (walls are 2.4 high) ----
    case 'ceiling_pendant': {
      const metal = makeMetalMat(color, 0.32);
      metal.side = THREE.DoubleSide;
      addPart(g, cyl(0.07, 0.07, 0.03, 16), metal, 0, CEIL - 0.015, 0);
      addPart(g, cyl(0.006, 0.006, 0.5, 6), cord, 0, CEIL - 0.27, 0);
      addPart(g, new THREE.SphereGeometry(0.21, 28, 12, 0, Math.PI * 2, 0, Math.PI / 2), metal, 0, 1.77, 0);
      const bulb = glow('#fff1c9');
      addPart(g, new THREE.SphereGeometry(0.06, 14, 10), bulb, 0, 1.8, 0);
      setLampGlow(g, bulb, 1.7);
      return ceilingHit(g, 0.5, 0.7);
    }
    case 'ceiling_chandelier': {
      const metal = makeMetalMat(color, 0.26);
      addPart(g, cyl(0.08, 0.08, 0.03, 16), metal, 0, CEIL - 0.015, 0);
      addPart(g, cyl(0.012, 0.012, 0.36, 8), metal, 0, CEIL - 0.2, 0);
      addPart(g, new THREE.SphereGeometry(0.07, 16, 12), metal, 0, 1.99, 0);
      const ring = addPart(g, new THREE.TorusGeometry(0.3, 0.011, 8, 40), metal, 0, 1.95, 0);
      ring.rotation.x = Math.PI / 2;
      const flame = glow('#ffe2a6');
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const arm = addPart(g, cyl(0.01, 0.01, 0.3, 6), metal, Math.cos(a) * 0.15, 1.95, Math.sin(a) * 0.15);
        arm.rotation.set(0, -a, Math.PI / 2);
        const x = Math.cos(a) * 0.3;
        const z = Math.sin(a) * 0.3;
        addPart(g, cyl(0.032, 0.02, 0.04, 12), metal, x, 1.97, z);
        addPart(g, cyl(0.012, 0.012, 0.08, 8), white, x, 2.03, z);
        addPart(g, new THREE.SphereGeometry(0.024, 10, 8), flame, x, 2.085, z);
      }
      setLampGlow(g, flame, 1.9);
      return ceilingHit(g, 0.75, 0.6);
    }
    case 'pet_bowl': {
      const shell = makeStandard(color, 0.35);
      const food = makeStandard('#8a5a34', 0.95);
      for (const x of [-0.14, 0.14]) {
        addPart(g, cyl(0.105, 0.13, 0.07, 24), shell, x, 0.035, 0);
        addPart(g, cyl(0.088, 0.088, 0.012, 20), x < 0 ? food : makeStandard('#9bd3ea', 0.15), x, 0.068, 0);
      }
      for (let i = 0; i < 7; i++) addPart(g, new THREE.IcosahedronGeometry(0.02, 0), food, -0.14 + Math.cos(i * 2.2) * 0.045, 0.08, Math.sin(i * 2.2) * 0.045);
      return [0.7, 0.3, 0.5];
    }
    case 'pet_bed': {
      addContactShadow(g, 0.8, 0.8);
      addPart(g, new THREE.TorusGeometry(0.3, 0.085, 12, 30).rotateX(Math.PI / 2), fabric, 0, 0.085, 0);
      addPart(g, cyl(0.3, 0.3, 0.06, 28), makeFabricMat('#f3ead9', maxAniso), 0, 0.045, 0);
      return [0.8, 0.3, 0.8];
    }
    case 'cat_tree': {
      addContactShadow(g, 0.7, 0.7);
      const rope = makeStandard('#d8c39a', 0.95);
      addPart(g, rb(0.62, 0.06, 0.62), fabric, 0, 0.03, 0);
      addPart(g, cyl(0.055, 0.055, 0.62, 14), rope, -0.15, 0.36, -0.12);
      addPart(g, cyl(0.055, 0.055, 1.12, 14), rope, 0.15, 0.6, 0.1);
      addPart(g, rb(0.42, 0.06, 0.38), fabric, -0.12, 0.69, -0.1);
      addPart(g, rb(0.44, 0.06, 0.4), fabric, 0.12, 1.18, 0.08);
      addPart(g, cyl(0.004, 0.004, 0.2, 6), cord, -0.26, 0.56, 0.05);
      addPart(g, new THREE.SphereGeometry(0.035, 12, 10), makeStandard('#e2725b', 0.9), -0.26, 0.45, 0.05);
      return [0.65, 1.25, 0.65];
    }
    case 'smoke_detector': {
      const shell = makeStandard(color, 0.5);
      addPart(g, cyl(0.11, 0.13, 0.05, 24), shell, 0, CEIL - 0.025, 0);
      addPart(g, cyl(0.06, 0.08, 0.03, 20), shell, 0, CEIL - 0.062, 0);
      addPart(g, new THREE.SphereGeometry(0.012, 8, 8), glow('#ef4444'), 0.07, CEIL - 0.052, 0);
      return ceilingHit(g, 0.4, 0.25);
    }
    case 'alarm_sensor': {
      const shell = makeStandard(color, 0.4);
      addPart(g, cyl(0.12, 0.12, 0.05, 24), shell, 0, CEIL - 0.025, 0);
      addPart(g, new THREE.SphereGeometry(0.1, 20, 12, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), makeMetalMat('#0f172a', 0.1), 0, CEIL - 0.05, 0);
      addPart(g, new THREE.SphereGeometry(0.012, 8, 8), glow('#22d3ee'), 0, CEIL - 0.15, 0);
      return ceilingHit(g, 0.4, 0.3);
    }
    case 'robot_vacuum': {
      const shell = makeStandard(color, 0.35, 0.1);
      addPart(g, cyl(0.19, 0.2, 0.075, 32), shell, 0, 0.05, 0);
      addPart(g, cyl(0.06, 0.06, 0.02, 20), chrome, 0, 0.095, 0);
      addPart(g, rb(0.1, 0.012, 0.02, 0.005), glow('#34d399'), 0, 0.09, 0.12);
      return [0.5, 0.3, 0.5];
    }
    case 'ceiling_flush': {
      const metal = makeMetalMat(color, 0.3);
      addPart(g, cyl(0.25, 0.25, 0.05, 32), metal, 0, CEIL - 0.025, 0);
      const diffuser = glow('#fff6e0');
      addPart(g, cyl(0.23, 0.2, 0.06, 32), diffuser, 0, CEIL - 0.08, 0);
      setLampGlow(g, diffuser, 1.4);
      return ceilingHit(g, 0.55, 0.25);
    }
    case 'ceiling_globes': {
      const bar = makeMetalMat('#1f2937', 0.3);
      addPart(g, rb(0.5, 0.03, 0.08, 0.01), bar, 0, CEIL - 0.015, 0);
      const glass = glow(color);
      [
        [-0.17, 0.36],
        [0, 0.56],
        [0.17, 0.46],
      ].forEach(([x, len]) => {
        addPart(g, cyl(0.005, 0.005, len, 6), cord, x, CEIL - len / 2, 0);
        addPart(g, new THREE.SphereGeometry(0.08, 18, 14), glass, x, CEIL - len - 0.07, 0);
      });
      setLampGlow(g, glass, 1.6);
      return ceilingHit(g, 0.6, 0.75);
    }

    // ---- Lamps ----
    case 'floor_lamp_arc': {
      const metal = makeMetalMat(color, 0.24);
      metal.side = THREE.DoubleSide;
      addContactShadow(g, 0.45, 0.45);
      addPart(g, cyl(0.17, 0.19, 0.06, 28), makeCeramicMat('#e7e5e4'), 0, 0.03, -0.32);
      addPart(g, cyl(0.014, 0.014, 1.24, 8), metal, 0, 0.68, -0.32);
      // Arc from the top of the pole up and forward, ending above the front of the cell
      const arc = addPart(g, new THREE.TorusGeometry(0.45, 0.014, 8, 36, Math.PI * 0.75), metal, 0, 1.3, 0.13);
      arc.rotation.set(0, -Math.PI / 2, Math.PI * 0.25);
      addPart(g, new THREE.SphereGeometry(0.16, 24, 10, 0, Math.PI * 2, 0, Math.PI / 2), metal, 0, 1.47, 0.45);
      const bulb = glow('#fff1c9');
      addPart(g, new THREE.SphereGeometry(0.05, 12, 10), bulb, 0, 1.5, 0.45);
      setLampGlow(g, bulb, 1.7);
      return [0.5, 1.72, 0.95];
    }
    case 'floor_lamp_tripod': {
      addContactShadow(g, 0.6, 0.6);
      for (let i = 0; i < 3; i++) {
        const a = (i / 3) * Math.PI * 2 + Math.PI / 2;
        const from = new THREE.Vector3(Math.cos(a) * 0.25, 0, Math.sin(a) * 0.25);
        const to = new THREE.Vector3(Math.cos(a) * 0.03, 1.22, Math.sin(a) * 0.03);
        rod(g, warm, from, to, 0.016);
      }
      const shade = glow(color);
      shade.emissiveIntensity = 0.12;
      addPart(g, cyl(0.19, 0.22, 0.3, 28), shade, 0, 1.36, 0);
      setLampGlow(g, shade, 1.2);
      return [0.56, 1.55, 0.56];
    }
    case 'lamp_globe': {
      addContactShadow(g, 0.6, 0.6);
      addPart(g, cyl(0.08, 0.1, 0.04, 18), dark, 0, 0.02, 0);
      const paper = glow(color);
      paper.emissiveIntensity = 0.15;
      addPart(g, new THREE.SphereGeometry(0.27, 28, 20), paper, 0, 0.32, 0);
      setLampGlow(g, paper, 1.1);
      return [0.56, 0.62, 0.56];
    }
    case 'lamp_mushroom': {
      addContactShadow(g, 0.38, 0.38);
      addPart(g, cyl(0.05, 0.07, 0.22, 16), white, 0, 0.11, 0);
      const cap = glow(color);
      cap.emissiveIntensity = 0.15;
      addPart(g, new THREE.SphereGeometry(0.17, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), cap, 0, 0.2, 0);
      addPart(g, cyl(0.17, 0.17, 0.01, 24), cap, 0, 0.2, 0);
      const dots = makeStandard('#ffffff', 0.5);
      [
        [0.07, 0.3, 0.08],
        [-0.09, 0.3, 0.04],
        [0.02, 0.35, -0.06],
        [-0.03, 0.28, -0.12],
      ].forEach(([x, y, z]) => addPart(g, new THREE.SphereGeometry(0.022, 8, 6), dots, x, y, z));
      setLampGlow(g, cap, 1.3);
      return [0.38, 0.4, 0.38];
    }
    case 'vase_flowers': {
      addContactShadow(g, 0.34, 0.34);
      addPart(g, cyl(0.07, 0.1, 0.3, 18), makeCeramicMat(color), 0, 0.15, 0);
      const petals = ['#fda4af', '#fde68a', '#f8fafc', '#c4b5fd', '#fb7185'];
      petals.forEach((p, i) => {
        const a = (i / petals.length) * Math.PI * 2;
        addPart(g, cyl(0.006, 0.006, 0.22, 6), leaf, Math.cos(a) * 0.03, 0.38, Math.sin(a) * 0.03);
        addPart(g, new THREE.SphereGeometry(0.05, 12, 10), makeStandard(p, 0.6), Math.cos(a) * 0.07, 0.5, Math.sin(a) * 0.07);
      });
      return [0.3, 0.6, 0.3];
    }
    case 'pouf_round': {
      addContactShadow(g, 0.6, 0.6);
      addPart(g, cyl(0.27, 0.25, 0.36, 24), fabric, 0, 0.18, 0);
      addPart(g, new THREE.TorusGeometry(0.255, 0.035, 8, 24), fabric, 0, 0.36, 0).rotation.x = Math.PI / 2;
      return [0.56, 0.42, 0.56];
    }
    case 'armchair_classic': {
      addContactShadow(g, 0.95, 0.9);
      legs(g, dark, 0.32, 0.25, 0.14, 0.03);
      addPart(g, rb(0.86, 0.22, 0.7, 0.06), fabric, 0, 0.25, -0.05);
      addPart(g, rb(0.64, 0.16, 0.56, 0.06), fabric, 0, 0.42, 0.01);
      addPart(g, rb(0.86, 0.6, 0.18, 0.06), fabric, 0, 0.6, -0.32);
      addPart(g, rb(0.14, 0.34, 0.74, 0.06), fabric, -0.38, 0.46, 0);
      addPart(g, rb(0.14, 0.34, 0.74, 0.06), fabric, 0.38, 0.46, 0);
      addPart(g, rb(0.36, 0.3, 0.12, 0.05), makeFabricMat('#f3ead8', maxAniso), 0, 0.62, -0.2).rotation.x = -0.15;
      return [0.9, 0.95, 0.86];
    }
    case 'loveseat': {
      addContactShadow(g, 1.8, 0.95);
      legs(g, dark, 0.72, 0.3, 0.14, 0.03);
      addPart(g, rb(1.66, 0.12, 0.68, 0.03), dark, 0, 0.19, -0.05);
      addPart(g, rb(0.72, 0.22, 0.62, 0.06), fabric, -0.37, 0.35, 0);
      addPart(g, rb(0.72, 0.22, 0.62, 0.06), fabric, 0.37, 0.35, 0);
      addPart(g, rb(1.68, 0.5, 0.18, 0.05), fabric, 0, 0.6, -0.3);
      addPart(g, rb(0.16, 0.38, 0.78, 0.06), fabric, -0.78, 0.46, 0);
      addPart(g, rb(0.16, 0.38, 0.78, 0.06), fabric, 0.78, 0.46, 0);
      addPart(g, rb(0.3, 0.28, 0.12, 0.05), makeFabricMat('#f3ead8', maxAniso), -0.5, 0.58, -0.16).rotation.set(-0.15, 0.2, 0.15);
      return [1.8, 0.92, 0.86];
    }
    case 'wall_shelf_books': {
      addContactShadow(g, 0.9, 0.4);
      addPart(g, rb(0.86, 1.1, 0.04, 0.01), main, 0, 0.55, -0.16);
      addPart(g, rb(0.04, 1.1, 0.34, 0.01), main, -0.41, 0.55, 0);
      addPart(g, rb(0.04, 1.1, 0.34, 0.01), main, 0.41, 0.55, 0);
      const bookCols = ['#b5654d', '#2f6f5e', '#5b8db8', '#e2d4be', '#7f2f39', '#d4a94e'];
      [0.03, 0.38, 0.73, 1.08].forEach((y, row) => {
        addPart(g, rb(0.8, 0.03, 0.32, 0.01), main, 0, y, 0);
        if (row === 3) return;
        for (let i = 0; i < 6; i++) {
          const h = 0.2 + ((i * 7 + row * 3) % 5) * 0.025;
          addPart(g, new THREE.BoxGeometry(0.06, h, 0.22), makeStandard(bookCols[(i + row) % 6], 0.7), -0.3 + i * 0.075, y + 0.015 + h / 2, 0);
        }
        addPart(g, cyl(0.05, 0.05, 0.12, 14), makeCeramicMat('#e2e8f0'), 0.28, y + 0.075, 0);
      });
      return [0.88, 1.12, 0.38];
    }
    case 'fruit_bowl': {
      addContactShadow(g, 0.36, 0.36);
      addPart(g, cyl(0.15, 0.08, 0.1, 22), makeCeramicMat(color), 0, 0.05, 0);
      [['#dc2626', -0.05, 0], ['#f97316', 0.05, 0.02], ['#84cc16', 0, -0.06], ['#dc2626', 0.02, 0.07]].forEach(([c, x, z]) =>
        addPart(g, new THREE.SphereGeometry(0.05, 12, 10), makeStandard(c as string, 0.5), x as number, 0.12, z as number)
      );
      const banana = addPart(g, new THREE.TorusGeometry(0.08, 0.022, 8, 14, Math.PI * 0.8), makeStandard('#facc15', 0.5), 0, 0.14, 0);
      banana.rotation.set(Math.PI / 2, 0, 0.4);
      return [0.34, 0.25, 0.34];
    }
    case 'bar_stool': {
      addContactShadow(g, 0.46, 0.46);
      addPart(g, cyl(0.2, 0.2, 0.07, 22), fabric, 0, 0.47, 0);
      addPart(g, cyl(0.025, 0.025, 0.42, 10), chrome, 0, 0.23, 0);
      addPart(g, cyl(0.18, 0.2, 0.03, 22), chrome, 0, 0.015, 0);
      addPart(g, new THREE.TorusGeometry(0.13, 0.012, 8, 20), chrome, 0, 0.18, 0).rotation.x = Math.PI / 2;
      return [0.42, 0.52, 0.42];
    }
    case 'dining_chair': {
      addContactShadow(g, 0.55, 0.55);
      legs(g, main, 0.18, 0.18, 0.42, 0.022);
      addPart(g, rb(0.46, 0.05, 0.44, 0.015), main, 0, 0.44, 0);
      addPart(g, rb(0.42, 0.05, 0.4, 0.02), makeFabricMat('#e9e2d6', maxAniso), 0, 0.48, 0.01);
      addPart(g, rb(0.46, 0.46, 0.04, 0.015), main, 0, 0.7, -0.2);
      return [0.5, 0.95, 0.5];
    }
    case 'cafe_table': {
      addContactShadow(g, 0.85, 0.85);
      addPart(g, cyl(0.42, 0.42, 0.04, 32), main, 0, 0.74, 0);
      addPart(g, cyl(0.035, 0.035, 0.72, 10), dark, 0, 0.37, 0);
      addPart(g, cyl(0.24, 0.26, 0.03, 24), dark, 0, 0.015, 0);
      addPart(g, cyl(0.045, 0.04, 0.08, 12), white, -0.12, 0.8, 0.06);
      addPart(g, cyl(0.045, 0.04, 0.08, 12), white, 0.14, 0.8, -0.04);
      addPart(g, cyl(0.05, 0.05, 0.1, 12), makeCeramicMat('#5b8db8'), 0, 0.81, -0.18);
      return [0.86, 0.85, 0.86];
    }
    case 'kitchen_tall_cabinet': {
      addContactShadow(g, 0.95, 0.66);
      addPart(g, rb(0.88, 2.0, 0.6, 0.02), main, 0, 1.0, 0);
      addPart(g, new THREE.BoxGeometry(0.004, 1.9, 0.01), dark, 0, 1.0, 0.3);
      addPart(g, new THREE.BoxGeometry(0.84, 0.004, 0.01), dark, 0, 0.62, 0.3);
      addPart(g, cyl(0.012, 0.012, 0.3, 8), chrome, -0.05, 1.25, 0.32);
      addPart(g, cyl(0.012, 0.012, 0.3, 8), chrome, 0.05, 1.25, 0.32);
      addPart(g, new THREE.BoxGeometry(0.2, 0.012, 0.012), chrome, 0, 0.5, 0.32);
      return [0.9, 2.02, 0.64];
    }
    case 'microwave_cabinet': {
      addContactShadow(g, 0.95, 0.66);
      addPart(g, rb(0.88, 0.86, 0.6, 0.02), main, 0, 0.43, 0);
      addPart(g, rb(0.92, 0.05, 0.64, 0.015), makeCeramicMat('#e7e5e4'), 0, 0.885, 0);
      addPart(g, new THREE.BoxGeometry(0.2, 0.012, 0.012), chrome, 0, 0.7, 0.31);
      addPart(g, new THREE.BoxGeometry(0.2, 0.012, 0.012), chrome, 0, 0.3, 0.31);
      addPart(g, rb(0.56, 0.32, 0.4, 0.03), makeMetalMat('#334155', 0.3), -0.08, 1.07, -0.04);
      addPart(g, new THREE.BoxGeometry(0.34, 0.22, 0.01), makeStandard('#0f172a', 0.1, 0.3, { emissive: '#1e3a5f', emissiveIntensity: 0.3 }), -0.14, 1.07, 0.165);
      addPart(g, new THREE.BoxGeometry(0.1, 0.03, 0.01), glow('#34d399'), 0.14, 1.15, 0.165);
      return [0.9, 1.25, 0.64];
    }
    case 'dining_table_long': {
      addContactShadow(g, 1.9, 0.95);
      addPart(g, rb(1.8, 0.06, 0.86, 0.02), main, 0, 0.74, 0);
      legs(g, main, 0.8, 0.36, 0.72, 0.035);
      addPart(g, rb(1.2, 0.01, 0.3, 0.005), makeFabricMat('#e9e2d6', maxAniso), 0, 0.775, 0);
      addPart(g, cyl(0.06, 0.08, 0.14, 14), makeCeramicMat('#5b8db8'), 0, 0.85, 0);
      [-0.55, 0, 0.55].forEach((x) => addPart(g, cyl(0.1, 0.1, 0.015, 20), white, x, 0.785, 0.26));
      return [1.86, 0.9, 0.9];
    }
    case 'nightstand_simple': {
      addContactShadow(g, 0.55, 0.5);
      addPart(g, rb(0.48, 0.5, 0.42, 0.02), main, 0, 0.29, 0);
      legs(g, dark, 0.2, 0.17, 0.05, 0.02);
      addPart(g, new THREE.BoxGeometry(0.44, 0.004, 0.01), dark, 0, 0.36, 0.21);
      addPart(g, cyl(0.02, 0.02, 0.02, 10), brass, 0, 0.45, 0.22).rotation.x = Math.PI / 2;
      addPart(g, rb(0.14, 0.03, 0.2, 0.01), makeStandard('#7f2f39', 0.7), 0.08, 0.555, 0);
      return [0.5, 0.6, 0.46];
    }
    case 'dresser_chest': {
      addContactShadow(g, 1.0, 0.6);
      addPart(g, rb(0.94, 0.86, 0.5, 0.02), main, 0, 0.49, 0);
      legs(g, dark, 0.42, 0.2, 0.06, 0.025);
      [0.25, 0.5, 0.75].forEach((y) => {
        addPart(g, new THREE.BoxGeometry(0.9, 0.004, 0.01), dark, 0, y + 0.13, 0.25);
        addPart(g, new THREE.BoxGeometry(0.16, 0.014, 0.014), brass, 0, y, 0.26);
      });
      addPart(g, cyl(0.05, 0.06, 0.16, 14), makeCeramicMat('#e2d4be'), 0.3, 1.0, 0);
      return [0.96, 1.08, 0.54];
    }
    case 'mirror_floor': {
      addContactShadow(g, 0.6, 0.4);
      const frame = makeMetalMat(color, 0.25);
      const mir = addPart(g, rb(0.54, 1.6, 0.04, 0.02), frame, 0, 0.84, -0.06);
      mir.rotation.x = -0.12;
      const glass = addPart(g, new THREE.BoxGeometry(0.46, 1.5, 0.01), makeMetalMat('#dceefa', 0.04), 0, 0.84, -0.035);
      glass.rotation.x = -0.12;
      addPart(g, cyl(0.015, 0.015, 0.7, 8), frame, 0, 0.35, -0.24).rotation.x = 0.5;
      return [0.56, 1.66, 0.4];
    }
    case 'bed_queen': {
      // Handled in models.ts (reuses the double bed with an upholstered headboard)
      return null;
    }
    case 'teddy_bear': {
      addContactShadow(g, 0.3, 0.3);
      const fur = makeFabricMat(color, maxAniso);
      addPart(g, new THREE.SphereGeometry(0.11, 16, 12), fur, 0, 0.12, 0).scale.set(1, 1.1, 0.9);
      addPart(g, new THREE.SphereGeometry(0.085, 16, 12), fur, 0, 0.3, 0.01);
      [-0.07, 0.07].forEach((x) => {
        addPart(g, new THREE.SphereGeometry(0.035, 10, 8), fur, x, 0.38, 0);
        addPart(g, new THREE.SphereGeometry(0.04, 10, 8), fur, x * 1.4, 0.14, 0.05);
        addPart(g, new THREE.SphereGeometry(0.045, 10, 8), fur, x, 0.04, 0.08);
        addPart(g, new THREE.SphereGeometry(0.012, 8, 6), makeStandard('#111827', 0.3), x * 0.45, 0.32, 0.085);
      });
      addPart(g, new THREE.SphereGeometry(0.035, 10, 8), makeFabricMat('#f3ead8', maxAniso), 0, 0.28, 0.08);
      addPart(g, new THREE.SphereGeometry(0.012, 8, 6), makeStandard('#111827', 0.3), 0, 0.29, 0.11);
      return [0.3, 0.42, 0.3];
    }
    case 'toy_box': {
      addContactShadow(g, 0.8, 0.55);
      addPart(g, rb(0.72, 0.42, 0.46, 0.03), main, 0, 0.21, 0);
      const lid = addPart(g, rb(0.74, 0.05, 0.48, 0.02), makeWoodMat('#f1f5f9', maxAniso), 0, 0.47, -0.16);
      lid.rotation.x = -0.9;
      lid.position.set(0, 0.6, -0.3);
      [['#ef4444', -0.18], ['#facc15', 0.02], ['#22c55e', 0.2]].forEach(([c, x]) =>
        addPart(g, new THREE.BoxGeometry(0.12, 0.12, 0.12), makeStandard(c as string, 0.5), x as number, 0.45, 0.02).rotation.set(0.3, 0.5, 0)
      );
      addPart(g, new THREE.SphereGeometry(0.08, 14, 10), makeStandard('#3b82f6', 0.4), 0.12, 0.47, 0.1);
      return [0.74, 0.7, 0.5];
    }
    case 'rocking_horse': {
      addContactShadow(g, 0.8, 0.4);
      [-0.13, 0.13].forEach((z) => {
        const rocker = addPart(g, new THREE.TorusGeometry(0.7, 0.025, 8, 24, Math.PI * 0.42), dark, 0, 0.72, z);
        rocker.rotation.z = Math.PI + Math.PI * 0.29;
      });
      const body = makeWoodMat(color, maxAniso, 0.4);
      addPart(g, rb(0.5, 0.2, 0.18, 0.08), body, 0, 0.42, 0);
      [[-0.16, -0.06], [0.16, -0.06], [-0.16, 0.06], [0.16, 0.06]].forEach(([x, z]) => addPart(g, cyl(0.025, 0.025, 0.26, 8), body, x, 0.22, z));
      addPart(g, rb(0.14, 0.28, 0.14, 0.05), body, 0.24, 0.6, 0).rotation.z = -0.4;
      addPart(g, rb(0.2, 0.1, 0.12, 0.04), body, 0.34, 0.7, 0);
      addPart(g, rb(0.18, 0.04, 0.2, 0.015), makeStandard('#b91c1c', 0.6), -0.02, 0.54, 0);
      addPart(g, rb(0.06, 0.24, 0.03, 0.01), makeStandard('#5c3a21', 0.8), 0.18, 0.66, 0).rotation.z = -0.4;
      return [0.8, 0.8, 0.36];
    }
    case 'kids_wardrobe': {
      addContactShadow(g, 0.9, 0.55);
      addPart(g, rb(0.84, 1.3, 0.48, 0.03), makeWoodMat('#f8fafc', maxAniso), 0, 0.67, 0);
      addPart(g, rb(0.39, 1.16, 0.02, 0.01), main, -0.205, 0.7, 0.245);
      addPart(g, rb(0.39, 1.16, 0.02, 0.01), makeWoodMat('#fde68a', maxAniso), 0.205, 0.7, 0.245);
      [-0.04, 0.04].forEach((x) => addPart(g, new THREE.SphereGeometry(0.025, 10, 8), makeStandard('#f97316', 0.5), x, 0.75, 0.27));
      addPart(g, new THREE.SphereGeometry(0.07, 14, 10), makeStandard('#fde68a', 0.4), 0.2, 1.4, 0);
      return [0.86, 1.48, 0.5];
    }
    case 'laundry_basket': {
      addContactShadow(g, 0.45, 0.45);
      addPart(g, cyl(0.18, 0.15, 0.42, 18, ), makeFabricMat(color, maxAniso), 0, 0.21, 0);
      addPart(g, new THREE.TorusGeometry(0.18, 0.018, 8, 20), makeWoodMat('#c4a77d', maxAniso), 0, 0.42, 0).rotation.x = Math.PI / 2;
      addPart(g, rb(0.22, 0.08, 0.16, 0.04), makeFabricMat('#5b8db8', maxAniso), 0.04, 0.44, 0).rotation.z = 0.3;
      return [0.4, 0.5, 0.4];
    }
    case 'towel_rack': {
      addContactShadow(g, 0.6, 0.35);
      const metal = makeMetalMat(color, 0.2);
      [-0.24, 0.24].forEach((x) => addPart(g, cyl(0.015, 0.015, 1.0, 8), metal, x, 0.5, 0));
      addPart(g, cyl(0.15, 0.17, 0.02, 18), metal, 0, 0.01, 0);
      [0.55, 0.78].forEach((y) => addPart(g, cyl(0.012, 0.012, 0.5, 8), metal, 0, y, 0).rotation.z = Math.PI / 2);
      addPart(g, rb(0.36, 0.32, 0.04, 0.02), makeFabricMat('#f8fafc', maxAniso), 0, 0.66, 0.02);
      addPart(g, rb(0.3, 0.26, 0.04, 0.02), makeFabricMat('#7dd3fc', maxAniso), 0, 0.88, -0.02);
      return [0.56, 1.02, 0.3];
    }
    case 'toilet_classic': {
      addContactShadow(g, 0.55, 0.75);
      const cer = makeCeramicMat(color);
      addPart(g, cyl(0.15, 0.12, 0.38, 20), cer, 0, 0.19, 0.06);
      addPart(g, cyl(0.2, 0.18, 0.06, 24), cer, 0, 0.41, 0.08).scale.set(1, 1, 1.15);
      addPart(g, new THREE.TorusGeometry(0.17, 0.025, 8, 24), makeCeramicMat('#e2e8f0'), 0, 0.45, 0.08).rotation.x = Math.PI / 2;
      addPart(g, rb(0.42, 0.36, 0.18, 0.03), cer, 0, 0.62, -0.22);
      addPart(g, rb(0.46, 0.04, 0.22, 0.015), cer, 0, 0.82, -0.22);
      addPart(g, rb(0.06, 0.02, 0.03, 0.008), chrome, 0.12, 0.76, -0.12);
      return [0.5, 0.86, 0.7];
    }
    case 'double_sink': {
      addContactShadow(g, 1.8, 0.62);
      addPart(g, rb(1.7, 0.78, 0.52, 0.02), main, 0, 0.39, 0);
      addPart(g, rb(1.74, 0.05, 0.56, 0.015), makeCeramicMat('#f1f5f9'), 0, 0.8, 0);
      [-0.42, 0.42].forEach((x) => {
        addPart(g, cyl(0.17, 0.13, 0.1, 22), white, x, 0.87, 0.02);
        addPart(g, cyl(0.012, 0.012, 0.18, 8), chrome, x, 0.92, -0.18);
        addPart(g, cyl(0.01, 0.01, 0.1, 8), chrome, x, 1.0, -0.13).rotation.x = Math.PI / 2;
        addPart(g, new THREE.BoxGeometry(0.004, 0.6, 0.01), dark, x < 0 ? -0.425 : 0.425, 0.4, 0.26);
      });
      addPart(g, rb(1.5, 0.8, 0.04, 0.02), makeMetalMat('#dceefa', 0.05), 0, 1.5, -0.24);
      addPart(g, rb(1.56, 0.86, 0.03, 0.02), brass, 0, 1.5, -0.265);
      return [1.76, 1.95, 0.56];
    }
    case 'globe_stand': {
      addContactShadow(g, 0.5, 0.5);
      [0, 1, 2].forEach((i) => {
        const a = (i / 3) * Math.PI * 2;
        const l = addPart(g, cyl(0.015, 0.015, 0.55, 8), dark, Math.cos(a) * 0.12, 0.27, Math.sin(a) * 0.12);
        l.rotation.set(Math.sin(a) * 0.2, 0, -Math.cos(a) * 0.2);
      });
      addPart(g, new THREE.SphereGeometry(0.22, 24, 18), makeStandard(color, 0.55), 0, 0.82, 0);
      addPart(g, new THREE.SphereGeometry(0.223, 12, 8, 0, Math.PI * 0.7, 0.6, 1.2), makeStandard('#84cc16', 0.7), 0, 0.82, 0);
      const ring = addPart(g, new THREE.TorusGeometry(0.25, 0.012, 8, 32), brass, 0, 0.82, 0);
      ring.rotation.y = Math.PI / 2;
      ring.rotation.x = 0.4;
      return [0.5, 1.08, 0.5];
    }
    case 'desk_simple': {
      addContactShadow(g, 0.95, 0.9);
      addPart(g, rb(0.9, 0.04, 0.55, 0.015), main, 0, 0.74, -0.18);
      legs(g, main, 0.41, 0.22, 0.72, 0.022);
      g.children.slice(-4).forEach((c) => (c.position.z -= 0.18));
      addPart(g, rb(0.3, 0.02, 0.22, 0.005), makeStandard('#f8fafc', 0.8), -0.12, 0.77, -0.14);
      addPart(g, cyl(0.04, 0.04, 0.1, 12), makeCeramicMat('#5b8db8'), 0.3, 0.81, -0.32);
      addPart(g, cyl(0.06, 0.07, 0.03, 14), dark, 0.3, 0.77, -0.32 + 0.12);
      // Chair
      addPart(g, rb(0.42, 0.05, 0.4, 0.015), warm, 0, 0.45, 0.28);
      legs(g, warm, 0.17, 0.16, 0.43, 0.018);
      g.children.slice(-4).forEach((c) => (c.position.z += 0.28));
      addPart(g, rb(0.42, 0.36, 0.04, 0.015), warm, 0, 0.66, 0.47);
      return [0.92, 0.9, 0.92];
    }
    case 'dumbbell_rack': {
      addContactShadow(g, 0.85, 0.5);
      const frame = makeMetalMat('#1f2937', 0.3);
      [-0.36, 0.36].forEach((x) => addPart(g, rb(0.05, 0.7, 0.36, 0.01), frame, x, 0.35, 0));
      [0.28, 0.56].forEach((y, row) => {
        addPart(g, rb(0.76, 0.03, 0.3, 0.01), frame, 0, y, 0);
        for (let i = 0; i < 4; i++) {
          const x = -0.24 + i * 0.16;
          const r = 0.045 + (row === 0 ? 0.015 : 0) + i * 0.004;
          addPart(g, cyl(0.012, 0.012, 0.16, 8), chrome, x, y + 0.06, 0).rotation.x = Math.PI / 2;
          [-0.07, 0.07].forEach((z) => addPart(g, cyl(r, r, 0.035, 14), makeMetalMat(color, 0.35), x, y + 0.06, z).rotation.x = Math.PI / 2);
        }
      });
      return [0.8, 0.72, 0.4];
    }
    case 'drum_kit': {
      addContactShadow(g, 0.95, 0.9);
      const shell = makeStandard(color, 0.3, 0.2, { clearcoat: 1 } as never);
      const head = makeStandard('#f8fafc', 0.6);
      const bass = addPart(g, cyl(0.25, 0.25, 0.3, 24), shell, 0, 0.27, 0.05);
      bass.rotation.x = Math.PI / 2;
      addPart(g, cyl(0.24, 0.24, 0.01, 24), head, 0, 0.27, 0.205).rotation.x = Math.PI / 2;
      [[-0.18, 0.62, 0.0], [0.18, 0.62, 0.0]].forEach(([x, y, z]) => {
        addPart(g, cyl(0.11, 0.11, 0.12, 18), shell, x, y, z);
        addPart(g, cyl(0.105, 0.105, 0.01, 18), head, x, y + 0.065, z);
      });
      addPart(g, cyl(0.14, 0.14, 0.22, 20), shell, 0.34, 0.36, 0.2);
      addPart(g, cyl(0.135, 0.135, 0.01, 20), head, 0.34, 0.475, 0.2);
      [[-0.38, 0.95, -0.1], [0.4, 0.85, -0.15]].forEach(([x, y, z]) => {
        addPart(g, cyl(0.01, 0.01, y, 8), chrome, x, y / 2, z);
        addPart(g, cyl(0.17, 0.17, 0.008, 24), makeMetalMat('#d4a94e', 0.22), x, y, z);
      });
      addPart(g, cyl(0.13, 0.13, 0.06, 16), makeFabricMat('#111827', maxAniso), -0.05, 0.46, 0.42);
      addPart(g, cyl(0.015, 0.015, 0.44, 8), chrome, -0.05, 0.22, 0.42);
      return [0.95, 1.0, 0.9];
    }
    case 'garden_gnome': {
      addContactShadow(g, 0.3, 0.3);
      addPart(g, cyl(0.09, 0.11, 0.18, 14), makeStandard('#2563eb', 0.6), 0, 0.09, 0);
      addPart(g, new THREE.SphereGeometry(0.07, 14, 10), makeStandard('#fcd9b6', 0.6), 0, 0.25, 0);
      addPart(g, new THREE.ConeGeometry(0.075, 0.2, 14), makeStandard(color, 0.6), 0, 0.39, 0);
      addPart(g, new THREE.ConeGeometry(0.06, 0.12, 12), makeStandard('#f8fafc', 0.8), 0, 0.19, 0.05).rotation.x = Math.PI;
      return [0.26, 0.5, 0.26];
    }
    case 'garden_hedge': {
      addContactShadow(g, 0.95, 0.95);
      const hedge = makeStandard(color, 0.85, 0.01);
      addPart(g, rb(0.88, 0.7, 0.88, 0.14), hedge, 0, 0.36, 0);
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        addPart(g, new THREE.SphereGeometry(0.2, 10, 8), makeStandard(new THREE.Color(color).offsetHSL(0, 0.05, 0.05).getHex(), 0.85), Math.cos(a) * 0.3, 0.62, Math.sin(a) * 0.3);
      }
      return [0.92, 0.8, 0.92];
    }
    case 'birdhouse': {
      addContactShadow(g, 0.4, 0.4);
      addPart(g, cyl(0.03, 0.035, 1.2, 8), dark, 0, 0.6, 0);
      addPart(g, rb(0.26, 0.26, 0.24, 0.015), main, 0, 1.33, 0);
      const roofMat = makeStandard('#b5654d', 0.7);
      const r1 = addPart(g, rb(0.18, 0.02, 0.3, 0.005), roofMat, -0.08, 1.5, 0);
      r1.rotation.z = 0.7;
      const r2 = addPart(g, rb(0.18, 0.02, 0.3, 0.005), roofMat, 0.08, 1.5, 0);
      r2.rotation.z = -0.7;
      addPart(g, cyl(0.04, 0.04, 0.01, 16), makeStandard('#111827', 0.9), 0, 1.36, 0.121).rotation.x = Math.PI / 2;
      addPart(g, cyl(0.008, 0.008, 0.06, 6), dark, 0, 1.28, 0.15).rotation.x = Math.PI / 2;
      return [0.32, 1.6, 0.32];
    }
    case 'flower_bed': {
      addContactShadow(g, 0.95, 0.95);
      addPart(g, rb(0.86, 0.16, 0.86, 0.03), makeStandard('#a8a29e', 0.9), 0, 0.08, 0);
      addPart(g, rb(0.78, 0.06, 0.78, 0.02), makeStandard('#4a3424', 0.95), 0, 0.15, 0);
      const cols = [color, '#fde68a', '#f8fafc', color, '#c4b5fd'];
      for (let i = 0; i < 9; i++) {
        const x = -0.26 + (i % 3) * 0.26;
        const z = -0.26 + Math.floor(i / 3) * 0.26;
        addPart(g, new THREE.SphereGeometry(0.09, 10, 8), leaf, x, 0.24, z);
        addPart(g, new THREE.SphereGeometry(0.05, 10, 8), makeStandard(cols[i % cols.length], 0.6), x, 0.32, z);
      }
      return [0.9, 0.4, 0.9];
    }
    case 'garden_swing': {
      addContactShadow(g, 1.9, 0.95);
      const frame = makeWoodMat(color, maxAniso, 0.3);
      [-0.88, 0.88].forEach((x) => {
        const a = addPart(g, rb(0.06, 1.85, 0.06, 0.015), frame, x, 0.9, -0.3);
        a.rotation.x = 0.28;
        const b = addPart(g, rb(0.06, 1.85, 0.06, 0.015), frame, x, 0.9, 0.3);
        b.rotation.x = -0.28;
      });
      addPart(g, rb(1.86, 0.08, 0.08, 0.02), frame, 0, 1.78, 0);
      addPart(g, rb(1.9, 0.04, 0.9, 0.01), makeFabricMat('#2f6f5e', maxAniso), 0, 1.84, 0);
      // The seat hangs from the beam: this group turns around it when somebody swings
      const seat = new THREE.Group();
      seat.position.y = SWING_PIVOT_Y;
      const hung = new THREE.Group();
      hung.position.y = -SWING_PIVOT_Y;
      seat.add(hung);
      g.add(seat);
      g.userData.swing = seat;
      [-0.56, 0.56].forEach((x) => {
        addPart(hung, cyl(0.009, 0.009, 1.06, 6), chrome, x, 1.21, 0.02);
        addPart(hung, cyl(0.009, 0.009, 0.3, 6), chrome, x, 0.56, 0.13).rotation.x = -0.75;
        addPart(hung, cyl(0.009, 0.009, 0.3, 6), chrome, x, 0.56, -0.09).rotation.x = 0.75;
      });
      addPart(hung, rb(1.2, 0.05, 0.48, 0.02), frame, 0, 0.42, 0.02);
      addPart(hung, rb(1.2, 0.42, 0.05, 0.02), frame, 0, 0.68, -0.23).rotation.x = -0.15;
      addPart(hung, rb(1.1, 0.07, 0.42, 0.03), makeFabricMat('#f3ead8', maxAniso), 0, 0.47, 0.03);
      return [1.9, 1.9, 0.9];
    }
    case 'picnic_table': {
      addContactShadow(g, 1.9, 0.95);
      const wood = makeWoodMat(color, maxAniso, 0.2);
      for (let i = 0; i < 4; i++) addPart(g, rb(1.7, 0.04, 0.13, 0.01), wood, 0, 0.72, -0.21 + i * 0.14);
      [-0.36, 0.36].forEach((z) => addPart(g, rb(1.7, 0.04, 0.22, 0.01), wood, 0, 0.44, z * 1.25));
      [-0.62, 0.62].forEach((x) => {
        const l1 = addPart(g, rb(0.05, 0.86, 0.06, 0.01), wood, x, 0.38, 0);
        l1.rotation.x = 0.55;
        const l2 = addPart(g, rb(0.05, 0.86, 0.06, 0.01), wood, x, 0.38, 0);
        l2.rotation.x = -0.55;
        addPart(g, rb(0.05, 0.05, 1.0, 0.01), wood, x, 0.4, 0);
      });
      return [1.8, 0.8, 0.94];
    }
    case 'birthday_cake': {
      addContactShadow(g, 0.58, 0.58);
      // Ceramic pedestal stand
      addPart(g, cyl(0.14, 0.17, 0.03, 22), white, 0, 0.015, 0);
      addPart(g, cyl(0.045, 0.06, 0.1, 16), white, 0, 0.08, 0);
      addPart(g, cyl(0.24, 0.22, 0.03, 24), white, 0, 0.145, 0);
      // Two festive frosting tiers
      const frosting = makeStandard(color, 0.55, 0.02);
      const cream = makeStandard('#fffbeb', 0.5, 0.02);
      addPart(g, cyl(0.2, 0.2, 0.15, 24), frosting, 0, 0.235, 0);
      addPart(g, new THREE.TorusGeometry(0.195, 0.018, 8, 24), cream, 0, 0.31, 0).rotation.x = Math.PI / 2;
      addPart(g, cyl(0.135, 0.135, 0.11, 22), cream, 0, 0.365, 0);
      addPart(g, new THREE.TorusGeometry(0.13, 0.014, 8, 20), frosting, 0, 0.42, 0).rotation.x = Math.PI / 2;
      // 5 candles with glowing warm flames
      const candleCols = ['#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#a78bfa'];
      const flameMat = glow('#fbbf24');
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const r = i === 0 ? 0 : 0.072;
        const cx = Math.cos(a) * r;
        const cz = Math.sin(a) * r;
        addPart(g, cyl(0.008, 0.008, 0.095, 8), makeStandard(candleCols[i], 0.45), cx, 0.47, cz);
        addPart(g, new THREE.ConeGeometry(0.012, 0.032, 8), flameMat, cx, 0.535, cz);
      }
      return [0.52, 0.58, 0.52];
    }
    case 'baby_bassinet': {
      addContactShadow(g, 0.96, 0.68);
      const oak = makeWoodMat('#d8b48a', maxAniso);
      const linen = makeFabricMat(color, maxAniso);
      const blanket = makeFabricMat('#fffbeb', maxAniso);
      const gold = makeStandard('#fbbf24', 0.35, 0.4);

      // Curved rocking runners & 4 tapered legs
      [-0.36, 0.36].forEach((x) => {
        const rocker = addPart(g, rb(0.045, 0.035, 0.64, 0.014), oak, x, 0.025, 0);
        rocker.castShadow = true;
        [-0.2, 0.2].forEach((z) => {
          addPart(g, cyl(0.02, 0.024, 0.38, 10), oak, x, 0.22, z);
        });
      });

      // Wooden bassinet basket base & slatted rails
      addPart(g, rb(0.84, 0.05, 0.54, 0.015), oak, 0, 0.41, 0);
      // End headboards (higher curved sides)
      [-0.4, 0.4].forEach((x) => {
        addPart(g, rb(0.04, 0.32, 0.54, 0.015), oak, x, 0.57, 0);
      });
      // Front and back top rails + vertical wooden spindles
      [-0.25, 0.25].forEach((z) => {
        addPart(g, rb(0.82, 0.035, 0.035, 0.01), oak, 0, 0.72, z);
        for (let i = -3; i <= 3; i++) {
          addPart(g, cyl(0.01, 0.01, 0.28, 8), oak, i * 0.105, 0.565, z);
        }
      });

      // Soft quilted mattress, pillow & folded pastel blanket
      addPart(g, rb(0.75, 0.09, 0.46, 0.035), blanket, 0, 0.475, 0);
      addPart(g, rb(0.2, 0.055, 0.32, 0.025), white, -0.24, 0.535, 0);
      addPart(g, rb(0.46, 0.05, 0.44, 0.024), linen, 0.11, 0.535, 0);

      // Cozy canopy arch + hanging star mobile at head end
      const hood = addPart(g, new THREE.CylinderGeometry(0.26, 0.26, 0.34, 16, 1, true, 0, Math.PI), linen, -0.24, 0.72, 0);
      hood.rotation.z = Math.PI / 2;
      addPart(g, cyl(0.008, 0.008, 0.32, 8), oak, 0.32, 0.87, -0.22);
      addPart(g, rb(0.24, 0.016, 0.016, 0.005), oak, 0.2, 1.02, -0.1);
      // Hanging mobile stars
      [
        [0.14, 0.91, -0.06],
        [0.24, 0.88, -0.14],
        [0.19, 0.86, 0.01],
      ].forEach(([sx, sy, sz]) => {
        addPart(g, cyl(0.002, 0.002, 0.12, 6), white, sx, sy + 0.06, sz, false);
        addPart(g, new THREE.OctahedronGeometry(0.028, 0), gold, sx, sy, sz, false);
      });
      return [0.92, 1.06, 0.64];
    }
    case 'baby_crib': {
      addContactShadow(g, 0.96, 0.72);
      const wood = makeWoodMat(color === '#f8fafc' ? '#f1f5f9' : '#d8b48a', maxAniso);
      const quilt = makeFabricMat(color, maxAniso);
      const sheet = makeFabricMat('#fffdf8', maxAniso);
      const bearMat = makeFabricMat('#b47b4e', maxAniso);
      const bearSnout = makeFabricMat('#e9c9a8', maxAniso);

      // 4 sturdy corner posts with rounded finial tops
      [-0.43, 0.43].forEach((x) => {
        [-0.29, 0.29].forEach((z) => {
          addPart(g, rb(0.048, 0.88, 0.048, 0.012), wood, x, 0.44, z);
          addPart(g, new THREE.SphereGeometry(0.032, 12, 10), wood, x, 0.895, z);
        });
      });

      // Lower mattress frame deck
      addPart(g, rb(0.86, 0.055, 0.58, 0.014), wood, 0, 0.28, 0);
      // Solid end panels + horizontal rails
      [-0.43, 0.43].forEach((x) => {
        addPart(g, rb(0.036, 0.46, 0.56, 0.012), wood, x, 0.54, 0);
        addPart(g, rb(0.05, 0.04, 0.58, 0.012), wood, x, 0.78, 0);
      });
      // Front & back horizontal top/bottom rails + safety spindles
      [-0.29, 0.29].forEach((z) => {
        addPart(g, rb(0.86, 0.038, 0.038, 0.01), wood, 0, 0.78, z);
        addPart(g, rb(0.86, 0.032, 0.032, 0.008), wood, 0, 0.34, z);
        for (let i = -3; i <= 3; i++) {
          addPart(g, cyl(0.011, 0.011, 0.42, 8), wood, i * 0.11, 0.56, z);
        }
      });

      // Quilted mattress, soft pillow & folded cozy blanket
      addPart(g, rb(0.8, 0.1, 0.52, 0.035), sheet, 0, 0.36, 0);
      addPart(g, rb(0.22, 0.06, 0.36, 0.025), white, -0.26, 0.43, 0);
      addPart(g, rb(0.46, 0.045, 0.5, 0.02), quilt, 0.14, 0.425, 0);

      // Cute plush teddy bear nestled at the head corner
      addPart(g, new THREE.SphereGeometry(0.065, 12, 10), bearMat, -0.28, 0.49, -0.13);
      addPart(g, new THREE.SphereGeometry(0.052, 12, 10), bearMat, -0.28, 0.585, -0.13);
      addPart(g, new THREE.SphereGeometry(0.022, 10, 8), bearSnout, -0.24, 0.575, -0.11);
      [-0.034, 0.034].forEach((ez) => {
        addPart(g, new THREE.SphereGeometry(0.02, 8, 8), bearMat, -0.28, 0.632, -0.13 + ez);
      });
      return [0.94, 0.94, 0.66];
    }
    case 'toddler_potty': {
      addContactShadow(g, 0.48, 0.5);
      const shell = makeStandard(color, 0.48, 0.02);
      const trim = makeCeramicMat('#f8fafc');
      const grip = makeStandard('#475569', 0.82, 0.05);

      // Non-slip base ring
      addPart(g, cyl(0.18, 0.2, 0.035, 22), grip, 0, 0.018, 0.01);
      // Contoured pastel potty body via LatheGeometry
      const bodyPts = [
        new THREE.Vector2(0.0, 0.03),
        new THREE.Vector2(0.19, 0.03),
        new THREE.Vector2(0.175, 0.12),
        new THREE.Vector2(0.16, 0.2),
        new THREE.Vector2(0.17, 0.22),
        new THREE.Vector2(0.0, 0.22),
      ];
      addPart(g, new THREE.LatheGeometry(bodyPts, 24), shell, 0, 0, 0.01);
      // Glossy inner removable bowl + ergonomic seat ring
      addPart(g, cyl(0.115, 0.095, 0.08, 20), trim, 0, 0.19, 0.015);
      addPart(g, new THREE.TorusGeometry(0.135, 0.032, 12, 24), trim, 0, 0.225, 0.015).rotation.x = Math.PI / 2;
      // Gentle front splash guard
      addPart(g, new THREE.SphereGeometry(0.038, 12, 10), shell, 0, 0.255, 0.135);
      // Rounded toddler backrest
      addPart(g, rb(0.24, 0.16, 0.042, 0.02), shell, 0, 0.305, -0.135);
      // Left & right side safety grab handles
      [-0.175, 0.175].forEach((hx) => {
        const handle = addPart(g, new THREE.TorusGeometry(0.038, 0.012, 8, 14, Math.PI), trim, hx, 0.23, -0.01);
        handle.rotation.y = Math.PI / 2;
      });
      return [0.44, 0.39, 0.44];
    }
    case 'toddler_blocks': {
      addContactShadow(g, 0.86, 0.82);
      const matFabric = makeFabricMat('#f5f0e6', maxAniso);
      const matTrim = makeFabricMat(color, maxAniso);
      const oak = makeWoodMat('#d8b48a', maxAniso);

      // Soft circular quilted playmat resting flush on floor
      addPart(g, cyl(0.41, 0.42, 0.022, 28), matTrim, 0, 0.011, 0);
      addPart(g, cyl(0.36, 0.365, 0.026, 28), matFabric, 0, 0.014, 0);

      // Wooden low toy tray on back-left
      addPart(g, rb(0.32, 0.025, 0.22, 0.008), oak, -0.14, 0.038, -0.12);
      [-0.105, 0.105].forEach((rz) => addPart(g, rb(0.32, 0.06, 0.02, 0.006), oak, -0.14, 0.065, -0.12 + rz));
      [-0.155, 0.155].forEach((rx) => addPart(g, rb(0.02, 0.06, 0.22, 0.006), oak, -0.14 + rx, 0.065, -0.12));

      // Colorful beveled wooden blocks (tower + scattered cubes)
      const blockDefs: Array<[number, number, number, string, number]> = [
        [-0.08, 0.072, 0.08, '#f472b6', 0.18],
        [0.02, 0.072, 0.11, '#60a5fa', -0.25],
        [-0.03, 0.156, 0.095, '#fbbf24', 0.42],
        [-0.18, 0.072, -0.11, '#34d399', 0.1],
        [-0.09, 0.072, -0.12, '#a78bfa', -0.12],
        [-0.14, 0.154, -0.115, '#fb923c', 0.3],
      ];
      blockDefs.forEach(([bx, by, bz, bc, rot]) => {
        const b = addPart(g, rb(0.084, 0.084, 0.084, 0.014), makeStandard(bc, 0.42, 0.02), bx, by, bz);
        b.rotation.y = rot;
      });

      // Classic wooden stacking-ring pyramid on right side
      const px = 0.19;
      const pz = -0.02;
      addPart(g, cyl(0.085, 0.092, 0.024, 18), oak, px, 0.038, pz);
      addPart(g, cyl(0.016, 0.018, 0.22, 12), oak, px, 0.15, pz);
      const ringCols = ['#f87171', '#fbbf24', '#34d399', '#60a5fa'];
      ringCols.forEach((rc, i) => {
        const r = 0.072 - i * 0.012;
        const ring = addPart(
          g,
          new THREE.TorusGeometry(r, 0.018, 10, 20),
          makeStandard(rc, 0.36, 0.04),
          px,
          0.068 + i * 0.038,
          pz
        );
        ring.rotation.x = Math.PI / 2;
      });
      addPart(g, new THREE.SphereGeometry(0.028, 12, 10), makeStandard('#a78bfa', 0.35, 0.05), px, 0.245, pz);
      return [0.84, 0.32, 0.84];
    }
    case 'school_desk': {
      addContactShadow(g, 0.94, 0.72);
      const frame = makeMetalMat('#475569', 0.34);
      const oak = makeWoodMat(color, maxAniso, 0.32);
      const trim = makeStandard('#f8fafc', 0.45, 0.04);

      // Sturdy side steel frames & cross-brace
      legs(g, frame, 0.4, 0.26, 0.72, 0.022);
      addPart(g, rb(0.82, 0.028, 0.028, 0.008), frame, 0, 0.2, -0.26);
      [-0.4, 0.4].forEach((lx) => {
        addPart(g, rb(0.026, 0.026, 0.52, 0.006), frame, lx, 0.2, 0);
      });

      // Left under-desk drawer pedestal
      addPart(g, rb(0.26, 0.34, 0.46, 0.015), oak, -0.26, 0.53, -0.02);
      addPart(g, rb(0.22, 0.13, 0.018, 0.006), trim, -0.26, 0.61, 0.215);
      addPart(g, rb(0.22, 0.13, 0.018, 0.006), trim, -0.26, 0.45, 0.215);
      addPart(g, rb(0.06, 0.014, 0.02, 0.004), brass, -0.26, 0.61, 0.228);
      addPart(g, rb(0.06, 0.014, 0.02, 0.004), brass, -0.26, 0.45, 0.228);

      // Wide rounded desktop
      addPart(g, rb(0.92, 0.045, 0.6, 0.016), oak, 0, 0.74, 0);

      // Small study stool in front of the desk (the Sim sits here while studying)
      addPart(g, rb(0.32, 0.045, 0.3, 0.02), oak, 0.14, 0.42, 0.46);
      [[-0.12, -0.11], [0.12, -0.11], [-0.12, 0.11], [0.12, 0.11]].forEach(([sx, sz]) => {
        addPart(g, cyl(0.016, 0.016, 0.4, 8), frame, 0.14 + sx, 0.2, 0.46 + sz);
      });

      // Back organizer hutch shelf with books
      addPart(g, rb(0.88, 0.24, 0.026, 0.008), oak, 0, 0.88, -0.27);
      addPart(g, rb(0.54, 0.028, 0.16, 0.008), oak, -0.16, 0.99, -0.2);
      [-0.42, 0.1].forEach((sx) => {
        addPart(g, rb(0.026, 0.24, 0.16, 0.008), oak, sx, 0.88, -0.2);
      });
      const bookCols = ['#ef4444', '#3b82f6', '#10b981', '#f59e0b', '#8b5cf6'];
      bookCols.forEach((bc, idx) => {
        const bh = 0.14 + (idx % 2) * 0.03;
        addPart(g, rb(0.034, bh, 0.12, 0.005), makeStandard(bc, 0.52), -0.36 + idx * 0.042, 1.005 + bh / 2, -0.2);
      });

      // Articulated study lamp on left-back corner
      addPart(g, cyl(0.052, 0.058, 0.02, 14), frame, -0.35, 0.77, -0.1);
      const arm1 = addPart(g, cyl(0.01, 0.01, 0.24, 8), chrome, -0.35, 0.88, -0.13);
      arm1.rotation.x = -0.22;
      const shade = addPart(g, cyl(0.03, 0.065, 0.075, 14), makeStandard('#38bdf8', 0.35, 0.1), -0.32, 0.98, -0.07);
      shade.rotation.z = -0.38;
      shade.rotation.x = 0.25;
      addPart(g, new THREE.SphereGeometry(0.028, 10, 8), glow('#fde68a'), -0.31, 0.955, -0.06);

      // Open school notebook + pen cup in center-left workspace
      addPart(g, rb(0.24, 0.012, 0.17, 0.003), trim, -0.08, 0.768, 0.09);
      addPart(g, rb(0.11, 0.014, 0.16, 0.002), makeStandard('#e0f2fe', 0.6), -0.14, 0.77, 0.09);
      addPart(g, cyl(0.028, 0.024, 0.075, 12), makeStandard('#fb923c', 0.45), -0.24, 0.8, 0.02);
      addPart(g, cyl(0.005, 0.005, 0.11, 6), makeStandard('#facc15', 0.4), -0.235, 0.835, 0.025).rotation.z = 0.18;
      addPart(g, cyl(0.005, 0.005, 0.11, 6), makeStandard('#3b82f6', 0.4), -0.248, 0.832, 0.012).rotation.z = -0.15;

      // Miniature Solar-System Science Project Diorama on right side of desk
      const dx = 0.26;
      const dz = -0.02;
      addPart(g, rb(0.26, 0.024, 0.24, 0.008), makeStandard('#1e293b', 0.55, 0.08), dx, 0.774, dz);
      addPart(g, cyl(0.008, 0.01, 0.13, 8), brass, dx, 0.845, dz);
      // Glowing miniature Sun
      addPart(g, new THREE.SphereGeometry(0.036, 14, 12), glow('#fbbf24'), dx, 0.92, dz);
      // Brass orbit rings + Earth + Saturn
      const orbit1 = addPart(g, new THREE.TorusGeometry(0.075, 0.004, 8, 22), brass, dx, 0.91, dz);
      orbit1.rotation.x = Math.PI / 2 - 0.18;
      const orbit2 = addPart(g, new THREE.TorusGeometry(0.11, 0.004, 8, 24), brass, dx, 0.9, dz);
      orbit2.rotation.x = Math.PI / 2 + 0.14;
      addPart(g, new THREE.SphereGeometry(0.018, 10, 8), makeStandard('#38bdf8', 0.35), dx + 0.072, 0.92, dz + 0.015);
      addPart(g, new THREE.SphereGeometry(0.02, 10, 8), makeStandard('#f59e0b', 0.42), dx - 0.095, 0.89, dz + 0.045);
      const satRing = addPart(g, new THREE.TorusGeometry(0.032, 0.004, 6, 16), makeStandard('#fde68a', 0.4), dx - 0.095, 0.89, dz + 0.045);
      satRing.rotation.x = Math.PI / 2 - 0.35;

      return [0.94, 1.15, 0.66];
    }
    case 'memorial_urn': {
      addContactShadow(g, 0.68, 0.68);
      const stone = makeStandard(color, 0.78, 0.04);
      const stoneDark = makeStandard('#64748b', 0.82, 0.05);
      // Stepped memorial plinth
      addPart(g, rb(0.56, 0.08, 0.56, 0.02), stoneDark, 0, 0.04, 0);
      addPart(g, rb(0.42, 0.44, 0.42, 0.025), stone, 0, 0.3, 0);
      addPart(g, rb(0.46, 0.05, 0.46, 0.015), stoneDark, 0, 0.545, 0);
      // Engraved brass nameplate on front (+Z)
      addPart(g, rb(0.24, 0.12, 0.018, 0.006), brass, 0, 0.34, 0.21);
      // Sculpted Lathe urn resting on pedestal
      const urnPts = [
        new THREE.Vector2(0.0, 0.0),
        new THREE.Vector2(0.095, 0.0),
        new THREE.Vector2(0.065, 0.05),
        new THREE.Vector2(0.135, 0.16),
        new THREE.Vector2(0.14, 0.24),
        new THREE.Vector2(0.085, 0.31),
        new THREE.Vector2(0.105, 0.34),
        new THREE.Vector2(0.045, 0.37),
        new THREE.Vector2(0.0, 0.39),
      ];
      addPart(g, new THREE.LatheGeometry(urnPts, 24), makeCeramicMat('#e2e8f0'), 0, 0.57, 0);
      addPart(g, new THREE.TorusGeometry(0.138, 0.01, 8, 24), brass, 0, 0.78, 0).rotation.x = Math.PI / 2;
      addPart(g, new THREE.SphereGeometry(0.026, 12, 10), brass, 0, 0.98, 0);
      // Gentle floral tribute at the foot of the pedestal
      const flowerCols = ['#f8fafc', '#c4b5fd', '#fda4af'];
      flowerCols.forEach((fc, idx) => {
        const fx = -0.14 + idx * 0.14;
        addPart(g, new THREE.SphereGeometry(0.036, 10, 8), leaf, fx, 0.1, 0.22);
        addPart(g, new THREE.SphereGeometry(0.026, 10, 8), makeStandard(fc, 0.55), fx, 0.13, 0.23);
      });
      return [0.6, 1.04, 0.6];
    }
    default:
      return null;
  }
}
