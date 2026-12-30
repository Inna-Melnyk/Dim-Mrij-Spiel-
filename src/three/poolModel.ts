import * as THREE from 'three';
import { PoolShape } from '../types/game';

/** World heights: the top of the water and the bottom of the basin */
export const WATER_Y = -0.1;
export const POOL_FLOOR_Y = -1.72;
/** Furniture stands this high above the lawn */
const BASE_Y = 0.032;

// ---- The outline of the water -------------------------------------------------------------------

interface Point {
  x: number;
  z: number;
  sharp: boolean;
}
export type Loop = Point[];

/** A corner where the round edge leaves the grid: `cell` is water that stays dry there, or dry land that loses a corner */
export interface PoolCorner {
  cell: string;
  at: [number, number];
  a: [number, number];
  b: [number, number];
}
export interface PoolOutline {
  /** Each outer edge with the islands inside it */
  basins: Array<{ outer: Loop; islands: Loop[] }>;
  /** Water cells whose corner is land, and land cells whose corner is water */
  fills: PoolCorner[];
  cuts: PoolCorner[];
}

const area = (l: Loop) => l.reduce((sum, p, i) => sum + p.x * l[(i + 1) % l.length].z - l[(i + 1) % l.length].x * p.z, 0) / 2;
const inside = (l: Loop, x: number, z: number) => {
  let odd = false;
  for (let i = 0, j = l.length - 1; i < l.length; j = i++) {
    if (l[i].z > z !== l[j].z > z && x < ((l[j].x - l[i].x) * (z - l[i].z)) / (l[j].z - l[i].z) + l[i].x) odd = !odd;
  }
  return odd;
};

/** Cuts the corners off again and again until the line is round */
function soften(loop: Loop): Loop {
  let out = loop;
  for (let n = 0; n < 4; n++) {
    const next: Loop = [];
    out.forEach((p, i) => {
      if (p.sharp) return next.push(p);
      for (const q of [out[(i + out.length - 1) % out.length], out[(i + 1) % out.length]]) {
        const len = Math.hypot(q.x - p.x, q.z - p.z) || 1;
        const k = Math.min(0.25 * len, 0.7 / (n + 1)) / len;
        next.push({ x: p.x + (q.x - p.x) * k, z: p.z + (q.z - p.z) * k, sharp: false });
      }
    });
    out = next;
  }
  // Long sides in short pieces, so the stones of the rim stay straight
  return out.flatMap((p, i) => {
    const q = out[(i + 1) % out.length];
    const parts = Math.max(1, Math.round(Math.hypot(q.x - p.x, q.z - p.z) / 0.5));
    return Array.from({ length: parts }, (_, k) =>
      k ? { x: p.x + ((q.x - p.x) * k) / parts, z: p.z + ((q.z - p.z) * k) / parts, sharp: false } : p
    );
  });
}

const outlines = new WeakMap<PoolShape, PoolOutline>();

