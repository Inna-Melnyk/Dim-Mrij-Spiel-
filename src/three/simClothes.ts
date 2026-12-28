import * as THREE from 'three';
import type { HatId, OutfitStyleId, PatternId } from '../types/game';

/** How a set of clothes is cut; colours come from the Sim */
export interface ClothesCut {
  /** 0 none, 1 short, 2 long */
  sleeve: 0 | 1 | 2;
  /** 0 bare, 1 shorts, 2 long */
  leg: 0 | 1 | 2;
  /** Height of the hem of a skirt or coat; the leg is 0.74 high */
  hem?: number;
  /** How wide the hem is, in hip widths */
  flare?: number;
  /** The skirt has the colour of the trousers instead of the top */
  ownSkirt?: boolean;
  belt?: boolean;
  /** Where the top ends, if not at the hips or the belt */
  waist?: number;
  /** Thick cloth */
  bulk?: number;
  boots?: boolean;
}

export const CLOTHES: Record<OutfitStyleId, ClothesCut> = {
  casual: { sleeve: 1, leg: 2, belt: true },
  shorts: { sleeve: 1, leg: 1, belt: true },
  tank: { sleeve: 0, leg: 1 },
  sweater: { sleeve: 2, leg: 2, bulk: 0.05 },
  cozy: { sleeve: 2, leg: 2, bulk: 0.03 },
  streetwear: { sleeve: 2, leg: 2, bulk: 0.06 },
  overalls: { sleeve: 1, leg: 2, waist: 0.94 },
  sporty: { sleeve: 1, leg: 2 },
  tracksuit: { sleeve: 2, leg: 2, bulk: 0.03 },
  formal: { sleeve: 2, leg: 2, belt: true },
  suit: { sleeve: 2, leg: 2, bulk: 0.04, hem: 0.68, flare: 1.13 },
  skirt: { sleeve: 1, leg: 0, hem: 0.52, flare: 1.34, ownSkirt: true, belt: true },
  dress: { sleeve: 1, leg: 0, hem: 0.43, flare: 1.38, belt: true },
  sundress: { sleeve: 0, leg: 0, hem: 0.5, flare: 1.5 },
  gown: { sleeve: 0, leg: 0, hem: 0.13, flare: 1.62 },
  pajama: { sleeve: 2, leg: 2, bulk: 0.04 },
  nightgown: { sleeve: 1, leg: 0, hem: 0.36, flare: 1.42 },
  coat: { sleeve: 2, leg: 2, bulk: 0.1, hem: 0.46, flare: 1.42, boots: true },
  puffer: { sleeve: 2, leg: 2, bulk: 0.16, boots: true },
};

