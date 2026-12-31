import * as THREE from 'three';
import { mixer } from '../audio/mixer';
import { LOT } from '../engine/lot';
import { dressed } from '../engine/wardrobe';
import type { Pet, SimAppearance, WeatherType } from '../types/game';
import { buildCar } from './gateVehicles';
import { PetActors } from './pets';
import { buildSimCharacterModel, SimRig, tallness } from './simModel';
import { isRealistic } from './humanData';
import { applyPose, poseFor, strideOf } from './simMotion';
import { holdProp } from './simProps';

/** Somebody of the town who may walk by */
export interface Passer {
  id: string;
  name: string;
  appearance: SimAppearance;
}

interface Walker {
  id: string;
  child: boolean;
  rig: SimRig;
  /** 1 walks towards +x */
  dir: 1 | -1;
  x: number;
  z: number;
  speed: number;
  stride: number;
  seed: number;
  /** 1 walking, 0 standing */
  gait: number;
  turn: number;
  dog?: Pet;
  /** Who walks beside this one */
  leader?: Walker;
}

interface Traffic {
  group: THREE.Group;
  wheels: THREE.Object3D[];
  lamps: THREE.MeshStandardMaterial;
  dir: 1 | -1;
  speed: number;
  heard: boolean;
  on: boolean;
}

const FROM = -32;
const TO = 44;
const BACK_WALK_Z = -2.7;
export const FRONT_WALK_Z = 24.4;
const CAR_FROM = -46;
const CAR_TO = 58;
/** Everybody keeps to the right; the lane next to the front gate belongs to the company cars and the school bus */
const LANES: Array<{ z: number; dir: 1 | -1 }> = [
  { z: -6.9, dir: -1 },
  { z: -4.7, dir: 1 },
  { z: 22.45, dir: 1 },
];
const HURRY: Record<number, number> = { 0: 0, 1: 1, 2: 1.8, 3: 2.6 };
const SIZE: Record<string, number> = { child: 0.72, teen: 0.9, elder: 0.97 };
const COATS: Array<[string, string]> = [
  ['#b9793f', '#f5e6cf'],
  ['#3f3a36', '#d9c7ae'],
  ['#e6d2ad', '#ffffff'],
];
export const UMBRELLAS = ['#c2412d', '#2f6db3', '#e0a526', '#3f8f6b', '#7a4fa3', '#2b3440'];
const rnd = (a: number, b: number) => a + Math.random() * (b - a);
const pick = <T>(list: readonly T[]): T => list[Math.floor(Math.random() * list.length)];

/** People, dogs and cars that pass the house, and the street lamps. Only to look at: the engine does not know them. */
export class StreetLife {
  private readonly group = new THREE.Group();
  private readonly pets = new PetActors();
  private readonly rigs = new Map<string, { key: string; rig: SimRig }>();
  private walkers: Walker[] = [];
  private readonly cars: Traffic[] = [];
  private nextWalk = 0;
  private nextCar = 4;
  private started = false;
  private rain = false;
  private frost = false;
  private holiday = false;
  private readonly held = new Map<string, number>();
  private readonly bulb = new THREE.MeshStandardMaterial({ color: '#fff3d6', emissive: '#ffd58a', emissiveIntensity: 0 });
  private readonly pool: THREE.MeshBasicMaterial;
  private readonly most: number;

  constructor(
    private readonly scene: THREE.Scene,
    private readonly maxAniso: number
  ) {
    this.most = Math.min(window.innerWidth, window.innerHeight) < 600 ? 2 : 3;
    this.pool = new THREE.MeshBasicMaterial({ map: glow(), color: '#ffcf86', transparent: true, opacity: 0, depthWrite: false, blending: THREE.AdditiveBlending });
    this.lamps();
    this.group.add(this.pets.group);
    scene.add(this.group);
  }