/** Walks around the water cells; everything is counted from the corner of the pool */
export function outlineOf(shape: PoolShape): PoolOutline {
  const known = outlines.get(shape);
  if (known) return known;
  interface Edge {
    x: number;
    z: number;
    dx: number;
    dz: number;
    cell: string;
  }
  const from = new Map<string, Edge[]>();
  const edges: Edge[] = [];
  const has = (x: number, z: number) => `${x},${z}` in shape;
  for (const cell in shape) {
    const [x, z] = cell.split(',').map(Number);
    // The water is always on the same side of the way
    if (!has(x, z - 1)) edges.push({ x, z, dx: 1, dz: 0, cell });
    if (!has(x + 1, z)) edges.push({ x: x + 1, z, dx: 0, dz: 1, cell });
    if (!has(x, z + 1)) edges.push({ x: x + 1, z: z + 1, dx: -1, dz: 0, cell });
    if (!has(x - 1, z)) edges.push({ x, z: z + 1, dx: 0, dz: -1, cell });
  }
  for (const e of edges) from.set(`${e.x},${e.z}`, [...(from.get(`${e.x},${e.z}`) ?? []), e]);
  const out: PoolOutline = { basins: [], fills: [], cuts: [] };
  const left = new Set(edges);
  const loops: Loop[] = [];
  for (const start of edges) {
    if (!left.has(start)) continue;
    const way: Edge[] = [];
    let e: Edge | undefined = start;
    while (e && left.has(e)) {
      left.delete(e);
      way.push(e);
      const { dx, dz }: Edge = e;
      const next: Edge[] = (from.get(`${e.x + dx},${e.z + dz}`) ?? []).filter((n) => left.has(n) || n === start);
      // Where two cells meet at a corner only, each keeps its own edge
      e = next.find((n) => n.dx === -dz && n.dz === dx) ?? next[0];
    }
    const loop: Loop = [];
    way.forEach((e2, i) => {
      const e1 = way[(i + way.length - 1) % way.length];
      if (e1.dx === e2.dx && e1.dz === e2.dz) return;
      const at: [number, number] = [e2.x, e2.z];
      if (shape[e1.cell] === 's' && shape[e2.cell] === 's') {
        loop.push({ x: at[0], z: at[1], sharp: true });
        return;
      }
      const a: [number, number] = [e2.x - e1.dx / 2, e2.z - e1.dz / 2];
      const b: [number, number] = [e2.x + e2.dx / 2, e2.z + e2.dz / 2];
      const last = loop[loop.length - 1];
      if (!last || Math.hypot(last.x - a[0], last.z - a[1]) > 0.01) loop.push({ x: a[0], z: a[1], sharp: false });
      loop.push({ x: b[0], z: b[1], sharp: false });
      if (e1.dx * e2.dz - e1.dz * e2.dx > 0) out.fills.push({ cell: e1.cell, at, a, b });
      else
        out.cuts.push({
          cell: `${Math.floor(at[0] + (e2.dx - e1.dx) / 2)},${Math.floor(at[1] + (e2.dz - e1.dz) / 2)}`,
          at,
          a,
          b,
        });
    });
    const first = loop[0];
    const end = loop[loop.length - 1];
    if (loop.length > 1 && Math.hypot(first.x - end.x, first.z - end.z) < 0.01) loop.pop();
    loops.push(soften(loop));
  }
  for (const l of loops) if (area(l) > 0) out.basins.push({ outer: l, islands: [] });
  for (const l of loops) {
    if (area(l) > 0) continue;
    const holder = out.basins.filter((b) => inside(b.outer, l[0].x, l[0].z)).sort((p, q) => area(p.outer) - area(q.outer))[0];
    holder?.islands.push(l);
  }
  outlines.set(shape, out);
  return out;
}

// ---- Geometry -----------------------------------------------------------------------------------

type Quad = [number, number, number][];

/** Collects triangles that look upwards or inwards */
export class Mesher {
  pos: number[] = [];
  uv: number[] = [];
  col: number[] = [];
  tri(a: Quad[number], b: Quad[number], c: Quad[number], uvs: Array<[number, number]>, shade: number[] = [1, 1, 1]) {
    this.pos.push(...a, ...b, ...c);
    for (const t of uvs) this.uv.push(...t);
    for (const s of shade) this.col.push(s, s, s);
  }
  quad(
    a: Quad[number],
    b: Quad[number],
    c: Quad[number],
    d: Quad[number],
    uvs: Array<[number, number]>,
    shade: number[] = [1, 1, 1, 1]
  ) {
    this.tri(a, b, c, [uvs[0], uvs[1], uvs[2]], [shade[0], shade[1], shade[2]]);
    this.tri(a, c, d, [uvs[0], uvs[2], uvs[3]], [shade[0], shade[2], shade[3]]);
  }
  done() {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3));
    g.setAttribute('uv', new THREE.Float32BufferAttribute(this.uv, 2));
    g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    g.computeVertexNormals();
    return g;
  }
}

