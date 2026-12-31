import * as THREE from 'three';
import { isUp } from '../engine/levels';
import { liftPoint } from './upperFloor';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { Pet } from '../types/game';
import { loadPets, petsReady, PetBody, type PetActId } from './petModel';

interface Rig {
  root: THREE.Group;
  body: THREE.Group;
  head: THREE.Group;
  legs: THREE.Group[];
  tail: THREE.Group;
  look: string;
  /** Smoothed place on the floor */
  x: number;
  z: number;
  rot: number;
  stride: number;
  /** The animal with fur; until its file is here the simple one is shown */
  real: PetBody | null;
}

const lookOf = (pet: Pet) => `${pet.kind}${pet.coat}${pet.mark}${petsReady()}`;

function buildPet(pet: Pet): Rig {
  const rig = petsReady() ? furryPet(pet) : simplePet(pet);
  // A generous box to tap on
  const tap = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.7, 0.8), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  tap.position.y = 0.32;
  rig.root.add(tap);
  rig.root.userData.petId = pet.id;
  return rig;
}

function furryPet(pet: Pet): Rig {
  const real = new PetBody(pet);
  const root = new THREE.Group();
  root.add(real.group);
  const none = new THREE.Group();
  return { root, body: none, head: none, legs: [], tail: none, look: lookOf(pet), x: pet.x, z: pet.z, rot: pet.rot, stride: 0, real };
}

function simplePet(pet: Pet): Rig {
  const dog = pet.kind === 'dog';
  const coat = new THREE.MeshStandardMaterial({ color: pet.coat, roughness: 0.85 });
  const mark = new THREE.MeshStandardMaterial({ color: pet.mark, roughness: 0.85 });
  const dark = new THREE.MeshStandardMaterial({ color: '#17181c', roughness: 0.35 });
  const collar = new THREE.MeshStandardMaterial({ color: dog ? '#c2413b' : '#2f8f8a', roughness: 0.6 });
  const put = (to: THREE.Object3D, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    o.receiveShadow = true;
    to.add(o);
    return o;
  };
  const ball = (r: number) => new THREE.SphereGeometry(r, 18, 14);
  const s = dog ? 1 : 0.78;
  const root = new THREE.Group();
  const body = new THREE.Group();
  root.add(body);
  body.position.y = 0.27 * s;

  // Facing +Z
  put(body, new THREE.CapsuleGeometry(0.115 * s, 0.27 * s, 6, 16).rotateX(Math.PI / 2), coat, 0, 0, 0);
  put(body, ball(0.098 * s), mark, 0, -0.03 * s, 0.13 * s);
  const head = new THREE.Group();
  head.position.set(0, 0.15 * s, 0.23 * s);
  body.add(head);
  put(body, new THREE.CylinderGeometry(0.07 * s, 0.09 * s, 0.14 * s, 14).rotateX(0.7), coat, 0, 0.08 * s, 0.19 * s);
  put(body, new THREE.TorusGeometry(0.078 * s, 0.014 * s, 8, 20).rotateX(Math.PI / 2 - 0.6), collar, 0, 0.09 * s, 0.2 * s);
  put(head, ball(0.112 * s), coat, 0, 0.03 * s, 0).scale.set(1, 0.93, 0.95);
  const eyeZ = 0.095 * s;
  for (const k of [-1, 1]) {
    put(head, ball(0.017 * s), dark, k * 0.045 * s, 0.055 * s, eyeZ);
    if (dog) {
      const ear = put(head, new RoundedBoxGeometry(0.035 * s, 0.13 * s, 0.075 * s, 3, 0.015), pet.mark === '#ffffff' ? coat : mark, k * 0.108 * s, 0.025 * s, -0.005);
      ear.rotation.z = k * 0.22;
    } else {
      const ear = put(head, new THREE.ConeGeometry(0.042 * s, 0.085 * s, 4), coat, k * 0.062 * s, 0.135 * s, -0.005);
      ear.rotation.z = -k * 0.2;
      for (const y of [-0.004, 0.01]) put(head, new THREE.CylinderGeometry(0.0018, 0.0018, 0.1 * s, 4).rotateZ(Math.PI / 2 + k * y * 14), mark, k * 0.085 * s, y, eyeZ * 0.98);
    }
  }
  if (dog) {
    put(head, new RoundedBoxGeometry(0.088 * s, 0.07 * s, 0.12 * s, 4, 0.03), mark, 0, -0.012 * s, 0.115 * s);
    put(head, ball(0.021 * s), dark, 0, 0.018 * s, 0.176 * s);
  } else {
    put(head, ball(0.045 * s), mark, 0, -0.012 * s, 0.078 * s);
    put(head, ball(0.012 * s), new THREE.MeshStandardMaterial({ color: '#d98b8b', roughness: 0.6 }), 0, 0.008 * s, 0.121 * s);
  }
  const legs = [
    [-0.07, 0.14],
    [0.07, 0.14],
    [-0.07, -0.14],
    [0.07, -0.14],
  ].map(([x, z]) => {
    const leg = new THREE.Group();
    leg.position.set(x * s, -0.05 * s, z * s);
    put(leg, new THREE.CylinderGeometry(0.034 * s, 0.028 * s, 0.2 * s, 10), coat, 0, -0.09 * s, 0);
    put(leg, ball(0.035 * s), mark, 0, -0.193 * s, 0.012 * s).scale.y = 0.7;
    body.add(leg);
    return leg;
  });
  const tail = new THREE.Group();
  tail.position.set(0, 0.05 * s, -0.22 * s);
  const len = dog ? 0.2 : 0.3;
  put(tail, new THREE.CapsuleGeometry(0.02 * s, len * s, 5, 10).translate(0, (len * s) / 2, 0), coat, 0, 0, 0);
  put(tail, ball(0.024 * s), mark, 0, (len + 0.02) * s, 0);
  body.add(tail);
  return { root, body, head, legs, tail, look: lookOf(pet), x: pet.x, z: pet.z, rot: pet.rot, stride: 0, real: null };
}

