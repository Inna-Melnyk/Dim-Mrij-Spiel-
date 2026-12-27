import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { careerLevelDef } from '../engine/career';
import { SPEED_GAME_MINUTES_PER_SEC } from '../engine/gameTime';
import { LOT, LOT_GATE_CELL } from '../engine/lot';
import { SimCharacter } from '../types/game';

/** Drives in from the right, stops by the front gate and leaves to the left. */
const ROAD_IN_X = 52;
const ROAD_OUT_X = -40;
const LANE_Z = LOT.maxZ + 1.55;
const DRIVE_SEC = 2.8;
/** Real seconds the car stays after the Sim got in or out */
const HOLD_SEC = 1.2;
const WHEEL_R = 0.25;
/** At faster game speeds the car hurries too, so it keeps up with the Sim */
const HURRY: Record<number, number> = { 1: 1, 2: 1.8, 3: 2.6 };

const PAINTS = ['#23395b', '#5b2333', '#2f4f46'];

interface Car {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  lamps: THREE.MeshStandardMaterial;
  stopX: number;
  phase: 'arriving' | 'waiting' | 'leaving';
  /** Seconds in the current phase */
  t: number;
  /** Seconds since anyone last needed the car */
  idle: number;
}

function buildCar(paint: string): Pick<Car, 'group' | 'wheels' | 'lamps'> {
  const group = new THREE.Group();
  const bodyMat = new THREE.MeshStandardMaterial({ color: paint, roughness: 0.55, metalness: 0.15 });
  const glassMat = new THREE.MeshStandardMaterial({ color: '#1c2733', roughness: 0.45, metalness: 0.1 });
  const trimMat = new THREE.MeshStandardMaterial({ color: '#c9ced6', roughness: 0.6, metalness: 0.3 });
  const tyreMat = new THREE.MeshStandardMaterial({ color: '#16181c', roughness: 0.92 });
  const lamps = new THREE.MeshStandardMaterial({ color: '#fff7e0', emissive: '#ffe9b0', emissiveIntensity: 0 });
  const tailMat = new THREE.MeshStandardMaterial({ color: '#b3261e', emissive: '#b3261e', emissiveIntensity: 0.35 });
  const add = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  // Nose points to −x, the way it drives
  add(new RoundedBoxGeometry(3.5, 0.52, 1.46, 4, 0.16), bodyMat, 0, 0.52, 0);
  add(new RoundedBoxGeometry(1.95, 0.54, 1.26, 4, 0.18), glassMat, 0.2, 0.98, 0);
  add(new RoundedBoxGeometry(1.6, 0.1, 1.2, 3, 0.05), bodyMat, 0.22, 1.24, 0);
  for (const px of [0.18, 1.1]) add(new THREE.BoxGeometry(0.09, 0.44, 1.28), bodyMat, px, 0.98, 0);
  add(new THREE.BoxGeometry(0.1, 0.12, 1.3), trimMat, -1.74, 0.36, 0);
  add(new THREE.BoxGeometry(0.1, 0.12, 1.3), trimMat, 1.74, 0.36, 0);
  for (const sz of [-1, 1]) {
    add(new RoundedBoxGeometry(0.08, 0.15, 0.32, 2, 0.03), lamps, -1.74, 0.58, sz * 0.48);
    add(new RoundedBoxGeometry(0.08, 0.13, 0.3, 2, 0.03), tailMat, 1.74, 0.6, sz * 0.5);
    add(new THREE.BoxGeometry(0.2, 0.035, 0.03), trimMat, 0.5, 0.66, sz * 0.735);
  }
  const wheels: THREE.Object3D[] = [];
  const tyreGeo = new THREE.CylinderGeometry(WHEEL_R, WHEEL_R, 0.2, 20).rotateX(Math.PI / 2);
  const hubGeo = new THREE.BoxGeometry(0.24, 0.07, 0.215);
  for (const wx of [-1.08, 1.08]) {
    for (const wz of [-0.68, 0.68]) {
      const wheel = new THREE.Group();
      const tyre = new THREE.Mesh(tyreGeo, tyreMat);
      tyre.castShadow = true;
      wheel.add(tyre, new THREE.Mesh(hubGeo, trimMat));
      wheel.position.set(wx, WHEEL_R, wz);
      group.add(wheel);
      wheels.push(wheel);
    }
  }
  return { group, wheels, lamps };
}