  /** The passer-by under the finger */
  hit(ray: THREE.Raycaster): { id: string; distance: number; z: number } | null {
    const found = ray.intersectObjects(
      this.walkers.filter((w) => !w.child).map((w) => w.rig.root),
      true
    )[0];
    if (!found) return null;
    let o: THREE.Object3D | null = found.object;
    while (o && !o.userData.passerId) o = o.parent;
    return o ? { id: o.userData.passerId as string, distance: found.distance, z: o.position.z } : null;
  }

  /** Stops for a moment, looks at the house and waves */
  hold(id: string, seconds: number) {
    this.held.set(id, performance.now() + seconds * 1000);
  }

  update(dt: number, elapsed: number, now: { people: Passer[]; night: number; hour: number; weather: WeatherType; frost: boolean; speed: number; holiday?: boolean }) {
    this.rain = now.weather === 'rain';
    this.frost = now.frost;
    this.holiday = Boolean(now.holiday);
    const step = dt * (HURRY[now.speed] ?? 1);
    this.bulb.emissiveIntensity = now.night * 2.2;
    this.pool.opacity = now.night * 0.5;
    if (step > 0) {
      const wet = now.weather === 'rain' || now.weather === 'snow';
      const busy = now.hour >= 8 && now.hour < 21 ? 1 : now.hour >= 6 && now.hour < 23 ? 0.5 : 0;
      const wanted = Math.round((this.most + (now.holiday ? 1 : 0)) * busy * (wet ? 0.5 : 1));
      if (!this.started) {
        // The street is not empty when the player arrives
        this.started = true;
        for (let i = 0; i < Math.min(2, wanted); i++) this.enter(now.people, rnd(-10, 22));
        this.nextWalk = rnd(5, 12);
      }
      this.nextWalk -= step;
      if (this.nextWalk <= 0) {
        this.nextWalk = rnd(6, 18);
        if (this.walkers.length < wanted) this.enter(now.people);
      }
      this.nextCar -= step;
      if (this.nextCar <= 0) {
        this.nextCar = busy === 1 ? rnd(7, 20) : busy ? rnd(16, 40) : rnd(45, 100);
        this.drive();
      }
    }
    this.walk(dt, step, elapsed, now.people);
    for (const c of this.cars) {
      c.lamps.emissiveIntensity = now.night * 1.6;
      if (!c.on || step === 0) continue;
      const by = c.speed * step;
      c.group.position.x += c.dir * by;
      for (const w of c.wheels) w.rotation.z += by / 0.25;
      const x = c.group.position.x;
      if (!c.heard && Math.abs(x - 6) < 16) {
        c.heard = true;
        mixer.shot('car', { bus: 'world', gain: 0.28, rate: 1.15 });
      }
      if (x < CAR_FROM || x > CAR_TO) c.on = c.group.visible = false;
    }
  }

