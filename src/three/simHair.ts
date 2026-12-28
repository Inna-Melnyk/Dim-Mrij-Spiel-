import * as THREE from 'three';
import type { HairStyleId } from '../types/game';

/**
 * Hair as one smooth shell over the skull. Every strand starts at the crown, follows the head to the hairline
 * and, for longer cuts, hangs down from there. Angles in degrees: 0 = face, 90 = ear, 180 = nape.
 */
type Curve = Array<[number, number]>;
interface Cut {
  /** Where the hair ends on the skull, degrees from the crown */
  line?: Curve;
  /** How far it hangs down below the ears, metres */
  drop?: Curve;
  /** Thickness over the skull and extra at the crown and above the forehead */
  vol: number;
  crown?: number;
  front?: number;
  /** Locks round the head, their depth, and their turn on the way down */
  locks?: number;
  depth?: number;
  twist?: number;
  /** Waves along the hanging part */
  wave?: number;
  /** Tips turn inwards (+) or outwards (-) */
  curl?: number;
  /** Side of the parting, in x */
  part?: number;
  /** Shorter towards ears and nape */
  taper?: number;
  /** Bumps of curly hair */
  frizz?: number;
}

const LINE: Curve = [
  [0, 50],
  [30, 53],
  [55, 66],
  [75, 86],
  [92, 95],
  [108, 101],
  [140, 116],
  [180, 120],
];
const FRINGE: Curve = [
  [0, 67],
  [32, 68],
  [52, 72],
  [75, 88],
  [92, 96],
  [108, 101],
  [140, 116],
  [180, 120],
];
const PULLED: Curve = [
  [0, 48],
  [30, 51],
  [55, 62],
  [75, 74],
  [95, 82],
  [115, 100],
  [140, 114],
  [180, 118],
];

const CUTS: Partial<Record<HairStyleId, Cut>> = {
  buzz: { vol: 0.007, locks: 60, depth: 0.02 },
  short: {
    taper: 0.65,
    vol: 0.02,
    crown: 0.012,
    front: 0.006,
    locks: 17,
    depth: 0.2,
    twist: 0.5,
    line: [
      [0, 56],
      [30, 57],
      [55, 67],
      [75, 88],
      [92, 97],
      [108, 101],
      [140, 114],
      [180, 117],
    ],
  },
  sidepart: {
    taper: 0.65,
    vol: 0.02,
    crown: 0.012,
    front: 0.016,
    locks: 15,
    depth: 0.16,
    twist: 1.6,
    part: 0.055,
    line: [
      [0, 52],
      [30, 54],
      [55, 67],
      [75, 88],
      [92, 96],
      [108, 100],
      [140, 114],
      [180, 117],
    ],
  },
  quiff: { taper: 0.65, vol: 0.014, crown: 0.014, front: 0.055, locks: 16, depth: 0.2, twist: 0.4 },
  pixie: {
    taper: 0.4,
    vol: 0.024,
    crown: 0.012,
    front: 0.008,
    locks: 13,
    depth: 0.24,
    twist: 1.3,
    part: -0.05,
    line: [
      [0, 65],
      [30, 69],
      [52, 74],
      [75, 96],
      [92, 101],
      [108, 104],
      [140, 118],
      [180, 124],
    ],
  },
  mohawk: { vol: 0.005, locks: 60, depth: 0.02 },
  bob: {
    vol: 0.024,
    crown: 0.01,
    locks: 22,
    depth: 0.12,
    curl: 0.9,
    drop: [
      [48, 0],
      [64, 0.085],
      [90, 0.098],
      [180, 0.1],
    ],
  },
  lob: {
    vol: 0.024,
    crown: 0.01,
    locks: 20,
    depth: 0.14,
    curl: 0.25,
    part: 0.045,
    drop: [
      [46, 0],
      [62, 0.15],
      [85, 0.165],
      [100, 0.17],
      [180, 0.19],
    ],
  },
  long: {
    vol: 0.022,
    crown: 0.01,
    locks: 22,
    depth: 0.14,
    curl: 0.15,
    part: 0,
    drop: [
      [46, 0],
      [64, 0.13],
      [88, 0.17],
      [104, 0.2],
      [124, 0.36],
      [180, 0.4],
    ],
  },
  fringe: {
    line: FRINGE,
    vol: 0.024,
    crown: 0.01,
    locks: 24,
    depth: 0.13,
    curl: 0.2,
    drop: [
      [58, 0],
      [68, 0.13],
      [88, 0.17],
      [104, 0.2],
      [124, 0.34],
      [180, 0.37],
    ],
  },
  wavy: {
    vol: 0.032,
    crown: 0.012,
    locks: 13,
    depth: 0.26,
    wave: 0.016,
    twist: 0.5,
    part: 0.05,
    drop: [
      [45, 0],
      [62, 0.12],
      [88, 0.17],
      [104, 0.2],
      [124, 0.3],
      [180, 0.33],
    ],
  },
  curly: {
    vol: 0.044,
    crown: 0.02,
    frizz: 0.02,
    drop: [
      [50, 0],
      [68, 0.06],
      [90, 0.08],
      [180, 0.09],
    ],
  },
  afro: {
    vol: 0.078,
    crown: 0.024,
    frizz: 0.012,
    line: [
      [0, 52],
      [30, 57],
      [55, 72],
      [75, 92],
      [92, 103],
      [108, 110],
      [140, 122],
      [180, 126],
    ],
  },
  halfup: {
    vol: 0.02,
    crown: 0.014,
    locks: 20,
    depth: 0.14,
    curl: 0.15,
    drop: [
      [72, 0],
      [88, 0.15],
      [104, 0.2],
      [124, 0.33],
      [180, 0.36],
    ],
  },
  ponytail: { line: PULLED, vol: 0.012, crown: 0.01, front: 0.006, locks: 30, depth: 0.16 },
  pigtails: { line: PULLED, vol: 0.013, crown: 0.006, locks: 28, depth: 0.14, part: 0 },
  bun: { line: PULLED, vol: 0.013, crown: 0.012, front: 0.008, locks: 30, depth: 0.16 },
  topknot: { line: PULLED, vol: 0.01, crown: 0.006, locks: 32, depth: 0.16 },
  braid: { line: PULLED, vol: 0.016, crown: 0.01, locks: 24, depth: 0.16, part: 0.045 },
  twinbraids: { line: PULLED, vol: 0.015, crown: 0.006, locks: 26, depth: 0.15, part: 0 },
};

