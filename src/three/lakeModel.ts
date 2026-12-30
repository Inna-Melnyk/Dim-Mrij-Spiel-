import * as THREE from 'three';
import type { PoolShape } from '../types/game';
import { addContactShadow, addPart, makeFabricMat, makeMetalMat, makeStandard, makeWoodMat } from './models';
import { along, canvas, flatGeometry, Mesher, noise, outlineOf, outward, POOL_FLOOR_Y, ripples, WATER_Y, type Loop } from './poolModel';
import { ball, board, cyl, duck, rb, signPost, type Hit } from './venueModels';

/** The lake of Mriievo with its beach, and what stands on it (data/venues.ts) */

/** Furniture stands this high above the lawn */
const BASE_Y = 0.032;
const SAND_Y = 0.012;
/** Without shade, so that no edge is seen deep down */
const BED = '#1b4c55';
/** The edge of the sand, counted from the corner of the water */
const BEACH: Array<[number, number]> = [
  [-0.7, -0.6], [4, -0.7], [9, -0.6], [16.6, -0.7], [16.9, 3], [16.8, 7], [16.3, 10.6], [14.2, 12.6], [10.5, 13.6],
  [7, 13.3], [4.2, 12.7], [1.6, 12.4], [-0.5, 11.2], [-1, 7], [-0.8, 3],
];

/** Only to look at: taps go through to the ground below */
const untouchable = <T extends THREE.Object3D>(o: T): T => {
  o.raycast = () => {};
  return o;
};

let sandMap: THREE.CanvasTexture | undefined;
const sandTexture = () =>
  (sandMap ??= canvas(256, (c, s) => {
    c.fillStyle = '#ffffff';
    c.fillRect(0, 0, s, s);
    for (let i = 0; i < 2600; i++) {
      const v = 178 + noise(i) * 77;
      c.fillStyle = `rgba(${v},${v * 0.97},${v * 0.9},0.5)`;
      c.fillRect(noise(i + 5000) * s, noise(i + 9000) * s, 1.6, 1.6);
    }
    // Wind has drawn faint waves into it
    c.strokeStyle = 'rgba(150,125,85,0.14)';
    c.lineWidth = 4;
    for (let y = 0; y < 8; y++) {
      c.beginPath();
      for (let x = 0; x <= s; x += 8) c.lineTo(x, y * 32 + 16 + 5 * Math.sin((x / s) * Math.PI * 4 + y * 1.3));
      c.stroke();
    }
  }));

function smoothLoop(points: Array<[number, number]>, grow: number): Array<{ x: number; z: number }> {
  const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  const n = 90;
  return Array.from({ length: n }, (_, i) => {
    const p = curve.getPoint(i / n);
    const t = curve.getTangent(i / n);
    return { x: p.x + t.z * grow, z: p.z - t.x * grow };
  });
}

