import * as THREE from 'three';
import { mixer } from '../audio/mixer';

const SPARKS = 96;
const SHELLS = 5;
const LIFE = 2.6;
const RISE = 0.9;
const COLORS = ['#ff6f7d', '#ffc857', '#7fe3d0', '#8fb8ff', '#ffe9c2', '#f79ad3'];

interface Shell {
  born: number;
  at: THREE.Vector3;
  size: number;
  color: THREE.Color;
  heard: boolean;
}

/** Fireworks over the town, always where the player can see them */
export class Fireworks {
  readonly points: THREE.Points;
  private shells: Shell[] = [];
  private next = 0;
  private dirs = Array.from({ length: SPARKS }, (_, i) => {
    // Evenly over a ball, with a little disorder
    const y = 1 - (2 * (i + 0.5)) / SPARKS;
    const a = i * 2.399963;
    const r = Math.sqrt(1 - y * y);
    return new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r).multiplyScalar(0.82 + ((i * 7) % 10) * 0.03);
  });
  private pos = new Float32Array(SPARKS * SHELLS * 3);
  private col = new Float32Array(SPARKS * SHELLS * 3);

  constructor() {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.BufferAttribute(this.pos, 3));
    geo.setAttribute('color', new THREE.BufferAttribute(this.col, 3));
    this.points = new THREE.Points(
      geo,
      new THREE.PointsMaterial({ size: 0.2, map: spark(), vertexColors: true, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false, fog: false })
    );
    this.points.frustumCulled = false;
    this.points.visible = false;
    this.points.raycast = () => {};
  }

  update(on: boolean, elapsed: number, camera: THREE.Camera, target: THREE.Vector3) {
    this.shells = this.shells.filter((s) => elapsed - s.born < RISE + LIFE);
    if (on && elapsed >= this.next && this.shells.length < SHELLS) {
      this.next = elapsed + 0.35 + Math.random() * 0.9;
      // In the upper part of the picture, wherever the camera looks from, and beyond the houses in front
      const far = Math.max(11, camera.position.distanceTo(target) * 0.86);
      const ray = new THREE.Vector3((Math.random() - 0.5) * 1.5, 0.42 + Math.random() * 0.4, 0.5).unproject(camera).sub(camera.position).normalize();
      const at = camera.position.clone().addScaledVector(ray, far);
      const size = Math.min(2.6, far * 0.11);
      if (at.y > 2.2) this.shells.push({ born: elapsed, at, size, color: new THREE.Color(COLORS[Math.floor(Math.random() * COLORS.length)]), heard: false });
    }
    this.points.visible = this.shells.length > 0;
    if (!this.points.visible) return;
    this.col.fill(0);
    this.shells.forEach((s, n) => {
      const t = elapsed - s.born;
      const up = t < RISE;
      if (!up && !s.heard) {
        s.heard = true;
        mixer.shot('pop', { gain: 0.4, rate: 0.32 + Math.random() * 0.12, take: Math.floor(Math.random() * 3) });
      }
      const b = t - RISE;
      const out = s.size * (1 - Math.exp(-b * 2.4));
      const light = up ? 0.8 : Math.max(0, 1 - b / LIFE) ** 1.4;
      for (let i = 0; i < SPARKS; i++) {
        const k = (n * SPARKS + i) * 3;
        if (up) {
          // A short tail on the way up
          if (i > 7) continue;
          const u = Math.max(0, t / RISE - i * 0.025);
          this.pos[k] = s.at.x;
          this.pos[k + 1] = s.at.y - 2.5 * (1 - u) ** 2;
          this.pos[k + 2] = s.at.z;
          const f = light * (1 - i / 8);
          this.col.set([f, f * 0.8, f * 0.5], k);
          continue;
        }
        const d = this.dirs[i];
        this.pos[k] = s.at.x + d.x * out;
        this.pos[k + 1] = s.at.y + d.y * out - 0.42 * b * b;
        this.pos[k + 2] = s.at.z + d.z * out;
        const f = light * (b > 1.2 ? 0.55 + 0.45 * Math.sin(b * 34 + i * 5) : 1);
        this.col.set([s.color.r * f, s.color.g * f, s.color.b * f], k);
      }
    });
    this.points.geometry.attributes.position.needsUpdate = true;
    this.points.geometry.attributes.color.needsUpdate = true;
  }
}

function spark(): THREE.Texture {
  const c = document.createElement('canvas');
  c.width = c.height = 32;
  const x = c.getContext('2d')!;
  const g = x.createRadialGradient(16, 16, 0, 16, 16, 16);
  g.addColorStop(0, 'rgba(255,255,255,1)');
  g.addColorStop(0.35, 'rgba(255,255,255,.75)');
  g.addColorStop(1, 'rgba(255,255,255,0)');
  x.fillStyle = g;
  x.fillRect(0, 0, 32, 32);
  return new THREE.CanvasTexture(c);
}