/** A level surface with holes; `uvOf` lays the picture on it */
export function flatGeometry(
  outer: Array<{ x: number; z: number }>,
  holes: Array<Array<{ x: number; z: number }>>,
  y: number,
  uvOf: (x: number, z: number) => [number, number],
  shade = 1
): THREE.BufferGeometry {
  const m = new Mesher();
  const v = (l: Array<{ x: number; z: number }>) => l.map((p) => new THREE.Vector2(p.x, p.z));
  const contour = v(outer);
  const inner = holes.map(v);
  const all = [contour, ...inner].flat();
  for (const [i, j, k] of THREE.ShapeUtils.triangulateShape(contour, inner)) {
    const [a, b, c] = [all[i], all[j], all[k]];
    const up = (b.y - a.y) * (c.x - a.x) - (b.x - a.x) * (c.y - a.y) > 0;
    const [p, q, r] = up ? [a, b, c] : [a, c, b];
    m.tri([p.x, y, p.y], [q.x, y, q.y], [r.x, y, r.y], [uvOf(p.x, p.y), uvOf(q.x, q.y), uvOf(r.x, r.y)], [shade, shade, shade]);
  }
  return m.done();
}

/** Directions along the line that point away from the water, long enough to keep the rim equally wide around corners */
export function outward(loop: Loop): Array<[number, number]> {
  return loop.map((p, i) => {
    const a = loop[(i + loop.length - 1) % loop.length];
    const b = loop[(i + 1) % loop.length];
    const l1 = Math.hypot(p.x - a.x, p.z - a.z) || 1;
    const l2 = Math.hypot(b.x - p.x, b.z - p.z) || 1;
    const n1 = [(p.z - a.z) / l1, -(p.x - a.x) / l1];
    const n2 = [(b.z - p.z) / l2, -(b.x - p.x) / l2];
    const k = 1 / Math.max(0.35, 1 + n1[0] * n2[0] + n1[1] * n2[1]);
    return [(n1[0] + n2[0]) * k, (n1[1] + n2[1]) * k];
  });
}

/** Runs along the line and calls back for every straight piece */
export function along(loop: Loop, each: (p: Point, q: Point, i: number, j: number, u0: number, u1: number) => void) {
  let u = 0;
  loop.forEach((p, i) => {
    const j = (i + 1) % loop.length;
    const len = Math.hypot(loop[j].x - p.x, loop[j].z - p.z);
    each(p, loop[j], i, j, u, u + len);
    u += len;
  });
}

// ---- Pictures -----------------------------------------------------------------------------------

export function canvas(size: number, draw: (c: CanvasRenderingContext2D, size: number) => void, colour = true) {
  const el = document.createElement('canvas');
  el.width = el.height = size;
  draw(el.getContext('2d')!, size);
  const t = new THREE.CanvasTexture(el);
  t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 8;
  if (colour) t.colorSpace = THREE.SRGBColorSpace;
  return t;
}
const kept: Record<string, THREE.CanvasTexture> = {};
const once = (name: string, make: () => THREE.CanvasTexture) => (kept[name] ??= make());
export const noise = (i: number) => {
  const v = Math.sin(i * 127.1 + 311.7) * 43758.5453;
  return v - Math.floor(v);
};

/** Small square tiles, `n` in a row; `contrast` makes a mosaic of them */
const tiles = (name: string, n: number, contrast: number) =>
  once(name, () =>
    canvas(256, (c, s) => {
      c.fillStyle = '#9fbcc6';
      c.fillRect(0, 0, s, s);
      const w = s / n;
      for (let x = 0; x < n; x++)
        for (let z = 0; z < n; z++) {
          const v = 255 - noise(x * 17 + z * 5) * contrast;
          c.fillStyle = `rgb(${v * 0.96},${v * 0.985},${v})`;
          c.fillRect(x * w + 2.5, z * w + 2.5, w - 5, w - 5);
          c.fillStyle = 'rgba(255,255,255,0.22)';
          c.fillRect(x * w + 1.5, z * w + 1.5, w - 3, 2);
        }
    })
  );

const stone = () =>
  once('stone', () =>
    canvas(256, (c, s) => {
      c.fillStyle = '#efece4';
      c.fillRect(0, 0, s, s);
      for (let i = 0; i < 900; i++) {
        const v = 205 + noise(i) * 45;
        c.fillStyle = `rgba(${v},${v - 4},${v - 12},0.5)`;
        c.fillRect(noise(i + 1000) * s, noise(i + 2000) * s, 2 + noise(i + 3) * 3, 2);
      }
      c.fillStyle = '#b9b3a6';
      c.fillRect(0, 0, 3, s);
      c.fillStyle = 'rgba(255,255,255,0.6)';
      c.fillRect(3, 0, 2, s);
    })
  );

