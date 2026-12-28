import * as THREE from 'three';
import { isUp } from '../engine/levels';
import { liftPoint } from './upperFloor';
import { buildSnowman } from './season';
import { GameState, HomeMess } from '../types/game';

const FLAMES = 9;
const PUFFS = 5;

/** Dirt, puddles and flames lying or burning in the home */
export class HomeEffects {
  readonly group = new THREE.Group();
  private mess = new THREE.Group();
  private fire = new THREE.Group();
  private flames: THREE.Mesh[] = [];
  private puffs: THREE.Mesh[] = [];
  private shown: HomeMess[] | undefined;
  private disc = new THREE.CircleGeometry(1, 22).rotateX(-Math.PI / 2);
  private crumb = new THREE.IcosahedronGeometry(0.018, 0);
  private mats = {
    dirt: new THREE.MeshStandardMaterial({ color: '#5a4330', transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }),
    crumbs: new THREE.MeshStandardMaterial({ color: '#c08a4a', roughness: 0.9 }),
    puddle: new THREE.MeshStandardMaterial({
      color: '#8fc7e8',
      transparent: true,
      opacity: 0.55,
      roughness: 0.08,
      metalness: 0.1,
      depthWrite: false,
    }),
    ash: new THREE.MeshStandardMaterial({ color: '#2b2724', transparent: true, opacity: 0.8, roughness: 1, depthWrite: false }),
  };

  constructor() {
    const hot = ['#ffd166', '#ff9f1c', '#f3722c'].map(
      (c) => new THREE.MeshBasicMaterial({ color: c, transparent: true, opacity: 0.88, depthWrite: false })
    );
    const cone = new THREE.ConeGeometry(0.13, 0.55, 9).translate(0, 0.27, 0);
    for (let i = 0; i < FLAMES; i++) {
      const f = new THREE.Mesh(cone, hot[i % 3]);
      const a = i * 2.4;
      const r = 0.08 + (i / FLAMES) * 0.3;
      f.position.set(Math.cos(a) * r, 0, Math.sin(a) * r);
      this.flames.push(f);
      this.fire.add(f);
    }
    const puff = new THREE.IcosahedronGeometry(0.16, 1);
    for (let i = 0; i < PUFFS; i++) {
      const m = new THREE.Mesh(
        puff,
        new THREE.MeshStandardMaterial({ color: '#5b5f66', transparent: true, opacity: 0.35, roughness: 1, depthWrite: false })
      );
      this.puffs.push(m);
      this.fire.add(m);
    }
    this.fire.visible = false;
    this.snowman.visible = false;
    this.group.add(this.mess, this.fire, this.snowman);
  }

  private snowman = buildSnowman();

  setSnowman(at: { x: number; z: number } | undefined) {
    this.snowman.visible = Boolean(at);
    if (at) this.snowman.position.set(at.x, 0, at.z);
  }

  update(mess: HomeMess[] | undefined, fire: GameState['fire'], elapsed: number, upstairs = true) {
    if (mess !== this.shown) {
      this.shown = mess;
      this.mess.clear();
      for (const m of mess ?? []) this.mess.add(this.patch(m));
    }
    for (const g of this.mess.children) g.visible = upstairs || !g.userData.upstairs;
    this.fire.visible = Boolean(fire) && (upstairs || !isUp(fire!.x));
    if (!fire) return;
    const size = 0.45 + (fire.power / 100) * 0.95;
    liftPoint(this.fire.position.set(fire.x, 0.55, fire.z));
    this.flames.forEach((f, i) => {
      const beat = Math.sin(elapsed * (7 + i) + i * 1.7) * 0.5 + 0.5;
      f.scale.set(size * (0.8 + beat * 0.3), size * (0.75 + beat * 0.8), size * (0.8 + beat * 0.3));
      f.rotation.z = Math.sin(elapsed * 5 + i) * 0.16;
    });
    this.puffs.forEach((m, i) => {
      const t = (elapsed * 0.45 + i / PUFFS) % 1;
      m.position.set(Math.sin(i * 2 + elapsed) * 0.18, 0.5 * size + t * 1.5, Math.cos(i * 3 + elapsed) * 0.18);
      m.scale.setScalar(size * (0.5 + t * 1.3));
      (m.material as THREE.MeshStandardMaterial).opacity = 0.4 * (1 - t);
    });
  }

  private patch(m: HomeMess): THREE.Group {
    const g = new THREE.Group();
    // The same spot always looks the same
    let seed = 0;
    for (const c of m.id) seed = (seed * 31 + c.charCodeAt(0)) >>> 0;
    const rnd = () => (seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296;
    const blobs = m.kind === 'crumbs' ? 9 : m.kind === 'dirt' ? 6 : 5;
    for (let i = 0; i < blobs; i++) {
      const a = rnd() * Math.PI * 2;
      const r = rnd() * (m.kind === 'ash' ? 0.3 : 0.24);
      const one = new THREE.Mesh(m.kind === 'crumbs' ? this.crumb : this.disc, this.mats[m.kind]);
      const s = m.kind === 'crumbs' ? 1 + rnd() : m.kind === 'dirt' ? 0.06 + rnd() * 0.12 : 0.13 + rnd() * 0.14;
      one.scale.set(s, m.kind === 'crumbs' ? s : 1, s * (0.7 + rnd() * 0.5));
      one.position.set(Math.cos(a) * r, 0.012 + i * 0.0012, Math.sin(a) * r);
      one.receiveShadow = true;
      g.add(one);
    }
    liftPoint(g.position.set(m.x, 0.035, m.z));
    g.userData.upstairs = isUp(m.x);
    return g;
  }
}
