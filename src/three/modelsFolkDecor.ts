import * as THREE from 'three';
import { makeStandard, makeWoodMat } from './models';
import { bowl, box, cane, CEIL, clay, cloth, CREAM, cushion, softPair, DBL, flat, fringe, glowing, hanging, jug, lathe, OAK, pleats, rnd, shade, shadowed, small, WALL, type Build } from './modelsEthno';
import { ball, cyl, rb, type Kit } from './modelsVariants';
import { ornament } from './textiles';

/** Lamps, pictures, straw and small things of the second country collection */
const TAU = Math.PI * 2;
const cord = (k: Kit, y: number, col = '#6b5a4a') => {
  k.put(cyl(0.055, 0.055, 0.028, 22), makeStandard(col, 0.6), 0, CEIL - 0.014, 0);
  k.put(cyl(0.006, 0.006, CEIL - y, 6), makeStandard(col, 0.6), 0, (CEIL + y) / 2, 0);
};
const lit = (col = '#fff0cf') => shade(col, 0.5);
/** A print behind glass in a wooden frame */
function framed(k: Kit, kind: string, x: number, y: number, w: number, h: number, wood: THREE.Material, main?: string, t = 0.028) {
  const z = WALL + 0.016;
  k.put(new THREE.PlaneGeometry(w - t, h - t), cloth(kind, main ?? k.color), x, y, z + 0.006, false);
  k.put(box(w - 0.01, h - 0.01, 0.012), makeStandard('#d8cbb4', 0.9), x, y, z - 0.004);
  for (const s of [-1, 1]) {
    k.put(rb(w, t, 0.034, 0.005), wood, x, y + s * (h / 2 - t / 2), z);
    k.put(rb(t, h - t * 2, 0.034, 0.005), wood, x + s * (w / 2 - t / 2), y, z);
  }
}
const candle = (k: Kit, x: number, y: number, z: number, h: number, flame: THREE.Material, r = 0.009) => {
  k.put(cyl(r * 0.9, r * 1.1, h, 12), makeStandard('#f4ead6', 0.6), x, y + h / 2, z);
  k.put(ball(0.009, 8), flame, x, y + h + 0.014, z, false).scale.y = 1.8;
};
const flameMat = () => makeStandard('#fde047', 0.3, 0, { emissive: '#f59e0b', emissiveIntensity: 0.15 });
/** Willow twigs with grey buds */
function willow(k: Kit, x: number, y: number, z: number, h: number, n: number, spread: number) {
  const twig = makeStandard('#6b4a34', 0.85);
  const bud = makeStandard('#d9d6cc', 0.95);
  for (let i = 0; i < n; i++) {
    const a = i * 2.4;
    const d = spread * (0.35 + rnd(i, 3) * 0.65);
    const top = h * (0.72 + rnd(i, 4) * 0.28);
    const at = (t: number): [number, number, number] => [x + Math.cos(a) * d * t * t, y + top * t, z + Math.sin(a) * d * t * t];
    k.rod(twig, at(0), at(0.55), 0.0032, 0.0025);
    k.rod(twig, at(0.55), at(1), 0.0025, 0.0014);
    for (let q = 0; q < 6; q++) {
      const p = at(0.42 + q * 0.115);
      k.put(ball(0.0085, 7), bud, p[0] + (q % 2 ? 0.007 : -0.007), p[1], p[2]).scale.y = 1.6;
    }
  }
}
/** Straw pyramids joined at their bases, hung by a thread */
function octa(k: Kit, m: THREE.Material, x: number, y: number, z: number, s: number, r: number) {
  const tip: [number, number, number][] = [[x, y + s, z], [x, y - s, z]];
  const ring = [0, 1, 2, 3].map((i): [number, number, number] => [x + Math.cos((i * TAU) / 4) * s * 0.8, y, z + Math.sin((i * TAU) / 4) * s * 0.8]);
  ring.forEach((p, i) => {
    k.rod(m, p, ring[(i + 1) % 4], r);
    for (const t of tip) k.rod(m, p, t, r);
  });
  return ring;
}
const threeCushions = (kinds: [string, string, string]): Build => (g, k) => {
  shadowed(g, 0.95, 0.7);
  cushion(k, kinds[0], -0.22, 0.21, -0.1, 0.42, 0.25, k.color).rotation.x = -0.35;
  cushion(k, kinds[1], 0.23, 0.21, -0.12, 0.43, -0.22, k.color).rotation.x = -0.35;
  cushion(k, kinds[2], 0.02, 0.185, 0.1, 0.37, 0.05, k.color).rotation.x = -0.42;
  return [0.9, 0.48, 0.65];
};

