import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { addContactShadow, addPart, makeCeramicMat, makeFabricMat, makeMetalMat, makeStandard, makeWoodMat } from './models';

/** Things of the café, the park and the playground */

export type Hit = [number, number, number];

export const rb = (w: number, h: number, d: number, r = 0.02) =>
  new RoundedBoxGeometry(w, h, d, 3, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));
export const cyl = (rt: number, rl: number, h: number, seg = 16) => new THREE.CylinderGeometry(rt, rl, h, seg);
export const ball = (r: number, seg = 14) => new THREE.SphereGeometry(r, seg, Math.round(seg * 0.75));
const SKY = '#5b8db8';

/** The way down the playground slide as distance along it and height */
export const KID_SLIDE: Array<[number, number]> = [
  [-0.45, 1.22],
  [-0.2, 1.1],
  [0.75, 0.42],
  [1.05, 0.31],
  [1.36, 0.29],
];

/** A painted board: lettering on a canvas */
export function board(
  lines: Array<{ text: string; size: number; color?: string; y: number }>,
  w: number,
  h: number,
  paper: string
): THREE.Material {
  const px = 220;
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(w * px);
  canvas.height = Math.round(h * px);
  const c = canvas.getContext('2d')!;
  c.fillStyle = paper;
  c.fillRect(0, 0, canvas.width, canvas.height);
  c.textAlign = 'center';
  c.textBaseline = 'middle';
  for (const l of lines) {
    c.fillStyle = l.color ?? '#fff7e6';
    c.font = `800 ${Math.round(l.size * px)}px "Nunito", "Trebuchet MS", sans-serif`;
    c.fillText(l.text, canvas.width / 2, l.y * canvas.height, canvas.width * 0.92);
  }
  const map = new THREE.CanvasTexture(canvas);
  map.colorSpace = THREE.SRGBColorSpace;
  map.anisotropy = 4;
  return new THREE.MeshStandardMaterial({ map, roughness: 0.85 });
}

export function signPost(g: THREE.Group, title: string, sub: string, paper: string, wood: THREE.Material): Hit {
  addContactShadow(g, 1.9, 0.4);
  for (const x of [-0.82, 0.82]) addPart(g, rb(0.09, 1.62, 0.09, 0.02), wood, x, 0.81, 0);
  addPart(g, rb(1.92, 0.08, 0.16, 0.02), wood, 0, 1.64, 0);
  addPart(g, rb(1.72, 0.72, 0.06, 0.02), wood, 0, 1.18, 0);
  const face = board(
    [
      { text: title, size: 0.27, y: 0.4 },
      { text: sub, size: 0.12, y: 0.77, color: '#ffe3a8' },
    ],
    1.6,
    0.6,
    paper
  );
  addPart(g, new THREE.PlaneGeometry(1.6, 0.6), face, 0, 1.18, 0.032, false);
  addPart(g, new THREE.PlaneGeometry(1.6, 0.6), face, 0, 1.18, -0.032, false).rotation.y = Math.PI;
  return [1.9, 1.7, 0.4];
}

export function duck(color: string): THREE.Group {
  const d = new THREE.Group();
  const body = makeStandard(color, 0.7);
  const b = addPart(d, ball(0.12), body, 0, 0.05, 0);
  b.scale.set(0.8, 0.68, 1.25);
  addPart(d, new THREE.ConeGeometry(0.05, 0.1, 8), body, 0, 0.1, -0.16).rotation.x = -1;
  addPart(d, cyl(0.032, 0.045, 0.1, 8), body, 0, 0.13, 0.1);
  addPart(d, ball(0.058, 10), makeStandard(color === '#f8fafc' ? color : '#2f6f4e', 0.6), 0, 0.2, 0.12);
  const beak = addPart(d, new THREE.ConeGeometry(0.024, 0.07, 8), makeStandard('#f59e0b', 0.6), 0, 0.19, 0.195);
  beak.rotation.x = Math.PI / 2;
  beak.scale.y = 1;
  return d;
}