/** `frozen`: in winter the lake is covered with ice */
export function buildLake(shape: PoolShape, w: number, d: number, frozen: boolean): THREE.Group {
  const g = new THREE.Group();
  const at = new THREE.Group();
  at.position.set(-w / 2, -BASE_Y, -d / 2);
  g.add(at);
  const sand = new THREE.MeshStandardMaterial({ map: sandTexture(), color: frozen ? '#e9edf0' : '#ecd6a6', roughness: 1 });
  const bank = new THREE.MeshStandardMaterial({ color: frozen ? '#c9d3d8' : '#c9ad78', roughness: 1, vertexColors: true });
  const bed = new THREE.MeshBasicMaterial({ color: BED });
  const water = new THREE.MeshPhysicalMaterial(
    frozen
      ? { color: '#d3e7f1', roughness: 0.2, clearcoat: 0.7, transparent: true, opacity: 0.94, normalMap: ripples(), normalScale: new THREE.Vector2(0.08, 0.08) }
      : {
          color: '#2b8fb0', roughness: 0.08, transparent: true, opacity: 0.8, normalMap: ripples(),
          normalScale: new THREE.Vector2(0.6, 0.6), envMapIntensity: 1.1, emissive: '#12465e', emissiveIntensity: 0,
        }
  );
  const shore = new THREE.MeshBasicMaterial({ color: frozen ? '#ffffff' : '#c8efe2', vertexColors: true, transparent: true, depthWrite: false });

  const slope = new Mesher();
  const wall = new Mesher();
  const foam: number[] = [];
  const foamCol: number[] = [];
  for (const { outer, islands } of outlineOf(shape).basins) {
    for (const loop of [outer, ...islands] as Loop[]) {
      const out = outward(loop).map(([x, z]) => {
        const k = Math.max(1, Math.hypot(x, z) / 1.05);
        return [x / k, z / k];
      });
      const pt = (i: number, by: number, y: number): [number, number, number] => [loop[i].x + out[i][0] * by, y, loop[i].z + out[i][1] * by];
      /** Along the posts there is neither sand nor foam */
      const onJetty = (p: { x: number; z: number }) => p.x > 10.9 && p.x < 13.1 && p.z > 2.9 && p.z < 6.1;
      const toJetty = (p: { x: number; z: number }) => Math.hypot(Math.max(11 - p.x, 0, p.x - 13), Math.max(3 - p.z, 0, p.z - 6));
      // The inner edge of the shallows, evened out so that it does not cross itself in the corners
      let inner = loop.map((p, i) => {
        const wide = (0.85 + 0.25 * Math.sin(p.x * 1.7 + p.z * 2.3)) * Math.min(1, 0.02 + toJetty(p) / 1.3);
        return [p.x - out[i][0] * wide, p.z - out[i][1] * wide];
      });
      for (let n = 0; n < 8; n++)
        inner = inner.map((p, i) => {
          const [a, b] = [inner[(i + inner.length - 1) % inner.length], inner[(i + 1) % inner.length]];
          return onJetty(loop[i]) ? p : [(a[0] + b[0] + p[0] * 2) / 4, (a[1] + b[1] + p[1] * 2) / 4];
        });
      along(loop, (_p, _q, i, j, u0, u1) => {
        const uv = (a: number, b: number): Array<[number, number]> => [[u0, a], [u1, a], [u1, b], [u0, b]];
        wall.quad(pt(i, 0, POOL_FLOOR_Y), pt(j, 0, POOL_FLOOR_Y), pt(j, 0, WATER_Y), pt(i, 0, WATER_Y), uv(0, 1));
        if (onJetty(loop[i]) && onJetty(loop[j])) return;
        // Down from the beach into the water
        slope.quad(pt(i, -0.32, WATER_Y - 0.12), pt(j, -0.32, WATER_Y - 0.12), pt(j, 0.01, SAND_Y), pt(i, 0.01, SAND_Y), uv(0, 1), [0.6, 0.6, 1.08, 1.08]);
        const y = WATER_Y + 0.006;
        const [a, b, c, e] = [pt(i, 0.02, y), pt(j, 0.02, y), [inner[j][0], y, inner[j][1]], [inner[i][0], y, inner[i][1]]];
        foam.push(...a, ...c, ...b, ...a, ...e, ...c);
        const k = frozen ? 0.75 : 0.62;
        for (const v of [k, 0, k, k, 0, 0]) foamCol.push(1, 1, 1, v);
      });
    }
    const flat = (y: number, mat: THREE.Material, scale: number) => {
      const m = new THREE.Mesh(flatGeometry(outer, islands, y, (x, z) => [x * scale, z * scale]), mat);
      m.receiveShadow = true;
      at.add(m);
      return m;
    };
    untouchable(flat(POOL_FLOOR_Y, bed, 1));
    flat(WATER_Y, water, 0.22).renderOrder = 1;
    // Sand all round, wide where people lie in the sun; the blurred edge runs out into the grass
    for (const [grow, y, opacity] of [[0, SAND_Y, 1], [0.22, SAND_Y - 0.004, 0.5], [0.45, SAND_Y - 0.008, 0.25]] as const) {
      const mat = opacity === 1 ? sand : Object.assign(sand.clone(), { transparent: true, opacity, depthWrite: false });
      const m = untouchable(new THREE.Mesh(flatGeometry(smoothLoop(BEACH, grow), [outer], y, (x, z) => [x * 0.5, z * 0.5]), mat));
      m.receiveShadow = true;
      at.add(m);
    }
  }
  for (const [mesh, mat] of [[slope, bank], [wall, bed]] as const) {
    const m = untouchable(new THREE.Mesh(mesh.done(), mat));
    m.receiveShadow = true;
    at.add(m);
  }
  const ring = new THREE.BufferGeometry();
  ring.setAttribute('position', new THREE.Float32BufferAttribute(foam, 3));
  ring.setAttribute('color', new THREE.Float32BufferAttribute(foamCol, 4));
  shore.side = THREE.DoubleSide;
  const shoreLine = untouchable(new THREE.Mesh(ring, shore));
  shoreLine.renderOrder = 2;
  at.add(shoreLine);

  // Reeds along the far bank and in the corners, water lilies in the quiet bay
  const reed = makeStandard(frozen ? '#c2ad6c' : '#7fa14e', 0.9);
  const blade = makeStandard(frozen ? '#b59f60' : '#96b85c', 0.9);
  const cob = makeStandard('#6b4a2f', 0.9);
  const clumps: Array<[number, number]> = [[1.4, 0.7], [2.4, 0.4], [3.6, 0.1], [5.1, 0.05], [6.2, 0.1], [8.9, 0.05], [9.8, 0.1], [11.4, 0.05], [12.6, 0.15], [14, 0.8], [15.6, 2], [15.7, 3.6], [0.3, 2.4], [0.25, 4]];
  clumps.forEach(([cx, cz], c) => {
    for (let i = 0; i < 12; i++) {
      const x = cx + (noise(c * 31 + i) - 0.5) * 0.8;
      const z = cz + (noise(c * 17 + i + 50) - 0.5) * 0.5;
      const h = 0.75 + 0.5 * noise(c + i * 7);
      const s = untouchable(addPart(at, cyl(i % 3 ? 0.002 : 0.008, i % 3 ? 0.022 : 0.012, h, 5), i % 2 ? reed : blade, x, h / 2 - 0.12, z));
      s.rotation.z = (noise(i + c) - 0.5) * 0.4;
      if (i % 3 === 0) untouchable(addPart(at, cyl(0.022, 0.022, 0.13, 7), cob, x - Math.sin(s.rotation.z) * h * 0.45, h - 0.16, z));
    }
  });
  if (frozen) return Object.assign(g, { userData: { lake: { water, bed, shore } } });
  const leaf = makeStandard('#5b9a57', 0.8);
  const bloom = makeStandard('#f6b6cf', 0.7);
  for (const [x, z, r] of [[14.2, 1.5, 0.2], [14.7, 1.8, 0.15], [13.9, 1.9, 0.13], [1.7, 1.6, 0.19], [2.1, 1.95, 0.13], [1.2, 2.1, 0.15]] as const) {
    untouchable(addPart(at, cyl(r, r, 0.012, 16), leaf, x, WATER_Y + 0.015, z, false));
    if (r > 0.16) untouchable(addPart(at, ball(0.055, 8), bloom, x, WATER_Y + 0.05, z, false));
  }
  const ducks = ['#f8fafc', '#8b6b4a', '#a78b6a', '#a78b6a'].map((c, i) => {
    const o = duck(c);
    o.scale.setScalar(i > 1 ? 0.7 : 1);
    o.traverse(untouchable);
    at.add(o);
    return o;
  });
  g.userData.tick = (t: number) =>
    ducks.forEach((o, i) => {
      // Round the bay beside the jetty, the little ones behind
      const s = t * 0.13 - i * 0.34;
      const where = (q: number): [number, number] => [14.3 + Math.cos(q) * 0.7, 3.7 + Math.sin(q) * 1.4 + 0.15 * Math.sin(q * 3)];
      const [x, z] = where(s);
      const [nx, nz] = where(s + 0.05);
      o.position.set(x, WATER_Y + 0.005 + 0.008 * Math.sin(t * 2 + i), z);
      o.rotation.y = Math.atan2(nx - x, nz - z);
    });
  (g.userData.tick as (t: number) => void)(0);
  g.userData.lake = { water, bed, shore };
  return g;
}