const patterns = new Map<string, THREE.CanvasTexture>();
/** A cloth with a print; the darker or lighter motif follows from the colour itself */
export function patternTexture(id: Exclude<PatternId, 'none'>, color: string): THREE.CanvasTexture {
  const key = `${id}|${color}`;
  const known = patterns.get(key);
  if (known) return known;
  const c = document.createElement('canvas');
  c.width = c.height = 128;
  const x = c.getContext('2d')!;
  const base = new THREE.Color(color);
  const hsl = { h: 0, s: 0, l: 0 };
  base.getHSL(hsl);
  const light = hsl.l > 0.62;
  const ink = `#${new THREE.Color().setHSL(hsl.h, Math.min(1, hsl.s * 0.9), light ? hsl.l * 0.62 : Math.min(0.94, hsl.l + 0.38)).getHexString()}`;
  x.fillStyle = color;
  x.fillRect(0, 0, 128, 128);
  x.fillStyle = ink;
  if (id === 'stripes') {
    x.fillRect(0, 12, 128, 20);
    x.fillRect(0, 76, 128, 20);
  } else if (id === 'dots') {
    for (const [dx, dy] of [
      [32, 32],
      [96, 96],
    ])
      (x.beginPath(), x.arc(dx, dy, 14, 0, 7), x.fill());
  } else if (id === 'check') {
    x.globalAlpha = 0.55;
    x.fillRect(0, 0, 128, 52);
    x.fillRect(0, 0, 52, 128);
  } else {
    for (const [fx, fy, r] of [
      [34, 36, 11],
      [98, 98, 11],
      [100, 28, 6],
      [30, 102, 6],
    ]) {
      x.fillStyle = ink;
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        x.beginPath();
        x.arc(fx + Math.cos(a) * r, fy + Math.sin(a) * r, r * 0.72, 0, 7);
        x.fill();
      }
      x.fillStyle = light ? '#f59e0b' : '#fde047';
      x.beginPath();
      x.arc(fx, fy, r * 0.55, 0, 7);
      x.fill();
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.repeat.set(9, 6);
  t.anisotropy = 4;
  if (patterns.size > 60) {
    const [old, tex] = patterns.entries().next().value!;
    patterns.delete(old);
    tex.dispose();
  }
  patterns.set(key, t);
  return t;
}

/** Depth of the body surface: `side` 1 = front, -1 = back */
export type Surface = (x: number, y: number, side: 1 | -1) => number;

/** A piece of cloth sewn onto the body: `at` gives x for u -1..1 at the height v 0..1 */
function patch(
  surface: Surface,
  y0: number,
  y1: number,
  at: (u: number, v: number) => number,
  off: number,
  side: 1 | -1 = 1,
  seg = 8
): THREE.BufferGeometry {
  const g = new THREE.PlaneGeometry(1, 1, seg, 10);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const u = p.getX(i) * 2;
    const v = p.getY(i) + 0.5;
    const y = y0 + (y1 - y0) * v;
    const x = at(u, v) * side;
    p.setXYZ(i, x, y, surface(x, y, side) + off * side);
  }
  // Mirrored pieces must still face outwards
  if (at(1, 0.5) < at(-1, 0.5)) {
    const ix = g.index!;
    for (let i = 0; i < ix.count; i += 3) {
      const a = ix.getX(i);
      ix.setX(i, ix.getX(i + 1));
      ix.setX(i + 1, a);
    }
  }
  g.computeVertexNormals();
  return g;
}

/** A cord or hem right round the body */
export function girdle(surface: Surface, radius: (y: number) => number, y: number, thick: number, off = 0): THREE.BufferGeometry {
  const pts: THREE.Vector3[] = [];
  const w = radius(y);
  for (let i = 0; i < 32; i++) {
    const a = (i / 32) * Math.PI * 2;
    const x = Math.sin(a) * w;
    const z = surface(x, y, Math.cos(a) >= 0 ? 1 : -1);
    const len = Math.hypot(x, z) || 1;
    pts.push(new THREE.Vector3(x * (1 + off / len), y, z * (1 + off / len)));
  }
  return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, true), 48, thick, 8, true);
}

export interface Tailor {
  upper: THREE.Group;
  surface: Surface;
  /** Half width of the body at a height */
  radius: (y: number) => number;
  waist: number;
  chest: number;
  top: THREE.Material;
  bottom: THREE.Material;
  skin: THREE.Material;
  cloth: (color: string) => THREE.Material;
  /** Vanishes for a swim */
  dryOnly: THREE.Object3D[];
}

const darker = (c: THREE.Material, l: number) =>
  `#${(c as THREE.MeshPhysicalMaterial).color.clone().offsetHSL(0, 0, l).getHexString()}`;

