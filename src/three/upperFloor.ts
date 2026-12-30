import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { isUp, onStairs, openEdges, UP_DX, UP_Y, upperFloor } from '../engine/levels';
import type { HouseLayout } from '../types/game';
import { addPart, makeMetalMat, makeStandard, makeWoodMat } from './models';

/** From the grid of the engine, where the second floor lies aside, to its place over the house */
export function liftPoint(v: THREE.Vector3): THREE.Vector3 {
  if (isUp(v.x)) {
    v.x -= UP_DX;
    v.y += UP_Y;
  }
  return v;
}

/** How high somebody stands who is on the stairs right now */
export const climbedTo = (house: HouseLayout, x: number, z: number): number => (onStairs(house, x, z)?.t ?? 0) * UP_Y;

const RAIL_H = 0.92;

/** The ceiling of the rooms below, which carries the second floor */
export function buildSlabs(house: HouseLayout): THREE.Object3D | null {
  const cells = [...upperFloor(house)];
  if (!cells.length) return null;
  // The narrower core reaches up and down into the walls: without it the sky shone through the joints
  const core = new THREE.BoxGeometry(1.14, 0.2065, 1.14).translate(0, -0.0018, 0);
  const slab = new THREE.InstancedMesh(
    mergeGeometries([new THREE.BoxGeometry(1.15, 0.18, 1.15), core])!,
    new THREE.MeshStandardMaterial({ color: '#e8e4dc', roughness: 0.82, metalness: 0.02 }),
    cells.length
  );
  const m = new THREE.Matrix4();
  cells.forEach((k, i) => {
    const [x, z] = k.split(',').map(Number);
    slab.setMatrixAt(i, m.makeTranslation(x + 0.5, -0.1025, z + 0.5));
  });
  slab.castShadow = true;
  slab.receiveShadow = true;
  slab.computeBoundingSphere();
  return slab;
}

/** Railings around the stairwell and along balconies */
export function buildRailings(house: HouseLayout): THREE.Group {
  const g = new THREE.Group();
  const edges = openEdges(house);
  if (!edges.length) return g;
  const wood = makeStandard('#8a623c', 0.55);
  const post = makeStandard('#f3efe6', 0.6);
  for (const e of edges) {
    const isH = e.orientation === 'h';
    const one = new THREE.Group();
    one.position.set(isH ? e.x + 0.5 : e.x, 0, isH ? e.z : e.z + 0.5);
    if (!isH) one.rotation.y = Math.PI / 2;
    addPart(one, new THREE.BoxGeometry(1.06, 0.055, 0.075), wood, 0, RAIL_H, 0);
    addPart(one, new THREE.BoxGeometry(1, 0.035, 0.035), post, 0, 0.1, 0);
    for (const x of [-0.375, -0.125, 0.125, 0.375]) addPart(one, new THREE.BoxGeometry(0.03, RAIL_H - 0.1, 0.03), post, x, 0.1 + (RAIL_H - 0.1) / 2, 0);
    addPart(one, new THREE.BoxGeometry(0.065, RAIL_H + 0.05, 0.065), wood, -0.5, (RAIL_H + 0.05) / 2, 0);
    addPart(one, new THREE.BoxGeometry(0.065, RAIL_H + 0.05, 0.065), wood, 0.5, (RAIL_H + 0.05) / 2, 0);
    one.traverse((o) => (o.userData.ignoreWallHit = true));
    g.add(one);
  }
  return g;
}

const STEPS = 12;

/** No railing where the stairs run along a wall: pictures hang there */
export function hideRails(stairs: THREE.Object3D, at: string[]) {
  stairs.traverse((o) => {
    if (o.userData.rail) o.visible = !at.includes(o.userData.rail);
  });
}

/** Straight stairs: entered from the front (+z), their head is at the back */
export function buildStairs(g: THREE.Group, id: string, color: string, maxAniso: number): [number, number, number] {
  const modern = id === 'stairs_modern';
  const wood = makeWoodMat(color, maxAniso, 0.2);
  const side = modern ? makeMetalMat('#2f3640', 0.45) : makeStandard('#f3efe6', 0.6);
  const run = 3 / STEPS;
  const rise = UP_Y / STEPS;
  const slope = Math.atan2(UP_Y, 3);
  const length = Math.hypot(UP_Y, 3);
  for (let i = 0; i < STEPS; i++) {
    const y = rise * (i + 1);
    const z = 1.5 - run * (i + 0.5);
    addPart(g, new THREE.BoxGeometry(0.84, 0.055, run + 0.05), wood, 0, y - 0.0275, z);
    // The classic ones are closed, the modern ones float
    if (!modern) addPart(g, new THREE.BoxGeometry(0.82, rise, 0.025), side, 0, y - rise / 2 - 0.02, z + run / 2);
  }
  for (const x of [-0.44, 0.44]) {
    const beam = addPart(g, new THREE.BoxGeometry(0.05, modern ? 0.16 : 0.3, length - 0.08), side, x, UP_Y / 2 - (modern ? 0.05 : 0.02), 0);
    beam.rotation.x = slope;
    // The railing in one piece per cell: at a wall there is none (see `hideRails`)
    const at = (part: THREE.Object3D, t: number) => (part.userData.rail = `${Math.sign(x)}:${Math.min(2, Math.floor(t * 3))}`);
    for (let i = 0; i < 3; i++) {
      const t = (i + 0.5) / 3;
      const rail = addPart(g, new THREE.BoxGeometry(0.055, 0.05, length / 3), modern ? side : wood, x, UP_Y * t + 0.86, 1.5 - 3 * t);
      rail.rotation.x = slope;
      at(rail, t);
    }
    for (let i = 0; i < STEPS; i += modern ? 3 : 1) {
      const t = (i + 0.5) / STEPS;
      at(addPart(g, new THREE.BoxGeometry(0.028, 0.86, 0.028), side, x, UP_Y * t + 0.44, 1.5 - 3 * t), t);
    }
    at(addPart(g, new THREE.BoxGeometry(0.075, 1.02, 0.075), modern ? side : wood, x, 0.51, 1.44), 0);
  }
  return [1, 2.2, 3];
}
