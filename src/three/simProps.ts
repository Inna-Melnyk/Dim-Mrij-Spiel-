import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import type { SimRig } from './simModel';
import { addPart } from './models';

/**
 * Things a Sim holds while doing something. Hand props live in the forearm: -y points out of the fist,
 * and while the forearm is level +z looks up. Two-handed ones live in front of the chest.
 */
export type HandProp =
  | 'brush'
  | 'spoon'
  | 'knife'
  | 'fork'
  | 'mug'
  | 'glass'
  | 'phone'
  | 'can'
  | 'cloth'
  | 'shears'
  | 'trowel'
  | 'hammer'
  | 'hairbrush'
  | 'mic'
  | 'pencil'
  | 'dumbbells'
  | 'sticks'
  | 'book'
  | 'guitar'
  | 'teddy'
  | 'extinguisher'
  | 'marshmallow'
  | 'cone'
  | 'fruit'
  | 'rod'
  | 'umbrella'
  | 'snowball'
  | 'waterball';

/** Things that lie on the table (or the floor) in front of the Sim */
export type TableItem = 'plate' | 'board' | 'bowl' | 'paper';

const mat = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });
const cyl = (a: number, b: number, h: number, seg = 10) => new THREE.CylinderGeometry(a, b, h, seg);
const box = (w: number, h: number, d: number, r = 0.006) =>
  new RoundedBoxGeometry(w, h, d, 2, Math.min(r, w / 2.1, h / 2.1, d / 2.1));

const HAND_Y = -0.24;