/** The bright net the sun draws on the floor of a pool */
const caustics = () =>
  once('caustics', () => {
    const pts = Array.from({ length: 60 }, (_, i) => [noise(i * 3 + 1), noise(i * 3 + 2)]);
    return canvas(256, (c, s) => {
      const img = c.createImageData(s, s);
      for (let y = 0; y < s; y++)
        for (let x = 0; x < s; x++) {
          let a = 9;
          let b = 9;
          const [u, w] = [(x / s) * Math.PI * 2, (y / s) * Math.PI * 2];
          const wx = x / s + 0.03 * Math.sin(w * 2 + 1) + 0.018 * Math.sin(w * 5 + u * 2) + 0.01 * Math.sin(u * 7 + w * 3);
          const wy = y / s + 0.03 * Math.sin(u * 2) + 0.018 * Math.sin(u * 5 - w * 3 + 2) + 0.01 * Math.sin(w * 7 - u * 4);
          for (const [px, py] of pts) {
            let dx = Math.abs(wx - px) % 1;
            let dy = Math.abs(wy - py) % 1;
            dx = Math.min(dx, 1 - dx);
            dy = Math.min(dy, 1 - dy);
            const d = Math.hypot(dx, dy);
            if (d < a) {
              b = a;
              a = d;
            } else if (d < b) b = d;
          }
          const v =
            0.55 * Math.exp(-(b - a) * 34) + 0.3 * Math.exp(-(b - a) * 130) + 0.12 * Math.sin(u * 3 + Math.sin(w * 2) * 2) ** 2;
          img.data.set([v * 255, v * 255, v * 255, 255], (y * s + x) * 4);
        }
      c.putImageData(img, 0, 0);
    });
  });

export const ripples = () =>
  once('ripples', () => {
    const waves = [
      [1, 2, 0.5],
      [3, -1, 0.4],
      [-2, 4, 0.35],
      [5, 3, 0.22],
      [-4, -6, 0.18],
      [8, 1, 0.12],
    ];
    return canvas(
      256,
      (c, s) => {
        const img = c.createImageData(s, s);
        for (let y = 0; y < s; y++)
          for (let x = 0; x < s; x++) {
            let nx = 0;
            let ny = 0;
            waves.forEach(([fx, fy, amp], i) => {
              const v = Math.cos((fx * x + fy * y) * ((Math.PI * 2) / s) + i * 1.9) * amp;
              nx += v * Math.sign(fx) * 0.7;
              ny += v * Math.sign(fy) * 0.7;
            });
            const l = Math.hypot(nx, ny, 2.2);
            img.data.set([127.5 + (127.5 * nx) / l, 127.5 + (127.5 * ny) / l, 127.5 + (127.5 * 2.2) / l, 255], (y * s + x) * 4);
          }
        c.putImageData(img, 0, 0);
      },
      false
    );
  });

// ---- The pool -----------------------------------------------------------------------------------

/** Moves the water; `day`: 1 at noon, 0 at night; `lamps`: how bright the lamps under water are */
export function tickPool(
  parts: { basin: THREE.MeshStandardMaterial[]; water: THREE.MeshPhysicalMaterial; rim: THREE.MeshStandardMaterial },
  t: number,
  day: number,
  lamps: number
) {
  const c = caustics();
  // Finer than the tiles
  c.repeat.set(0.8, 0.8);
  c.offset.set(0.05 * Math.sin(t * 0.42) + t * 0.012, 0.05 * Math.cos(t * 0.37));
  ripples().offset.set(t * 0.018, 0.03 * Math.sin(t * 0.3) + t * 0.011);
  for (const m of parts.basin) m.emissiveIntensity = 0.01 + 0.27 * day + 0.07 * lamps;
  parts.water.emissiveIntensity = 0.3 * lamps;
  parts.rim.emissiveIntensity = 0.1 * day;
}

