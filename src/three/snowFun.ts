/** What is made in the snow: snowmen, also half finished, and the pictures of angels on the ground */
import * as THREE from 'three';
import type { SnowAngel, Snowman } from '../types/game';

/** A snowman or an angel somebody is busy with, 0..1 */
export interface SnowWork {
  x: number;
  z: number;
  u: number;
  rot?: number;
  size?: number;
}

const std = (color: string, roughness = 0.9) => new THREE.MeshStandardMaterial({ color, roughness });
const HATS = ['#3b4252', '#b5333f', '#d9a441', '#3f6fae'];
const SCARVES = ['#b5455a', '#e0a12e', '#2f7f6f', '#c8452e'];

interface Man {
  group: THREE.Group;
  balls: THREE.Mesh[];
  /** Nose, eyes, hat: the last to come */
  trim: THREE.Group;
}

const MATS = { snow: std('#f5f9fc'), coal: std('#23272e', 0.8), carrot: std('#e8833a', 0.7), wood: std('#6b4a30'), white: std('#f2efe6', 0.95) };
const BALLS: Array<[r: number, y: number]> = [
  [0.32, 0.27],
  [0.23, 0.7],
  [0.17, 1.03],
];

/** Four of them, each with a hat and a scarf of its own */
function buildMan(look: number): Man {
  const group = new THREE.Group();
  const trim = new THREE.Group();
  const add = (to: THREE.Group, geo: THREE.BufferGeometry, m: THREE.Material, x: number, y: number, z: number) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = o.receiveShadow = true;
    to.add(o);
    return o;
  };
  const balls = BALLS.map(([r, y]) => add(group, new THREE.SphereGeometry(r, 22, 16), MATS.snow, 0, y, 0));
  const wool = std(SCARVES[look % SCARVES.length], 0.95);
  const hat = std(HATS[look % HATS.length], look === 2 ? 0.95 : 0.85);
  add(trim, new THREE.TorusGeometry(0.16, 0.045, 10, 22).rotateX(Math.PI / 2), wool, 0, 0.88, 0);
  add(trim, new THREE.BoxGeometry(0.07, 0.24, 0.025), wool, 0.09, 0.76, 0.205).rotation.set(-0.12, 0.3, 0.1);
  add(trim, new THREE.ConeGeometry(0.03, 0.17, 8).rotateX(Math.PI / 2), MATS.carrot, 0, 1.02, 0.23);
  for (const x of [-0.06, 0.06]) add(trim, new THREE.SphereGeometry(0.02, 8, 8), MATS.coal, x, 1.08, 0.15);
  // A smile of little coals
  for (const a of [-0.9, -0.45, 0, 0.45, 0.9]) add(trim, new THREE.SphereGeometry(0.011, 6, 6), MATS.coal, 0.075 * Math.sin(a), 0.985 - 0.03 * Math.cos(a), 0.156);
  for (const y of [0.62, 0.74]) add(trim, new THREE.SphereGeometry(0.022, 8, 8), MATS.coal, 0, y, 0.225);
  for (const s of [-1, 1]) {
    add(trim, new THREE.CylinderGeometry(0.012, 0.016, 0.42, 6), MATS.wood, s * 0.36, 0.8, 0).rotation.z = s * -1.0;
    add(trim, new THREE.CylinderGeometry(0.007, 0.01, 0.12, 5), MATS.wood, s * 0.49, 0.92, 0.02).rotation.z = s * -0.2;
  }
  if (look === 0) {
    // A bucket
    add(trim, new THREE.CylinderGeometry(0.1, 0.145, 0.2, 18), hat, 0.02, 1.25, -0.01).rotation.z = -0.12;
  } else if (look === 2) {
    // A straw hat with a red ribbon
    add(trim, new THREE.CylinderGeometry(0.24, 0.25, 0.018, 24), hat, 0, 1.14, 0);
    add(trim, new THREE.SphereGeometry(0.13, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.15, 0);
    add(trim, new THREE.CylinderGeometry(0.133, 0.133, 0.035, 20), wool, 0, 1.168, 0);
  } else {
    // A knitted cap with a pompon
    add(trim, new THREE.SphereGeometry(0.165, 18, 10, 0, Math.PI * 2, 0, Math.PI / 2), hat, 0, 1.09, -0.015);
    add(trim, new THREE.TorusGeometry(0.155, 0.032, 8, 22).rotateX(Math.PI / 2), MATS.white, 0, 1.115, -0.015);
    add(trim, new THREE.SphereGeometry(0.05, 12, 10), MATS.white, 0, 1.28, -0.015);
  }
  group.add(trim);
  return { group, balls, trim };
}

/** Ball after ball grows, then comes the face */
function grow(man: Man, u: number) {
  man.balls.forEach((b, i) => {
    const k = Math.max(0, Math.min(1, (u - i * 0.29) / 0.29));
    b.visible = k > 0;
    const s = 0.25 + 0.75 * k;
    b.scale.setScalar(s);
    // Stays on what it lies on
    b.position.y = BALLS[i][1] - BALLS[i][0] * (1 - s) * 0.85;
  });
  man.trim.visible = u >= 0.88;
}