export const FOLK_DECOR: Record<string, Build> = {
  // ---- Lamps ----
  ceiling_feather: (g, k) => {
    cord(k, 1.95, '#b9b3aa');
    const glow = lit('#fff4e2');
    k.put(ball(0.17, 20), glow, 0, 1.78, 0, false).scale.y = 0.75;
    const map = ornament('knots', '#fff', 4, [3, 2]);
    const fluff = flat(k.color, map, 1, { emissive: '#ffdca8', emissiveIntensity: 0.04 });
    // Tufts in rows over a flat ball
    for (let row = 0; row < 11; row++) {
      const t = 0.36 + (row / 10) * 2.42;
      const n = Math.round(6 + Math.sin(t) * 22);
      for (let i = 0; i < n; i++) {
        const a = ((i + (row % 2) / 2) / n) * TAU;
        const out = 0.95 + rnd(i + row * 17, 2) * 0.12;
        const r = Math.sin(t) * 0.265 * out;
        const m = k.put(new THREE.IcosahedronGeometry(0.038 + rnd(i + row * 31) * 0.016, 1), fluff, Math.cos(a) * r, 1.78 + Math.cos(t) * 0.17 * out, Math.sin(a) * r);
        m.rotation.set(rnd(i, 5) * 3, rnd(row + i, 6) * 3, 0);
      }
    }
    glowing(g, fluff, 0.4);
    return hanging(g, 0.66, 0.85);
  },
  ceiling_wicker: (g, k) => {
    cord(k, 2.0, '#5c4330');
    const w = cane([26, 5], k.color);
    k.put(lathe([[0.07, 0.24], [0.085, 0.2], [0.09, 0.17], [0.2, 0.145], [0.3, 0.09], [0.345, 0.02], [0.35, -0.03]], 44), w, 0, 1.78, 0);
    const rim = makeStandard(k.shade(-0.08), 0.8);
    for (const [y, r] of [[1.75, 0.35], [1.95, 0.09], [2.02, 0.07]]) k.put(new THREE.TorusGeometry(r, 0.011, 7, 44), rim, 0, y, 0).rotation.x = Math.PI / 2;
    const bulb = lit('#ffe9bf');
    k.put(ball(0.07, 16), bulb, 0, 1.81, 0, false);
    glowing(g, bulb, 1.7);
    return hanging(g, 0.74, 0.7);
  },
  ceiling_petals: (g, k) => {
    const wire = makeStandard('#6b5a4a', 0.6);
    k.put(cyl(0.05, 0.05, 0.026, 20), wire, 0, CEIL - 0.013, 0);
    for (let i = 0; i < 3; i++) k.rod(wire, [0, CEIL - 0.02, 0], [Math.cos((i * TAU) / 3) * 0.1, 1.86, Math.sin((i * TAU) / 3) * 0.1], 0.003);
    const bulb = lit('#ffe2c4');
    k.put(ball(0.075, 16), bulb, 0, 1.74, 0, false);
    const petal = (len: number, wide: number) => {
      const s = new THREE.Shape();
      s.moveTo(0, 0);
      s.bezierCurveTo(wide, len * 0.3, wide * 1.15, len * 0.85, wide * 0.4, len);
      s.quadraticCurveTo(0, len * 0.9, -wide * 0.4, len);
      s.bezierCurveTo(-wide * 1.15, len * 0.85, -wide, len * 0.3, 0, 0);
      const q = new THREE.ShapeGeometry(s, 8);
      const p = q.attributes.position;
      // Curls towards its tip
      for (let i = 0; i < p.count; i++) p.setZ(i, 0.25 * p.getY(i) ** 2 * 3 - Math.abs(p.getX(i)) * 0.3);
      q.computeVertexNormals();
      return q;
    };
    const mats = [k.color, k.shade(0.05), k.shade(-0.06)].map((c) => makeStandard(c, 0.75, 0, { ...DBL, emissive: c, emissiveIntensity: 0.08 }));
    [[-0.55, 11, 0.28, 0.075], [-0.1, 12, 0.29, 0.08], [0.3, 11, 0.26, 0.075], [0.7, 9, 0.21, 0.065], [1.1, 7, 0.15, 0.05]].forEach(([tilt, n, len, wide], ring) => {
      for (let i = 0; i < n; i++) {
        const m = k.put(petal(len, wide), mats[(i + ring) % 3], 0, 1.75 + ring * 0.012, 0);
        m.rotation.set(Math.PI / 2 - tilt, ((i + ring * 0.5) / n) * TAU, 0, 'YXZ');
        m.translateY(0.05);
      }
    });
    glowing(g, bulb, 1.9);
    return hanging(g, 0.66, 0.8);
  },
  ceiling_cone: (g, k) => {
    cord(k, 1.97);
    const cone = shade(k.color, 0.9);
    pleats(k, cone, 0.03, 0.38, 0.2, 1.86, 44);
    k.put(new THREE.CylinderGeometry(0.03, 0.375, 0.195, 44, 1, true), cone, 0, 1.86, 0);
    k.put(cyl(0.03, 0.04, 0.04, 16), k.gold, 0, 1.97, 0);
    const bulb = lit();
    k.put(ball(0.05, 14), bulb, 0, 1.84, 0, false);
    glowing(g, cone, 0.75);
    return hanging(g, 0.78, 0.65);
  },
  ceiling_lantern: (g, k) => {
    cord(k, 2.02, '#7b5533');
    const linen = shade(k.color, 0.9);
    const n = 10;
    const rib = makeStandard('#a98a62', 0.8);
    // Flat panes between the ribs
    for (const [y0, r0, y1, r1] of [[2.0, 0.17, 1.76, 0.29], [1.76, 0.29, 1.56, 0.2]]) {
      const q = new THREE.CylinderGeometry(r0, r1, y0 - y1, n, 1, true).toNonIndexed();
      q.computeVertexNormals();
      k.put(q, linen, 0, (y0 + y1) / 2, 0);
      for (let i = 0; i < n; i++) {
        const a = (i / n) * TAU;
        k.rod(rib, [Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(a) * r1, y1, Math.cos(a) * r1], 0.0045);
        const b = ((i + 1) / n) * TAU;
        k.rod(rib, [Math.sin(a) * r1, y1, Math.cos(a) * r1], [Math.sin(b) * r1, y1, Math.cos(b) * r1], 0.0045);
        if (y0 === 2) k.rod(rib, [Math.sin(a) * r0, y0, Math.cos(a) * r0], [Math.sin(b) * r0, y0, Math.cos(b) * r0], 0.0045);
      }
    }
    for (let i = 0; i < 3; i++) k.rod(rib, [0, 2.04, 0], [Math.sin((i * TAU) / 3) * 0.17, 2.0, Math.cos((i * TAU) / 3) * 0.17], 0.004);
    glowing(g, linen, 1.0);
    return hanging(g, 0.62, 0.9);
  },
  sconce_shade: (g, k) => {
    const y = 1.66;
    k.put(cyl(0.05, 0.05, 0.02, 26), k.metal, 0, y, WALL + 0.01).rotation.x = Math.PI / 2;
    const arm = new THREE.CatmullRomCurve3([[0, y, WALL + 0.02], [0, y - 0.02, WALL + 0.09], [0, y + 0.01, WALL + 0.14], [0, y + 0.05, WALL + 0.14]].map(([a, b, c]) => new THREE.Vector3(a, b, c)));
    k.put(new THREE.TubeGeometry(arm, 20, 0.008, 8), k.metal, 0, 0, 0);
    k.put(cyl(0.022, 0.018, 0.03, 16), k.metal, 0, y + 0.06, WALL + 0.14);
    const linen = shade('#fbf3e4', 0.9);
    k.put(new THREE.CylinderGeometry(0.065, 0.095, 0.15, 30, 1, true), linen, 0, y + 0.13, WALL + 0.14, false);
    glowing(g, linen, 1.4);
    return [0.3, 0.32, 0.26, y - 0.08, WALL + 0.12];
  },
  sconce_candle: (g, k) => {
    const y = 1.66;
    k.put(cyl(0.065, 0.065, 0.018, 30), k.metal, 0, y, WALL + 0.01).rotation.x = Math.PI / 2;
    k.rod(k.metal, [0, y, WALL + 0.02], [0, y, WALL + 0.11], 0.01);
    k.put(cyl(0.022, 0.022, 0.12, 18), k.metal, 0, y + 0.02, WALL + 0.12);
    const bulb = lit('#fff2d2');
    k.put(cyl(0.015, 0.017, 0.08, 14), bulb, 0, y + 0.12, WALL + 0.12, false);
    k.put(new THREE.ConeGeometry(0.015, 0.04, 14), bulb, 0, y + 0.18, WALL + 0.12, false);
    glowing(g, bulb, 2);
    return [0.26, 0.34, 0.24, y - 0.08, WALL + 0.1];
  },
  sconce_sun: (g, k) => {
    const y = 1.68;
    const s = new THREE.Shape();
    const n = 18;
    for (let i = 0; i < n * 2; i++) {
      const a = (i / (n * 2)) * TAU;
      const r = i % 2 ? 0.145 : 0.235;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    s.closePath();
    k.put(new THREE.ExtrudeGeometry(s, { depth: 0.012, bevelSize: 0.006, bevelThickness: 0.006, bevelSegments: 2 }), makeStandard(k.color, 0.7), 0, y, WALL + 0.012);
    k.put(new THREE.TorusGeometry(0.122, 0.012, 8, 40), makeStandard(k.shade(-0.06), 0.7), 0, y, WALL + 0.034);
    const face = lit('#ffe7b8');
    k.put(ball(0.118, 26), face, 0, y, WALL + 0.03, false).scale.z = 0.42;
    glowing(g, face, 1.3);
    return [0.5, 0.5, 0.12, y - 0.25, WALL + 0.05];
  },
  // ---- On the wall ----
  wall_cutouts: (_g, k) => {
    const oak = makeWoodMat(OAK, 4, 0.3);
    framed(k, 'cutB', -0.17, 1.62, 0.42, 0.58, oak);
    framed(k, 'cutA', 0.24, 1.56, 0.3, 0.42, oak);
    return [0.84, 0.62, 0.1, 1.31, WALL + 0.04];
  },
  wall_prints: (_g, k) => {
    ['printSun', 'printTree', 'printBird'].forEach((p, i) => framed(k, p, (i - 1) * 0.325, 1.62, 0.3, 0.4, k.wood, '#b5654d', 0.02));
    return [0.98, 0.44, 0.1, 1.4, WALL + 0.04];
  },
  wall_landscape: (_g, k) => {
    const y = 1.64;
    framed(k, 'landscape', 0, y, 0.9, 0.62, k.metal, undefined, 0.05);
    for (const s of [-1, 1]) {
      k.put(rb(0.8, 0.012, 0.02, 0.004), k.metal, 0, y + s * 0.262, WALL + 0.03);
      k.put(rb(0.012, 0.53, 0.02, 0.004), k.metal, s * 0.402, y, WALL + 0.03);
    }
    return [0.94, 0.66, 0.1, y - 0.33, WALL + 0.04];
  },
  wall_rushnyk: (_g, k) => {
    for (const [x, w, h, top] of [[-0.18, 0.42, 1.12, 2.06], [0.28, 0.3, 0.8, 1.96]]) {
      k.put(box(w, h, 0.01), cloth('rushnyk', k.color), x, top - h / 2, WALL + 0.012);
      const red = { ...k, put: ((q, _m, ...a) => k.put(q, tassel, ...a)) as Kit['put'] };
      const tassel = makeStandard(k.shade(0.1), 0.95);
      fringe(red, x - w / 2, x + w / 2, top - h, WALL + 0.012, 0.07, true, Math.round(w / 0.018));
      fringe(red, x - w / 2, x + w / 2, top + 0.05, WALL + 0.012, 0.05, true, Math.round(w / 0.018));
    }
    return [0.88, 1.24, 0.08, 0.87, WALL + 0.04];
  },
  wall_clock_folk: (_g, k) => {
    const y = 1.7;
    const s = new THREE.Shape();
    for (let i = 0; i <= 96; i++) {
      const a = (i / 96) * TAU;
      const r = 0.235 + Math.cos(a * 12) * 0.014;
      s[i ? 'lineTo' : 'moveTo'](Math.cos(a) * r, Math.sin(a) * r);
    }
    k.put(new THREE.ExtrudeGeometry(s, { depth: 0.022, bevelSize: 0.008, bevelThickness: 0.008, bevelSegments: 2 }), k.wood, 0, y, WALL + 0.012);
    const deep = makeWoodMat(k.shade(-0.1), 4, 0.25);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * TAU;
      const [c, q] = [Math.cos(a), Math.sin(a)];
      k.put(ball(0.02, 10), deep, c * 0.205, y + q * 0.205, WALL + 0.042).scale.z = 0.35;
      const b = a + TAU / 24;
      for (const o of [-0.35, 0.35]) {
        const m = k.put(ball(0.016, 8), deep, Math.cos(b) * 0.193, y + Math.sin(b) * 0.193, WALL + 0.042);
        m.scale.set(1.5, 0.45, 0.3);
        m.rotation.z = b + o;
      }
    }
    k.put(new THREE.TorusGeometry(0.162, 0.011, 8, 48), k.wood, 0, y, WALL + 0.046);
    k.put(new THREE.CircleGeometry(0.158, 48), cloth('roman'), 0, y, WALL + 0.0445, false);
    for (const [len, a, r] of [[0.075, -0.95, 0.0055], [0.115, 0.85, 0.004]]) k.rod(k.black, [0, y, WALL + 0.05], [Math.sin(a) * len, y + Math.cos(a) * len, WALL + 0.05], r);
    k.put(ball(0.01, 10), k.black, 0, y, WALL + 0.05);
    return [0.52, 0.52, 0.1, y - 0.26, WALL + 0.05];
  },
  // ---- Under the ceiling ----
  hang_pavuk: (g, k) => {
    const straw = makeStandard(k.color, 0.75);
    const r = 0.0036;
    k.put(new THREE.TorusGeometry(0.018, 0.004, 6, 14), straw, 0, CEIL - 0.025, 0);
    k.rod(straw, [0, CEIL - 0.04, 0], [0, 2.28, 0], 0.0015);
    const [top, s] = [2.28, 0.18];
    const ring = octa(k, straw, 0, top - s, 0, s, r);
    octa(k, straw, 0, top - s, 0, s * 0.52, r * 0.8);
    for (const [x, y, z] of [...ring, [0, top - 2 * s, 0] as [number, number, number]]) {
      const q = 0.056;
      k.rod(straw, [x, y, z], [x, y - 0.03, z], 0.0015);
      octa(k, straw, x, y - 0.03 - q, z, q, r * 0.75);
    }
    for (let i = 0; i < 4; i++) {
      const [a, b] = [ring[i], ring[(i + 1) % 4]];
      const [x, y, z] = [(a[0] + b[0]) / 2, a[1], (a[2] + b[2]) / 2];
      k.rod(straw, [x, y, z], [x, y - 0.02, z], 0.0015);
      octa(k, straw, x, y - 0.02 - 0.038, z, 0.038, r * 0.7);
    }
    return hanging(g, 0.5, 0.65);
  },
  // ---- Small things ----
  decor_triitsia: (g, k) =>
    small(g, () => {
      const m = clay(k.color);
      k.put(lathe([[0.001, 0], [0.062, 0], [0.066, 0.012], [0.05, 0.026], [0.022, 0.04], [0.026, 0.06], [0.034, 0.075], [0.022, 0.095], [0.016, 0.13], [0.026, 0.15], [0.026, 0.162], [0.001, 0.162]], 26), m, 0, 0, 0);
      const arm = new THREE.CatmullRomCurve3([[-0.1, 0.13], [-0.095, 0.1], [-0.06, 0.078], [0, 0.088], [0.06, 0.078], [0.095, 0.1], [0.1, 0.13]].map(([x, y]) => new THREE.Vector3(x, y, 0)));
      k.put(new THREE.TubeGeometry(arm, 40, 0.012, 10), m, 0, 0, 0);
      const flame = flameMat();
      for (const x of [-0.1, 0.1]) k.put(lathe([[0.012, 0], [0.024, 0.012], [0.024, 0.024], [0.001, 0.024]], 18), m, x, 0.125, 0);
      candle(k, -0.1, 0.148, 0, 0.13, flame);
      candle(k, 0.1, 0.148, 0, 0.13, flame);
      candle(k, 0, 0.16, 0, 0.15, flame);
      const mark = makeStandard('#ece2d0', 0.8);
      for (let i = 0; i < 7; i++) k.put(ball(0.004, 6), mark, -0.06 + i * 0.02, 0.088 - Math.abs(i - 3) * 0.002, 0.0125);
      glowing(g, flame, 2.4);
      return [0.28, 0.36, 0.16];
    }),
  decor_easter: (g, k) =>
    small(g, () => {
      // The paska with its icing
      k.put(cyl(0.05, 0.047, 0.075, 28), makeStandard('#b9773a', 0.85), 0.055, 0.0375, 0.02);
      k.put(ball(0.054, 22), makeStandard('#fbf6ec', 0.45), 0.055, 0.073, 0.02).scale.y = 0.42;
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * TAU;
        const h = 0.018 + rnd(i) * 0.022;
        k.put(cyl(0.0085, 0.006, h, 8), makeStandard('#fbf6ec', 0.45), 0.055 + Math.cos(a) * 0.05, 0.074 - h / 2, 0.02 + Math.sin(a) * 0.05);
      }
      ['#d9534f', '#e9b949', '#5b8db8', '#7c9a7e'].forEach((c, i) => {
        for (let q = 0; q < 3; q++) k.put(ball(0.0035, 5), makeStandard(c, 0.6), 0.055 + Math.cos(i * 1.7 + q * 2.1) * (0.012 + q * 0.011), 0.095 - q * 0.0035, 0.02 + Math.sin(i * 1.7 + q * 2.1) * (0.012 + q * 0.011));
      });
      // Painted eggs in a bowl
      bowl(k, -0.07, 0, 0.045, 0.068, clay(k.color));
      ['#c0392b', '#efe6d8', '#7d9a5a', '#e0a13c', '#5b8db8', '#a4508b'].forEach((c, i) => {
        const e = k.put(ball(0.02, 12), makeStandard(c, 0.4), -0.07 + Math.cos(i * 1.05) * (i ? 0.034 : 0), 0.045 + (i ? 0 : 0.014), 0.045 + Math.sin(i * 1.05) * (i ? 0.034 : 0));
        e.scale.y = 1.28;
        e.rotation.z = i * 0.6;
      });
      // Willow in a jug and a candle
      jug(k, -0.055, 0, -0.065, 0.62, clay(k.color), false);
      willow(k, -0.055, 0.12, -0.065, 0.26, 9, 0.11);
      k.put(cyl(0.022, 0.026, 0.014, 16), clay(k.color), 0.075, 0.007, -0.07);
      k.put(cyl(0.008, 0.009, 0.15, 10), makeStandard('#b5532f', 0.6), 0.075, 0.088, -0.07);
      const flame = flameMat();
      k.put(ball(0.008, 8), flame, 0.075, 0.175, -0.07, false).scale.y = 1.8;
      glowing(g, flame, 2.2);
      return [0.3, 0.38, 0.28];
    }),
  decor_willow: (g, k) =>
    small(g, () => {
      const m = makeStandard(k.color, 0.85, 0, DBL);
      k.put(lathe([[0.04, 0], [0.06, 0.02], [0.07, 0.07], [0.062, 0.125], [0.034, 0.155], [0.026, 0.175], [0.032, 0.19]], 26), m, -0.035, 0, -0.01);
      k.put(lathe([[0.03, 0], [0.045, 0.015], [0.05, 0.045], [0.036, 0.08], [0.018, 0.095], [0.022, 0.11]], 22), m, 0.07, 0, 0.045);
      willow(k, -0.035, 0.17, -0.01, 0.36, 12, 0.16);
      return [0.3, 0.55, 0.28];
    }),
  // ---- Cloth ----
  cushions_stitch: threeCushions(['stitchRed', 'stitchRed', 'stitchRed']),
  cushions_tassel: (g, k) => {
    shadowed(g, 0.95, 0.7);
    for (const [kind, x, y, z, s, ry, col] of [['stitchBand', -0.17, 0.22, -0.1, 0.44, 0.2, k.color], ['stitchPlain', 0.17, 0.195, 0.08, 0.39, -0.2, '#efe6d6']] as const) {
      const m = cushion(k, kind, x, y, z, s, ry, k.color);
      m.rotation.x = -0.35;
      m.updateMatrix();
      const wool = makeStandard(col, 0.95);
      for (const a of [-1, 1]) for (const b of [-1, 1]) {
        const p = new THREE.Vector3((a * s) / 2, (b * s) / 2, 0).applyMatrix4(m.matrix);
        k.put(ball(0.02, 10), wool, p.x, Math.max(0.03, p.y), p.z);
        k.put(new THREE.ConeGeometry(0.02, 0.05, 10), wool, p.x + a * 0.012, Math.max(0.025, p.y - 0.03), p.z);
      }
    }
    return [0.9, 0.48, 0.65];
  },
  cushions_stitch_soft: (_g, k) => {
    softPair(k, 'stitchRed', 'stitchRed');
    return [0.56, 0.4, 0.3];
  },
  cushions_tassel_soft: (_g, k) => {
    for (const [i, m] of softPair(k, 'stitchBand', 'stitchPlain').entries()) {
      const wool = makeStandard(i ? '#efe6d6' : k.color, 0.95);
      const s = i ? 0.29 : 0.37;
      m.updateMatrix();
      for (const a of [-1, 1]) for (const b of [-1, 1]) k.put(ball(0.018, 10), wool, 0, 0, 0).position.copy(new THREE.Vector3((a * s) / 2, (b * s) / 2, 0).applyMatrix4(m.matrix));
    }
    return [0.56, 0.4, 0.3];
  },
  pouf_knit: (g, k) => {
    shadowed(g, 0.66, 0.66);
    const map = ornament('knit', '#fff', 4, [7, 2.5]);
    k.put(lathe([[0.001, 0.02], [0.17, 0.02], [0.25, 0.06], [0.29, 0.14], [0.295, 0.22], [0.27, 0.31], [0.19, 0.38], [0.07, 0.405], [0.001, 0.4]], 40), flat(k.color, map, 0.95, { bumpMap: map, bumpScale: 1.2 }), 0, 0, 0);
    k.put(ball(0.03, 12), makeStandard(k.shade(-0.06), 0.95), 0, 0.4, 0).scale.y = 0.4;
    return [0.6, 0.44, 0.6];
  },
  rug_waves: (g, k) => {
    k.put(rb(2.8, 0.02, 1.86, 0.008), makeStandard('#d9c9ae', 0.95), 0, 0.012, 0, false);
    k.put(new THREE.PlaneGeometry(2.78, 1.84).rotateX(-Math.PI / 2), cloth('waves', k.color), 0, 0.0235, 0, false);
    return [2.82, 0.06, 1.88];
  },
  rug_throw: (g, k) => {
    k.put(box(1.66, 0.01, 0.88), makeStandard(CREAM, 0.95), 0, 0.009, 0, false);
    k.put(new THREE.PlaneGeometry(1.66, 0.88).rotateX(-Math.PI / 2), cloth('lightrug', k.color), 0, 0.0155, 0, false);
    const m = makeStandard('#c9ad83', 0.95);
    for (const s of [-1, 1]) for (let i = 0; i < 34; i++) k.put(box(0.09, 0.006, 0.009), m, s * 0.875, 0.01, -0.43 + (0.86 * (i + 0.5)) / 34, false);
    return [1.86, 0.06, 0.9];
  },
};