/** Dug into the ground: a stone rim, a tiled basin and clear water. The middle of the shape is at the origin. */
export function buildPool(shape: PoolShape, color: string, w: number, d: number): THREE.Group {
  const g = new THREE.Group();
  const at = new THREE.Group();
  at.position.set(-w / 2, -BASE_Y, -d / 2);
  g.add(at);
  const { basins } = outlineOf(shape);
  const tint = new THREE.Color(color);
  const pale = tint.clone().lerp(new THREE.Color('#ffffff'), 0.42);
  const deep = tint.clone().multiplyScalar(0.62).lerp(new THREE.Color('#0b3a63'), 0.25);

  const tileMat = new THREE.MeshStandardMaterial({
    map: tiles('tiles', 4, 26),
    color: pale,
    vertexColors: true,
    roughness: 0.35,
    emissive: pale.clone().lerp(new THREE.Color('#ffffff'), 0.4),
    emissiveMap: caustics(),
    emissiveIntensity: 0.4,
  });
  const bandMat = new THREE.MeshStandardMaterial({ map: tiles('mosaic', 8, 90), color: deep, roughness: 0.25 });
  const rimMat = new THREE.MeshStandardMaterial({ map: stone(), roughness: 0.7, emissive: '#fff8ea', emissiveIntensity: 0.1 });
  const waterMat = new THREE.MeshPhysicalMaterial({
    color: tint.clone().lerp(new THREE.Color('#1687d8'), 0.18),
    roughness: 0.06,
    metalness: 0,
    transparent: true,
    opacity: 0.46,
    depthWrite: false,
    normalMap: ripples(),
    normalScale: new THREE.Vector2(0.55, 0.55),
    envMapIntensity: 1.1,
    emissive: tint.clone(),
    emissiveIntensity: 0,
  });

  const rim = new Mesher();
  const wall = new Mesher();
  const band = new Mesher();
  // Across the rim, from the water outwards: distance and height
  const profile: Array<[number, number]> = [
    [-0.045, -0.05],
    [-0.05, 0.03],
    [-0.025, 0.056],
    [0.25, 0.056],
    [0.275, 0.036],
    [0.275, -0.05],
  ];
  const BAND = -0.24;
  const steps = [BAND, -0.7, -1.2, POOL_FLOOR_Y];
  const shade = (y: number) => 1 - 0.3 * Math.min(1, y / POOL_FLOOR_Y);
  for (const { outer, islands } of basins) {
    for (const loop of [outer, ...islands]) {
      const out = outward(loop);
      along(loop, (p, q, i, j, u0, u1) => {
        for (let k = 0; k + 1 < profile.length; k++) {
          const [o1, y1] = profile[k];
          const [o2, y2] = profile[k + 1];
          rim.quad(
            [p.x + out[i][0] * o1, y1, p.z + out[i][1] * o1],
            [q.x + out[j][0] * o1, y1, q.z + out[j][1] * o1],
            [q.x + out[j][0] * o2, y2, q.z + out[j][1] * o2],
            [p.x + out[i][0] * o2, y2, p.z + out[i][1] * o2],
            [
              [u0 * 2, o1 * 2 + k * 0.1],
              [u1 * 2, o1 * 2 + k * 0.1],
              [u1 * 2, o2 * 2 + k * 0.1],
              [u0 * 2, o2 * 2 + k * 0.1],
            ]
          );
        }
        band.quad(
          [p.x, BAND, p.z],
          [q.x, BAND, q.z],
          [q.x, 0.02, q.z],
          [p.x, 0.02, p.z],
          [
            [u0 * 2, BAND * 2],
            [u1 * 2, BAND * 2],
            [u1 * 2, 0],
            [u0 * 2, 0],
          ]
        );
        for (let k = 0; k + 1 < steps.length; k++) {
          const [hi, lo] = [steps[k], steps[k + 1]];
          wall.quad(
            [p.x, lo, p.z],
            [q.x, lo, q.z],
            [q.x, hi, q.z],
            [p.x, hi, p.z],
            [
              [u0, lo],
              [u1, lo],
              [u1, hi],
              [u0, hi],
            ],
            [shade(lo), shade(lo), shade(hi), shade(hi)]
          );
        }
      });
    }
    const floor = new THREE.Mesh(
      flatGeometry(outer, islands, POOL_FLOOR_Y, (x, z) => [x, z], 0.72),
      tileMat
    );
    floor.receiveShadow = true;
    at.add(floor);
    const water = new THREE.Mesh(
      flatGeometry(outer, islands, WATER_Y, (x, z) => [x * 0.4, z * 0.4]),
      waterMat
    );
    water.receiveShadow = true;
    water.renderOrder = 1;
    at.add(water);
  }
  const walls = new THREE.Mesh(wall.done(), tileMat);
  const bands = new THREE.Mesh(band.done(), bandMat);
  const rims = new THREE.Mesh(rim.done(), rimMat);
  for (const m of [walls, bands, rims]) {
    m.receiveShadow = true;
    at.add(m);
  }
  g.userData.pool = { basin: [tileMat], water: waterMat, rim: rimMat };
  g.userData.noHitBox = true;
  return g;
}

