import * as THREE from 'three';

export interface Throw {
  from: { x: number; y: number; z: number };
  to: { x: number; y: number; z: number };
  /** 0..1 on its way, up to 1.6 the splash */
  u: number;
  water: boolean;
}
export interface WeatherFrame {
  rain: boolean;
  /** 0..1 */
  puddles: number;
  spots: Array<{ x: number; z: number; size: number }>;
  throws: Throw[];
  /** Somebody landing in a puddle: seconds since */
  splashes: Array<{ x: number; z: number; since: number }>;
  /** Mouths in the frost, `u` 0..1 of a breath */
  breaths: Array<{ x: number; y: number; z: number; u: number }>;
  elapsed: number;
}

const DROPS = 9;

/** Puddles, rings of raindrops, snowballs, splashes and breath in the cold */
export class WeatherFx {
  readonly group = new THREE.Group();
  private readonly puddles = new THREE.Group();
  private readonly rings: THREE.Mesh[] = [];
  private readonly balls: THREE.Mesh[] = [];
  private readonly drops: THREE.InstancedMesh;
  private readonly puffs: THREE.Sprite[] = [];
  private shown: WeatherFrame['spots'] | null = null;
  private readonly water = new THREE.MeshStandardMaterial({ color: '#6f8fa3', roughness: 0.06, metalness: 0.25, transparent: true, opacity: 0.7, depthWrite: false });
  private readonly ring = new THREE.MeshBasicMaterial({ color: '#eaf6ff', transparent: true, opacity: 0.4, depthWrite: false });
  private readonly snow = new THREE.MeshStandardMaterial({ color: '#f7fbff', roughness: 0.9 });
  private readonly balloon = new THREE.MeshStandardMaterial({ color: '#38a3e8', roughness: 0.2 });
  private readonly m = new THREE.Matrix4();

  constructor() {
    this.drops = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 6, 5), new THREE.MeshStandardMaterial({ color: '#d9efff', roughness: 0.3 }), DROPS * 6);
    this.drops.count = 0;
    this.drops.frustumCulled = false;
    this.group.add(this.puddles, this.drops);
  }

  private lay(spots: WeatherFrame['spots']) {
    this.shown = spots;
    for (const o of this.puddles.children) (o as THREE.Mesh).geometry.dispose();
    this.puddles.clear();
    this.rings.length = 0;
    spots.forEach((s, i) => {
      // An uneven edge
      const shape = new THREE.Shape();
      for (let k = 0; k <= 28; k++) {
        const a = (k / 28) * Math.PI * 2;
        const r = s.size * (1 + 0.16 * Math.sin(a * 2 + i) + 0.1 * Math.sin(a * 3 + i * 2.3));
        if (k) shape.lineTo(Math.cos(a) * r * 1.25, Math.sin(a) * r);
        else shape.moveTo(Math.cos(a) * r * 1.25, Math.sin(a) * r);
      }
      const p = new THREE.Mesh(new THREE.ShapeGeometry(shape).rotateX(-Math.PI / 2), this.water);
      p.position.set(s.x, 0.022, s.z);
      p.renderOrder = 1;
      this.puddles.add(p);
      for (let k = 0; k < 2; k++) {
        const ring = new THREE.Mesh(new THREE.RingGeometry(0.85, 1, 20).rotateX(-Math.PI / 2), this.ring);
        ring.renderOrder = 2;
        this.rings.push(ring);
        this.puddles.add(ring);
      }
    });
  }

  update(f: WeatherFrame) {
    this.puddles.visible = f.puddles > 0.02;
    if (this.puddles.visible) {
      if (f.spots !== this.shown) this.lay(f.spots);
      this.water.opacity = 0.72 * Math.min(1, f.puddles * 1.5);
      this.rings.forEach((r, i) => {
        r.visible = f.rain;
        const s = f.spots[Math.floor(i / 2)];
        const t = f.elapsed * 1.15 + i * 0.37;
        const n = Math.floor(t);
        const u = t - n;
        const spread = s.size * 0.55;
        r.position.set(s.x + Math.sin(n * 12.9 + i) * spread, 0.028, s.z + Math.cos(n * 7.7 + i * 3) * spread * 0.8);
        r.scale.setScalar(0.015 + 0.15 * u);
      });
    }

    f.throws.forEach((t, i) => {
      let b = this.balls[i];
      if (!b) {
        b = new THREE.Mesh(new THREE.SphereGeometry(0.055, 12, 10), this.snow);
        b.castShadow = true;
        this.balls.push(b);
        this.group.add(b);
      }
      b.material = t.water ? this.balloon : this.snow;
      b.visible = t.u >= 0 && t.u < 1;
      b.position.set(t.from.x + (t.to.x - t.from.x) * t.u, t.from.y + (t.to.y - t.from.y) * t.u + Math.sin(t.u * Math.PI) * 0.45, t.from.z + (t.to.z - t.from.z) * t.u);
    });
    for (let i = f.throws.length; i < this.balls.length; i++) this.balls[i].visible = false;

    // What flies apart when something lands
    let n = 0;
    const burst = (x: number, y: number, z: number, s: number, power: number) => {
      for (let k = 0; k < DROPS && n < DROPS * 6; k++) {
        const a = k * 2.4;
        const out = power * (0.6 + ((k * 7) % 5) / 8) * s;
        const h = y + power * (1.5 + (k % 3) * 0.5) * s - 4.9 * s * s;
        if (h > 0) this.drops.setMatrixAt(n++, this.m.makeTranslation(x + Math.cos(a) * out, h, z + Math.sin(a) * out));
      }
    };
    for (const t of f.throws) if (t.u >= 1 && t.u < 1.8) burst(t.to.x, t.to.y, t.to.z, (t.u - 1) * 0.7, 0.8);
    for (const s of f.splashes) if (s.since >= 0 && s.since < 0.6) burst(s.x, 0.03, s.z, s.since, 1.25);
    this.drops.count = n;
    if (n) this.drops.instanceMatrix.needsUpdate = true;

    f.breaths.forEach((b, i) => {
      let p = this.puffs[i];
      if (!p) {
        p = new THREE.Sprite(new THREE.SpriteMaterial({ map: puff(), color: '#ffffff', transparent: true, depthWrite: false }));
        this.puffs.push(p);
        this.group.add(p);
      }
      p.visible = true;
      p.position.set(b.x, b.y + b.u * 0.12, b.z);
      p.scale.setScalar(0.08 + 0.24 * b.u);
      p.material.opacity = 0.6 * Math.sin(Math.PI * Math.min(1, b.u * 1.05));
    });
    for (let i = f.breaths.length; i < this.puffs.length; i++) this.puffs[i].visible = false;
  }
}

let puffMap: THREE.Texture | undefined;
function puff(): THREE.Texture {
  if (puffMap) return puffMap;
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const g = c.getContext('2d')!;
  const r = g.createRadialGradient(16, 16, 0, 16, 16, 16);
  r.addColorStop(0, 'rgba(255,255,255,0.9)');
  r.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = r;
  g.fillRect(0, 0, 32, 32);
  return (puffMap = new THREE.CanvasTexture(c));
}
