import * as THREE from 'three';
import { followSeason } from './season';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { riverX, TOWN_ROAD_WIDTH, TOWN_STREETS, TownHouseLook, TownLotDef } from '../data/town';
import type { TownDecor } from '../types/game';

/** A small repeatable random generator: the town looks the same every time it is built */
const rnd = (s: number) => {
  let v = (((s * 9301 + 49297) % 233280) + 233280) % 233280;
  return () => (v = (v * 9301 + 49297) % 233280) / 233280;
};

/**
 * Collects the parts of the town. `finish` melts all still parts of one colour into a single mesh and
 * draws plants as instances, so thousands of pieces cost the tablet only some dozens of draw calls.
 */
function createKit() {
  const root = new THREE.Group();
  const cache = new Map<string, THREE.MeshStandardMaterial>();
  const mat = (c: string, r = 0.88) => {
    const k = `${c}|${r}`;
    let m = cache.get(k);
    if (!m) cache.set(k, (m = followSeason(new THREE.MeshStandardMaterial({ color: c, roughness: r }), 'mixed')));
    return m;
  };
  const add = (p: THREE.Object3D, g: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0, cast = true) => {
    const o = new THREE.Mesh(g, m);
    o.position.set(x, y, z);
    o.castShadow = cast;
    p.add(o);
    return o;
  };
  const box = (p: THREE.Object3D, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cast = true) =>
    add(p, new THREE.BoxGeometry(w, h, d), mat(c), x, y, z, cast);
  const flat = (w: number, d: number, c: string, x: number, y: number, z: number, p: THREE.Object3D = root) => {
    const o = add(p, new THREE.PlaneGeometry(w, d), mat(c, 0.95), x, y, z, false);
    o.rotation.x = -Math.PI / 2;
    return o;
  };
  const cyl = (p: THREE.Object3D, r1: number, r2: number, h: number, c: string, x: number, y: number, z: number, n = 10) =>
    add(p, new THREE.CylinderGeometry(r1, r2, h, n), mat(c), x, y, z);

  interface Blob {
    x: number;
    y: number;
    z: number;
    s: number;
    c: string;
  }
  const crowns: Blob[] = [],
    bushes: Blob[] = [],
    flowers: Blob[] = [],
    pines: Array<Blob & { h: number }> = [],
    trunks: Array<{ x: number; z: number; s: number }> = [];
  const tree = (x: number, z: number, s = 1, autumn = false) => {
    trunks.push({ x, z, s });
    const q = rnd(Math.floor(x * 91 + z * 37 + 5000)),
      colors = autumn ? ['#d99a2e', '#c9762b', '#e2b23e'] : ['#5a9638', '#4a8231', '#74ab47'];
    for (let i = 0; i < 5; i++) {
      const a = q() * 6.283,
        d = i ? 0.8 : 0;
      crowns.push({
        x: x + Math.cos(a) * d * s,
        y: (2.2 + (i ? q() * 0.9 - 0.35 : 0.65)) * s,
        z: z + Math.sin(a) * d * s,
        s: (i ? 0.74 + q() * 0.25 : 1.12) * s,
        c: colors[i % 3],
      });
    }
  };
  const pine = (x: number, y: number, z: number, s = 1) => {
    const q = rnd(Math.floor(x * 53 + z * 71));
    pines.push({ x, y: y - 0.2, z, s, h: s * (1 + q() * 0.4), c: ['#3f7038', '#4a7d3c', '#376535', '#588a42'][Math.floor(q() * 4)] });
  };
  const bush = (x: number, z: number, s: number, c: string) => {
    bushes.push({ x, y: 0.12 + s * 0.6, z, s, c });
  };
  const flower = (x: number, z: number, s: number, c: string) => {
    flowers.push({ x, y: 0.28, z, s, c });
  };
  const dummy = new THREE.Object3D(),
    tint = new THREE.Color();
  const instances = <T>(
    g: THREE.BufferGeometry,
    m: THREE.Material,
    items: T[],
    place: (item: T, o: THREE.Object3D) => string | void,
    cast = true,
  ) => {
    if (items.length === 0) return;
    const o = new THREE.InstancedMesh(g, m, items.length);
    o.castShadow = cast;
    o.receiveShadow = true;
    o.frustumCulled = false;
    items.forEach((item, i) => {
      dummy.rotation.set(0, 0, 0);
      dummy.scale.setScalar(1);
      const c = place(item, dummy);
      dummy.updateMatrix();
      o.setMatrixAt(i, dummy.matrix);
      if (c) o.setColorAt(i, tint.set(c));
    });
    root.add(o);
  };

  const finish = () => {
    root.updateMatrixWorld(true);
    const groups = new Map<string, { m: THREE.Material; cast: boolean; parts: THREE.BufferGeometry[] }>(),
      still: THREE.Mesh[] = [];
    root.traverse((o) => {
      if (o instanceof THREE.Mesh && !(o instanceof THREE.InstancedMesh)) still.push(o);
    });
    for (const o of still) {
      const m = o.material as THREE.MeshStandardMaterial;
      // The same source geometry may be shared by several meshes, so each works on its own copy
      const g = (o.geometry.index ? o.geometry.toNonIndexed() : o.geometry.clone()) as THREE.BufferGeometry;
      for (const name of Object.keys(g.attributes))
        if (name !== 'position' && name !== 'normal' && !(name === 'uv' && m.map)) g.deleteAttribute(name);
      g.applyMatrix4(o.matrixWorld);
      const k = `${m.uuid}|${o.castShadow}`,
        entry = groups.get(k) ?? { m, cast: o.castShadow, parts: [] };
      entry.parts.push(g);
      groups.set(k, entry);
      o.geometry.dispose();
    }
    root.clear();
    for (const { m, cast, parts } of groups.values()) {
      const g = mergeGeometries(parts);
      parts.forEach((p) => p.dispose());
      const o = new THREE.Mesh(g, m);
      o.castShadow = cast;
      o.receiveShadow = true;
      root.add(o);
    }
    const soft = followSeason(new THREE.MeshStandardMaterial({ roughness: 0.95 }), 'mixed'),
      blob = (b: Blob, o: THREE.Object3D) => {
        o.position.set(b.x, b.y, b.z);
        o.scale.setScalar(b.s);
        return b.c;
      };
    instances(new THREE.IcosahedronGeometry(1, 2), soft, crowns, blob);
    instances(new THREE.CylinderGeometry(0.14, 0.22, 1.9, 7), mat('#6b4530'), trunks, (t, o) => {
      o.position.set(t.x, 0.9 * t.s, t.z);
      o.scale.setScalar(t.s);
    });
    instances(new THREE.IcosahedronGeometry(1, 1), soft, bushes, blob);
    instances(new THREE.IcosahedronGeometry(1, 0), soft, flowers, blob, false);
    const cone = (r1: number, h: number, y: number) => {
      const g = new THREE.ConeGeometry(r1, h, 7, 1, true);
      g.translate(0, y, 0);
      return g;
    };
    instances(
      mergeGeometries([cone(1.1, 1.8, 1.3), cone(0.88, 1.6, 2.2), cone(0.6, 1.4, 3.05)])!,
      followSeason(new THREE.MeshStandardMaterial({ roughness: 0.95 }), 'pine'),
      pines,
      (t, o) => {
        o.position.set(t.x, t.y, t.z);
        o.scale.set(t.s, t.h, t.s);
        return t.c;
      },
      false,
    );
    return root;
  };
  return { root, mat, add, box, flat, cyl, tree, pine, bush, flower, instances, finish };
}