// ---- What stands and floats there ----------------------------------------------------------------

const chrome = () => new THREE.MeshStandardMaterial({ color: '#e3eaee', metalness: 0.45, roughness: 0.22 });
const vinyl = (color: string) =>
  new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.6, clearcoatRoughness: 0.25 });
const plain = (color: string, roughness = 0.5) => new THREE.MeshStandardMaterial({ color, roughness });

const put = (g: THREE.Object3D, geo: THREE.BufferGeometry, mat: THREE.Material, x = 0, y = 0, z = 0) => {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = m.receiveShadow = true;
  g.add(m);
  return m;
};
const pipe = (g: THREE.Object3D, pts: Array<[number, number, number]>, r: number, mat: THREE.Material) =>
  put(
    g,
    new THREE.TubeGeometry(
      new THREE.CatmullRomCurve3(
        pts.map((p) => new THREE.Vector3(...p)),
        false,
        'catmullrom',
        0.2
      ),
      40,
      r,
      8
    ),
    mat
  );

export const BOARD = { top: 0.46, tip: 2.05 };
/** The way down a slide as height over distance, counted from the middle of its two cells */
export const SLIDE_WAY: Array<[number, number]> = [
  [-0.62, 1.34],
  [-0.3, 1.26],
  [0.15, 0.86],
  [0.6, 0.5],
  [1.05, 0.28],
  [1.4, 0.2],
];

export function buildMattress(color: string): THREE.Group {
  const bed = new THREE.Group();
  const own = vinyl(color);
  const white = vinyl('#fffdf8');
  for (let i = 0; i < 5; i++)
    put(bed, new THREE.CapsuleGeometry(0.062, 1.4, 6, 12), i % 2 ? white : own, (i - 2) * 0.118, 0, -0.06).rotation.x =
      Math.PI / 2;
  put(bed, new THREE.CapsuleGeometry(0.08, 0.46, 6, 12), own, 0, 0.05, 0.7).rotation.z = Math.PI / 2;
  return bed;
}