export function buildVenueThing(g: THREE.Group, id: string, color: string, maxAniso: number): Hit | null {
  const wood = makeWoodMat('#8a5f3c', maxAniso, 0.3);
  const steel = makeMetalMat('#cbd5e1', 0.3);
  const white = makeCeramicMat('#f8fafc');
  switch (id) {
    case 'cafe_set': {
      addContactShadow(g, 1.75, 0.85);
      const top = makeWoodMat(color, maxAniso, 0.3);
      const iron = makeStandard('#2b2f33', 0.55, 0.3);
      addPart(g, cyl(0.36, 0.36, 0.035, 32), top, 0, 0.74, 0);
      addPart(g, cyl(0.03, 0.03, 0.72, 10), iron, 0, 0.37, 0);
      addPart(g, cyl(0.2, 0.23, 0.025, 24), iron, 0, 0.013, 0);
      for (const s of [-1, 1]) {
        addPart(g, cyl(0.19, 0.18, 0.045, 24), top, s * 0.62, 0.45, 0);
        for (const [x, z] of [
          [-0.13, -0.13],
          [0.13, -0.13],
          [-0.13, 0.13],
          [0.13, 0.13],
        ])
          addPart(g, cyl(0.013, 0.016, 0.44, 8), iron, s * 0.62 + x, 0.22, z);
        const back = addPart(g, new THREE.TorusGeometry(0.17, 0.014, 8, 20, Math.PI), iron, s * 0.8, 0.68, 0);
        back.rotation.y = Math.PI / 2;
        for (const z of [-0.17, 0.17]) addPart(g, cyl(0.013, 0.013, 0.24, 8), iron, s * 0.8, 0.57, z);
        addPart(g, rb(0.02, 0.1, 0.3, 0.008), top, s * 0.795, 0.74, 0);
      }
      addPart(g, cyl(0.035, 0.03, 0.08, 12), white, 0, 0.8, 0);
      addPart(g, ball(0.04, 10), makeStandard('#e2725b', 0.7), 0, 0.88, 0);
      return [1.7, 0.92, 0.84];
    }
    case 'venue_counter': {
      addContactShadow(g, 2.95, 0.85);
      const front = makeWoodMat(color, maxAniso, 0.35);
      const stone = makeStandard('#efe9df', 0.45, 0.04);
      addPart(g, rb(2.9, 0.92, 0.62, 0.02), front, 0, 0.46, -0.02);
      for (let i = 0; i < 9; i++) addPart(g, rb(0.02, 0.78, 0.012, 0.004), wood, -1.28 + i * 0.32, 0.46, 0.295);
      addPart(g, rb(2.98, 0.05, 0.74, 0.015), stone, 0, 0.945, 0);
      // Pastry case
      const glass = new THREE.MeshStandardMaterial({
        color: '#e6f4f7',
        transparent: true,
        opacity: 0.28,
        roughness: 0.15,
        depthWrite: false,
      });
      addPart(g, rb(1.02, 0.03, 0.46, 0.01), wood, 0.86, 0.985, 0);
      addPart(g, new THREE.BoxGeometry(1.0, 0.34, 0.44), glass, 0.86, 1.17, 0, false);
      addPart(g, rb(0.96, 0.015, 0.36, 0.006), stone, 0.86, 1.15, 0);
      const bun = makeStandard('#c98a45', 0.8);
      const cream = makeStandard('#fff3df', 0.7);
      const berry = makeStandard('#c2415d', 0.6);
      for (let i = 0; i < 5; i++) {
        const x = 0.48 + i * 0.19;
        const c = addPart(g, new THREE.TorusGeometry(0.05, 0.026, 8, 14, Math.PI * 1.3), bun, x, 1.025, 0.08, false);
        c.rotation.x = Math.PI / 2;
        addPart(g, cyl(0.055, 0.045, 0.06, 14), i % 2 ? cream : berry, x, 1.19, 0.06, false);
        addPart(g, ball(0.02, 8), i % 2 ? berry : cream, x, 1.23, 0.06, false);
      }
      // Espresso machine
      addPart(g, rb(0.56, 0.36, 0.38, 0.04), steel, -0.95, 1.16, -0.06);
      addPart(g, rb(0.5, 0.05, 0.3, 0.015), makeStandard('#2b2f33', 0.5, 0.3), -0.95, 1.37, -0.06);
      for (const x of [-1.07, -0.83]) {
        addPart(g, cyl(0.035, 0.035, 0.05, 12), makeStandard('#2b2f33', 0.5), x, 1.09, -0.27);
        addPart(g, cyl(0.03, 0.024, 0.05, 12), white, x, 1.0, -0.28);
      }
      for (let i = 0; i < 3; i++) addPart(g, cyl(0.036, 0.028, 0.06, 12), white, -1.1 + i * 0.13, 1.425, -0.05);
      // Till
      addPart(g, rb(0.26, 0.1, 0.24, 0.02), makeStandard('#334155', 0.5), -0.2, 1.02, -0.04);
      addPart(g, rb(0.24, 0.18, 0.02, 0.01), makeStandard('#1f2937', 0.4), -0.2, 1.16, -0.1).rotation.x = 0.35;
      addPart(g, cyl(0.045, 0.04, 0.1, 12), makeStandard(SKY, 0.5), 0.12, 1.02, 0.12);
      return [2.9, 1.4, 0.8];
    }
    case 'venue_backbar': {
      addContactShadow(g, 2.95, 0.6);
      const body = makeWoodMat(color, maxAniso, 0.35);
      addPart(g, rb(2.9, 0.9, 0.5, 0.02), body, 0, 0.45, -0.2);
      addPart(g, rb(2.94, 0.04, 0.54, 0.01), makeStandard('#efe9df', 0.5), 0, 0.92, -0.19);
      for (const y of [1.4, 1.78]) addPart(g, rb(2.7, 0.035, 0.22, 0.008), wood, 0, y, -0.33);
      const jars = ['#c98a45', '#7c4a2a', '#e8d8b8', '#5f8f73', '#c2415d', SKY];
      for (let i = 0; i < 9; i++) {
        addPart(g, cyl(0.055, 0.055, 0.15, 12), makeStandard(jars[i % 6], 0.6), -1.2 + i * 0.3, 1.495, -0.32);
        addPart(g, cyl(0.045, 0.034, 0.08, 12), white, -1.2 + i * 0.3, 1.84, -0.32);
      }
      const menu = board(
        [
          { text: 'МЕНЮ', size: 0.16, y: 0.18 },
          { text: 'кава · какао · чай', size: 0.1, y: 0.46, color: '#ffe3a8' },
          { text: 'круасани · тістечка', size: 0.1, y: 0.68, color: '#ffe3a8' },
          { text: 'сніданок цілий день', size: 0.09, y: 0.88, color: '#cfe8d8' },
        ],
        1.5,
        0.62,
        '#24312c'
      );
      addPart(g, rb(1.56, 0.68, 0.03, 0.01), wood, 0, 2.2, -0.44);
      addPart(g, new THREE.PlaneGeometry(1.5, 0.62), menu, 0, 2.2, -0.42, false);
      addPart(g, rb(0.3, 0.26, 0.26, 0.03), makeMetalMat('#d97757', 0.4), -1.1, 1.07, -0.2);
      addPart(g, cyl(0.09, 0.11, 0.2, 16), steel, 1.1, 1.04, -0.2);
      return [2.9, 1.95, 0.9];
    }
    case 'venue_sign_cafe':
      return signPost(g, 'РАНОК', 'кав’ярня · 8:00–22:00', '#2f6f5e', wood);
    case 'venue_sign_park':
      return signPost(g, 'МІСЬКИЙ ПАРК', 'Мрієво · 6:00–22:00', '#3d6b8c', wood);
    case 'venue_icecream': {
      addContactShadow(g, 1.8, 0.8);
      const paint = makeStandard(color, 0.5, 0.05);
      addPart(g, rb(1.3, 0.62, 0.66, 0.05), paint, 0, 0.62, 0);
      addPart(g, rb(1.36, 0.05, 0.72, 0.02), white, 0, 0.955, 0);
      for (let i = 0; i < 6; i++)
        addPart(g, rb(0.11, 0.5, 0.012, 0.004), i % 2 ? white : makeStandard('#f9a8b8', 0.6), -0.55 + i * 0.22, 0.62, 0.335);
      const tubs = ['#fff3df', '#f9a8b8', '#7c4a2a', '#b7dfae'];
      tubs.forEach((c, i) => {
        addPart(g, cyl(0.1, 0.09, 0.05, 18), steel, -0.42 + i * 0.28, 0.995, 0.05);
        const s = addPart(g, ball(0.085), makeStandard(c, 0.8), -0.42 + i * 0.28, 1.015, 0.05);
        s.scale.y = 0.6;
      });
      const tyre = makeStandard('#2b2f33', 0.8);
      for (const z of [-0.36, 0.36]) {
        addPart(g, new THREE.TorusGeometry(0.24, 0.03, 8, 24), tyre, -0.36, 0.27, z);
        for (let i = 0; i < 4; i++) addPart(g, cyl(0.008, 0.008, 0.46, 6), steel, -0.36, 0.27, z).rotation.z = (i * Math.PI) / 4;
      }
      addPart(g, cyl(0.025, 0.025, 0.4, 8), wood, 0.5, 0.2, 0);
      addPart(g, cyl(0.02, 0.02, 1.4, 8), steel, 0.5, 1.65, -0.1);
      const shade = new THREE.Group();
      shade.position.set(0.1, 2.25, 0);
      for (let i = 0; i < 8; i++) {
        const slice = new THREE.ConeGeometry(0.95, 0.34, 4, 1, true, (i * Math.PI) / 4, Math.PI / 4);
        const m = addPart(shade, slice, makeFabricMat(i % 2 ? '#fff7ec' : color, maxAniso), 0, 0, 0);
        (m.material as THREE.Material).side = THREE.DoubleSide;
      }
      g.add(shade);
      // Waffle cone for a sign
      const cone = addPart(g, new THREE.ConeGeometry(0.09, 0.26, 12), makeStandard('#d9a05b', 0.8), -0.56, 1.13, -0.2);
      cone.rotation.x = Math.PI;
      addPart(g, ball(0.095), makeStandard('#f9a8b8', 0.7), -0.56, 1.3, -0.2);
      return [1.5, 2.3, 0.8];
    }
    case 'venue_pond': {
      // 6 by 4 cells: a stony rim, water, lilies, reeds and ducks on their rounds
      const outline = (r: number) => {
        const s = new THREE.Shape();
        for (let i = 0; i <= 40; i++) {
          const a = (i / 40) * Math.PI * 2;
          const k = 1 + 0.06 * Math.sin(a * 3 + 0.6) + 0.04 * Math.sin(a * 5);
          s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * 2.75 * k * r, Math.sin(a) * 1.75 * k * r);
        }
        return s;
      };
      const flat = (r: number, mat: THREE.Material, y: number) => {
        const m = addPart(g, new THREE.ShapeGeometry(outline(r), 1), mat, 0, y, 0, false);
        m.rotation.x = -Math.PI / 2;
        m.receiveShadow = true;
        return m;
      };
      flat(1.04, makeStandard('#b9a98c', 0.95), 0.012);
      flat(0.95, new THREE.MeshStandardMaterial({ color: '#3f8fa6', roughness: 0.22, metalness: 0.1 }), 0.03);
      flat(0.6, new THREE.MeshStandardMaterial({ color: '#357f98', roughness: 0.2, metalness: 0.1 }), 0.032);
      const stone = ['#a8a29a', '#bdb6ab', '#918b83'].map((c) => makeStandard(c, 0.95));
      for (let i = 0; i < 26; i++) {
        const a = (i / 26) * Math.PI * 2;
        const k = 1 + 0.06 * Math.sin(a * 3 + 0.6) + 0.04 * Math.sin(a * 5);
        const s = addPart(
          g,
          ball(0.17 + 0.05 * Math.sin(i * 2.7), 8),
          stone[i % 3],
          Math.cos(a) * 2.72 * k,
          0.03,
          Math.sin(a) * 1.72 * k
        );
        s.scale.set(1.2, 0.6, 0.9);
        s.rotation.y = -a;
      }
      const leaf = makeStandard('#5b9a57', 0.8);
      for (const [x, z, r] of [
        [1.6, 0.5, 0.2],
        [1.9, 0.1, 0.15],
        [1.35, 0.85, 0.13],
        [-1.8, -0.6, 0.18],
      ]) {
        addPart(g, cyl(r, r, 0.012, 16), leaf, x, 0.045, z, false);
        if (r > 0.16) addPart(g, ball(0.055, 8), makeStandard('#f6b6cf', 0.7), x, 0.08, z, false);
      }
      const reed = makeStandard('#6d8b4a', 0.9);
      const cob = makeStandard('#6b4a2f', 0.9);
      for (let i = 0; i < 9; i++) {
        const x = -2.15 + (i % 3) * 0.14;
        const z = 0.4 + Math.floor(i / 3) * 0.16;
        const h = 0.62 + 0.2 * Math.sin(i * 1.9);
        addPart(g, cyl(0.008, 0.012, h, 5), reed, x, h / 2, z).rotation.z = 0.08 * Math.sin(i);
        if (i % 2) addPart(g, cyl(0.022, 0.022, 0.12, 8), cob, x, h, z);
      }
      const ducks = ['#f8fafc', '#8b6b4a', '#a78b6a'].map((c, i) => {
        const d = duck(c);
        d.scale.setScalar(i === 2 ? 0.8 : 1);
        g.add(d);
        return d;
      });
      g.userData.tick = (t: number) =>
        ducks.forEach((d, i) => {
          const at = (s: number): [number, number] => [
            Math.cos(s * 0.16 + i * 2.2) * (1.55 - i * 0.28) + 0.2 * Math.sin(s * 0.31 + i),
            Math.sin(s * 0.16 + i * 2.2) * (0.86 - i * 0.14),
          ];
          const [x, z] = at(t);
          const [nx, nz] = at(t + 0.2);
          d.position.set(x, 0.035 + 0.008 * Math.sin(t * 2 + i), z);
          d.rotation.y = Math.atan2(nx - x, nz - z);
        });
      (g.userData.tick as (t: number) => void)(0);
      return [5.4, 0.35, 3.4];
    }
    case 'play_swing': {
      addContactShadow(g, 1.9, 0.95);
      const frame = makeStandard(color, 0.5, 0.05);
      for (const x of [-0.92, 0.92])
        for (const s of [-1, 1]) addPart(g, cyl(0.035, 0.035, 1.84, 10), frame, x, 0.88, s * 0.24).rotation.x = -s * 0.27;
      addPart(g, cyl(0.04, 0.04, 1.96, 10), frame, 0, 1.74, 0).rotation.z = Math.PI / 2;
      const seat = new THREE.Group();
      seat.position.y = 1.74;
      const hung = new THREE.Group();
      hung.position.y = -1.74;
      seat.add(hung);
      g.add(seat);
      g.userData.swing = seat;
      for (const c of [-0.42, 0.42]) {
        addPart(hung, rb(0.44, 0.04, 0.24, 0.015), makeStandard('#f4c95d', 0.6), c, 0.44, 0);
        for (const x of [-0.2, 0.2]) addPart(hung, cyl(0.009, 0.009, 1.28, 6), steel, c + x, 1.1, 0);
      }
      return [1.95, 1.8, 0.95];
    }
    case 'kids_slide': {
      addContactShadow(g, 0.95, 2.8);
      const frame = makeStandard('#f4c95d', 0.55);
      const chute = makeStandard(color, 0.4, 0.05);
      // Tower with a little roof, and the ladder up to it
      for (const x of [-0.36, 0.36]) for (const z of [-1.0, -0.42]) addPart(g, cyl(0.035, 0.035, 2.05, 10), frame, x, 1.02, z);
      addPart(g, rb(0.78, 0.05, 0.66, 0.015), wood, 0, 1.17, -0.71);
      for (const x of [-0.36, 0.36]) addPart(g, rb(0.03, 0.3, 0.56, 0.01), chute, x, 1.42, -0.71);
      const roof = addPart(g, new THREE.ConeGeometry(0.66, 0.42, 4), chute, 0, 2.24, -0.71);
      roof.rotation.y = Math.PI / 4;
      for (const x of [-0.22, 0.22]) addPart(g, cyl(0.02, 0.02, 1.3, 8), frame, x, 0.6, -1.2).rotation.x = 0.27;
      for (let i = 0; i < 5; i++)
        addPart(g, cyl(0.018, 0.018, 0.44, 8), steel, 0, 0.18 + i * 0.22, -1.32 + i * 0.062).rotation.z = Math.PI / 2;
      for (let i = 0; i + 1 < KID_SLIDE.length; i++) {
        const [a, b] = [KID_SLIDE[i], KID_SLIDE[i + 1]];
        const len = Math.hypot(b[0] - a[0], b[1] - a[1]) + 0.03;
        const pitch = -Math.atan2(b[1] - a[1], b[0] - a[0]);
        for (const [x, w, h, up] of [
          [0, 0.5, 0.03, 0],
          [-0.25, 0.03, 0.14, 0.055],
          [0.25, 0.03, 0.14, 0.055],
        ])
          addPart(g, rb(w, h, len, 0.008), chute, x, (a[1] + b[1]) / 2 + up, (a[0] + b[0]) / 2).rotation.x = pitch;
      }
      for (const x of [-0.2, 0.2]) addPart(g, cyl(0.025, 0.025, 0.3, 8), frame, x, 0.15, 1.2);
      return [0.9, 2.4, 2.8];
    }
    case 'sandbox': {
      addContactShadow(g, 1.95, 1.95);
      const plank = makeWoodMat(color, maxAniso, 0.3);
      for (const s of [-1, 1]) {
        addPart(g, rb(1.9, 0.18, 0.14, 0.03), plank, 0, 0.09, s * 0.88);
        addPart(g, rb(0.14, 0.18, 1.9, 0.03), plank, s * 0.88, 0.09, 0);
      }
      const sand = makeStandard('#ecd29a', 0.98);
      addPart(g, rb(1.7, 0.08, 1.7, 0.02), sand, 0, 0.07, 0);
      for (const [x, z, r] of [
        [-0.3, -0.25, 0.3],
        [0.35, 0.1, 0.22],
      ]) {
        const h = addPart(g, ball(r), sand, x, 0.1, z);
        h.scale.y = 0.4;
      }
      // A castle, a bucket and a spade
      for (const [x, z, h] of [
        [-0.35, -0.3, 0.2],
        [-0.2, -0.38, 0.15],
        [-0.45, -0.15, 0.13],
      ])
        addPart(g, cyl(0.055, 0.075, h, 10), sand, x, 0.18 + h / 2, z);
      addPart(g, new THREE.ConeGeometry(0.05, 0.08, 8), makeStandard('#e2725b', 0.7), -0.35, 0.42, -0.3);
      addPart(g, cyl(0.09, 0.065, 0.15, 14), makeStandard(SKY, 0.5), 0.4, 0.2, -0.45);
      const spade = addPart(g, rb(0.02, 0.3, 0.02, 0.008), makeStandard('#e2725b', 0.6), 0.05, 0.2, 0.42);
      spade.rotation.z = 0.5;
      addPart(g, rb(0.09, 0.1, 0.015, 0.006), makeStandard('#e2725b', 0.6), 0.12, 0.13, 0.42).rotation.z = 0.5;
      return [1.9, 0.3, 1.9];
    }
    default:
      return null;
  }
}