export interface TownLotView {
  lot: TownLotDef;
  /** null = nothing is built here */
  look: TownHouseLook | null;
}

/** Ground, water, streets, the park, shops, fields and hills: everything the player can't change */
export function buildTownBase(): THREE.Group {
  const { root, mat, add, box, flat, cyl, tree, pine, flower, instances, finish } = createKit();
  flat(520, 520, '#8fb551', 0, 0, 0);
  const water = mat('#3f8fb0', 0.22);

  // --- Lake with a quay, and the river that feeds it
  const lake = new THREE.Shape();
  lake.moveTo(-200, 34);
  lake.lineTo(48, 34);
  lake.bezierCurveTo(60, 40, 58, 62, 74, 78);
  lake.lineTo(90, 220);
  lake.lineTo(-200, 220);
  lake.closePath();
  const lg = new THREE.ShapeGeometry(lake, 30);
  lg.rotateX(Math.PI / 2);
  lg.scale(1, 1, 1);
  const idx = lg.index!.array as Uint16Array;
  for (let i = 0; i < idx.length; i += 3) {
    const t = idx[i];
    idx[i] = idx[i + 2];
    idx[i + 2] = t;
  }
  lg.computeVertexNormals();
  add(root, lg, water, 0, 0.05, 0, false);
  const RX = riverX;
  const ribbon = (w: number, m: THREE.Material, y: number) => {
    const pos: number[] = [],
      id: number[] = [];
    for (let i = 0; i <= 90; i++) {
      const z = 40 - i * 2.6,
        x = RX(z),
        ww = w * (1 - i * 0.004);
      pos.push(x - ww / 2, y, z, x + ww / 2, y, z);
      if (i) {
        const k = i * 2;
        id.push(k - 2, k - 1, k, k - 1, k + 1, k);
      }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(id);
    g.computeVertexNormals();
    const mm = (m as THREE.MeshStandardMaterial).clone();
    mm.side = THREE.DoubleSide;
    add(root, g, mm, 0, 0, 0, false);
  };
  ribbon(13.5, mat('#c9bd97'), 0.03);
  ribbon(11, water, 0.06);

  // --- Streets
  const W = TOWN_ROAD_WIDTH,
    walk = '#d9d5cc',
    road = '#7d828b';
  const streets = TOWN_STREETS;
  for (const [x, z, l, a] of streets) flat(a === 'x' ? l : W + 2.6, a === 'x' ? W + 2.6 : l, walk, x, 0.09, z);
  for (const [x, z, l, a] of streets) flat(a === 'x' ? l : W, a === 'x' ? W : l, road, x, a === 'x' ? 0.11 : 0.112, z);
  const dashes: THREE.BufferGeometry[] = [];
  const dash = (w: number, d: number, x: number, z: number) => {
    const g = new THREE.PlaneGeometry(w, d);
    g.rotateX(-Math.PI / 2);
    g.translate(x, 0.125, z);
    dashes.push(g);
  };
  const cross = (v: number, list: number[]) => list.some((c) => Math.abs(v - c) < 4.6);
  for (const [x, z, l, a] of streets)
    for (let t = -l / 2 + 1; t < l / 2; t += 2.6) {
      const c = (a === 'x' ? x : z) + t;
      if (cross(c, a === 'x' ? [-15.5, 15.5, 33, -51.5] : [15.5, -15.5])) continue;
      a === 'x' ? dash(1.2, 0.15, c, z) : dash(0.15, 1.2, x, c);
    }
  for (const cx of [-15.5, 15.5, 33])
    for (const cz of [-15.5, 15.5])
      for (let i = -3; i <= 3; i++) {
        dash(0.34, 1.5, cx + i * 0.62, cz - 3.4);
        dash(0.34, 1.5, cx + i * 0.62, cz + 3.4);
        dash(1.5, 0.34, cx - 3.4, cz + i * 0.62);
        dash(1.5, 0.34, cx + 3.4, cz + i * 0.62);
      }
  add(root, mergeGeometries(dashes)!, mat('#eef0f2'), 0, 0, 0, false);
  for (const z of [15.5, -15.5]) {
    const x = RX(z);
    box(root, 14.5, 0.5, W + 2.8, '#a9a59c', x, 0.16, z);
    flat(14.6, W, road, x, 0.43, z);
    for (const s of [-1, 1]) {
      box(root, 14.5, 0.12, 0.14, '#4b5563', x, 1.25, z + s * 3.5);
      for (let i = -4; i <= 4; i++) box(root, 0.12, 0.85, 0.12, '#4b5563', x + i * 1.75, 0.82, z + s * 3.5);
    }
  }

  // Quay: promenade, railing, piers, lamps
  flat(76, 3.6, '#cfc8ba', 10, 0.12, 31.9);
  box(root, 76, 0.7, 0.6, '#a8a296', 10, 0.1, 33.9);
  for (let x = -27; x <= 47; x += 2) box(root, 0.1, 0.8, 0.1, '#39424e', x, 0.75, 33.7);
  box(root, 75, 0.09, 0.12, '#39424e', 10, 1.15, 33.7);
  for (const x of [-12, 1.5, 14, 31]) {
    box(root, 2.2, 0.22, 7, '#a5764a', x, 0.42, 37.6);
    box(root, 5, 0.24, 3.2, '#b0804f', x, 0.42, 42);
    for (const [px, pz] of [
      [-2.3, 40.6],
      [2.3, 40.6],
      [-2.3, 43.4],
      [2.3, 43.4],
    ])
      cyl(root, 0.14, 0.14, 1.6, '#6b4a30', x + px, 0.3, pz);
  }
  const boat = (x: number, z: number, c: string, a: number) => {
    const g = new THREE.Group();
    g.position.set(x, 0.3, z);
    g.rotation.y = a;
    root.add(g);
    const hull = add(g, new THREE.SphereGeometry(1, 20, 10, 0, 6.3, 1.57, 1.57), mat('#f5f2ea'));
    hull.scale.set(2, 0.65, 0.85);
    box(g, 2.2, 0.1, 1, c, 0, 0.02, 0);
    cyl(g, 0.05, 0.05, 3.4, '#8a6a48', 0.2, 1.7, 0);
    const sail = new THREE.Shape([new THREE.Vector2(0, 0), new THREE.Vector2(-1.7, 0), new THREE.Vector2(0, 2.8)]);
    const sm = mat('#fbf8f1').clone();
    sm.side = THREE.DoubleSide;
    add(g, new THREE.ShapeGeometry(sail), sm, 0.12, 0.6, 0);
  };
  boat(20, 50, '#c2553f', 0.5);
  boat(-6, 58, '#3a6ea5', -0.4);
  boat(38, 46, '#e0a93a', 1.2);

  // --- The park
  flat(24.4, 24.4, '#8dbb4f', 0, 0.1, 0);
  for (const s of [-1, 1]) {
    box(root, 24.4, 0.75, 0.6, '#4f8a35', 0, 0.45, s * 12.1);
    box(root, 0.6, 0.75, 24.4, '#4f8a35', s * 12.1, 0.45, 0);
  }
  const path = '#ddd0b4';
  flat(2, 25.4, path, 0, 0.125, 0);
  flat(25.4, 2, path, 0, 0.127, 0);
  for (const s of [-1, 1]) {
    for (const o of [
      [0, 12.1, 2, 0.9],
      [12.1, 0, 0.9, 2],
    ])
      box(root, o[2] + 0.4, 0.8, o[3] + 0.4, path, s * o[0], 0.05, s * o[1], false);
  }
  cyl(root, 5, 5, 0.06, '#d8d2c6', 0, 0.13, 0, 48);
  const star = add(root, new THREE.CylinderGeometry(2.7, 2.8, 0.5, 8), mat('#e9e5db'), 0, 0.35, 0);
  const st2 = star.clone();
  st2.rotation.y = Math.PI / 8;
  root.add(st2);
  add(root, new THREE.CylinderGeometry(2.35, 2.35, 0.52, 16), mat('#58c0dd', 0.15), 0, 0.38, 0, false);
  cyl(root, 1.1, 1.3, 0.6, '#e9e5db', 0, 0.8, 0, 16);
  cyl(root, 0.25, 0.35, 1.3, '#e9e5db', 0, 1.5, 0, 12);
  cyl(root, 0.8, 0.35, 0.3, '#e9e5db', 0, 2.1, 0, 16);
  const spray = new THREE.MeshStandardMaterial({ color: '#d8f1f8', transparent: true, opacity: 0.55, roughness: 0.2 });
  add(root, new THREE.ConeGeometry(1.5, 2.2, 20, 1, true), spray, 0, 2.0, 0, false);
  add(root, new THREE.ConeGeometry(0.4, 1.4, 14, 1, true), spray, 0, 3, 0, false);
  const pondS = new THREE.CylinderGeometry(3.1, 3.1, 0.1, 40);
  const pb = add(root, pondS, mat('#cdbf95'), 7.2, 0.12, -6.8, false);
  pb.scale.set(1.18, 1, 0.88);
  const pw = add(root, new THREE.CylinderGeometry(2.75, 2.75, 0.12, 40), water, 7.2, 0.14, -6.8, false);
  pw.scale.set(1.18, 1, 0.88);
  {
    const gz = new THREE.Group();
    gz.position.set(-6.8, 0, -7);
    root.add(gz);
    cyl(gz, 2.6, 2.7, 0.4, '#b0804f', 0, 0.3, 0, 8);
    for (let i = 0; i < 8; i++) {
      const a = (i / 8) * 6.283 + 0.39;
      box(gz, 0.16, 2.3, 0.16, '#7c5434', Math.cos(a) * 2.2, 1.6, Math.sin(a) * 2.2);
    }
    const rf = cyl(gz, 0.5, 3, 1.3, '#8f6339', 0, 3.3, 0, 8);
    rf.rotation.y = 0.39;
    cyl(gz, 0.1, 0.5, 0.6, '#7c5434', 0, 4.2, 0, 8);
  }
  {
    const pg = new THREE.Group();
    pg.position.set(-6.6, 0.1, 6.6);
    root.add(pg);
    add(pg, new THREE.CylinderGeometry(3.2, 3.2, 0.05, 36), mat('#e8d6a6'), 0, 0.04, 0, false);
    box(pg, 1.2, 1.9, 1.2, '#d9632f', -1.2, 1, -0.8);
    add(pg, new THREE.ConeGeometry(1.1, 0.9, 4), mat('#3f8f84'), -1.2, 2.4, -0.8).rotation.y = 0.78;
    const sl = box(pg, 0.7, 0.12, 2.6, '#f2b84b', -1.2, 0.95, 0.9);
    sl.rotation.x = 0.72;
    for (const x of [0.6, 2.6])
      for (const s of [-1, 1]) {
        const p = box(pg, 0.1, 2.1, 0.1, '#3a6ea5', x, 1, s * 0.5 + 0.6);
        p.rotation.x = s * -0.35;
      }
    box(pg, 2.2, 0.1, 0.1, '#3a6ea5', 1.6, 2, 0.6);
    for (const x of [1.2, 2]) {
      box(pg, 0.04, 1.3, 0.04, '#666666', x, 1.3, 0.6);
      box(pg, 0.5, 0.07, 0.3, '#c2553f', x, 0.65, 0.6);
    }
  }
  const kiosk = (x: number, z: number, c: string) => {
    box(root, 1.7, 1.6, 1.4, '#c99a5f', x, 0.95, z);
    for (let i = 0; i < 5; i++) {
      const a = box(root, 0.42, 0.07, 1, i % 2 ? '#fbf8f1' : c, x - 0.84 + i * 0.42, 1.95, z + 0.95);
      a.rotation.x = 0.3;
    }
    box(root, 2, 0.14, 1.7, '#5b3b26', x, 1.82, z);
  };
  kiosk(4.4, 10, '#c2553f');
  kiosk(10, 5.6, '#2f9e8e');
  const person = (x: number, z: number, c: string, b = '#334155') => {
    cyl(root, 0.13, 0.15, 0.55, b, x, 0.42, z, 8);
    add(root, new THREE.CapsuleGeometry(0.17, 0.35, 4, 8), mat(c), x, 0.95, z);
    add(root, new THREE.SphereGeometry(0.17, 12, 10), mat('#e9b995'), x, 1.42, z);
    add(
      root,
      new THREE.SphereGeometry(0.18, 12, 10),
      mat(['#3a2a20', '#7c4d2b', '#c9a15a'][Math.floor(Math.abs(x * 7)) % 3]),
      x,
      1.48,
      z - 0.03,
    );
  };
  for (const [x, z, c] of [
    [2.6, 4.6, '#c2553f'],
    [3.3, 4.9, '#3a6ea5'],
    [-4.6, 7.4, '#e0a93a'],
    [-3, -5.4, '#7c65a8'],
    [6, 9.9, '#2f9e8e'],
    [10, 7.6, '#d9657f'],
    [-9, -17.9 + 5.2, '#e0a93a'],
    [9, -18.6 + 6, '#3a6ea5'],
    [18.6, 11, '#c2553f'],
    [-18.6, 4, '#2f9e8e'],
    [2, 32, '#7c65a8'],
    [2.9, 32.2, '#d9657f'],
    [22, 31.6, '#3a6ea5'],
  ] as Array<[number, number, string]>)
    person(x, z, c);
  for (let i = 0; i < 46; i++) {
    const r = rnd(i + 200),
      a = r() * 6.28,
      d = 5.6 + r() * 5.4;
    flower(Math.cos(a) * d, Math.sin(a) * d, 0.16, ['#f472b6', '#fbbf24', '#f87171', '#ffffff', '#c4b5fd'][i % 5]);
  }

  // --- Downtown: rows of shopfronts, a café, the culture house with an embroidered facade
  const facade = (
    x: number,
    z: number,
    w: number,
    d: number,
    floors: number,
    c: string,
    face: 0 | 1,
    awn?: string,
    top = '#4b4f57',
    shopC = '#2f3640',
  ) => {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = (face * Math.PI) / 2;
    root.add(g);
    const h = floors * 2.15 + 0.5;
    box(g, w, h, d, c, 0, h / 2, 0);
    box(g, w + 0.35, 0.32, d + 0.35, '#e6e0d4', 0, h - 0.25, 0);
    box(g, w - 0.5, 0.2, d - 0.5, top, 0, h + 0.02, 0);
    box(g, w * 0.22, 0.6, d * 0.22, '#9aa0a8', w * 0.2, h + 0.35, -d * 0.1);
    const gl = mat('#7fa9bf', 0.25),
      n = Math.max(2, Math.round(w / 1.7));
    box(g, w - 0.5, 1.7, 0.12, shopC, 0, 1.05, d / 2);
    add(g, new THREE.BoxGeometry(w - 0.8, 1.35, 0.17), gl, 0, 1.05, d / 2);
    box(g, 0.8, 1.6, 0.22, '#5b3b26', w * 0.22, 0.95, d / 2);
    for (let f = 1; f < floors; f++) {
      for (let i = 0; i < n; i++) {
        const wx = -w / 2 + (w / n) * (i + 0.5);
        box(g, 0.98, 1.38, 0.1, '#f2ede2', wx, 1.35 + f * 2.15, d / 2 + 0.02);
        add(g, new THREE.BoxGeometry(0.78, 1.18, 0.16), gl, wx, 1.35 + f * 2.15, d / 2 + 0.02);
      }
      for (let i = 0; i < Math.max(1, Math.round(d / 2)); i++) {
        const wz = -d / 2 + (d / Math.max(1, Math.round(d / 2))) * (i + 0.5);
        box(g, 0.1, 1.38, 0.98, '#f2ede2', w / 2 + 0.02, 1.35 + f * 2.15, wz);
        add(g, new THREE.BoxGeometry(0.16, 1.18, 0.78), gl, w / 2 + 0.02, 1.35 + f * 2.15, wz);
      }
    }
    if (awn) {
      const m = Math.round(w / 0.5);
      for (let i = 0; i < m; i++) {
        const a = box(g, w / m, 0.07, 1.15, i % 2 ? '#fbf8f1' : awn, -w / 2 + (w / m) * (i + 0.5), 2.15, d / 2 + 0.5);
        a.rotation.x = 0.34;
      }
    }
  };
  flat(26, 9, '#cdc8bd', 0, 0.115, -22.6);
  flat(9, 26, '#cdc8bd', -22.6, 0.115, 0);
  facade(-10.6, -23, 5, 5.4, 3, '#efe8da', 0, '#3f7f76');
  facade(-5.3, -23, 5.2, 5.4, 3, '#a9573d', 0, '#c2553f');
  facade(0.2, -23, 5.4, 5.4, 2, '#d8b98a', 0, '#2f5f8a');
  facade(5.8, -23, 5.4, 5.4, 3, '#e9e3d8', 0, '#7c4a63');
  facade(11, -23, 4.6, 5.4, 2, '#b06a48', 0, '#d9a441');
  facade(-23, 9.8, 6, 5.6, 2, '#eee7d9', 1, '#d9a441');
  facade(-23, 3.4, 6, 5.6, 2, '#a34a38', 1, '#b53a3a', '#4b4f57', '#7c2f2a');
  facade(-23, -3, 6, 5.6, 2, '#8a6a4a', 1, '#4f8a35');
  facade(-23, -9.4, 6, 5.6, 3, '#e4ddcf', 1, '#3a6ea5');
  {
    const c = document.createElement('canvas');
    c.width = 512;
    c.height = 128;
    const q = c.getContext('2d')!;
    q.fillStyle = '#fbf8f1';
    q.fillRect(0, 0, 512, 128);
    const px = 8;
    const dot = (x: number, y: number, col: string) => {
      q.fillStyle = col;
      q.fillRect(x * px, y * px, px, px);
    };
    for (let t = 0; t < 4; t++)
      for (let i = -7; i <= 7; i++)
        for (let j = -7; j <= 7; j++) {
          const k = Math.abs(i) + Math.abs(j);
          if (k === 7 || k === 5 || (k === 3 && (i + j) % 2) || k <= 1 || (Math.abs(i) === Math.abs(j) && k === 6))
            dot(t * 16 + 8 + i, 8 + j, k === 5 ? '#22262d' : '#c1272d');
        }
    const tx = new THREE.CanvasTexture(c);
    tx.colorSpace = THREE.SRGBColorSpace;
    tx.wrapS = THREE.RepeatWrapping;
    tx.repeat.set(0.75, 1);
    const em = new THREE.MeshStandardMaterial({ map: tx, roughness: 0.9 });
    const g = new THREE.Group();
    g.position.set(24, 0, -23.6);
    root.add(g);
    box(g, 11.5, 5, 7, '#f4f0e7', 0, 2.5, 0);
    box(g, 11.9, 0.35, 7.4, '#4b4f57', 0, 5.1, 0);
    const gl = mat('#6f9fb8', 0.2);
    add(g, new THREE.BoxGeometry(10.8, 2, 0.14), gl, 0, 1.15, 3.5);
    for (const [w, x] of [
      [4.3, -3.5],
      [4.3, 3.5],
    ])
      add(g, new THREE.BoxGeometry(w, 2.4, 0.12), em, x, 3.7, 3.52);
    add(g, new THREE.BoxGeometry(2.3, 4.6, 0.3), gl, 0, 2.4, 3.55);
    add(g, new THREE.BoxGeometry(0.12, 2.4, 6.6), em, 5.78, 3.7, 0);
    add(g, new THREE.BoxGeometry(0.14, 2, 6.4), gl, 5.76, 1.15, 0);
  }
  for (const [x, z] of [
    [-18.4, 1.2],
    [-18.4, 3.4],
    [-18.4, 5.6],
    [3.6, -18.6],
    [6.4, -18.6],
  ]) {
    cyl(root, 0.42, 0.42, 0.07, '#fbf8f1', x, 0.8, z, 16);
    cyl(root, 0.04, 0.04, 2, '#6b4530', x, 1, z, 6);
    add(root, new THREE.ConeGeometry(0.95, 0.45, 8), mat('#d9574a'), x, 2.1, z);
  }

  // --- Farmland: sunflowers, a barn, a greenhouse, a lookout tower
  const fields: Array<[number, number, number, number]> = [
    [47, -29, 20, 14],
    [72, -29, 24, 14],
    [47, -47, 20, 14],
    [72, -48, 24, 15],
  ];
  const suns: Array<[number, number, number]> = [];
  for (const [x, z, w, d] of fields) {
    flat(w, d, '#6f7f2e', x, 0.08, z);
    const r = rnd(x + z * 3);
    for (let i = 0; i < w / 0.85; i++)
      for (let j = 0; j < d / 0.85; j++)
        suns.push([x - w / 2 + 0.5 + i * 0.85 + r() * 0.2, z - d / 2 + 0.5 + j * 0.85 + r() * 0.2, 0.75 + r() * 0.3]);
    for (const s of [-1, 1]) {
      box(root, w + 1, 0.1, 0.1, '#8a6238', x, 0.75, z + s * (d / 2 + 0.5));
      box(root, 0.1, 0.1, d + 1, '#8a6238', x + s * (w / 2 + 0.5), 0.75, z);
      for (let i = -w / 2; i <= w / 2; i += 2) box(root, 0.14, 0.95, 0.14, '#8a6238', x + i, 0.45, z + s * (d / 2 + 0.5));
    }
  }
  flat(18, 12, '#cdb98c', 24, 0.07, -42);
  {
    const g = new THREE.Group();
    g.position.set(22, 0, -43);
    root.add(g);
    box(g, 8, 3.4, 5.4, '#9c5a37', 0, 1.7, 0);
    for (const s of [-1, 1]) {
      const m = box(g, 8.8, 0.2, 3.9, '#3d434c', 0, 4.5, s * 1.55);
      m.rotation.x = s * 0.68;
    }
    const tri = new THREE.Shape([new THREE.Vector2(-2.7, 0), new THREE.Vector2(2.7, 0), new THREE.Vector2(0, 2.2)]);
    const m = add(g, new THREE.ExtrudeGeometry(tri, { depth: 7.9, bevelEnabled: false }), mat('#9c5a37'), -3.95, 3.38, 0);
    m.rotation.y = Math.PI / 2;
    box(g, 2.4, 2.6, 0.15, '#f1ebdd', 0, 1.35, 2.72);
    box(g, 2, 2.3, 0.2, '#7c3f25', 0, 1.2, 2.72);
  }
  {
    const m = new THREE.MeshStandardMaterial({
      color: '#cfe9e6',
      transparent: true,
      opacity: 0.75,
      roughness: 0.2,
      side: THREE.DoubleSide,
    });
    const c = add(root, new THREE.CylinderGeometry(2, 2, 7, 18, 1, false, 0, Math.PI), m, 31.5, 0.1, -42.5);
    c.rotation.set(0, 0, Math.PI / 2);
    c.rotation.order = 'YXZ';
    c.rotation.set(Math.PI / 2, Math.PI / 2, 0);
    for (let i = 0; i < 5; i++) {
      const t = add(root, new THREE.TorusGeometry(2.02, 0.05, 6, 20, Math.PI), mat('#f3f5f4'), 31.5, 0.1, -46 + i * 1.75);
      t.rotation.y = 0;
    }
  }
  {
    const g = new THREE.Group();
    g.position.set(12, 0, -50);
    root.add(g);
    for (const [a, b] of [
      [-1, -1],
      [1, -1],
      [-1, 1],
      [1, 1],
    ]) {
      const p = box(g, 0.25, 7.4, 0.25, '#7c5434', a * 1.3, 3.7, b * 1.3);
      p.rotation.set(b * -0.04, 0, a * 0.04);
    }
    for (const y of [2, 4.2, 6])
      for (const s of [-1, 1]) {
        box(g, 2.9, 0.14, 0.14, '#7c5434', 0, y, s * 1.3);
        box(g, 0.14, 0.14, 2.9, '#7c5434', s * 1.3, y, 0);
      }
    box(g, 3.6, 0.2, 3.6, '#9a6a3e', 0, 7, 0);
    box(g, 2.6, 1.5, 2.6, '#a5713f', 0, 7.9, 0);
    add(g, new THREE.ConeGeometry(2.7, 1.3, 4), mat('#8a4f3a'), 0, 9.3, 0).rotation.y = 0.785;
  }

  // --- Far houses, hills and woods
  for (const [x, z, c, r] of [
    [-62, -12, '#eee7d9', '#a9553d'],
    [-61, 3, '#d9cdb4', '#8a4a38'],
    [-64, 24, '#e6dcc8', '#a9553d'],
    [-60, -34, '#eee7d9', '#5b6675'],
    [-46, -34, '#e2d6bf', '#8a4a38'],
    [-44, -52, '#eee7d9', '#a9553d'],
    [-20, -44, '#e6dcc8', '#8a4a38'],
    [-6, -40, '#d9cdb4', '#5b6675'],
    [-24, -62, '#eee7d9', '#a9553d'],
  ] as Array<[number, number, string, string]>) {
    const g = new THREE.Group();
    g.position.set(x, 0, z);
    g.rotation.y = 0.6 + (x % 3) * 0.3;
    root.add(g);
    box(g, 4.4, 2.6, 3.6, c, 0, 1.3, 0);
    for (const s of [-1, 1]) {
      const m = box(g, 5, 0.18, 2.6, r, 0, 3.35, s * 1);
      m.rotation.x = s * 0.7;
    }
    const tri = new THREE.Shape([new THREE.Vector2(-1.8, 0), new THREE.Vector2(1.8, 0), new THREE.Vector2(0, 1.5)]);
    const m = add(g, new THREE.ExtrudeGeometry(tri, { depth: 4.3, bevelEnabled: false }), mat(c), -2.15, 2.58, 0);
    m.rotation.y = Math.PI / 2;
    for (const wx of [-1.2, 1.2]) box(g, 0.8, 0.9, 0.1, '#7fa9bf', wx, 1.5, 1.8);
  }
  const hills: Array<[number, number, number, number, number, string]> = [
    [-138, -20, 58, 30, 74, '#5f8f3d'],
    [-112, -92, 60, 26, 50, '#679742'],
    [-150, 60, 60, 38, 80, '#6d9a43'],
    [-40, -128, 70, 30, 46, '#7ba84d'],
    [34, -122, 74, 36, 50, '#719d45'],
    [100, -110, 78, 44, 60, '#6b9740'],
    [150, -70, 60, 32, 64, '#74a048'],
    [-190, -110, 110, 62, 110, '#7fa58a'],
    [-60, -215, 130, 66, 80, '#86aa95'],
    [90, -215, 140, 74, 80, '#7fa58a'],
    [230, -130, 110, 64, 110, '#86aa95'],
  ];
  const hillAt = (x: number, z: number) => {
    let y = 0;
    for (const [hx, hz, a, h, b] of hills) {
      const q = 1 - ((x - hx) / a) ** 2 - ((z - hz) / b) ** 2;
      if (q > 0) y = Math.max(y, h * 0.36 * Math.sqrt(q) - h * 0.12);
    }
    return y;
  };
  for (const [x, z, a, h, b, c] of hills) {
    const m = add(root, new THREE.SphereGeometry(1, 48, 24), mat(c, 1), x, -h * 0.12, z, false);
    m.scale.set(a, h * 0.36, b);
  }
  const r = rnd(41);
  const clear = (x: number, z: number) => {
    if (z > 32 && x < 78) return false;
    if (x > -58 && x < 55 && z > -31 && z < 34) {
      return Math.abs(x) > 1000;
    }
    if (Math.abs(x - RX(z)) < 9) return false;
    if (x > 12 && x < 88 && z < -18 && z > -60) return false;
    for (const [sx, sz, l, a] of streets)
      if (a === 'x' ? Math.abs(z - sz) < 5 && Math.abs(x - sx) < l / 2 + 2 : Math.abs(x - sx) < 5 && Math.abs(z - sz) < l / 2 + 2)
        return false;
    return true;
  };
  for (let i = 0; i < 11000; i++) {
    const x = -190 + r() * 390,
      z = -190 + r() * 290;
    if (!clear(x, z)) continue;
    const far = hillAt(x, z) > 1.5 || x < -78 || z < -72 || x > 92;
    if (far) pine(x, hillAt(x, z), z, 0.95 + r() * 1.05);
    else if (r() < 0.27) {
      if (r() < 0.25) pine(x, 0, z, 0.85 + r() * 0.6);
      else tree(x, z, 0.85 + r() * 0.6, r() < 0.09);
    }
  }

  const car = (x: number, z: number, c: string, a = 0) => {
    const g = new THREE.Group();
    g.position.set(x, 0.1, z);
    g.rotation.y = a;
    root.add(g);
    add(g, new RoundedBoxGeometry(2.6, 0.6, 1.2, 3, 0.16), mat(c, 0.45), 0, 0.5, 0);
    add(g, new RoundedBoxGeometry(1.5, 0.5, 1.05, 3, 0.16), mat('#22303c', 0.35), 0.1, 0.95, 0);
    for (const wx of [-0.8, 0.8])
      for (const s of [-1, 1]) {
        const w = cyl(g, 0.24, 0.24, 0.14, '#16181c', wx, 0.26, s * 0.6, 12);
        w.rotation.x = Math.PI / 2;
      }
  };
  car(-6, 14.4, '#c2553f');
  car(8, 16.6, '#3a6ea5');
  car(16.6, -4, '#e0a93a', 1.57);
  car(22, -14.4, '#e8e5dd');
  car(32, 9, '#3f8f84', 1.57);
  car(-46, 16.6, '#7c65a8');

  const petal = new THREE.CylinderGeometry(0.36, 0.3, 0.09, 8);
  petal.rotateX(0.9);
  petal.rotateY(0.785);
  petal.translate(0, 1.25, 0);
  const heart = new THREE.SphereGeometry(0.17, 6, 4);
  heart.scale(1, 0.6, 1);
  heart.translate(0.04, 1.31, 0.04);
  const leaf = new THREE.ConeGeometry(0.3, 1.1, 5, 1, true);
  leaf.translate(0, 0.55, 0);
  for (const [g, c] of [
    [petal, '#f5b81f'],
    [heart, '#5b3a1c'],
    [leaf, '#5f8f35'],
  ] as Array<[THREE.BufferGeometry, string]>)
    instances(
      g,
      mat(c),
      suns,
      ([x, z, s], o) => {
        o.position.set(x, 0, z);
        o.scale.setScalar(s);
      },
      false,
    );
  return finish();
}

/** Every lot with the home that stands on it */
export function buildTownLots(views: TownLotView[]): THREE.Group {
  const { root, mat, add, box, tree, bush, flower, finish } = createKit();
  // --- Houses
  const outlineFree = new THREE.MeshBasicMaterial({ color: '#8ff5ee', transparent: true, opacity: 0.95 }),
    outlineTaken = new THREE.MeshBasicMaterial({ color: '#7fe6e2', transparent: true, opacity: 0.7 });
  const lotOutline = (g: THREE.Object3D, m: THREE.Material) => {
    for (const s of [-1, 1]) {
      add(g, new THREE.BoxGeometry(11.7, 0.12, 0.26), m, 0, 0.2, s * 5.8, false);
      add(g, new THREE.BoxGeometry(0.26, 0.12, 11.7), m, s * 5.8, 0.2, 0, false);
    }
  };
  for (const [index, { lot, look: l }] of views.entries()) {
    const seed = index * 3 + 2;
    const g = new THREE.Group();
    g.position.set(lot.x, 0, lot.z);
    g.rotation.y = (lot.turn * Math.PI) / 2;
    root.add(g);
    const r = rnd(seed);
    const put = (lx: number, lz: number) => {
      const v = new THREE.Vector3(lx, 0, lz).applyAxisAngle(new THREE.Vector3(0, 1, 0), g.rotation.y);
      return [v.x + lot.x, v.z + lot.z] as const;
    };
    add(g, new RoundedBoxGeometry(11.6, 0.16, 11.6, 2, 0.05), mat(!l ? '#a3cc5e' : '#9ac45b', 0.95), 0, 0.08, 0, false);
    lotOutline(g, l ? outlineTaken : outlineFree);
    if (!l) {
      for (let i = 0; i < 6; i++) {
        const [x, z] = put(-4.5 + r() * 9, -4.5 + r() * 9);
        bush(x, z, 0.16 + r() * 0.12, '#7fb244');
      }
      continue;
    }
    const [w, d] = l.size === 'l' ? [7.6, 5.4] : l.size === 's' ? [5, 4.2] : [6.3, 4.8],
      flat = l.shape === 'flat',
      h = l.upper && !flat ? 4.9 : 2.5,
      hz = -1.2,
      wall = l.wall,
      wood = l.accent ?? '#a5713f',
      roof = l.roof,
      trim = '#2f3640';
    box(g, w + 0.25, 0.28, d + 0.25, '#a8a39a', 0, 0.25, hz);
    box(g, w, h, d, wall, 0, h / 2 + 0.3, hz);
    // The second floor in a colour of its own
    if (h > 4 && l.accent) box(g, w + 0.06, h / 2, d + 0.06, l.accent, 0, h * 0.75 + 0.3, hz);
    const y = h + 0.3,
      front = hz + d / 2,
      glass = mat('#7fb0c8', 0.25);
    const gable = (p: THREE.Object3D, gw: number, gd: number, rise: number, x: number, z: number, ang: number) => {
      const q = new THREE.Group();
      q.position.set(x, y, z);
      q.rotation.y = ang;
      p.add(q);
      const half = gd / 2 + 0.5,
        len = Math.hypot(half, rise),
        a = Math.atan2(rise, half);
      for (const s of [-1, 1]) {
        const m = box(q, gw + 0.9, 0.17, len, roof, 0, rise / 2, (s * half) / 2);
        m.rotation.x = s * a;
        for (let i = 0; i < Math.floor(gw / 0.8); i++) {
          const rib = box(q, 0.05, 0.22, len, trim, -gw / 2 + 0.4 + i * 0.8, rise / 2, (s * half) / 2, false);
          rib.rotation.x = s * a;
        }
      }
      const tri = new THREE.Shape([
        new THREE.Vector2(-gd / 2, 0),
        new THREE.Vector2(gd / 2, 0),
        new THREE.Vector2(0, (rise * gd) / 2 / half),
      ]);
      const m = add(q, new THREE.ExtrudeGeometry(tri, { depth: gw - 0.02, bevelEnabled: false }), mat(wood), -gw / 2 + 0.01, -0.02, 0);
      m.rotation.y = Math.PI / 2;
      return q;
    };
    const window_ = (p: THREE.Object3D, x: number, yy: number, z: number, ww: number, hh: number, side = false) => {
      box(p, side ? 0.12 : ww + 0.18, hh + 0.18, side ? ww + 0.18 : 0.12, trim, x, yy, z);
      add(p, new THREE.BoxGeometry(side ? 0.17 : ww, hh, side ? ww : 0.17), glass, x, yy, z);
    };
    if (flat) {
      box(g, w + 0.5, 0.3, d + 0.5, l.upper ? '#e9e5dc' : roof, 0, y + 0.1, hz);
    }
    if (flat && l.upper) {
      const uw = w * 0.58,
        ux = -w * 0.18;
      box(g, uw, 2, d * 0.8, wood, ux, y + 1.2, hz - 0.2);
      box(g, uw + 0.4, 0.24, d * 0.8 + 0.4, trim, ux, y + 2.3, hz - 0.2);
      window_(g, ux, y + 1.25, hz - 0.2 + d * 0.4, uw * 0.62, 1.2);
      window_(g, ux + uw / 2, y + 1.25, hz - 0.2, 1.7, 1.1, true);
      box(g, w * 0.4, 0.06, 0.06, trim, w * 0.29, y + 0.75, front + 0.05);
    } else if (flat) {
      // Only the low roof
    } else if (l.shape === 'hip') {
      const p = new THREE.Group();
      p.position.set(0, y + 0.9, hz);
      p.scale.set((w / 2 + 0.5) * Math.SQRT2, 1, (d / 2 + 0.5) * Math.SQRT2);
      g.add(p);
      add(p, new THREE.CylinderGeometry(0.28, 1, 1.8, 4, 1).rotateY(Math.PI / 4), mat(roof));
      box(g, 0.75, 1.5, 0.75, '#8b5a45', w * 0.28, y + 1.5, hz - 0.7);
    } else {
      gable(g, w, d, 2.3, 0, hz, 0);
      if (l.shape === 'cross') {
        const c = new THREE.Group();
        g.add(c);
        box(c, 2.9, h, 1.7, wood, -w * 0.2, h / 2 + 0.3, front + 0.7);
        const q = gable(c, 3.6, 2.9, 1.9, -w * 0.2, front - 0.2, Math.PI / 2);
        q.position.z = front - 0.25;
      }
      box(g, 0.75, 1.7, 0.75, '#8b5a45', w * 0.28, y + 1.8, hz - 0.9);
    }
    const fx = l.shape === 'cross' ? -w * 0.2 : 0,
      fz = l.shape === 'cross' ? front + 1.55 : front;
    window_(g, w * 0.3, 1.55, front, l.size === 's' ? 1.1 : 1.5, 1.4);
    if (l.shape === 'cross') window_(g, fx, 1.75, fz, 1.5, 1.7);
    else window_(g, -w * 0.31, 1.55, front, 1.3, 1.4);
    for (const s of [-1, 1]) {
      window_(g, (s * w) / 2, 1.6, hz - d * 0.22, 1.2, 1.2, true);
      window_(g, (s * w) / 2, 1.6, hz + d * 0.22, 1.2, 1.2, true);
    }
    if (h > 4)
      for (const s of [-0.3, 0, 0.3]) window_(g, s * w, 4, front, 1.2, 1.2);
    const dx = l.shape === 'cross' ? w * 0.06 : 0.35;
    box(g, 1, 1.85, 0.14, '#6b4327', dx, 1.2, front + 0.05);
    // Terrace, path, garden. The porch keeps clear of the pool
    const px0 = l.pool === 'right' ? -w * 0.12 : w * 0.16;
    box(g, w * 0.62, 0.22, 2.2, '#b58352', px0, 0.26, front + 1.1);
    for (const px of [px0 - w * 0.29, px0 + w * 0.29]) box(g, 0.13, 2.1, 0.13, '#7c5434', px, 1.35, front + 2.05);
    box(g, w * 0.66, 0.13, 2.4, roof, px0, 2.45, front + 1.15);
    box(g, 1.1, 0.05, 5.8 - front - 2.2, '#d9d1c0', 0.35, 0.18, front + 2.2 + (5.8 - front - 2.2) / 2, false);
    if (index % 3 === 0)
      for (let i = 0; i < 3; i++) {
        box(g, 1.1, 0.2, 2.2, '#7a5136', -4.4 + i * 0.02, 0.24, -3.4 + i * 2.6);
        for (let k = 0; k < 5; k++) {
          const [x, z] = put(-4.4 + ((k % 2) - 0.5) * 0.5, -4.2 + i * 2.6 + k * 0.4);
          bush(x, z, 0.17, k % 2 ? '#5c9c3a' : '#d9632f');
        }
      }
    for (const [bx, bz] of [
      [-w / 2 + 0.2, front + 0.5],
      [-w / 2 + 1, front + 0.55],
      [4.7, 4.6],
      [-4.8, 4.7],
      [4.8, -4.7],
      [w / 2 + 0.7, hz],
    ]) {
      const [x, z] = put(bx, bz);
      bush(x, z, 0.36 + r() * 0.16, r() < 0.5 ? '#5c9c3a' : '#6aa843');
    }
    for (let i = 0; i < 16; i++) {
      const [x, z] = put((r() < 0.5 ? -1 : 1) * (1.6 + r() * 3.6), 3.9 + r() * 1.5);
      flower(x, z, 0.11 + r() * 0.05, ['#f472b6', '#fbbf24', '#f87171', '#c4b5fd', '#ffffff'][Math.floor(r() * 5)]);
    }
    {
      const [x, z] = put(-4.3, -4.4);
      tree(x, z, 0.62 + r() * 0.15, r() < 0.2);
    }
    if (l.pool) {
      const sx = l.pool === 'right' ? 3.9 : -3.5;
      box(g, 3, 0.1, 2, '#e9e4da', sx, 0.2, 3, false);
      add(g, new THREE.BoxGeometry(2.6, 0.12, 1.6), mat('#46b3d2', 0.2), sx, 0.22, 3, false);
    }
  }

  return finish();
}

/** Trees, benches and lamps set out by the player (or the ones the town starts with) */
export function buildTownDecor(items: TownDecor[]): THREE.Group {
  const { root, mat, add, box, cyl, tree, pine, bush, flower, finish } = createKit();
  const bulb = new THREE.MeshStandardMaterial({ color: '#fff3cf', emissive: '#ffdf94', emissiveIntensity: 0.4 });
  for (const { kind, x, z, size = 0.8, angle = 0 } of items) {
    if (kind === 'tree' || kind === 'autumn') tree(x, z, size, kind === 'autumn');
    else if (kind === 'pine') pine(x, 0.2, z, size);
    else if (kind === 'bush') bush(x, z, 0.55, '#5c9c3a');
    else if (kind === 'flowers') {
      const r = rnd(Math.floor(x * 31 + z * 17));
      for (let i = 0; i < 9; i++) {
        const a = r() * 6.283,
          d = r() * 0.75;
        flower(x + Math.cos(a) * d, z + Math.sin(a) * d, 0.17, ['#f472b6', '#fbbf24', '#f87171', '#ffffff', '#c4b5fd'][i % 5]);
      }
      bush(x, z, 0.3, '#6aa843');
      bush(x + 0.45, z + 0.2, 0.24, '#5c9c3a');
    } else if (kind === 'bench') {
      const g = new THREE.Group();
      g.position.set(x, 0, z);
      g.rotation.y = angle;
      root.add(g);
      box(g, 1.7, 0.1, 0.5, '#a5713f', 0, 0.55, 0);
      box(g, 1.7, 0.45, 0.09, '#a5713f', 0, 0.85, -0.24);
      for (const s of [-0.7, 0.7]) box(g, 0.09, 0.5, 0.45, '#39424e', s, 0.3, 0);
    } else {
      cyl(root, 0.06, 0.08, 2.9, '#39424e', x, 1.5, z, 8);
      add(root, new THREE.SphereGeometry(0.2, 12, 10), bulb, x, 3, z);
    }
  }
  return finish();
}