/** Half axes and middle of the skull in the head group */
const SKULL = { x: 0.136, y: 0.155, z: 0.141, cz: -0.004 };

const curve = (c: Curve, at: number): number => {
  if (at <= c[0][0]) return c[0][1];
  for (let i = 1; i < c.length; i++) {
    if (at > c[i][0]) continue;
    const k = (at - c[i - 1][0]) / (c[i][0] - c[i - 1][0]);
    return c[i - 1][1] + (c[i][1] - c[i - 1][1]) * k * k * (3 - 2 * k);
  }
  return c[c.length - 1][1];
};
const step = (a: number, b: number, v: number) => {
  const k = Math.min(1, Math.max(0, (v - a) / (b - a)));
  return k * k * (3 - 2 * k);
};
const bumps = (x: number, y: number, z: number) =>
  Math.sin(x * 11 + 1.3) * Math.sin(y * 10.5 + 0.4) * Math.sin(z * 11.3 + 2.1) * 1.3 +
  0.3 * Math.sin(x * 17 + z * 9) * Math.sin(y * 16);

const AROUND = 96;
const DOWN = 34;

/** A closed ring mesh without a seam, coloured darker between the locks */
function ringMesh(
  rings: number,
  around: number,
  at: (u: number, v: number, out: THREE.Vector3) => number,
  tip: boolean
): THREE.BufferGeometry {
  const pos: number[] = [];
  const col: number[] = [];
  const idx: number[] = [];
  const p = new THREE.Vector3();
  const put = (shade: number) => {
    pos.push(p.x, p.y, p.z);
    col.push(shade, shade, shade);
  };
  const mid = new THREE.Vector3();
  let shade = 0;
  for (let i = 0; i < around; i++) {
    shade += at(i / around, 0, p) / around;
    mid.addScaledVector(p, 1 / around);
  }
  p.copy(mid);
  put(shade);
  for (let j = 1; j <= rings; j++) for (let i = 0; i < around; i++) put(at(i / around, j / rings, p));
  const id = (j: number, i: number) => 1 + (j - 1) * around + (i % around);
  for (let i = 0; i < around; i++) idx.push(0, id(1, i), id(1, i + 1));
  for (let j = 1; j < rings; j++)
    for (let i = 0; i < around; i++) idx.push(id(j, i), id(j + 1, i), id(j + 1, i + 1), id(j, i), id(j + 1, i + 1), id(j, i + 1));
  if (tip) {
    mid.set(0, 0, 0);
    for (let i = 0; i < around; i++) {
      at(i / around, 1, p);
      mid.addScaledVector(p, 1 / around);
    }
    p.copy(mid);
    put(0.8);
    const end = pos.length / 3 - 1;
    for (let i = 0; i < around; i++) idx.push(id(rings, i), end, id(rings, i + 1));
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  return g;
}

/** @param hat flattens what would stick out of a hat */
function shell(cut: Cut, hat: boolean): THREE.BufferGeometry {
  const { vol, crown = 0, front = 0, locks = 0, depth = 0, twist = 0, wave = 0, curl = 0, frizz = 0, taper = 0 } = cut;
  return ringMesh(
    DOWN,
    AROUND,
    (u, v, out) => {
      const a = u * Math.PI * 2;
      const deg = Math.abs(((((u * 360 + 180) % 360) + 360) % 360) - 180);
      const drop = cut.drop ? curve(cut.drop, deg) : 0;
      const line = curve(cut.line ?? LINE, deg);
      // Longer strands leave the skull beside the ears
      const hang = step(0, 0.05, drop);
      const end = ((line + (Math.min(line, 98) - line) * hang) * Math.PI) / 180;
      const along = v * (end * 0.145 + drop);
      const phi = Math.min(end, along / 0.145);
      const below = Math.max(0, along - end * 0.145);
      const sin = Math.sin(phi);
      const cos = Math.cos(phi);
      const sa = Math.sin(a);
      const ca = Math.cos(a);
      const tip = v;
      let thick = vol + crown * Math.max(0, cos) + front * Math.max(0, ca) ** 2 * step(0.25, 0.75, sin) * step(-0.1, 0.45, cos);
      if (taper) thick *= 1 - taper * step(0.35, -0.25, cos) * step(0.35, -0.2, ca);
      if (hat && cos > 0) thick = Math.min(thick, 0.008);
      const groove = locks ? 0.5 + 0.5 * Math.cos(locks * a + twist * Math.sin(phi) * 4 + below * 14) : 1;
      const grow = step(0.12, 0.5, sin);
      let shade = 1 - (locks ? 0.2 * (1 - groove) * grow : 0);
      thick *= 1 - depth * (1 - groove) * grow;
      if (cut.part !== undefined && !hat) {
        // The parting: a fine valley from the forehead to the crown
        const x = SKULL.x * sin * sa;
        const z = SKULL.z * sin * ca;
        const valley =
          Math.exp(-(((x - cut.part * Math.min(1, sin * 2)) / 0.006) ** 2)) * step(-0.05, 0.02, z) * step(0.05, 0.3, cos);
        thick *= 1 - 0.75 * valley;
        shade -= 0.25 * valley;
      }
      if (frizz && !(hat && cos > 0)) {
        const n = bumps(sa * sin, cos * 1.05 - below / 0.145, ca * sin);
        thick += frizz * n;
        shade -= 0.16 * (0.5 - 0.5 * Math.max(-1, Math.min(1, n)));
      }
      // Short hair lies down at the hairline; hanging hair keeps its body until the tips
      const flat = step(vol > 0.06 ? 0.62 : 0.8, 1, v) * (1 - hang);
      thick = thick * (1 - 0.92 * flat) + 0.0015;
      const r = 1 + thick / 0.145;
      out.set(SKULL.x * r * sin * sa, SKULL.y * r * cos + 0.004, SKULL.cz + SKULL.z * r * sin * ca);
      if (below > 0) {
        const k = below / Math.max(0.001, drop);
        const w = wave * Math.sin(below * 42 + 2.2 * Math.sin(a * 6) + a * 2) * Math.min(1, below * 14);
        const inward = 1 - curl * 0.2 * step(0.55, 1, k) - 0.05 * step(0.92, 1, k) + w / 0.145;
        out.x *= inward;
        out.z = SKULL.cz + (out.z - SKULL.cz) * inward;
        out.y -= below;
        // Past the neck it lies in front of or behind the shoulders
        const low = step(0.16, 0.24, -out.y);
        out.z += low * (ca > 0.1 ? 0.05 : -0.022);
        out.x *= 1 - 0.14 * low;
      }
      return shade * (0.86 + 0.14 * step(0, 0.35, tip)) + 0.04;
    },
    false
  );
}

/** A tail of hair along points, thick in the middle, with locks */
export function lockGeometry(
  points: Array<[number, number, number]>,
  radius: (t: number) => number,
  locks = 7
): THREE.BufferGeometry {
  const path = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  const rings = 22;
  const frames = path.computeFrenetFrames(rings);
  const c = new THREE.Vector3();
  return ringMesh(
    rings,
    21,
    (u, v, out) => {
      const j = Math.round(v * rings);
      path.getPointAt(v, c);
      const a = u * Math.PI * 2;
      const g = 0.5 + 0.5 * Math.cos(locks * a + v * 5);
      const r = radius(v) * (0.84 + 0.16 * g);
      out
        .copy(c)
        .addScaledVector(frames.normals[j], Math.cos(a) * r)
        .addScaledVector(frames.binormals[j], Math.sin(a) * r);
      return 0.8 + 0.22 * g;
    },
    true
  );
}

/** Two strands that go round each other */
function braidGeometry(points: Array<[number, number, number]>, r: number): THREE.BufferGeometry {
  const path = new THREE.CatmullRomCurve3(points.map((q) => new THREE.Vector3(...q)));
  const c = new THREE.Vector3();
  const rings = 60;
  const frames = path.computeFrenetFrames(rings);
  return ringMesh(
    rings,
    18,
    (u, v, out) => {
      const j = Math.round(v * rings);
      path.getPointAt(v, c);
      const a = u * Math.PI * 2;
      const side = Math.cos(a) >= 0 ? 0 : 0.5;
      // Each half of the braid swells in turn: the plaits
      const beat = Math.abs(Math.sin(Math.PI * (v * 7.5 + side)));
      const body = r * (1 - 0.4 * v) * step(-0.05, 0.05, v) * (1 - 0.75 * step(0.95, 1, v));
      const w = body * (0.72 + 0.38 * Math.sqrt(beat));
      out
        .copy(c)
        .addScaledVector(frames.normals[j], Math.sin(a) * w * 0.82)
        .addScaledVector(frames.binormals[j], Math.cos(a) * w * 1.15);
      return 0.68 + 0.36 * Math.sqrt(beat);
    },
    true
  );
}

/** The lower face for beards: a thin layer over jaw and chin that leaves the mouth free */
export function beardGeometry(
  full: boolean,
  [hx, hy, hz]: number[],
  sculpt: (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => void
): THREE.BufferGeometry {
  const g = new THREE.SphereGeometry(0.145, 56, 26, 0, Math.PI, Math.PI * 0.5, Math.PI * 0.45);
  const p = g.attributes.position;
  g.scale(hx, hy, hz);
  sculpt(p);
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i);
    const y = p.getY(i);
    const z = p.getZ(i);
    // Thickest at the chin, thin along the cheeks; round the mouth the skin stays free
    const cheekLine = -0.02 - 0.05 * Math.exp(-Math.pow(x / 0.075, 2));
    const grown = step(0, 0.022, cheekLine - y) * step(-0.01, 0.035, z);
    const mouth = Math.exp(-Math.pow(x / 0.034, 2) - Math.pow((y + 0.058) / 0.02, 2));
    const thick =
      (0.006 + (full ? 0.02 : 0.005) * step(0.06, 0.14, -y)) * grown * (1 - mouth) - 0.004 * (1 - grown * (1 - mouth));
    const r = 1 + (thick * (0.86 + 0.14 * Math.sin(Math.atan2(x, z) * 30))) / 0.145;
    p.setXYZ(i, x * r, y * r, z * r);
  }
  g.computeVertexNormals();
  return g;
}

