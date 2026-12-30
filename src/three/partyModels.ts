import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addContactShadow, addPart, makeStandard } from './models';

const cyl = (a: number, b: number, h: number, seg = 24) => new THREE.CylinderGeometry(a, b, h, seg);
const ball = (r: number, seg = 14) => new THREE.SphereGeometry(r, seg, Math.max(8, seg - 4));

/** A table with a cloth down to the grass */
function clothTable(g: THREE.Group, w: number, d: number, round = false) {
  const linen = makeStandard('#fbf8f2', 0.92, 0);
  const band = makeStandard('#e9c7cf', 0.9, 0);
  if (round) {
    addPart(g, cyl(d / 2, d / 2 + 0.05, 0.7, 32), linen, 0, 0.35, 0);
    addPart(g, cyl(d / 2 + 0.012, d / 2 + 0.02, 0.06, 32), band, 0, 0.67, 0);
  } else {
    addPart(g, new RoundedBoxGeometry(w, 0.7, d, 3, 0.03), linen, 0, 0.35, 0);
    addPart(g, new RoundedBoxGeometry(w + 0.02, 0.06, d + 0.02, 2, 0.02), band, 0, 0.66, 0);
  }
}

function flower(g: THREE.Group, x: number, y: number, z: number, color: string, r = 0.032) {
  addPart(g, new THREE.IcosahedronGeometry(r, 1), makeStandard(color, 0.7, 0), x, y, z);
  addPart(g, new THREE.IcosahedronGeometry(r * 0.7, 0), makeStandard('#7fa06f', 0.8, 0), x + r * 0.9, y - r * 0.5, z);
}