/** Collars, buttons, pockets and what else tells one set of clothes from another */
export function addTrimmings(style: OutfitStyleId, topColor: string, t: Tailor): void {
  const put = (g: THREE.BufferGeometry, m: THREE.Material) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = false;
    mesh.receiveShadow = true;
    t.upper.add(mesh);
    t.dryOnly.push(mesh);
    return mesh;
  };
  const strip = (y0: number, y1: number, half: number, m: THREE.Material, off = 0.004, x = 0, side: 1 | -1 = 1) =>
    put(
      patch(t.surface, y0, y1, (u) => x + u * half, off, side),
      m
    );
  const ring = (y: number, thick: number, m: THREE.Material, off = 0) => put(girdle(t.surface, t.radius, y, thick, off), m);
  const collar = (m: THREE.Material, r = 0.07, thick = 0.018, y = 1.25) => {
    const o = put(new THREE.TorusGeometry(r, thick, 10, 22), m);
    o.rotation.x = Math.PI / 2 + 0.12;
    o.position.set(0, y, 0.004);
    return o;
  };
  const buttons = (ys: number[], color: string, x = 0) => {
    const m = t.cloth(color);
    for (const y of ys) put(new THREE.SphereGeometry(0.0075, 8, 6), m).position.set(x, y, t.surface(x, y, 1) + 0.006);
  };
  const tint = new THREE.Color(topColor);
  const l = tint.getHSL({ h: 0, s: 0, l: 0 }).l;
  const shade = `#${tint
    .clone()
    .offsetHSL(0, 0, l > 0.3 ? -0.12 : 0.12)
    .getHexString()}`;
  const white = '#f8fafc';

  switch (style) {
    case 'casual':
    case 'shorts':
    case 'skirt':
      collar(t.cloth(shade), 0.062, 0.009, 1.252);
      break;
    case 'dress':
      collar(t.cloth(shade), 0.062, 0.009, 1.252);
      break;
    case 'cozy': {
      const knit = t.cloth('#f3ead8');
      collar(knit, 0.076, 0.026, 1.245);
      ring(0.8, 0.014, knit);
      break;
    }
    case 'sweater': {
      const rib = t.cloth(shade);
      collar(rib, 0.066, 0.017);
      ring(0.79, 0.017, rib);
      ring(1.09, 0.007, t.cloth(white));
      ring(1.06, 0.007, rib);
      break;
    }
    case 'streetwear': {
      strip(0.83, 0.94, t.waist * 0.62, t.cloth(shade), 0.008);
      const hood = put(new THREE.SphereGeometry(0.1, 16, 10), t.top);
      hood.scale.set(1.12, 0.62, 0.78);
      hood.position.set(0, 1.235, -0.075);
      collar(t.top, 0.07, 0.02, 1.248);
      for (const s of [-1, 1]) strip(1.12, 1.225, 0.003, t.cloth(white), 0.007, s * 0.028);
      ring(0.79, 0.013, t.cloth(shade));
      break;
    }
    case 'overalls': {
      const denim = t.bottom;
      const seam = t.cloth(darker(denim, -0.08));
      put(
        patch(t.surface, 0.93, 1.11, (u, v) => u * (t.chest * (0.8 - 0.22 * v)), 0.006),
        denim
      );
      put(
        patch(t.surface, 0.98, 1.06, (u) => u * 0.042, 0.009),
        seam
      );
      put(
        patch(t.surface, 0.93, 1.0, (u, v) => u * (t.chest * (0.8 - 0.42 * v)), 0.006, -1),
        denim
      );
      for (const s of [-1, 1]) {
        put(
          patch(t.surface, 1.08, 1.235, (u, v) => s * (0.066 + 0.012 * v) + u * 0.014, 0.008),
          denim
        );
        put(
          patch(t.surface, 0.98, 1.235, (u, v) => s * (0.03 + 0.045 * v) + u * 0.014, 0.008, -1),
          denim
        );
      }
      buttons([1.095], '#fbbf24', 0.067);
      buttons([1.095], '#fbbf24', -0.067);
      break;
    }
    case 'sporty':
      ring(1.13, 0.011, t.cloth(white));
      collar(t.cloth(white), 0.062, 0.008, 1.252);
      break;
    case 'tank': {
      openTop(t, put, 1.185);
      for (const s of [-1, 1])
        for (const side of [1, -1] as const)
          put(
            patch(t.surface, 1.17, 1.24, (u) => s * 0.082 * side + u * 0.018, 0.005, side),
            t.top
          );
      strip(0.8, 1.16, 0.006, t.cloth(white), 0.004, t.chest * 0.72);
      strip(0.8, 1.16, 0.006, t.cloth(white), 0.004, -t.chest * 0.72);
      break;
    }
    case 'tracksuit':
      strip(0.79, 1.24, 0.005, t.cloth(white));
      collar(t.top, 0.064, 0.022, 1.262);
      ring(0.79, 0.012, t.cloth(shade));
      for (const s of [-1, 1]) strip(1.13, 1.17, 0.045, t.cloth(white), 0.004, s * 0.062);
      break;
    case 'formal':
      put(
        patch(t.surface, 1.02, 1.245, (u, v) => u * (0.004 + 0.045 * v), 0.003),
        t.cloth(white)
      );
      put(
        patch(t.surface, 1.01, 1.235, (u, v) => u * (0.012 + 0.005 * (1 - v)), 0.007),
        t.cloth('#0f766e')
      );
      collar(t.cloth(white), 0.06, 0.012, 1.256);
      buttons([0.98, 0.93], shade);
      break;
    case 'suit': {
      const shirt = t.cloth(white);
      put(
        patch(t.surface, 0.95, 1.25, (u, v) => u * (0.004 + 0.066 * v), 0.004),
        shirt
      );
      collar(shirt, 0.06, 0.013, 1.257);
      const lapel = t.cloth(shade);
      for (const s of [-1, 1])
        put(
          patch(
            t.surface,
            0.95,
            1.235,
            (u, v) =>
              s * (0.006 + 0.066 * v + (0.5 + u * 0.5) * (0.006 + 0.034 * Math.sin(Math.min(1, v * 1.15) * Math.PI * 0.72))),
            0.009
          ),
          lapel
        );
      const bow = t.cloth('#111827');
      for (const s of [-1, 1]) {
        const w = put(new THREE.ConeGeometry(0.019, 0.04, 10), bow);
        w.rotation.z = (s * Math.PI) / 2;
        w.scale.z = 0.5;
        w.position.set(s * 0.02, 1.222, t.surface(0, 1.215, 1) + 0.016);
      }
      buttons([0.93, 0.87], '#111827');
      put(
        patch(t.surface, 1.115, 1.145, (u) => 0.085 + u * 0.02, 0.008),
        shirt
      );
      break;
    }
    case 'sundress':
      openTop(t, put, 1.17);
      for (const s of [-1, 1])
        for (const side of [1, -1] as const)
          put(
            patch(t.surface, 1.155, 1.24, (u) => s * 0.078 * side + u * 0.008, 0.005, side),
            t.top
          );
      ring(0.912, 0.01, t.cloth(shade), 0.004);
      break;
    case 'gown': {
      openTop(t, put, 1.15);
      const gold = t.cloth('#f5d08a');
      ring(0.912, 0.012, gold, 0.004);
      // A soft edge from shoulder to shoulder
      for (const side of [1, -1] as const)
        put(
          patch(t.surface, 1.135, 1.165, (u) => u * t.chest * 0.97, 0.008, side, 16),
          t.cloth(shade)
        );
      break;
    }
    case 'pajama': {
      const edge = t.cloth(white);
      strip(0.8, 1.2, 0.0035, edge);
      for (const s of [-1, 1])
        put(
          patch(t.surface, 1.16, 1.25, (u, v) => s * (0.012 + 0.03 * v + (0.5 + u * 0.5) * 0.034), 0.007),
          edge
        );
      buttons([1.12, 1.03, 0.94, 0.85], white);
      strip(1.09, 1.135, 0.024, edge, 0.005, 0.07);
      break;
    }
    case 'nightgown':
      collar(t.cloth(white), 0.064, 0.014);
      put(
        patch(t.surface, 1.08, 1.245, (u, v) => u * (0.012 + 0.03 * v), 0.005),
        t.cloth(white)
      );
      ring(0.985, 0.008, t.cloth(white));
      break;
    case 'coat': {
      const edge = t.cloth(shade);
      strip(0.76, 1.21, 0.004, edge, 0.005, 0.03);
      buttons([1.12, 1.02, 0.92, 0.82], shade, -0.03);
      buttons([1.12, 1.02, 0.92, 0.82], shade, 0.064);
      ring(0.912, 0.015, edge, 0.004);
      // The scarf: round the neck, one end hanging down
      const scarf = t.cloth(l > 0.5 ? '#b91c1c' : '#f3d9b1');
      collar(scarf, 0.068, 0.028, 1.262);
      strip(1.06, 1.25, 0.026, scarf, 0.02, -0.045);
      break;
    }
    case 'puffer': {
      for (const y of [0.82, 0.9, 0.98, 1.06, 1.14]) ring(y, 0.034, t.top, -0.016);
      strip(0.78, 1.22, 0.006, t.cloth(shade), 0.022);
      const hood = put(new THREE.SphereGeometry(0.1, 16, 10), t.top);
      hood.scale.set(1.25, 0.62, 0.85);
      hood.position.set(0, 1.25, -0.08);
      collar(t.cloth('#efe3cf'), 0.085, 0.026, 1.27);
      break;
    }
  }
}

