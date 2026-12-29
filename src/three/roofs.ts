/** The roofs of the houses: the same ones in the garden and on the map of the town */
import * as THREE from 'three';
import { isUp } from '../engine/levels';
import { computeRoomIds } from '../engine/rooms';
import { roofCoversRoom } from '../engine/roofSupport';
import type { HouseLayout, RoofSection, RoofShapeId } from '../types/game';

export interface RoofMaterials {
  roof: THREE.Material;
  ridge: THREE.Material;
  fascia: THREE.Material;
  /** A roof over open ground sits a little lower than those over rooms */
  porch?: boolean;
  /** Given for the one section that carries the chimney */
  chimney?: THREE.Material;
  /** The wall under the end of a gable; `atMin` = the west or north end */
  gable: (orient: 'x' | 'z', atMin: boolean) => { material: THREE.Material; faces: Array<{ wallId: string; side: 'A' | 'B' }> };
}

const EAVE_Y = 2.42;
const OVERHANG = 0.28;

/** The largest roof over a room, upstairs first; a garden pavilion on columns never gets a chimney */
export function chimneySection(house: HouseLayout, sections: RoofSection[]): RoofSection | null {
  const rooms = computeRoomIds(house.walls, house.floorTiles);
  let best: RoofSection | null = null;
  let most = 0;
  for (const sec of sections) {
    if (!roofCoversRoom(house, sec, rooms)) continue;
    const area = Math.max(1, sec.maxX - sec.minX) * Math.max(1, sec.maxZ - sec.minZ) * (isUp(sec.minX) ? 100 : 1);
    if (area > most) [best, most] = [sec, area];
  }
  return best;
}

function hipGeometry(hw: number, hd: number, peakH: number): THREE.BufferGeometry {
  const inset = Math.min(hw, hd);
  const rx = Math.max(0, hw - inset);
  const r0: [number, number, number] = [-rx, peakH, 0];
  const r1: [number, number, number] = [rx, peakH, 0];
  const nw: [number, number, number] = [-hw, 0, -hd];
  const ne: [number, number, number] = [hw, 0, -hd];
  const se: [number, number, number] = [hw, 0, hd];
  const sw: [number, number, number] = [-hw, 0, hd];
  const pos: number[] = [];
  const pushTri = (
    a: [number, number, number],
    b: [number, number, number],
    c: [number, number, number]
  ) => {
    pos.push(a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2]);
  };
  // South slope (+Z, +Y)
  pushTri(sw, se, r1);
  if (rx > 0.001) pushTri(sw, r1, r0);
  // North slope (-Z, +Y)
  pushTri(ne, nw, r0);
  if (rx > 0.001) pushTri(ne, r0, r1);
  // West hip (-X, +Y)
  pushTri(nw, sw, r0);
  // East hip (+X, +Y)
  pushTri(se, ne, r1);
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  geo.computeVertexNormals();
  return geo;
}

/** One roof section in the coordinates of its floor, without a second floor's height */
export function buildRoofSection(sec: RoofSection, shape: RoofShapeId, mats: RoofMaterials): THREE.Group {
  const spanX = Math.max(1, sec.maxX - sec.minX);
  const spanZ = Math.max(1, sec.maxZ - sec.minZ);
  const cx = (sec.minX + sec.maxX) / 2;
  const cz = (sec.minZ + sec.maxZ) / 2;
  const roofW = spanX + OVERHANG * 2;
  const roofD = spanZ + OVERHANG * 2;
  const group = new THREE.Group();
  const add = (to: THREE.Group, geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    to.add(m);
    return m;
  };
  if (mats.porch && shape === 'flat') group.position.y = -0.12;
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);

  if (shape === 'flat') {
    add(group, box(roofW, 0.16, roofD), mats.fascia, cx, EAVE_Y + 0.06, cz);
    add(group, box(Math.max(0.4, roofW - 0.28), 0.08, Math.max(0.4, roofD - 0.28)), mats.roof, cx, EAVE_Y + 0.16, cz);
    // Low parapet all round
    const [h, t] = [0.22, 0.14];
    for (const s of [-1, 1]) {
      add(group, box(roofW, h, t), mats.ridge, cx, EAVE_Y + 0.22, cz + s * (roofD / 2 - t / 2));
      add(group, box(t, h, roofD - t * 2), mats.ridge, cx + s * (roofW / 2 - t / 2), EAVE_Y + 0.22, cz);
    }
  } else if (shape === 'hip') {
    const peak = Math.min(1.85, Math.max(0.68, Math.min(roofW, roofD) * 0.24));
    add(group, box(roofW, 0.1, roofD), mats.fascia, cx, EAVE_Y + 0.02, cz);
    const alongX = roofW >= roofD;
    const hip = add(group, alongX ? hipGeometry(roofW / 2, roofD / 2, peak) : hipGeometry(roofD / 2, roofW / 2, peak), mats.roof, cx, EAVE_Y + 0.06, cz);
    if (!alongX) hip.rotation.y = Math.PI / 2;
    const ridge = Math.max(0.28, Math.abs(roofW - roofD) + 0.18);
    add(group, box(alongX ? ridge : 0.22, 0.12, alongX ? 0.22 : ridge), mats.ridge, cx, EAVE_Y + peak + 0.06, cz);
  } else {
    // The ridge runs along the longer side, or as the player turned it
    const orient = sec.orientation ?? (spanX >= spanZ ? 'x' : 'z');
    const [along, across] = orient === 'x' ? [spanX, spanZ] : [spanZ, spanX];
    const ridge = along + OVERHANG * 2;
    const half = across / 2 + OVERHANG;
    const peak = Math.min(1.9, Math.max(0.68, half * 2 * 0.21));
    const slope = Math.hypot(half, peak);
    const sub = new THREE.Group();
    sub.position.set(cx, EAVE_Y, cz);
    if (orient === 'z') sub.rotation.y = Math.PI / 2;
    group.add(sub);
    for (const s of [1, -1]) add(sub, box(ridge, 0.14, slope), mats.roof, 0, peak / 2, (s * half) / 2).rotation.x = s * Math.atan2(peak, half);
    add(sub, box(ridge + 0.08, 0.15, 0.26), mats.ridge, 0, peak + 0.04, 0);
    // Triangular ends in the coating of the walls under them
    const wallHalf = Math.max(0.35, across / 2);
    const end = Math.max(0.35, along / 2 - 0.08);
    const tri = new THREE.Shape();
    tri.moveTo(-wallHalf, 0);
    tri.lineTo(wallHalf, 0);
    tri.lineTo(0, peak - 0.03);
    tri.closePath();
    const geo = new THREE.ExtrudeGeometry(tri, { depth: 0.15, bevelEnabled: false });
    geo.rotateY(Math.PI / 2);
    for (const x of [-end - 0.07, end - 0.08]) {
      const under = mats.gable(orient, orient === 'x' ? x < 0 : x > 0);
      const gable = add(sub, geo, under.material, x, -0.02, 0);
      if (under.faces.length > 0) gable.userData.gableFaces = under.faces;
    }
  }

  if (mats.chimney && shape !== 'flat' && spanX >= 4 && spanZ >= 4) {
    const x = cx + Math.min(2.4, spanX * 0.25);
    const z = cz - Math.min(1.4, spanZ * 0.18);
    const h = 1.55;
    add(group, box(0.72, h, 0.72), mats.chimney, x, EAVE_Y + h * 0.82, z);
    add(group, box(0.84, 0.1, 0.84), mats.ridge, x, EAVE_Y + h * 1.32 + 0.04, z);
  }
  return group;
}