/** Pool pieces; returns the size of the touch area, or nothing if the id is not one of them */
export function buildPoolThing(g: THREE.Group, id: string, color: string): [number, number, number] | undefined {
  if (id === 'pool_ladder') {
    const steel = chrome();
    const grey = plain(color, 0.4);
    for (const s of [-0.24, 0.24]) {
      pipe(
        g,
        [
          [s, 0.02, 0.2],
          [s, 0.5, 0.22],
          [s, 0.72, 0.34],
          [s, 0.68, 0.52],
          [s, 0.4, 0.6],
          [s, -0.2, 0.61],
          [s, -1.15, 0.61],
        ],
        0.021,
        steel
      );
      put(g, new THREE.CylinderGeometry(0.05, 0.055, 0.03, 14), steel, s, 0.035, 0.2);
    }
    for (let i = 0; i < 4; i++) put(g, new THREE.BoxGeometry(0.46, 0.03, 0.1), grey, 0, -0.2 - i * 0.28, 0.61);
    return [0.8, 0.8, 0.9];
  }
  if (id === 'pool_board') {
    const steel = chrome();
    const base = plain('#e8edf0', 0.6);
    put(g, new THREE.BoxGeometry(0.5, 0.3, 0.5), base, 0, 0.15, -0.62);
    put(g, new THREE.BoxGeometry(0.5, 0.36, 0.24), base, 0, 0.18, 0.42);
    put(g, new THREE.CylinderGeometry(0.05, 0.05, 0.46, 14), steel, 0, 0.385, 0.42).rotation.z = Math.PI / 2;
    const board = new THREE.Group();
    put(board, new THREE.BoxGeometry(0.44, 0.045, 2.95), plain(color, 0.45), 0, BOARD.top - 0.022, BOARD.tip - 1.47);
    put(board, new THREE.BoxGeometry(0.36, 0.006, 2.7), plain('#f4f7f8', 0.95), 0, BOARD.top + 0.003, BOARD.tip - 1.42);
    g.add(board);
    for (const s of [-0.27, 0.27])
      pipe(
        g,
        [
          [s, 0.02, -0.9],
          [s, 0.85, -0.88],
          [s, 0.95, -0.7],
          [s, 0.95, -0.05],
          [s, 0.85, 0.12],
          [s, 0.3, 0.14],
        ],
        0.018,
        steel
      );
    g.userData.board = board;
    return [0.9, 0.9, 1.9];
  }
  if (id === 'pool_slide') {
    const steel = chrome();
    const shell = new THREE.MeshPhysicalMaterial({ color, roughness: 0.3, clearcoat: 0.7, side: THREE.DoubleSide });
    // A gutter that follows the way down
    const curve = new THREE.CatmullRomCurve3(SLIDE_WAY.map(([z, y]) => new THREE.Vector3(0, y, z)));
    const m = new Mesher();
    const across = Array.from({ length: 9 }, (_, i) => {
      const a = Math.PI * (i / 8);
      return [-Math.cos(a) * 0.28, 0.24 - Math.sin(a) * 0.24] as const;
    });
    const N = 28;
    const pts = Array.from({ length: N + 1 }, (_, i) => curve.getPoint(i / N));
    for (let i = 0; i < N; i++)
      for (let k = 0; k < 8; k++) {
        const [p, q] = [pts[i], pts[i + 1]];
        const [a, b] = [across[k], across[k + 1]];
        m.quad(
          [a[0], p.y + a[1], p.z],
          [a[0], q.y + a[1], q.z],
          [b[0], q.y + b[1], q.z],
          [b[0], p.y + b[1], p.z],
          [
            [0, 0],
            [1, 0],
            [1, 1],
            [0, 1],
          ]
        );
      }
    const geo = m.done();
    geo.deleteAttribute('color');
    put(g, geo, shell);
    for (const s of [-0.28, 0.28]) {
      pipe(
        g,
        pts.filter((_, i) => i % 4 === 0).map((p) => [s, p.y + 0.245, p.z] as [number, number, number]),
        0.024,
        shell
      );
      pipe(
        g,
        [
          [s, 0.02, -0.96],
          [s, 1.35, -0.74],
          [s, 1.85, -0.68],
          [s, 1.82, -0.5],
          [s, 1.55, -0.45],
        ],
        0.02,
        steel
      );
      put(g, new THREE.CylinderGeometry(0.02, 0.02, 1.2, 10), steel, s, 0.62, -0.36);
      put(g, new THREE.CylinderGeometry(0.02, 0.02, 0.62, 10), steel, s, 0.3, 0.45);
    }
    for (let i = 0; i < 5; i++)
      put(g, new THREE.BoxGeometry(0.54, 0.03, 0.1), plain('#eef2f4'), 0, 0.22 + i * 0.25, -0.93 + i * 0.045);
    return [0.9, 1.9, 1.95];
  }
  if (id === 'pool_ring') {
    const white = vinyl('#fffdf8');
    const own = vinyl(color);
    for (let i = 0; i < 8; i++) {
      const part = put(g, new THREE.TorusGeometry(0.33, 0.105, 14, 10, Math.PI / 4), i % 2 ? white : own, 0, 0.04);
      part.rotation.set(Math.PI / 2, 0, (i * Math.PI) / 4);
    }
    g.userData.floats = 0.9;
    return [0.9, 0.25, 0.9];
  }
  if (id === 'pool_mattress') {
    const bed = buildMattress(color);
    bed.position.y = 0.04;
    g.add(bed);
    g.userData.floats = 0.6;
    return [0.8, 0.25, 1.8];
  }
  if (id === 'pool_ball') {
    const colours = [color, '#fffdf8', '#fbbf24', '#fffdf8', '#38bdf8', '#fffdf8'];
    colours.forEach(
      (c, i) => (put(g, new THREE.SphereGeometry(0.2, 8, 18, (i * Math.PI) / 3, Math.PI / 3), vinyl(c), 0, 0.14).rotation.x = 0)
    );
    g.userData.floats = 1.6;
    return [0.6, 0.45, 0.6];
  }
  return undefined;
}