/** Things hired for a celebration (engine/party.ts); null for anything else */
export function buildPartyThing(g: THREE.Group, id: string): [number, number, number] | null {
  switch (id) {
    case 'party_buffet': {
      addContactShadow(g, 1.8, 0.8);
      clothTable(g, 1.72, 0.7);
      const plate = makeStandard('#ffffff', 0.25, 0.05);
      // Canapés, fruit and little cakes on trays
      [-0.6, -0.2].forEach((x, t) => {
        addPart(g, cyl(0.17, 0.15, 0.02), plate, x, 0.71, 0.08);
        for (let i = 0; i < 7; i++) {
          const a = (i / 7) * Math.PI * 2;
          const top = t ? ['#fb7185', '#fef08a', '#a78bfa'][i % 3] : ['#e2574c', '#8fbf5f', '#f4a259'][i % 3];
          addPart(g, cyl(0.03, 0.032, 0.024, 10), makeStandard(t ? '#f3d9b1' : '#d9a866', 0.8, 0), x + Math.cos(a) * 0.105, 0.732, 0.08 + Math.sin(a) * 0.105);
          addPart(g, ball(0.021, 10), makeStandard(top, 0.5, 0), x + Math.cos(a) * 0.105, 0.757, 0.08 + Math.sin(a) * 0.105);
        }
      });
      // Punch with fruit in it, and glasses
      const glass = new THREE.MeshStandardMaterial({ color: '#e8f4f8', transparent: true, opacity: 0.4, roughness: 0.05 });
      addPart(g, new THREE.SphereGeometry(0.17, 24, 14, 0, Math.PI * 2, Math.PI * 0.42, Math.PI * 0.58), glass, 0.36, 0.88, 0);
      addPart(g, new THREE.SphereGeometry(0.155, 24, 12, 0, Math.PI * 2, Math.PI * 0.55, Math.PI * 0.45), makeStandard('#f0616d', 0.15, 0), 0.36, 0.88, 0);
      addPart(g, cyl(0.15, 0.15, 0.006), makeStandard('#f2707b', 0.1, 0), 0.36, 0.856, 0);
      [[0.3, 0.05], [0.42, -0.04], [0.37, 0.08]].forEach(([x, z]) => addPart(g, cyl(0.028, 0.028, 0.01, 14), makeStandard('#fbbf24', 0.5, 0), x, 0.862, z));
      for (let i = 0; i < 6; i++) addPart(g, cyl(0.028, 0.022, 0.08, 12), glass, 0.62 + (i % 2) * 0.09, 0.73, -0.16 + Math.floor(i / 2) * 0.12);
      ['#f9a8d4', '#ffffff', '#fbcfe8', '#fda4af'].forEach((c, i) => flower(g, -0.42 + (i % 2) * 0.06, 0.8 + (i > 1 ? 0.05 : 0), -0.18 + (i % 3) * 0.04, c, 0.045));
      addPart(g, cyl(0.045, 0.035, 0.1, 14), plate, -0.39, 0.74, -0.16);
      return [1.75, 0.95, 0.75];
    }
    case 'wedding_arch': {
      addContactShadow(g, 1.95, 0.5);
      const white = makeStandard('#fdfaf4', 0.6, 0);
      const blooms = ['#fbcfe8', '#ffffff', '#f9a8d4', '#fde7c8', '#fb9fb4'].map((c) => makeStandard(c, 0.7, 0));
      const greens = ['#8fae7c', '#6f9463'].map((c) => makeStandard(c, 0.85, 0));
      // Two slim frames with a light roof of cloth between them
      for (const z of [-0.18, 0.18]) {
        for (const x of [-0.82, 0.82]) addPart(g, cyl(0.026, 0.03, 1.5, 12), white, x, 0.75, z);
        addPart(g, new THREE.TorusGeometry(0.82, 0.026, 10, 36, Math.PI), white, 0, 1.5, z);
      }
      const cloth = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.55, roughness: 0.95, side: THREE.DoubleSide, depthWrite: false });
      addPart(g, new THREE.CylinderGeometry(0.8, 0.8, 0.34, 40, 1, true, -Math.PI / 2, Math.PI), cloth, 0, 1.5, 0, false).rotation.x = -Math.PI / 2;
      for (const x of [-0.82, 0.82]) addPart(g, new RoundedBoxGeometry(0.05, 1.42, 0.3, 2, 0.02), cloth, x, 0.76, 0, false);
      // Flowers climb one side and run over the top
      for (let i = 0; i < 58; i++) {
        const u = i / 57;
        const a = Math.PI * (1.02 - u * 0.9);
        const low = i < 13;
        const n = Math.sin(i * 12.9) * 0.5 + 0.5;
        const m = Math.sin(i * 7.3) * 0.5 + 0.5;
        const x = low ? -0.82 + (n - 0.5) * 0.14 : Math.cos(a) * (0.83 + (n - 0.5) * 0.1);
        const y = low ? 0.35 + i * 0.09 : 1.5 + Math.sin(a) * (0.83 + (n - 0.5) * 0.1);
        const leaf = i % 3 === 0;
        const b = addPart(g, new THREE.IcosahedronGeometry(leaf ? 0.05 : 0.036 + m * 0.034, 1), leaf ? greens[i % 2] : blooms[i % 5], x, y, 0.2 - m * 0.4);
        if (leaf) b.scale.set(1.3, 0.7, 1);
      }
      return [1.9, 2.3, 0.6];
    }
    case 'venue_flags': {
      // Two poles with a rope of flags and little lights in between, high enough to walk under
      const pole = makeStandard('#8a6a48', 0.8, 0);
      const rope = makeStandard('#d8c7a4', 1, 0);
      const bulb = makeStandard('#fff0cf', 0.4, 0, { emissive: '#ffd58a', emissiveIntensity: 0 });
      const flags = ['#f0616d', '#f7b538', '#4fb3a5', '#5b8fd9', '#f7f3ea'].map((c) => makeStandard(c, 0.9, 0, { side: THREE.DoubleSide, emissive: c, emissiveIntensity: 0.16 }));
      const top = 2.55;
      for (const s of [-1, 1]) {
        addPart(g, cyl(0.035, 0.045, top + 0.1, 10), pole, s * 1.93, (top + 0.1) / 2, 0);
        addPart(g, ball(0.06, 12), flags[1], s * 1.93, top + 0.13, 0);
      }
      const tri = new THREE.Shape();
      tri.moveTo(-0.12, 0);
      tri.lineTo(0.12, 0);
      tri.lineTo(0, -0.26);
      tri.closePath();
      const flag = new THREE.ShapeGeometry(tri);
      const n = 11;
      const at = (i: number) => new THREE.Vector3(-1.93 + (3.86 * i) / n, top - 0.36 * (1 - ((2 * i) / n - 1) ** 2), 0);
      for (let i = 0; i < n; i++) {
        const [a, b] = [at(i), at(i + 1)];
        const mid = a.clone().add(b).multiplyScalar(0.5);
        const line = addPart(g, cyl(0.008, 0.008, a.distanceTo(b), 5), rope, mid.x, mid.y, 0, false);
        line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), b.clone().sub(a).normalize());
        addPart(g, flag, flags[i % flags.length], mid.x, mid.y, 0, false);
        if (i) addPart(g, ball(0.035, 10), bulb, a.x, a.y - 0.03, 0, false);
      }
      g.userData.lampGlowMat = bulb;
      g.userData.lampGlowNight = 2.6;
      return [4, 2.7, 0.3];
    }
    case 'party_balloons': {
      addContactShadow(g, 0.5, 0.5);
      addPart(g, cyl(0.07, 0.1, 0.09, 16), makeStandard('#e6b84c', 0.35, 0.5), 0, 0.045, 0);
      const string = makeStandard('#e2e8f0', 0.8, 0);
      ['#f472b6', '#fbbf24', '#38bdf8', '#a78bfa', '#34d399'].forEach((c, i) => {
        const a = (i / 5) * Math.PI * 2 + 0.4;
        const [x, y, z] = [Math.cos(a) * 0.19, 1.5 + (i % 3) * 0.17, Math.sin(a) * 0.19];
        const b = addPart(g, ball(0.145, 20), makeStandard(c, 0.18, 0.05), x, y, z);
        b.scale.y = 1.18;
        addPart(g, new THREE.ConeGeometry(0.022, 0.035, 8), makeStandard(c, 0.3, 0), x, y - 0.185, z);
        const from = new THREE.Vector3(0, 0.08, 0);
        const to = new THREE.Vector3(x, y - 0.2, z);
        const line = addPart(g, cyl(0.003, 0.003, from.distanceTo(to), 5), string, x / 2, (0.08 + y - 0.2) / 2, z / 2, false);
        line.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
      });
      return [0.7, 2, 0.7];
    }
    case 'party_cake':
    case 'wedding_cake': {
      addContactShadow(g, 0.8, 0.8);
      clothTable(g, 0.72, 0.72, true);
      const wedding = id === 'wedding_cake';
      const icing = makeStandard(wedding ? '#fffaf2' : '#f9a8d4', 0.55, 0);
      const trim = makeStandard(wedding ? '#f3d9a4' : '#ffffff', 0.5, 0);
      addPart(g, cyl(0.25, 0.25, 0.015, 30), makeStandard('#d9dee5', 0.2, 0.6), 0, 0.71, 0);
      let y = 0.717;
      const tiers = wedding ? [0.215, 0.165, 0.12, 0.078] : [0.2, 0.13];
      for (const r of tiers) {
        const h = wedding ? 0.125 : 0.13;
        addPart(g, cyl(r, r, h, 34), icing, 0, y + h / 2, 0);
        const beads = Math.round(r * 110);
        for (let i = 0; i < beads; i++) {
          const a = (i / beads) * Math.PI * 2;
          addPart(g, ball(0.012, 8), trim, Math.cos(a) * r, y + 0.01, Math.sin(a) * r, false);
        }
        if (wedding)
          for (let i = 0; i < 3; i++) {
            const a = 0.5 + i * 0.34 + r * 9;
            flower(g, Math.cos(a) * r, y + h, Math.sin(a) * r, ['#fbcfe8', '#ffffff', '#f9a8d4'][i], 0.028);
          }
        y += h;
      }
      if (wedding) {
        // Two little hearts at the very top
        for (const s of [-1, 1]) {
          const m = makeStandard(s < 0 ? '#fb7185' : '#e6b84c', 0.35, 0.1);
          addPart(g, ball(0.02, 12), m, s * 0.026 - 0.011, y + 0.036, 0);
          addPart(g, ball(0.02, 12), m, s * 0.026 + 0.011, y + 0.036, 0);
          addPart(g, new THREE.ConeGeometry(0.029, 0.042, 14), m, s * 0.026, y + 0.012, 0).rotation.x = Math.PI;
        }
      } else {
        ['#38bdf8', '#fbbf24', '#34d399', '#a78bfa', '#fb7185'].forEach((c, i) => {
          const a = (i / 5) * Math.PI * 2;
          const [x, z] = [Math.cos(a) * 0.08, Math.sin(a) * 0.08];
          addPart(g, cyl(0.007, 0.007, 0.08, 8), makeStandard(c, 0.5, 0), x, y + 0.04, z);
          const flame = addPart(g, ball(0.012, 8), makeStandard('#ffd166', 0.3, 0, { emissive: '#ff9f1c', emissiveIntensity: 2 }), x, y + 0.095, z, false);
          flame.scale.y = 1.7;
        });
      }
      return [0.8, wedding ? 1.3 : 1.1, 0.8];
    }
  }
  return null;
}