/** Draws the household's animals and keeps them moving */
export class PetActors {
  readonly group = new THREE.Group();
  private rigs = new Map<string, Rig>();

  /** Is the second floor on the picture, and how high are the stairs at a place? */
  upstairs = false;
  climb: (x: number, z: number) => number = () => 0;

  update(pets: Pet[] | undefined, dt: number, elapsed: number) {
    if (pets?.length) void loadPets();
    const live = new Set<string>();
    for (const [i, pet] of (pets ?? []).entries()) {
      live.add(pet.id);
      let rig = this.rigs.get(pet.id);
      if (rig && rig.look !== lookOf(pet)) {
        this.drop(pet.id);
        rig = undefined;
      }
      if (!rig) {
        rig = buildPet(pet);
        this.rigs.set(pet.id, rig);
        this.group.add(rig.root);
      }
      this.pose(rig, pet, dt, elapsed + i * 1.7);
    }
    for (const id of [...this.rigs.keys()]) if (!live.has(id)) this.drop(id);
  }

  private pose(r: Rig, pet: Pet, dt: number, t: number) {
    r.root.visible = !pet.away;
    const s = pet.kind === 'dog' ? 1 : 0.78;
    const jump = Math.hypot(pet.x - r.x, pet.z - r.z);
    const k = jump > 3 ? 1 : 1 - Math.exp(-dt * 9);
    const [oldX, oldZ] = [r.x, r.z];
    r.x += (pet.x - r.x) * k;
    r.z += (pet.z - r.z) * k;
    const turn = Math.atan2(Math.sin(pet.rot - r.rot), Math.cos(pet.rot - r.rot));
    r.rot += turn * (1 - Math.exp(-dt * 10));
    liftPoint(r.root.position.set(r.x, 0.03 + this.climb(r.x, r.z), r.z));
    if (isUp(r.x) && !this.upstairs) r.root.visible = false;
    r.root.rotation.y = r.rot;
    const walking = pet.path.length > 0;
    const act: PetActId = walking ? 'walk' : (pet.act?.id ?? 'stand');
    if (r.real) {
      if (act === 'trick' && Math.floor(t / 2.2) % Math.max(1, Math.floor(pet.tricks)) === 2) r.root.rotation.y = r.rot + t * 5;
      // On the cushion, not in it
      if (act === 'sleep' && pet.act?.furnitureId) r.root.position.y += 0.05;
      r.real.update(act, dt, t, jump > 3 ? 0 : Math.hypot(r.x - oldX, r.z - oldZ), pet.tricks);
      return;
    }
    r.stride += dt * (walking ? 13 : 0);

    let y = 0.27 * s;
    let pitch = 0;
    let roll = 0;
    let headPitch = Math.sin(t * 0.8) * 0.06;
    let headTurn = Math.sin(t * 0.45) * 0.25;
    const legs = [0, 0, 0, 0];
    let legScale = 1;
    let tail = pet.kind === 'dog' ? -0.75 : -0.35;
    let wag = Math.sin(t * (pet.kind === 'dog' ? 9 : 1.6)) * (pet.kind === 'dog' ? 0.4 : 0.2);
    if (act === 'walk') {
      const a = Math.sin(r.stride) * 0.55;
      legs[0] = legs[3] = a;
      legs[1] = legs[2] = -a;
      y += Math.abs(Math.sin(r.stride)) * 0.014;
      headTurn = 0;
    } else if (act === 'sit') {
      pitch = -0.52;
      y = 0.225 * s;
      legs[0] = legs[1] = 0.52;
      legs[2] = legs[3] = -0.75;
      headPitch += 0.42;
    } else if (act === 'sleep') {
      y = 0.115 * s + Math.sin(t * 1.4) * 0.006;
      roll = 0.24;
      legs[0] = legs[1] = -1.35;
      legs[2] = legs[3] = 1.35;
      legScale = 0.75;
      headPitch = 0.75;
      headTurn = 0.7;
      tail = -1.45;
      wag = 1.1;
    } else if (act === 'eat') {
      pitch = 0.24;
      y = 0.235 * s;
      legs[0] = legs[1] = -0.5;
      headPitch = 0.85 + Math.sin(t * 7) * 0.12;
      headTurn = 0;
    } else if (act === 'play') {
      const hop = Math.abs(Math.sin(t * 5));
      y += hop * 0.09;
      pitch = Math.sin(t * 5) * 0.16;
      legs[0] = legs[1] = -hop * 0.7;
      legs[2] = legs[3] = hop * 0.6;
      wag = Math.sin(t * 14) * 0.7;
    } else if (act === 'trick') {
      const phase = Math.floor(t / 2.2) % Math.max(1, Math.floor(pet.tricks));
      pitch = phase === 2 ? 0 : -0.52;
      y = phase === 2 ? 0.27 * s : 0.225 * s;
      if (phase === 2) r.root.rotation.y = r.rot + t * 5;
      else {
        legs[0] = 0.52;
        legs[1] = phase === 1 ? -1.3 + Math.sin(t * 6) * 0.15 : 0.52;
        legs[2] = legs[3] = -0.75;
        headPitch += 0.42;
      }
      wag = Math.sin(t * 14) * 0.6;
    }
    const e = 1 - Math.exp(-dt * 11);
    r.body.position.y += (y - r.body.position.y) * e;
    r.body.rotation.x += (pitch - r.body.rotation.x) * e;
    r.body.rotation.z += (roll - r.body.rotation.z) * e;
    r.head.rotation.x += (headPitch - r.head.rotation.x) * e;
    r.head.rotation.y += (headTurn - r.head.rotation.y) * e;
    r.legs.forEach((leg, i) => {
      leg.rotation.x += (legs[i] - leg.rotation.x) * (act === 'walk' ? 1 : e);
      leg.scale.y += (legScale - leg.scale.y) * e;
    });
    r.tail.rotation.x += (tail - r.tail.rotation.x) * e;
    r.tail.rotation.z = wag;
  }

  private drop(id: string) {
    const rig = this.rigs.get(id);
    if (!rig) return;
    this.group.remove(rig.root);
    rig.real?.dispose();
    if (rig.real) rig.root.remove(rig.real.group);
    rig.root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      (o.material as THREE.Material).dispose();
    });
    this.rigs.delete(id);
  }
}