/** Seen from above, the head at the top: 256 px for 2 m */
function angelPicture(): THREE.CanvasTexture {
  const c = document.createElement('canvas');
  c.width = c.height = 256;
  const g = c.getContext('2d')!;
  const [m, px] = [128, 128];
  const shape = (grow: number) => {
    g.beginPath();
    // Skirt
    g.moveTo(m, m - 0.12 * px);
    g.arc(m, m - 0.06 * px, 0.76 * px + grow, Math.PI / 2 - 0.42, Math.PI / 2 + 0.42);
    g.closePath();
    // Wings
    for (const s of [-1, 1]) {
      const [x, y] = [m + s * 0.12 * px, m - 0.36 * px];
      g.moveTo(x, y);
      const [low, top] = [1.18, -1.05];
      if (s > 0) g.arc(x, y, 0.55 * px + grow, top, low);
      else g.arc(x, y, 0.55 * px + grow, Math.PI - low, Math.PI - top);
      g.closePath();
    }
    g.roundRect(m - 0.17 * px - grow, m - 0.5 * px - grow, 0.34 * px + 2 * grow, 0.72 * px + 2 * grow, 0.12 * px);
    g.moveTo(m + 0.15 * px, m - 0.63 * px);
    g.arc(m, m - 0.63 * px, 0.15 * px + grow, 0, Math.PI * 2);
  };
  // A bright rim of pushed-up snow, inside it the shade
  g.filter = 'blur(2px)';
  g.fillStyle = 'rgba(255,255,255,0.95)';
  shape(5);
  g.fill('nonzero');
  g.fillStyle = '#a9bfd6';
  shape(0);
  g.fill('nonzero');
  g.filter = 'blur(5px)';
  g.fillStyle = 'rgba(214,227,240,0.75)';
  shape(-7);
  g.fill('nonzero');
  g.filter = 'none';
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  return t;
}

export class SnowFun {
  readonly group = new THREE.Group();
  private men = new Map<string, Man>();
  private angels: THREE.Mesh[] = [];
  private plane?: THREE.BufferGeometry;
  private picture?: THREE.Texture;

  update(men: Snowman[], angels: SnowAngel[], building: SnowWork[], drawing: SnowWork[]) {
    const seen = new Set<string>();
    const show = (key: string, look: number, x: number, z: number, u: number) => {
      seen.add(key);
      let man = this.men.get(key);
      if (!man) {
        man = buildMan(look);
        this.men.set(key, man);
        this.group.add(man.group);
      }
      man.group.position.set(x, 0, z);
      // Not all of them look the same way
      man.group.rotation.y = Math.sin(x * 12.9 + z * 78.2) * 0.5;
      if (man.group.userData.u !== u) grow(man, (man.group.userData.u = u));
    };
    for (const m of men) show(m.id, m.look, m.x, m.z, 1);
    for (const w of building) if (!men.some((m) => Math.hypot(m.x - w.x, m.z - w.z) < 0.5)) show(`work ${w.x} ${w.z}`, 1, w.x, w.z, Math.min(0.87, w.u));
    for (const [key, man] of this.men) {
      if (seen.has(key)) continue;
      this.group.remove(man.group);
      // The materials of a hat and a scarf belong to this one alone
      man.group.traverse((o) => {
        const mesh = o as THREE.Mesh;
        mesh.geometry?.dispose();
        if (mesh.material && !Object.values(MATS).includes(mesh.material as THREE.MeshStandardMaterial)) (mesh.material as THREE.Material).dispose();
      });
      this.men.delete(key);
    }

    const all = [...angels.map((a) => ({ ...a, u: 1 })), ...drawing];
    all.forEach((a, i) => {
      let one = this.angels[i];
      if (!one) {
        this.plane ??= new THREE.PlaneGeometry(2, 2).rotateX(-Math.PI / 2);
        this.picture ??= angelPicture();
        one = new THREE.Mesh(this.plane, new THREE.MeshStandardMaterial({ map: this.picture, transparent: true, depthWrite: false, roughness: 0.95 }));
        one.receiveShadow = true;
        this.angels.push(one);
        this.group.add(one);
      }
      one.visible = a.u > 0;
      one.position.set(a.x, 0.036 + i * 0.0008, a.z);
      one.rotation.y = a.rot ?? 0;
      one.scale.setScalar(a.size ?? 1);
      (one.material as THREE.MeshStandardMaterial).opacity = 0.95 * a.u;
    });
    for (let i = all.length; i < this.angels.length; i++) this.angels[i].visible = false;
  }

  /** The finished snowman under the finger */
  hit(ray: THREE.Raycaster): { x: number; z: number; distance: number } | null {
    let best: { x: number; z: number; distance: number } | null = null;
    for (const [key, { group }] of this.men) {
      if (key.startsWith('work')) continue;
      const h = ray.intersectObject(group, true)[0];
      if (h && (!best || h.distance < best.distance)) best = { x: group.position.x, z: group.position.z, distance: h.distance };
    }
    return best;
  }
}