/** Moves the water; `day`: 1 at noon, 0 at night */
export interface LakeParts {
  water: THREE.MeshPhysicalMaterial;
  bed: THREE.MeshBasicMaterial;
  shore: THREE.Material & { color: THREE.Color };
}

export function tickLake(parts: LakeParts, t: number, day: number) {
  ripples().offset.set(t * 0.012, 0.03 * Math.sin(t * 0.2) + t * 0.016);
  parts.water.emissiveIntensity = 0.25 * (1 - day);
  parts.bed.color.set(BED).multiplyScalar(0.2 + 0.8 * day);
  parts.shore.color.setScalar(0.16 + 0.84 * day);
}

export function buildBeachThing(g: THREE.Group, id: string, color: string, maxAniso: number): Hit | null {
  const wood = makeWoodMat('#a08158', maxAniso, 0.1);
  const old = makeWoodMat('#8d7a63', maxAniso, 0.05);
  const steel = makeMetalMat('#cbd5e1', 0.3);
  const white = makeStandard('#f8fafc', 0.55);
  switch (id) {
    case 'venue_sign_lake':
      return signPost(g, 'ОЗЕРО', 'пляж і риболовля · 6:00–22:00', '#2b7f9c', wood);
    case 'venue_pier': {
      // Two by five cells of planks on posts; taps go through to the ground, so one can walk there
      for (let i = 0; i < 25; i++) {
        const tone = i % 3 === 1 ? wood : old;
        addPart(g, rb(2.24 + 0.04 * noise(i), 0.035, 0.185, 0.008), tone, 0.02 * (noise(i + 9) - 0.5), 0.008, -2.5 + 0.1 + i * 0.2);
      }
      for (const x of [-1.02, 1.02]) {
        addPart(g, rb(0.09, 0.14, 5, 0.015), old, x, -0.06, 0);
        addPart(g, rb(0.05, 1.5, 4.6, 0.01), makeStandard('#3b3026', 1), x * 1.0, -0.86, -0.1, false);
        for (const z of [-2.44, -0.9, 0.7]) {
          addPart(g, cyl(0.075, 0.085, 2.3, 12), old, x * 1.09, -0.6, z);
          addPart(g, cyl(0.082, 0.082, 0.05, 12), makeStandard('#5d4a37', 0.9), x * 1.09, 0.56, z);
        }
        // A rope from post to post
        for (const [a, b] of [[-0.9, 0.7]] as const) {
          const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(x * 1.09, 0.42, a), new THREE.Vector3(x * 1.09, 0.27, (a + b) / 2), new THREE.Vector3(x * 1.09, 0.42, b)]);
          addPart(g, new THREE.TubeGeometry(curve, 14, 0.014, 6), makeStandard('#d8c39a', 0.95), 0, 0, 0);
        }
      }
      addPart(g, rb(2.1, 1.5, 0.05, 0.01), makeStandard('#3b3026', 1), 0, -0.86, -2.51, false);
      addPart(g, rb(2.24, 0.14, 0.09, 0.015), old, 0, -0.06, -2.5);
      g.traverse(untouchable);
      return [0.01, 0.01, 0.01];
    }
    case 'fishing_spot': {
      addContactShadow(g, 0.8, 0.8);
      const cloth = makeFabricMat(color, maxAniso);
      addPart(g, rb(0.42, 0.03, 0.34, 0.012), cloth, 0, 0.41, -0.1);
      for (const s of [-1, 1])
        for (const k of [-1, 1]) addPart(g, cyl(0.013, 0.013, 0.53, 8), steel, s * 0.19, 0.2, -0.1).rotation.x = k * 0.72;
      // A bucket for the catch and a box of tackle
      const tin = makeStandard('#5b8db8', 0.45, 0.2);
      const pail = addPart(g, new THREE.CylinderGeometry(0.115, 0.085, 0.2, 18, 1, true), tin, 0.35, 0.1, -0.2);
      (pail.material as THREE.Material).side = THREE.DoubleSide;
      addPart(g, cyl(0.105, 0.105, 0.01, 18), makeStandard('#2f7f95', 0.15), 0.35, 0.15, -0.2, false);
      addPart(g, new THREE.TorusGeometry(0.115, 0.006, 6, 18, Math.PI), steel, 0.35, 0.2, -0.2);
      addPart(g, rb(0.2, 0.12, 0.13, 0.015), makeStandard('#c2553d', 0.5), -0.36, 0.06, -0.22);
      addPart(g, rb(0.07, 0.02, 0.02, 0.006), steel, -0.36, 0.13, -0.22);
      // The rod waits in its holder until somebody takes it
      const rod = new THREE.Group();
      addPart(rod, cyl(0.004, 0.013, 1.9, 8), makeStandard('#7a4a2a', 0.5), 0, 0.95, 0);
      addPart(rod, cyl(0.017, 0.017, 0.26, 10), makeStandard('#2b2f33', 0.7), 0, 0.12, 0);
      addPart(rod, cyl(0.035, 0.035, 0.035, 14), steel, 0, 0.3, 0.03).rotation.z = Math.PI / 2;
      rod.position.set(-0.36, 0.04, 0.2);
      rod.rotation.x = 0.75;
      g.add(rod);
      g.userData.rod = rod;
      addPart(g, cyl(0.02, 0.02, 0.34, 8), steel, -0.36, 0.17, 0.33);
      return [0.95, 0.7, 0.8];
    }
    case 'beach_parasol': {
      addContactShadow(g, 1.1, 1.1);
      addPart(g, new THREE.ConeGeometry(0.22, 0.12, 18), makeStandard('#dcc48f', 1), 0, 0.05, 0);
      addPart(g, cyl(0.02, 0.024, 2.05, 10), white, 0, 1.02, 0);
      const top = new THREE.Group();
      top.position.y = 1.95;
      top.rotation.set(0.1, 0, 0.12);
      for (let i = 0; i < 10; i++) {
        const m = addPart(top, new THREE.ConeGeometry(1.12, 0.38, 3, 1, true, (i * Math.PI) / 5, Math.PI / 5), makeFabricMat(i % 2 ? '#fffaf0' : color, maxAniso), 0, 0, 0);
        (m.material as THREE.Material).side = THREE.DoubleSide;
      }
      addPart(top, ball(0.03, 10), white, 0, 0.2, 0);
      g.add(top);
      return [0.6, 2.1, 0.6];
    }
    case 'beach_towel': {
      const cloth = makeFabricMat(color, maxAniso);
      const pale = makeFabricMat('#fffaf0', maxAniso);
      for (let i = 0; i < 7; i++) addPart(g, new THREE.BoxGeometry(0.74, 0.014, 1.74 / 7), i % 2 ? pale : cloth, 0, 0.008, -0.87 + (i + 0.5) * (1.74 / 7));
      addPart(g, rb(0.44, 0.09, 0.26, 0.04), cloth, 0, 0.055, -0.68);
      return [0.8, 0.16, 1.8];
    }
    case 'beach_castle': {
      const sand = new THREE.MeshStandardMaterial({ map: sandTexture(), color: '#e0c288', roughness: 1 });
      const mound = addPart(g, ball(0.62, 20), sand, 0, 0, -0.05);
      mound.scale.y = 0.2;
      const tower = (x: number, z: number, h: number, r: number) => {
        addPart(g, cyl(r, r * 1.2, h, 14), sand, x, 0.08 + h / 2, z);
        for (let i = 0; i < 6; i++) addPart(g, rb(0.035, 0.04, 0.035, 0.004), sand, x + Math.cos(i * 1.047) * r * 0.82, 0.1 + h, z + Math.sin(i * 1.047) * r * 0.82);
      };
      tower(-0.24, -0.26, 0.26, 0.09);
      tower(0.24, -0.26, 0.26, 0.09);
      tower(0, -0.05, 0.42, 0.12);
      tower(-0.24, 0.18, 0.2, 0.08);
      tower(0.24, 0.18, 0.2, 0.08);
      for (const [x, z, w, d] of [[0, -0.26, 0.4, 0.06], [0, 0.18, 0.4, 0.06], [-0.24, -0.04, 0.06, 0.4], [0.24, -0.04, 0.06, 0.4]]) addPart(g, rb(w, 0.16, d, 0.01), sand, x, 0.15, z);
      addPart(g, cyl(0.005, 0.005, 0.22, 6), white, 0, 0.62, -0.05);
      addPart(g, rb(0.11, 0.07, 0.006, 0.002), makeStandard('#e2553d', 0.7), 0.055, 0.69, -0.05);
      const pail = addPart(g, cyl(0.1, 0.075, 0.17, 16), makeStandard('#38a3d1', 0.5), 0.66, 0.085, 0.42);
      pail.rotation.z = 0.12;
      addPart(g, rb(0.022, 0.34, 0.022, 0.008), makeStandard('#f2b632', 0.6), -0.62, 0.17, 0.45).rotation.z = 0.35;
      addPart(g, rb(0.11, 0.13, 0.016, 0.006), makeStandard('#f2b632', 0.6), -0.56, 0.05, 0.45).rotation.z = 0.35;
      return [1.7, 0.6, 1.5];
    }
    case 'camp_fire': {
      const stones = ['#8f8a83', '#a39d94', '#79746e'].map((c) => makeStandard(c, 0.95));
      addPart(g, cyl(0.36, 0.4, 0.02, 24), makeStandard('#3a322c', 1), 0, 0.012, 0);
      for (let i = 0; i < 11; i++) {
        const a = (i / 11) * Math.PI * 2;
        const s = addPart(g, ball(0.095 + 0.02 * noise(i), 8), stones[i % 3], Math.cos(a) * 0.4, 0.05, Math.sin(a) * 0.4);
        s.scale.set(1.15, 0.8, 0.9);
        s.rotation.y = -a;
      }
      const bark = makeStandard('#5b3f29', 0.95);
      for (let i = 0; i < 4; i++) {
        const l = addPart(g, cyl(0.04, 0.045, 0.52, 9), bark, Math.cos(i * 1.57 + 0.4) * 0.1, 0.17, Math.sin(i * 1.57 + 0.4) * 0.1);
        l.rotation.set(Math.sin(i * 1.57 + 0.4) * -0.75, 0, Math.cos(i * 1.57 + 0.4) * 0.75);
      }
      // Out of sight in the garden until somebody lights it
      const fire = new THREE.Group();
      g.add(fire);
      g.userData.fire = fire;
      const flames = ['#f97316', '#fb923c', '#fde047'].map((c, i) => {
        const m = new THREE.MeshStandardMaterial({ color: c, emissive: c, emissiveIntensity: 1.6, transparent: true, opacity: 0.88 });
        return addPart(fire, new THREE.ConeGeometry(0.16 - i * 0.045, 0.52 - i * 0.12, 9), m, (i - 1) * 0.03, 0.34 - i * 0.05, (i % 2) * 0.03, false);
      });
      g.userData.tick = (t: number) =>
        flames.forEach((f, i) => {
          const k = 1 + 0.16 * Math.sin(t * (9 + i * 2.3) + i) + 0.08 * Math.sin(t * 17 + i * 2);
          f.scale.set(1 + 0.08 * Math.sin(t * 7 + i), k, 1);
          f.position.y = (0.52 - i * 0.12) * 0.5 * k + 0.08;
          f.rotation.z = 0.08 * Math.sin(t * 5 + i * 2);
        });
      return [0.95, 0.6, 0.95];
    }
    case 'camp_log': {
      addContactShadow(g, 1.8, 0.5);
      const bark = makeStandard('#6d4e35', 0.95);
      const cut = makeStandard('#d2a878', 0.9);
      addPart(g, cyl(0.2, 0.21, 1.76, 16), bark, 0, 0.2, 0).rotation.z = Math.PI / 2;
      for (const s of [-1, 1]) addPart(g, cyl(0.17, 0.17, 0.01, 16), cut, s * 0.884, 0.2, 0).rotation.z = Math.PI / 2;
      addPart(g, rb(1.7, 0.05, 0.28, 0.02), cut, 0, 0.385, 0);
      return [1.8, 0.45, 0.5];
    }
    case 'venue_beachbar': {
      // A counter with a straw roof; the back half of it stands behind the counter
      addContactShadow(g, 2.9, 0.9);
      for (let i = 0; i < 14; i++) addPart(g, rb(0.195, 0.92, 0.06, 0.02), i % 2 ? wood : makeStandard(color, 0.7), -1.3 + i * 0.2, 0.47, 0.24);
      for (const x of [-1.36, 1.36]) addPart(g, rb(0.06, 0.92, 0.56, 0.02), wood, x, 0.47, -0.02);
      addPart(g, rb(2.94, 0.06, 0.78, 0.02), makeWoodMat('#c79a66', maxAniso, 0.35), 0, 0.96, 0);
      for (const x of [-1.38, 1.38]) for (const z of [-0.22, -1.5]) addPart(g, cyl(0.04, 0.045, 2.2, 10), old, x, 1.1, z);
      const straw = [makeStandard('#d9b566', 1), makeStandard('#c49d4f', 1)];
      for (let i = 0; i < 4; i++) {
        const r = addPart(g, new THREE.CylinderGeometry(1.5 - i * 0.42, 1.88 - i * 0.42, 0.24, 4, 1), straw[i % 2], 0, 2.22 + i * 0.16, -0.95);
        r.rotation.y = Math.PI / 4;
        r.scale.set(1.28, 0.75, 0.66);
      }
      const menu = board([{ text: 'Лимонад  6', size: 0.13, y: 0.3 }, { text: 'Кукурудза  9', size: 0.13, y: 0.52 }, { text: 'Рибка  16', size: 0.13, y: 0.74 }], 0.9, 0.75, '#2c3b3a');
      addPart(g, new THREE.PlaneGeometry(0.9, 0.62), menu, -0.75, 0.5, 0.275, false);
      // On the counter: lemonade, cups, corn and fruit
      const glass = new THREE.MeshPhysicalMaterial({ color: '#ffe169', transparent: true, opacity: 0.75, roughness: 0.1 });
      addPart(g, cyl(0.11, 0.11, 0.3, 18), glass, 1.05, 1.14, -0.02);
      addPart(g, cyl(0.12, 0.12, 0.03, 18), steel, 1.05, 1.305, -0.02);
      for (let i = 0; i < 3; i++) addPart(g, cyl(0.035, 0.028, 0.1, 12), white, 0.72 + i * 0.09, 1.04, 0.12);
      for (let i = 0; i < 3; i++) addPart(g, new THREE.CapsuleGeometry(0.03, 0.14, 4, 10), makeStandard('#f6c531', 0.7), -0.2 + i * 0.085, 1.03, 0.05).rotation.x = Math.PI / 2;
      const fruit = ['#f2932b', '#e14d3a', '#8cc152', '#f2932b'];
      addPart(g, cyl(0.17, 0.1, 0.08, 18), old, -1.02, 1.03, -0.02);
      fruit.forEach((c, i) => addPart(g, ball(0.062, 12), makeStandard(c, 0.5), -1.02 + Math.cos(i * 1.6) * 0.075, 1.1 + (i === 3 ? 0.05 : 0), -0.02 + Math.sin(i * 1.6) * 0.075));
      return [2.95, 2.6, 0.9];
    }
    case 'venue_tower': {
      addContactShadow(g, 0.95, 0.95);
      for (const x of [-0.36, 0.36])
        for (const z of [-0.34, 0.34]) addPart(g, cyl(0.035, 0.045, 1.5, 10), white, x * 1.1, 0.75, z * 1.1).rotation.set(z * 0.12, 0, -x * 0.12);
      addPart(g, rb(0.86, 0.05, 0.84, 0.015), wood, 0, 1.45, 0);
      addPart(g, rb(0.6, 0.05, 0.42, 0.015), wood, 0, 1.78, -0.12);
      addPart(g, rb(0.6, 0.5, 0.05, 0.015), wood, 0, 2.06, -0.33);
      for (const x of [-0.28, 0.28]) addPart(g, rb(0.05, 0.33, 0.4, 0.01), white, x, 1.62, -0.12);
      for (let i = 0; i < 4; i++) addPart(g, cyl(0.018, 0.018, 0.7, 8), white, 0, 0.3 + i * 0.32, -0.4).rotation.z = Math.PI / 2;
      const buoy = new THREE.Group();
      for (let i = 0; i < 8; i++) {
        const a = addPart(buoy, new THREE.TorusGeometry(0.17, 0.05, 8, 8, Math.PI / 4), i % 2 ? white : makeStandard('#e14d3a', 0.6), 0, 0, 0);
        a.rotation.z = (i * Math.PI) / 4;
      }
      buoy.position.set(0, 1.05, 0.42);
      g.add(buoy);
      addPart(g, cyl(0.012, 0.012, 1.1, 8), white, 0.4, 2, -0.36);
      addPart(g, rb(0.36, 0.24, 0.01, 0.004), makeStandard('#f2b632', 0.7), 0.59, 2.4, -0.36);
      return [0.95, 2.3, 0.95];
    }
    case 'venue_boat': {
      addContactShadow(g, 0.95, 1.9);
      const hull = makeStandard(color, 0.55);
      hull.side = THREE.DoubleSide;
      const pts: THREE.Vector3[][] = Array.from({ length: 13 }, (_, i) => {
        const t = i / 12;
        const wide = 0.42 * Math.pow(Math.sin(Math.PI * (0.16 + 0.84 * (1 - t) * 0.9 + 0.02)), 0.6) * (t > 0.96 ? 0.25 : 1);
        return Array.from({ length: 9 }, (_, k) => {
          const a = Math.PI * (k / 8);
          return new THREE.Vector3(-Math.cos(a) * wide, 0.4 + 0.1 * t * t - Math.pow(Math.sin(a), 0.55) * (0.34 - 0.1 * t * t), -0.9 + t * 1.8);
        });
      });
      const pos: number[] = [];
      for (let i = 0; i < 12; i++)
        for (let k = 0; k < 8; k++) for (const v of [pts[i][k], pts[i + 1][k], pts[i + 1][k + 1], pts[i][k], pts[i + 1][k + 1], pts[i][k + 1]]) pos.push(v.x, v.y, v.z);
      for (let k = 1; k < 8; k++) for (const v of [pts[0][0], pts[0][k], pts[0][k + 1]]) pos.push(v.x, v.y, v.z);
      const geo = new THREE.BufferGeometry();
      geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
      geo.computeVertexNormals();
      addPart(g, geo, hull, 0, 0, 0);
      for (const k of [0, 8]) addPart(g, new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts.map((r) => r[k])), 24, 0.022, 6), wood, 0, 0, 0);
      for (const z of [-0.45, 0.2]) addPart(g, rb(0.74, 0.03, 0.2, 0.01), wood, 0, 0.32, z);
      for (const s of [-1, 1]) {
        const oar = addPart(g, cyl(0.014, 0.014, 1.3, 8), old, s * 0.12, 0.4, 0.05);
        oar.rotation.x = Math.PI / 2 - 0.06;
        addPart(g, rb(0.1, 0.015, 0.3, 0.006), old, s * 0.12, 0.44, 0.78);
      }
      return [0.9, 0.5, 1.85];
    }
  }
  return null;
}
