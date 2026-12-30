/** Two fingers on the glass: spread to zoom, twist to turn, up or down together to tilt. The same at home and on the map of the town */
import * as THREE from 'three';
import type { OrbitControls } from 'three/addons/controls/OrbitControls.js';

export type Finger = { x: number; y: number };

const NEAR = 14;
const measure = (a: Finger, b: Finger) => ({
  dist: Math.max(NEAR, Math.hypot(b.x - a.x, b.y - a.y)),
  angle: Math.atan2(b.y - a.y, b.x - a.x),
  midY: (a.y + b.y) / 2,
});

export class TwoFingers {
  private was: ReturnType<typeof measure>;
  private readonly first: ReturnType<typeof measure>;
  private turned = 0;
  private zoom = false;
  private turn = false;
  private tilt = false;
  private readonly offset = new THREE.Vector3();
  private readonly at = new THREE.Spherical();

  constructor(a: Finger, b: Finger) {
    this.was = this.first = measure(a, b);
  }

  /** Once a frame, when the news of both fingers is in: one after the other they would look like a twist */
  move(a: Finger, b: Finger, camera: THREE.Camera, controls: OrbitControls): void {
    const now = measure(a, b);
    const { was, first } = this;
    let turn = Math.atan2(Math.sin(now.angle - was.angle), Math.cos(now.angle - was.angle));
    let from = was.dist;
    this.turned += turn;
    if (!this.tilt) {
      // A gesture counts from the moment it is clear, with all that went beyond that
      const spread = Math.log(now.dist / first.dist);
      if (!this.zoom && Math.abs(spread) > 0.06) {
        this.zoom = true;
        from = first.dist * Math.exp(0.06 * Math.sign(spread));
      }
      if (!this.turn && Math.abs(this.turned) > 0.1) {
        this.turn = true;
        turn = this.turned - 0.1 * Math.sign(this.turned);
      }
      this.tilt = !this.zoom && !this.turn && Math.abs(now.midY - first.midY) > 12;
    }
    this.at.setFromVector3(this.offset.copy(camera.position).sub(controls.target));
    if (this.zoom) this.at.radius = THREE.MathUtils.clamp((this.at.radius * from) / now.dist, controls.minDistance, controls.maxDistance);
    if (this.turn) this.at.theta += turn * 1.32;
    if (this.tilt) this.at.phi = THREE.MathUtils.clamp(this.at.phi - (now.midY - was.midY) * 0.0042, controls.minPolarAngle, controls.maxPolarAngle);
    camera.position.copy(controls.target).add(this.offset.setFromSpherical(this.at));
    camera.lookAt(controls.target);
    this.was = now;
  }
}