/** Puts the hairstyle on a head */
export function addHair(head: THREE.Group, style: HairStyleId, color: string, band: THREE.Material, hat: boolean): void {
  if (style === 'bald') return;
  const mat = new THREE.MeshPhysicalMaterial({
    color,
    vertexColors: true,
    roughness: 0.5,
    metalness: 0.05,
    sheen: 0.45,
    sheenRoughness: 0.45,
    side: THREE.DoubleSide,
  });
  const add = (g: THREE.BufferGeometry, m: THREE.Material = mat) => {
    const mesh = new THREE.Mesh(g, m);
    mesh.castShadow = true;
    head.add(mesh);
    return mesh;
  };
  const knot = (x: number, y: number, z: number, r: number) => {
    // A coil: the lock wound round itself
    const g = ringMesh(
      16,
      36,
      (u, v, out) => {
        const a = u * Math.PI * 2;
        const phi = v * Math.PI;
        const s = 0.5 + 0.5 * Math.cos(a + phi * 5);
        const q = r * (0.9 + 0.1 * s);
        out.set(Math.sin(phi) * Math.sin(a) * q, Math.cos(phi) * q * 0.9, Math.sin(phi) * Math.cos(a) * q);
        return 0.76 + 0.26 * s;
      },
      false
    );
    add(g).position.set(x, y, z);
  };
  const tie = (x: number, y: number, z: number, r: number, tilt: number, roll = 0) => {
    const t = add(new THREE.TorusGeometry(r, r * 0.34, 8, 18), band);
    t.position.set(x, y, z);
    t.rotation.set(tilt, 0, roll);
  };

  add(shell(CUTS[style] ?? CUTS.short!, hat));
  if (style === 'ponytail') {
    tie(0, 0.07, -0.158, 0.024, 0.35);
    add(
      lockGeometry(
        [
          [0, 0.075, -0.145],
          [0, 0.088, -0.195],
          [0, 0.03, -0.228],
          [0, -0.09, -0.212],
          [0, -0.2, -0.2],
        ],
        (t) => 0.022 + 0.03 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.62) * (1 - step(0.75, 1, t) * 0.75)
      )
    );
  } else if (style === 'pigtails') {
    for (const s of [-1, 1]) {
      tie(s * 0.137, 0.03, -0.045, 0.021, 0, Math.PI / 2);
      add(
        lockGeometry(
          [
            [s * 0.128, 0.035, -0.045],
            [s * 0.178, 0.045, -0.05],
            [s * 0.2, -0.03, -0.05],
            [s * 0.19, -0.14, -0.045],
          ],
          (t) => 0.02 + 0.026 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.62) * (1 - step(0.7, 1, t) * 0.8)
        )
      );
    }
  } else if (style === 'braid') {
    add(
      braidGeometry(
        [
          [0, -0.03, -0.142],
          [0, -0.1, -0.158],
          [0, -0.22, -0.168],
          [0, -0.42, -0.165],
        ],
        0.036
      )
    );
    tie(0, -0.405, -0.165, 0.018, Math.PI / 2);
  } else if (style === 'twinbraids') {
    for (const s of [-1, 1]) {
      add(
        braidGeometry(
          [
            [s * 0.112, -0.03, -0.055],
            [s * 0.128, -0.1, -0.02],
            [s * 0.118, -0.2, 0.06],
            [s * 0.1, -0.34, 0.112],
          ],
          0.026
        )
      );
      tie(s * 0.101, -0.325, 0.108, 0.013, 1.2);
    }
  } else if (style === 'bun') {
    if (hat) knot(0, -0.045, -0.165, 0.05);
    else knot(0, 0.1, -0.158, 0.062);
  } else if (style === 'topknot') {
    if (!hat) {
      knot(0, 0.188, -0.035, 0.042);
      tie(0, 0.163, -0.032, 0.026, Math.PI / 2 - 0.2);
    }
  } else if (style === 'halfup') {
    tie(0, 0.075, -0.162, 0.02, 0.3);
    add(
      lockGeometry(
        [
          [0, 0.08, -0.15],
          [0, 0.085, -0.19],
          [0, 0.03, -0.212],
          [0, -0.09, -0.196],
        ],
        (t) => 0.02 + 0.02 * Math.sin(Math.min(1, t * 1.5) * Math.PI * 0.62) * (1 - step(0.7, 1, t) * 0.8)
      )
    );
  } else if (style === 'mohawk' && !hat) {
    for (let i = 0; i < 9; i++) {
      const phi = -0.95 + (i / 8) * 2.75;
      const y = Math.cos(phi) * 0.155;
      const z = -Math.sin(phi) * 0.142;
      const h = 0.1 - 0.05 * Math.abs(phi - 0.2) * 0.8;
      const ny = Math.cos(phi - 0.1);
      const nz = -Math.sin(phi - 0.1);
      add(
        lockGeometry(
          [
            [0, y * 0.95, z * 0.95],
            [0, y + ny * h * 0.5, z + nz * h * 0.5 - 0.004],
            [0, y + ny * h, z + nz * h - 0.014],
          ],
          (t) => 0.03 * (1 - 0.8 * t),
          5
        )
      );
    }
  }
}