/** Bare neck and shoulders above a height */
function openTop(t: Tailor, put: (g: THREE.BufferGeometry, m: THREE.Material) => THREE.Mesh, y: number): void {
  for (const side of [1, -1] as const)
    put(
      patch(t.surface, y, 1.264, (u, v) => u * t.radius(y + (1.264 - y) * v) * 0.999, 0.0025, side, 20),
      t.skin
    );
}

export function addHat(head: THREE.Group, hat: HatId, color: string, cloth: (c: string) => THREE.Material): void {
  const put = (g: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    head.add(o);
    return o;
  };
  if (hat === 'hat') {
    const felt = cloth('#0f766e');
    put(new THREE.CylinderGeometry(0.205, 0.215, 0.016, 28), felt, 0, 0.1, 0).rotation.x = -0.1;
    put(new THREE.CylinderGeometry(0.118, 0.153, 0.12, 28), felt, 0, 0.158, -0.005).rotation.x = -0.1;
    put(new THREE.CylinderGeometry(0.151, 0.156, 0.026, 28), cloth('#f3ead8'), 0, 0.118, -0.002).rotation.x = -0.1;
  } else if (hat === 'cap') {
    const main = cloth(color);
    const dome = put(new THREE.SphereGeometry(0.162, 28, 14, 0, Math.PI * 2, 0, Math.PI * 0.47), main, 0, 0.048, -0.004);
    dome.scale.set(0.95, 0.88, 1);
    dome.rotation.x = -0.12;
    const visor = put(new THREE.CylinderGeometry(0.108, 0.108, 0.009, 24, 1, false, -Math.PI / 2, Math.PI), main, 0, 0.07, 0.112);
    visor.scale.z = 1.05;
    visor.rotation.x = 0.16;
    put(new THREE.SphereGeometry(0.011, 8, 6), main, 0, 0.19, -0.02);
  } else if (hat === 'veil') {
    // A light veil down the back, held by a wreath of small flowers
    const tulle = new THREE.MeshStandardMaterial({ color: '#ffffff', transparent: true, opacity: 0.5, roughness: 0.9, side: THREE.DoubleSide, depthWrite: false });
    const fall = put(new THREE.CylinderGeometry(0.15, 0.3, 0.62, 26, 5, true, Math.PI * 0.62, Math.PI * 0.76), tulle, 0, -0.17, -0.02);
    fall.castShadow = false;
    const top = put(new THREE.SphereGeometry(0.175, 24, 10, Math.PI, Math.PI, 0, Math.PI * 0.46), tulle, 0, 0.075, -0.02);
    top.castShadow = false;
    for (let i = 0; i < 11; i++) {
      const a = (i / 10 - 0.5) * Math.PI * 1.15;
      put(new THREE.IcosahedronGeometry(i % 2 ? 0.02 : 0.026, 1), cloth(i % 2 ? '#fbcfe8' : '#ffffff'), Math.sin(a) * 0.155, 0.15 - Math.abs(Math.sin(a)) * 0.03, Math.cos(a) * 0.11 - 0.02);
    }
  } else if (hat === 'beanie') {
    const wool = cloth(color);
    const dome = put(new THREE.SphereGeometry(0.163, 28, 16, 0, Math.PI * 2, 0, Math.PI * 0.5), wool, 0, 0.062, -0.012);
    dome.scale.set(0.95, 0.96, 0.99);
    dome.rotation.x = -0.2;
    const cuff = put(new THREE.TorusGeometry(0.149, 0.02, 10, 32), wool, 0, 0.066, -0.01);
    cuff.scale.set(0.97, 1.01, 1.5);
    cuff.rotation.x = Math.PI / 2 - 0.2;
    put(new THREE.IcosahedronGeometry(0.036, 2), cloth('#f8fafc'), 0, 0.226, -0.044);
  }
}