function buildHandProp(name: HandProp, tint = '#c2412d'): THREE.Group {
  const g = new THREE.Group();
  const wood = () => mat('#a9713f', 0.6);
  const steel = () => mat('#cbd5e1', 0.25, 0.8);
  const dark = () => mat('#1f2937', 0.5, 0.2);
  /** A stick that sticks out of the fist */
  const along = (r1: number, r2: number, h: number, m: THREE.Material, from = 0) =>
    addPart(g, cyl(r1, r2, h), m, 0, HAND_Y - from - h / 2, 0);
  /** A stick that hangs down from the fist while the forearm is level */
  const down = (r1: number, r2: number, h: number, m: THREE.Material, from = 0) => {
    const p = addPart(g, cyl(r1, r2, h), m, 0, HAND_Y, -from - h / 2);
    p.rotation.x = Math.PI / 2;
    return p;
  };
  switch (name) {
    case 'brush':
      along(0.007, 0.007, 0.2, wood(), -0.06);
      along(0.011, 0.009, 0.03, steel(), 0.13);
      along(0.004, 0.012, 0.035, mat('#7c3aed'), 0.155);
      break;
    case 'pencil':
      along(0.006, 0.006, 0.12, mat('#facc15'), -0.04);
      break;
    case 'fork':
      along(0.006, 0.006, 0.13, steel(), -0.03);
      addPart(g, box(0.026, 0.04, 0.006), steel(), 0, HAND_Y - 0.12, 0);
      break;
    case 'spoon':
      down(0.008, 0.008, 0.2, wood(), -0.05);
      addPart(g, new THREE.SphereGeometry(0.024, 10, 8), wood(), 0, HAND_Y, -0.16).scale.set(1, 0.5, 1.3);
      break;
    case 'knife':
      along(0.011, 0.011, 0.07, dark(), -0.03);
      addPart(g, box(0.006, 0.15, 0.036, 0.002), steel(), 0, HAND_Y - 0.115, -0.008);
      break;
    case 'mug':
    case 'glass': {
      const c = addPart(
        g,
        cyl(0.036, 0.032, 0.085, 14),
        name === 'mug' ? mat('#f8fafc', 0.3) : mat('#fdba74', 0.2),
        0,
        HAND_Y - 0.03,
        0.012
      );
      c.rotation.x = Math.PI / 2;
      break;
    }
    case 'cone': {
      down(0.036, 0.008, 0.12, mat('#d9a05b', 0.8), -0.03);
      const scoop = (c: string, up: number) => addPart(g, new THREE.SphereGeometry(0.04, 12, 10), mat(c, 0.75), 0, HAND_Y, up);
      scoop('#f9a8b8', 0.05);
      scoop('#fff3df', 0.1);
      break;
    }
    case 'phone':
      addPart(g, box(0.07, 0.135, 0.01), dark(), 0, HAND_Y - 0.045, 0.028);
      addPart(
        g,
        box(0.06, 0.12, 0.004, 0.002),
        new THREE.MeshStandardMaterial({ color: '#93c5fd', emissive: '#60a5fa', emissiveIntensity: 0.55 }),
        0,
        HAND_Y - 0.045,
        0.034
      );
      break;
    case 'can': {
      const tin = () => mat('#2f8f83', 0.4, 0.2);
      down(0.085, 0.075, 0.15, tin(), 0.05);
      const spout = addPart(g, cyl(0.011, 0.018, 0.22), tin(), 0, HAND_Y - 0.15, -0.1);
      spout.rotation.x = -0.5;
      const rose = addPart(g, cyl(0.032, 0.014, 0.03), tin(), 0, HAND_Y - 0.25, -0.05);
      rose.rotation.x = Math.PI - 0.5;
      const water = new THREE.MeshStandardMaterial({ color: '#7dd3fc', transparent: true, opacity: 0.55, depthWrite: false });
      const stream = new THREE.Group();
      stream.name = 'stream';
      for (let i = -1; i <= 1; i++) {
        const drop = addPart(stream, cyl(0.004, 0.006, 0.34, 6), water, i * 0.022, 0, 0, false);
        drop.rotation.x = Math.PI / 2;
      }
      stream.position.set(0, HAND_Y - 0.28, -0.21);
      g.add(stream);
      break;
    }
    case 'cloth':
      addPart(g, box(0.1, 0.05, 0.075, 0.02), mat('#facc15', 0.95), 0, HAND_Y - 0.03, -0.02);
      break;
    case 'shears':
      along(0.01, 0.01, 0.1, mat('#dc2626'), -0.02);
      [-0.12, 0.12].forEach(
        (r) => (addPart(g, box(0.014, 0.17, 0.006, 0.002), steel(), r * 0.1, HAND_Y - 0.16, 0).rotation.z = r)
      );
      break;
    case 'trowel':
      along(0.012, 0.012, 0.08, wood(), -0.02);
      addPart(g, box(0.05, 0.1, 0.012, 0.005), steel(), 0, HAND_Y - 0.12, 0);
      break;
    case 'hammer':
      along(0.01, 0.01, 0.18, wood(), -0.04);
      addPart(g, box(0.035, 0.035, 0.1), steel(), 0, HAND_Y - 0.14, 0);
      break;
    case 'hairbrush':
      along(0.01, 0.012, 0.08, mat('#be185d'), -0.02);
      addPart(g, box(0.045, 0.09, 0.02, 0.008), mat('#be185d'), 0, HAND_Y - 0.1, 0);
      break;
    case 'mic':
      along(0.012, 0.016, 0.12, dark(), -0.06);
      addPart(g, new THREE.SphereGeometry(0.027, 12, 10), steel(), 0, HAND_Y - 0.08, 0);
      break;
    case 'dumbbells':
      addPart(g, cyl(0.011, 0.011, 0.17), steel(), 0, HAND_Y, 0).rotation.z = Math.PI / 2;
      [-0.075, 0.075].forEach((x) => (addPart(g, cyl(0.042, 0.042, 0.045, 14), dark(), x, HAND_Y, 0).rotation.z = Math.PI / 2));
      break;
    case 'sticks':
      along(0.008, 0.006, 0.26, wood(), -0.05);
      break;
    case 'extinguisher': {
      down(0.05, 0.05, 0.24, mat('#dc2626', 0.35), 0.04);
      const fog = new THREE.MeshStandardMaterial({ color: '#f1f5f9', transparent: true, opacity: 0.45, depthWrite: false });
      const cloud = new THREE.Group();
      cloud.name = 'stream';
      [0.16, 0.28, 0.42].forEach((d, i) =>
        addPart(cloud, new THREE.SphereGeometry(0.05 + i * 0.035, 10, 8), fog, 0, HAND_Y - d, 0, false)
      );
      g.add(cloud);
      break;
    }
    case 'marshmallow':
      along(0.005, 0.005, 0.42, wood(), -0.04);
      addPart(g, cyl(0.022, 0.022, 0.035), mat('#fff7ed'), 0, HAND_Y - 0.37, 0);
      break;
    case 'rod': {
      // Rod, reel, and a line that hangs straight down to the float
      const TILT = 0.5;
      const rod = new THREE.Group();
      rod.position.set(0, HAND_Y, 0);
      rod.rotation.x = -TILT;
      addPart(rod, cyl(0.017, 0.017, 0.34), dark(), 0, 0.02, 0);
      addPart(rod, cyl(0.013, 0.003, 1.9), mat('#7a4a2a', 0.5), 0, -1.08, 0);
      addPart(rod, cyl(0.034, 0.034, 0.035, 14), steel(), 0, -0.12, -0.04).rotation.z = Math.PI / 2;
      g.add(rod);
      const tip = { y: HAND_Y - 2.03 * Math.cos(TILT), z: 2.03 * Math.sin(TILT) };
      const line = addPart(g, cyl(0.0022, 0.0022, 1.72, 4), mat('#e8eef2', 0.4), 0, tip.y, tip.z - 0.86);
      line.rotation.x = Math.PI / 2;
      addPart(g, new THREE.SphereGeometry(0.03, 12, 10), mat('#e2553d', 0.4), 0, tip.y, tip.z - 1.72);
      addPart(g, new THREE.SphereGeometry(0.0305, 12, 6, 0, Math.PI * 2, 0, Math.PI / 2), mat('#ffffff', 0.4), 0, tip.y, tip.z - 1.72).rotation.x = Math.PI / 2;
      break;
    }
    case 'fruit':
      addPart(g, new THREE.SphereGeometry(0.036, 12, 10), mat('#dc2626', 0.35), 0, HAND_Y - 0.03, 0.02);
      break;
    case 'snowball':
    case 'waterball':
      addPart(g, new THREE.SphereGeometry(0.055, 12, 10), name === 'snowball' ? mat('#f7fbff', 0.9) : mat('#38a3e8', 0.2), 0, HAND_Y - 0.05, 0.02);
      break;
    case 'umbrella': {
      // Eight panels on a stick that leans over the head
      const cloth = mat(tint, 0.75);
      cloth.side = THREE.DoubleSide;
      cloth.flatShading = true;
      addPart(g, cyl(0.009, 0.009, 1.02, 8), steel(), 0, 0.4, 0);
      addPart(g, new THREE.TorusGeometry(0.035, 0.011, 8, 14, Math.PI), wood(), 0.035, -0.11, 0).rotation.z = Math.PI;
      const roof = addPart(g, new THREE.SphereGeometry(0.66, 8, 4, 0, Math.PI * 2, 0, 0.86), cloth, 0, 0.26, 0);
      roof.scale.y = 0.98;
      addPart(g, new THREE.ConeGeometry(0.014, 0.07, 8), steel(), 0, 0.94, 0);
      g.position.set(-0.19, 1.13, 0.21);
      g.rotation.set(-0.17, 0, -0.16);
      break;
    }
    case 'book': {
      const cover = () => mat('#9f3a38', 0.7);
      [-1, 1].forEach((s) => {
        const page = addPart(g, box(0.13, 0.012, 0.18), mat('#fffaf0', 0.9), s * 0.064, 0.008, 0);
        page.rotation.z = s * 0.16;
        const c = addPart(g, box(0.138, 0.008, 0.192), cover(), s * 0.066, 0, 0);
        c.rotation.z = s * 0.16;
      });
      g.position.set(0, 1.03, 0.29);
      // The open pages face the reader, the cover looks away
      g.rotation.x = -0.85;
      break;
    }
    case 'guitar': {
      const top = mat('#c98a4b', 0.4);
      const flat = (r: number, x: number, m: THREE.Material, z = 0, h = 0.075) => {
        addPart(g, cyl(r, r, h, 24), m, x, 0, z).rotation.x = Math.PI / 2;
      };
      flat(0.15, 0.1, top);
      flat(0.112, -0.08, top);
      flat(0.042, -0.01, mat('#1c1917', 0.9), 0.034, 0.012);
      addPart(g, box(0.4, 0.04, 0.022), mat('#4a2f1d', 0.6), -0.33, 0, 0.032);
      addPart(g, box(0.1, 0.06, 0.018), mat('#4a2f1d', 0.6), -0.57, 0, 0.028);
      g.position.set(-0.05, 0.93, 0.17);
      g.rotation.z = 0.3;
      g.scale.x = -1;
      break;
    }
    case 'teddy': {
      const fur = mat('#b7793e', 0.95);
      addPart(g, new THREE.SphereGeometry(0.075, 14, 10), fur, 0, 0, 0);
      addPart(g, new THREE.SphereGeometry(0.06, 14, 10), fur, 0, 0.12, 0);
      [-1, 1].forEach((s) => {
        addPart(g, new THREE.SphereGeometry(0.022, 8, 8), fur, s * 0.045, 0.175, 0);
        addPart(g, new THREE.SphereGeometry(0.028, 8, 8), fur, s * 0.05, -0.07, 0.03);
      });
      g.position.set(0, 1.02, 0.18);
      break;
    }
  }
  return g;
}