/** Does this Sim need the company car at the gate right now? */
function needsCar(sim: SimCharacter, speed: number): boolean {
  const a = sim.currentAction;
  if (sim.isVisitor || a?.hobbyKind !== 'work_shift' || !careerLevelDef(sim).car) return false;
  if (a.elapsedSec <= 0) return true; // on the way to the gate
  // Be back in time to bring the Sim home when the shift ends
  const perSec = SPEED_GAME_MINUTES_PER_SEC[speed] ?? 1;
  return perSec > 0 && (a.durationSec - a.elapsedSec) / perSec < DRIVE_SEC / (HURRY[speed] ?? 1);
}

/** Company cars for senior posts: they pick the Sim up at the gate and bring them back. */
export class CompanyCars {
  private cars = new Map<string, Car>();
  private lastMs = performance.now();

  constructor(private scene: THREE.Scene) {}

  update(sims: SimCharacter[], speed: number, night: number) {
    // Real time, not the capped frame time: on a slow device the car must still be there on time
    const now = performance.now();
    const dt = Math.min(1, (now - this.lastMs) / 1000) * (HURRY[speed] ?? 1);
    this.lastMs = now;
    if (speed === 0) return;
    for (const sim of sims) {
      const wanted = needsCar(sim, speed);
      let car = this.cars.get(sim.id);
      if (!car) {
        if (!wanted) continue;
        // A second car stops behind the first one
        const taken = new Set([...this.cars.values()].map((c) => c.stopX));
        let slot = 0;
        while (taken.has(LOT_GATE_CELL.x + 0.5 + slot * 4.4)) slot++;
        car = {
          ...buildCar(PAINTS[slot % PAINTS.length]),
          stopX: LOT_GATE_CELL.x + 0.5 + slot * 4.4,
          phase: 'arriving',
          t: 0,
          idle: 0,
        };
        car.group.position.set(ROAD_IN_X, 0, LANE_Z);
        this.scene.add(car.group);
        this.cars.set(sim.id, car);
      }
      car.idle = wanted ? 0 : car.idle + dt;
    }

    for (const [id, car] of this.cars) {
      car.t += dt;
      const k = Math.min(1, car.t / DRIVE_SEC);
      const before = car.group.position.x;
      if (car.phase === 'arriving') {
        car.group.position.x = car.stopX + (ROAD_IN_X - car.stopX) * (1 - k) ** 2.4;
        if (k >= 1) this.enter(car, 'waiting');
      } else if (car.phase === 'waiting') {
        if (car.idle > HOLD_SEC || !sims.some((s) => s.id === id)) this.enter(car, 'leaving');
      } else {
        car.group.position.x = car.stopX + (ROAD_OUT_X - car.stopX) * k ** 2.4;
        if (k >= 1) {
          this.dispose(car);
          this.cars.delete(id);
          continue;
        }
      }
      const roll = (before - car.group.position.x) / WHEEL_R;
      for (const w of car.wheels) w.rotation.z += roll;
      car.lamps.emissiveIntensity = night * 1.6;
    }
  }

  private enter(car: Car, phase: Car['phase']) {
    car.phase = phase;
    car.t = 0;
    car.idle = 0;
  }

  private dispose(car: Car) {
    this.scene.remove(car.group);
    car.group.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
  }

  disposeAll() {
    for (const car of this.cars.values()) this.dispose(car);
    this.cars.clear();
  }
}
