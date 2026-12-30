import * as THREE from 'three';
import type { WallSegment } from '../types/game';
import { isUp } from '../engine/levels';

/** Flags and little lights along the inner walls on a family holiday */
const MAX = 900;
const FLAGS = 4;
const COLORS = ['#f0616d', '#f7b538', '#4fb3a5', '#5b8fd9', '#f7f3ea'].map((c) => new THREE.Color(c));
const GLOW = ['#ffd98a', '#ffe9bd', '#ffc56b'].map((c) => new THREE.Color(c));

const flagShape = () => {
  const s = new THREE.Shape();
  s.moveTo(-0.095, 0);
  s.lineTo(0.095, 0);
  s.lineTo(0, -0.2);
  s.closePath();
  return new THREE.ShapeGeometry(s);
};

export class Garlands {
  readonly group = new THREE.Group();
  private flags = new THREE.InstancedMesh(flagShape(), new THREE.MeshStandardMaterial({ side: THREE.DoubleSide, roughness: 0.9 }), MAX);
  private bulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.022, 8, 6), new THREE.MeshBasicMaterial({ toneMapped: false }), MAX);
  private rope = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.007, 0.007, 1, 5).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#d8c7a4', roughness: 1 }), MAX);
  private key = '';
  private pose = new THREE.Object3D();

  constructor() {
    this.group.add(this.flags, this.bulbs, this.rope);
    for (const m of [this.flags, this.bulbs, this.rope]) {
      m.frustumCulled = false;
      m.count = 0;
      m.raycast = () => {};
    }
    this.group.visible = false;
  }

  /** `tall`: walls standing at full height right now; `sig` changes whenever they do */
  update(on: boolean, walls: WallSegment[], floor: Record<string, unknown>, tall: Set<string>, sig: string) {
    this.group.visible = on;
    if (!on || sig === this.key) return;
    this.key = sig;
    let n = 0;
    const { pose } = this;
    for (const w of walls) {
      if (!tall.has(w.id) || isUp(w.x)) continue;
      const h = w.orientation === 'h';
      for (const side of [-1, 1]) {
        const cell = h ? `${w.x},${w.z + (side < 0 ? -1 : 0)}` : `${w.x + (side < 0 ? -1 : 0)},${w.z}`;
        if (!floor[cell]) continue;
        const turn = h ? (side > 0 ? 0 : Math.PI) : side > 0 ? Math.PI / 2 : -Math.PI / 2;
        for (let i = 0; i < FLAGS && n < MAX; i++) {
          const t = (i + 0.5) / FLAGS;
          const at = (u: number, y: number, off: number) => pose.position.set(h ? w.x + u : w.x + side * off, y, h ? w.z + side * off : w.z + u);
          const sag = (u: number) => 2.27 - 0.13 * (1 - (2 * u - 1) ** 2);
          at(t, sag(t), 0.095);
          pose.scale.setScalar(1);
          pose.rotation.set(0, turn, 0);
          pose.updateMatrix();
          this.flags.setMatrixAt(n, pose.matrix);
          this.flags.setColorAt(n, COLORS[(i + w.x + w.z + 40) % COLORS.length]);
          const [u0, u1] = [i / FLAGS, (i + 1) / FLAGS];
          at((u0 + u1) / 2, (sag(u0) + sag(u1)) / 2, 0.092);
          const rise = Math.atan2(sag(u1) - sag(u0), 1 / FLAGS);
          pose.rotation.set(0, h ? 0 : -Math.PI / 2, rise);
          pose.scale.set(1.04 / FLAGS / Math.cos(rise), 1, 1);
          pose.updateMatrix();
          this.rope.setMatrixAt(n, pose.matrix);
          at(u0, sag(u0) - 0.015, 0.1);
          pose.rotation.set(0, 0, 0);
          pose.scale.setScalar(1);
          pose.updateMatrix();
          this.bulbs.setMatrixAt(n, pose.matrix);
          this.bulbs.setColorAt(n, GLOW[(i + w.x + w.z + 40) % GLOW.length]);
          n++;
        }
      }
    }
    for (const m of [this.flags, this.bulbs, this.rope]) {
      m.count = n;
      m.instanceMatrix.needsUpdate = true;
      if (m.instanceColor) m.instanceColor.needsUpdate = true;
    }
  }
}