const PIECES = 130;
const FALL = 6;

/** Paper confetti that bursts up over a place and flutters down */
export class Confetti {
  readonly mesh = new THREE.InstancedMesh(
    new THREE.PlaneGeometry(0.05, 0.032),
    new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }),
    PIECES
  );
  private shown: number | undefined;
  private from = -99;
  private fresh = true;
  private at = new THREE.Vector3();
  private pose = new THREE.Object3D();
  private bits = Array.from({ length: PIECES }, () => ({ a: Math.random() * Math.PI * 2, r: Math.sqrt(Math.random()) * 2.1, h: 2.1 + Math.random() * 1.3, w: 2 + Math.random() * 5, s: Math.random() * 9 }));

  constructor() {
    const colors = ['#f472b6', '#fbbf24', '#38bdf8', '#34d399', '#a78bfa', '#ffffff'].map((c) => new THREE.Color(c));
    for (let i = 0; i < PIECES; i++) this.mesh.setColorAt(i, colors[i % colors.length]);
    this.mesh.frustumCulled = false;
    this.mesh.visible = false;
  }

  update(key: number | undefined, x: number, z: number, elapsed: number) {
    // Whatever flew before the game was opened stays in the past
    if (key !== this.shown && key !== undefined && !this.fresh) {
      this.from = elapsed;
      this.at.set(x, 0, z);
    }
    this.shown = key;
    this.fresh = false;
    const t = elapsed - this.from;
    this.mesh.visible = t >= 0 && t < FALL;
    if (!this.mesh.visible) return;
    const out = 1 - Math.exp(-t * 3.5);
    this.bits.forEach((b, i) => {
      const y = 1.2 + (b.h - 1.2) * out - Math.max(0, t - 0.6) * (0.55 + b.w * 0.04);
      const flutter = 0.12 * Math.sin(t * b.w + b.s);
      this.pose.position.set(this.at.x + Math.cos(b.a) * b.r * out + flutter, Math.max(0.045, y), this.at.z + Math.sin(b.a) * b.r * out + flutter);
      if (y <= 0.045) this.pose.rotation.set(Math.PI / 2, 0, b.s);
      else this.pose.rotation.set(t * b.w + b.s, t * b.w * 0.7, b.s);
      this.pose.scale.setScalar(Math.min(1, (FALL - t) * 1.5));
      this.pose.updateMatrix();
      this.mesh.setMatrixAt(i, this.pose.matrix);
    });
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