export interface SlidePlace {
  x: number;
  y: number;
  z: number;
  rot: number;
  pitch: number;
  pose: string;
  phase: number;
  exact: boolean;
}

/** Where somebody on the playground slide is after `t` seconds, in the slide's own coordinates */
export function kidSlidePlace(t: number): SlidePlace {
  const mix = (a: number, b: number, u: number) => a + (b - a) * u;
  const soft = (u: number) => {
    const c = Math.max(0, Math.min(1, u));
    return c * c * (3 - 2 * c);
  };
  const CLIMB = 2.2;
  const SIT = 2.9;
  const DOWN = 4.1;
  const UP = 4.9;
  const ROUND = 8.2;
  const c = t % ROUND;
  const at = (x: number, y: number, z: number, rot: number, pose: string, phase = 0, exact = false, pitch = 0): SlidePlace => ({
    x,
    y,
    z,
    rot,
    pitch,
    pose,
    phase,
    exact,
  });
  if (c < CLIMB) {
    const u = c / CLIMB;
    return at(0, 1.16 * soft(u * 1.05), mix(-1.42, -0.8, soft((u - 0.45) / 0.55)), 0, 'climbstep', (c * 1.5) % 1, true);
  }
  if (c < SIT)
    return at(
      0,
      mix(1.16, KID_SLIDE[0][1], soft((c - CLIMB) / 0.5)),
      mix(-0.8, KID_SLIDE[0][0], soft((c - CLIMB) / 0.6)),
      0,
      'slidesit',
      soft((c - CLIMB) / 0.6) * 0.999
    );
  if (c < DOWN) {
    const u = (c - SIT) / (DOWN - SIT);
    const s = mix(KID_SLIDE[0][0], KID_SLIDE[KID_SLIDE.length - 1][0], u * u * 0.7 + u * 0.3);
    const i = Math.max(0, KID_SLIDE.findIndex((p, k) => k > 0 && p[0] >= s) - 1);
    const [p, q] = [KID_SLIDE[i], KID_SLIDE[i + 1]];
    return at(
      0,
      mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) + 0.02,
      s,
      0,
      'slidesit',
      1,
      true,
      -0.3 * soft(u * 4) * (1 - soft((u - 0.7) / 0.3))
    );
  }
  if (c < UP) return at(0, 0, mix(1.36, 1.62, soft((c - DOWN) / 0.5)), 0, 'idle');
  // Back to the ladder along the side
  const way: Array<[number, number]> = [
    [0, 1.62],
    [0.62, 1.4],
    [0.66, -1.3],
    [0, -1.5],
  ];
  const parts = way.slice(1).map((b, i) => Math.hypot(b[0] - way[i][0], b[1] - way[i][1]));
  let s = ((c - UP) / (ROUND - UP)) * parts.reduce((a, b) => a + b, 0);
  let i = 0;
  while (i < parts.length - 1 && s > parts[i]) s -= parts[i++];
  const [a, b] = [way[i], way[i + 1]];
  const u = Math.min(1, s / parts[i]);
  return at(mix(a[0], b[0], u), 0, mix(a[1], b[1], u), Math.atan2(b[0] - a[0], b[1] - a[1]), 'walk');
}