const CHEST = new Set<HandProp>(['book', 'guitar', 'teddy', 'umbrella']);
const BOTH = new Set<HandProp>(['dumbbells', 'sticks']);

function drop(o: THREE.Object3D) {
  o.removeFromParent();
  o.traverse((m) => {
    if (!(m instanceof THREE.Mesh)) return;
    m.geometry.dispose();
    (m.material as THREE.Material).dispose();
  });
}

/** Puts something into the hands of a Sim, or takes it away. */
export function holdProp(rig: SimRig, name: HandProp | null, tint?: string): void {
  if ((rig.held?.name ?? null) === name) return;
  rig.held?.parts.forEach(drop);
  rig.held = null;
  if (!name) return;
  const first = buildHandProp(name, tint);
  const parts = [first];
  // -x is the right hand of somebody who looks along +z
  (CHEST.has(name) ? rig.upper : rig.leftElbow).add(first);
  if (BOTH.has(name)) {
    const second = buildHandProp(name);
    rig.rightElbow.add(second);
    parts.push(second);
  }
  rig.held = { name, parts };
}

function buildTableItem(name: TableItem): THREE.Group {
  const g = new THREE.Group();
  if (name === 'plate') {
    addPart(g, cyl(0.11, 0.08, 0.018, 20), mat('#ffffff', 0.3), 0, 0.009, 0);
    const food = addPart(g, new THREE.SphereGeometry(0.06, 12, 8), mat('#f59e0b', 0.6), 0, 0.022, 0);
    food.scale.set(1.15, 0.45, 1);
    food.name = 'food';
  } else if (name === 'board') {
    addPart(g, box(0.28, 0.018, 0.19), mat('#c89b66', 0.7), 0, 0.009, 0);
    const bits = ['#dc2626', '#22c55e', '#f97316', '#22c55e', '#dc2626'];
    bits.forEach((c, i) => addPart(g, box(0.03, 0.022, 0.03), mat(c), -0.09 + i * 0.028, 0.028, (i % 2) * 0.05 - 0.02));
    addPart(g, cyl(0.022, 0.018, 0.11), mat('#22c55e'), 0.075, 0.035, 0).rotation.z = Math.PI / 2;
  } else if (name === 'bowl') {
    addPart(g, cyl(0.1, 0.055, 0.08, 20), mat('#e2e8f0', 0.35), 0, 0.04, 0);
    addPart(g, cyl(0.088, 0.088, 0.008, 20), mat('#fde68a', 0.8), 0, 0.074, 0);
  } else {
    addPart(g, box(0.2, 0.006, 0.26, 0.002), mat('#ffffff', 0.9), 0, 0.003, 0);
    ['#ef4444', '#3b82f6', '#22c55e'].forEach((c, i) =>
      addPart(g, box(0.08, 0.002, 0.02, 0.0005), mat(c), -0.03 + i * 0.03, 0.007, -0.06 + i * 0.05)
    );
  }
  return g;
}

/** Lays something in front of a Sim (`at` in body units), or clears it away. */
export function layItem(
  rig: SimRig,
  name: TableItem | null,
  at: { x: number; y: number; z: number } | null,
  color?: string
): void {
  if ((rig.item?.name ?? null) !== name) {
    if (rig.item) drop(rig.item.group);
    rig.item = null;
    if (name) {
      rig.item = { name, group: buildTableItem(name) };
      rig.bodyGroup.add(rig.item.group);
    }
  }
  if (!rig.item || !at) return;
  rig.item.group.position.set(at.x, at.y, at.z);
  const food = color && rig.item.group.getObjectByName('food');
  if (food) ((food as THREE.Mesh).material as THREE.MeshStandardMaterial).color.set(color);
}