  private walk(dt: number, step: number, elapsed: number, people: Passer[]) {
    const ms = performance.now();
    for (const w of this.walkers) {
      const lead = w.leader ?? w;
      const stands = (this.held.get(lead.id) ?? 0) > ms;
      if (step > 0 || stands) w.gait += ((stands ? 0 : 1) - w.gait) * (1 - Math.exp(-dt * 7));
      const by = lead.speed * lead.gait * step;
      w.x += w.dir * by;
      const size = (SIZE[w.rig.root.userData.age as string] ?? 1) * (w.rig.root.userData.tall as number);
      const pace = (lead.speed * lead.gait) / size;
      w.stride = (w.stride + by / size / strideOf(pace)) % 1000;
      const ahead = (w.dir * Math.PI) / 2;
      const house = w.z < 0 ? 0 : Math.PI;
      const to = stands ? house : ahead;
      w.turn += Math.atan2(Math.sin(to - w.turn), Math.cos(to - w.turn)) * (1 - Math.exp(-dt * 6));
      w.rig.root.position.set(w.x, 0.04, w.z);
      w.rig.root.rotation.y = w.turn;
      if (step > 0 || stands) {
        const pose = poseFor(stands ? (w.gait < 0.3 ? 'wave' : 'idle') : 'walk', {
          t: elapsed,
          seed: w.seed,
          scale: size,
          since: 1,
          seat: null,
          pan: null,
          work: { y: 1, z: 0.4 },
          walk: { phase: w.stride, speed: pace, blend: w.gait },
          age: w.rig.root.userData.age as string,
          gendered: false,
          watching: false,
          carry: 'none',
          sleep: { side: 0, turning: 0, breath: 0, curled: false },
          canvas: 1.2,
          other: 1,
          toddlerWalk: 5,
          umbrella: this.rain,
        });
        holdProp(w.rig, pose.prop, UMBRELLAS[Math.floor(w.seed * 7) % UMBRELLAS.length]);
        applyPose(w.rig, pose, Math.min(dt, 0.05), { scale: size, slowTurn: false });
      }
      if (w.dog) {
        w.dog.x = w.x + w.dir * 0.75;
        w.dog.z = w.z + 0.42;
        w.dog.rot = ahead;
        w.dog.path = stands ? [] : [{ x: 0, z: 0 }];
        w.dog.act = stands ? { id: 'sit', until: 0 } : null;
      }
    }
    // Whoever has gone in, or reached the end of the street, is no longer here
    const gone = this.walkers.filter((w) => {
      const lead = w.leader ?? w;
      return w.x < FROM - 2 || w.x > TO + 2 || !people.some((p) => p.id === lead.id);
    });
    if (gone.length) {
      for (const w of gone) this.group.remove(w.rig.root);
      this.walkers = this.walkers.filter((w) => !gone.includes(w));
      this.tidy();
    }
    this.pets.update(
      this.walkers.flatMap((w) => w.dog ?? []),
      step,
      elapsed
    );
  }

  private enter(people: Passer[], x?: number) {
    const free = people.filter((p) => !this.walkers.some((w) => w.id === p.id));
    const grown = free.filter((p) => p.appearance.ageGroup !== 'child');
    if (!grown.length) return;
    const dir = pick([1, -1] as const);
    const row = Math.random() < 0.65 ? BACK_WALK_Z : FRONT_WALK_Z;
    const lead = this.person(pick(grown), dir, x ?? (dir > 0 ? FROM : TO), row + dir * 0.36);
    this.walkers.push(lead);
    const kids = free.filter((p) => p.appearance.ageGroup === 'child');
    const luck = Math.random();
    if (luck < 0.25 && kids.length) {
      const kid = this.person(pick(kids), dir, lead.x - dir * 0.15, lead.z - dir * 0.6);
      kid.leader = lead;
      kid.child = true;
      lead.speed = 1;
      this.walkers.push(kid);
    } else if (luck < 0.55) {
      const [coat, mark] = pick(COATS);
      lead.dog = {
        id: `street_${lead.id}`, kind: 'dog', name: '', coat, mark, bond: {}, tricks: 0,
        needs: { food: 100, fun: 100, love: 100, rest: 100 },
        x: lead.x + dir * 0.75, z: lead.z + 0.42, rot: lead.turn, path: [], act: null,
      };
    }
  }