// ---- Drops and rings on the water ----------------------------------------------------------------

/** One small stock of drops and rings for every splash in view */
export class Splashes {
  readonly group = new THREE.Group();
  private drops = Array.from({ length: 180 }, () => ({ x: 0, y: -9, z: 0, vx: 0, vy: 0, vz: 0 }));
  private next = 0;
  private points: THREE.Points;
  private rings: Array<{ mesh: THREE.Mesh; age: number; size: number }> = [];

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(this.drops.length * 3).fill(-9), 3));
    const dot = canvas(32, (c) => {
      const r = c.createRadialGradient(16, 16, 2, 16, 16, 15);
      r.addColorStop(0, 'rgba(255,255,255,1)');
      r.addColorStop(0.6, 'rgba(236,250,255,0.85)');
      r.addColorStop(1, 'rgba(220,245,255,0)');
      c.fillStyle = r;
      c.fillRect(0, 0, 32, 32);
    });
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ map: dot, size: 0.075, transparent: true, depthWrite: false, opacity: 0.95 })
    );
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.group.add(this.points);
    const ring = new THREE.RingGeometry(0.93, 1, 48);
    ring.rotateX(-Math.PI / 2);
    for (let i = 0; i < 24; i++) {
      const mesh = new THREE.Mesh(ring, new THREE.MeshBasicMaterial({ color: '#f2fdff', transparent: true, depthWrite: false }));
      mesh.visible = false;
      mesh.renderOrder = 2;
      this.group.add(mesh);
      this.rings.push({ mesh, age: 9, size: 1 });
    }
    this.group.traverse((o) => (o.raycast = () => {}));
  }
  ripple(x: number, z: number, size: number) {
    const r = this.rings.reduce((a, b) => (b.age > a.age ? b : a));
    r.age = 0;
    r.size = size;
    r.mesh.position.set(x, WATER_Y + 0.008, z);
  }
  /** `power` 1: a bomb, 0.2: a hand that slaps the water; `dir` throws the drops one way */
  splash(x: number, z: number, power: number, dir?: number) {
    this.ripple(x, z, 0.5 + 0.9 * power);
    if (power > 0.6) this.ripple(x, z, 0.8);
    for (let i = 0; i < 12 + power * 58; i++) {
      const d = this.drops[this.next];
      this.next = (this.next + 1) % this.drops.length;
      const a = dir === undefined ? Math.random() * Math.PI * 2 : dir + (Math.random() - 0.5) * 1.1;
      const out = (0.35 + Math.random() * 0.9) * (0.5 + power);
      const r = 0.16 * power * (0.5 + Math.random());
      Object.assign(d, {
        x: x + Math.sin(a) * r,
        y: WATER_Y,
        z: z + Math.cos(a) * r,
        vx: Math.sin(a) * out,
        vz: Math.cos(a) * out,
        vy: (1.1 + Math.random() * 1.9) * (0.45 + 0.75 * power),
      });
    }
  }
  update(dt: number) {
    const pos = this.points.geometry.attributes.position as THREE.BufferAttribute;
    let live = false;
    this.drops.forEach((d, i) => {
      if (d.y < WATER_Y - 0.01) return pos.setY(i, -9);
      live = true;
      d.vy -= 9 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.z += d.vz * dt;
      pos.setXYZ(i, d.x, d.y, d.z);
    });
    this.points.visible = live;
    pos.needsUpdate = true;
    for (const r of this.rings) {
      r.age += dt;
      const u = r.age / 1.7;
      r.mesh.visible = u < 1;
      if (u >= 1) continue;
      r.mesh.scale.setScalar(0.12 + r.size * Math.sqrt(u));
      (r.mesh.material as THREE.MeshBasicMaterial).opacity = 0.19 * (1 - u);
    }
  }
}