  private person(p: Passer, dir: 1 | -1, x: number, z: number): Walker {
    const appearance = this.frost ? dressed(p.appearance, 'winter') : this.holiday ? dressed(p.appearance, 'party') : p.appearance;
    const key = JSON.stringify(appearance) + isRealistic(appearance);
    let kept = this.rigs.get(p.id);
    if (kept?.key !== key) {
      if (kept) free(kept.rig.root);
      const rig = buildSimCharacterModel(appearance, this.maxAniso);
      rig.marker.visible = false;
      const blob = new THREE.Mesh(new THREE.CircleGeometry(0.3, 20), new THREE.MeshBasicMaterial({ color: '#000000', transparent: true, opacity: 0.22, depthWrite: false }));
      rig.root.traverse((o) => (o.castShadow = false));
      blob.rotation.x = -Math.PI / 2;
      blob.position.y = 0.006;
      // Thin people far away are hard to tap
      const tap = new THREE.Mesh(new THREE.BoxGeometry(0.9, 2, 0.9), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
      tap.position.y = 1;
      rig.root.add(blob, tap);
      rig.root.userData = { passerId: p.id, age: p.appearance.ageGroup ?? 'adult', tall: tallness(p.appearance) };
      kept = { key, rig };
      this.rigs.set(p.id, kept);
    }
    this.group.add(kept.rig.root);
    return { id: p.id, child: false, rig: kept.rig, dir, x, z, speed: rnd(1.1, 1.4), stride: rnd(0, 1), seed: rnd(0, 9), gait: 1, turn: (dir * Math.PI) / 2 };
  }

  /** A few people stay ready for the next walk, the others are taken apart */
  private tidy() {
    for (const [id, r] of this.rigs) {
      if (this.rigs.size <= this.most + 2) return;
      if (this.walkers.some((w) => w.id === id)) continue;
      free(r.rig.root);
      this.rigs.delete(id);
    }
  }

  private drive() {
    const lane = pick(LANES);
    // Two cars one behind the other would drive into each other
    if (this.cars.some((c) => c.on && c.group.position.z === lane.z)) return;
    let car = this.cars.find((c) => !c.on);
    if (!car) {
      if (this.cars.length >= 3) return;
      const model = buildCar(['#a8483d', '#d8d4c8', '#3d6b8c'][this.cars.length]);
      model.group.traverse((o) => (o.castShadow = false));
      car = { ...model, dir: 1, speed: 0, heard: false, on: false };
      this.cars.push(car);
      this.group.add(model.group);
    }
    Object.assign(car, { dir: lane.dir, speed: rnd(7, 9.5), heard: false, on: true });
    car.group.visible = true;
    car.group.rotation.y = lane.dir > 0 ? Math.PI : 0;
    car.group.position.set(lane.dir > 0 ? CAR_FROM : CAR_TO, 0, lane.z);
  }

  private lamps() {
    const metal = new THREE.MeshStandardMaterial({ color: '#2f3a40', roughness: 0.6, metalness: 0.3 });
    const pole = new THREE.CylinderGeometry(0.045, 0.065, 3.3, 10);
    const arm = new THREE.BoxGeometry(0.06, 0.06, 0.9);
    const head = new THREE.BoxGeometry(0.22, 0.09, 0.5);
    const lens = new THREE.BoxGeometry(0.17, 0.02, 0.42);
    const light = new THREE.PlaneGeometry(6.5, 6.5);
    const spots: Array<[number, number, 1 | -1]> = [];
    for (let x = LOT.minX - 19; x <= LOT.maxX + 20; x += 12) spots.push([x, BACK_WALK_Z - 0.72, -1], [x + 6, FRONT_WALK_Z - 0.72, -1]);
    for (const [x, z, out] of spots) {
      const g = new THREE.Group();
      const add = (geo: THREE.BufferGeometry, m: THREE.Material, y: number, dz: number) => {
        const o = new THREE.Mesh(geo, m);
        o.position.set(0, y, dz);
        g.add(o);
        return o;
      };
      add(pole, metal, 1.65, 0);
      add(arm, metal, 3.28, out * 0.42);
      add(head, metal, 3.28, out * 0.95);
      add(lens, this.bulb, 3.225, out * 0.95);
      add(light, this.pool, 0.045, out * 0.9).rotation.x = -Math.PI / 2;
      g.position.set(x, 0, z);
      this.group.add(g);
    }
  }

  dispose() {
    this.pets.update([], 0, 0);
    for (const r of this.rigs.values()) free(r.rig.root);
    this.rigs.clear();
    this.walkers = [];
    free(this.group);
    this.pool.map?.dispose();
    this.scene.remove(this.group);
  }
}

function free(root: THREE.Object3D) {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    o.geometry.dispose();
    for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
  });
}

function glow(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 64;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  r.addColorStop(0, 'rgba(255,255,255,0.8)');
  r.addColorStop(0.5, 'rgba(255,255,255,0.28)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 64, 64);
  return new THREE.CanvasTexture(c);
}
