import * as THREE from 'three';
import { recipeOf } from '../data/recipes';
import type { ServedMealState } from '../types/game';

/** The food itself, on a platter whose top is at `y`; gets less with every portion */
export function addDish(g: THREE.Group, meal: ServedMealState, x: number, y: number, z: number) {
  const r = recipeOf(meal.recipeId);
  const bad = meal.spoiled;
  const paint = (c: string, rough = 0.55) => new THREE.MeshStandardMaterial({ color: bad ? new THREE.Color(c).lerp(new THREE.Color('#5f6b3f'), 0.65) : c, roughness: rough });
  const main = paint(r.dishColor);
  const top = paint(r.topping ?? '#4d7c0f', 0.5);
  const herb = paint('#4d7c0f', 0.7);
  const put = (geo: THREE.BufferGeometry, mat: THREE.Material, px: number, py: number, pz: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x + px, y + py, z + pz);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return m;
  };
  const left = Math.max(0, Math.min(1, meal.servingsLeft / r.servings));
  const n = Math.max(1, meal.servingsLeft);
  const around = (i: number, of: number, rad: number, off = 0.4): [number, number] => {
    const a = (i / of) * Math.PI * 2 + off;
    return [Math.cos(a) * rad, Math.sin(a) * rad];
  };

  switch (r.look) {
    case 'pot': {
      // An enamel pot with two handles, the soup sinks with every plate
      const pot = paint('#e8edf2', 0.35);
      put(new THREE.CylinderGeometry(0.15, 0.135, 0.13, 26, 1, true), pot, 0, 0.065, 0).material.side = THREE.DoubleSide;
      put(new THREE.TorusGeometry(0.15, 0.008, 8, 28), paint('#33568c', 0.4), 0, 0.13, 0).rotation.x = Math.PI / 2;
      for (const s of [-1, 1]) put(new THREE.TorusGeometry(0.028, 0.008, 8, 14), paint('#33568c', 0.4), s * 0.165, 0.09, 0);
      const h = 0.035 + 0.07 * left;
      put(new THREE.CylinderGeometry(0.143, 0.143, 0.01, 26), paint(r.dishColor, 0.25), 0, h, 0);
      for (let i = 0; i < 5; i++) {
        const [a, b] = around(i, 5, 0.04 + (i % 3) * 0.035);
        put(new THREE.SphereGeometry(0.019, 8, 6), i % 2 ? herb : top, a, h + 0.006, b).scale.y = 0.45;
      }
      break;
    }
    case 'stack': {
      for (let i = 0; i < n * 2; i++) put(new THREE.CylinderGeometry(0.115, 0.115, 0.012, 24), main, (i % 3) * 0.006 - 0.006, 0.008 + i * 0.013, (i % 2) * 0.006);
      const h = 0.01 + n * 0.026;
      put(new THREE.CylinderGeometry(0.06, 0.07, 0.01, 18), top, 0, h, 0);
      put(new THREE.SphereGeometry(0.014, 8, 8), herb, 0.02, h + 0.012, 0.01);
      break;
    }
    case 'pie': {
      // Cut like a clock: what is missing has been eaten
      const angle = Math.PI * 2 * left;
      put(new THREE.CylinderGeometry(0.155, 0.145, 0.035, 32, 1, false, 0, angle), paint(r.id === 'pizza' || r.id === 'apple_pie' ? '#c98a3f' : r.dishColor), 0, 0.02, 0);
      put(new THREE.CylinderGeometry(0.138, 0.138, 0.012, 32, 1, false, 0, angle), main, 0, 0.04, 0);
      const bits = Math.round(9 * left);
      for (let i = 0; i < bits; i++) {
        const a = ((i + 0.5) / Math.max(1, bits)) * angle;
        const rad = i % 2 ? 0.095 : 0.055;
        put(new THREE.CylinderGeometry(0.019, 0.019, 0.008, 12), i % 3 === 2 && r.id === 'pizza' ? herb : top, Math.sin(a) * rad, 0.05, Math.cos(a) * rad);
      }
      break;
    }
    case 'cake': {
      const angle = Math.PI * 2 * left;
      for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(0.13, 0.13, 0.026, 32, 1, false, 0, angle), i % 2 ? paint('#fff3d6') : main, 0, 0.018 + i * 0.026, 0);
      const bits = Math.round(8 * left);
      for (let i = 0; i < bits; i++) {
        const a = ((i + 0.5) / Math.max(1, bits)) * angle;
        put(new THREE.SphereGeometry(0.015, 10, 8), top, Math.sin(a) * 0.1, 0.118, Math.cos(a) * 0.1);
      }
      break;
    }
    case 'pile': {
      // Pieces in rings, the next layer on top
      const count = Math.min(12, n * 3);
      for (let i = 0; i < count; i++) {
        const ring = i < 7 ? 0 : 1;
        const [a, b] = around(ring ? i - 7 : i, ring ? 5 : Math.min(count, 7), ring ? 0.05 : 0.088);
        const long = r.id === 'holubtsi' || r.id === 'chicken_kyiv';
        const piece = r.id === 'sandwiches' ? put(new THREE.BoxGeometry(0.07, 0.022, 0.06), main, a, 0.014 + ring * 0.03, b) : put(new THREE.SphereGeometry(0.036, 12, 8), main, a, 0.016 + ring * 0.028, b);
        if (r.id !== 'sandwiches') piece.scale.set(long ? 1.35 : 1, r.id === 'cookies' ? 0.3 : 0.6, long ? 0.8 : 1);
        piece.rotation.y = i * 1.1;
        if (i % 2 === 0) put(new THREE.SphereGeometry(0.014, 8, 6), top, a, 0.036 + ring * 0.03, b).scale.y = 0.5;
      }
      break;
    }
    default: {
      const pieces = Math.min(4, n);
      for (let i = 0; i < pieces; i++) {
        const [a, b] = pieces === 1 ? [0, 0] : around(i, pieces, 0.068);
        put(new THREE.SphereGeometry(pieces === 1 ? 0.088 : 0.062, 14, 10), main, a, 0.018, b).scale.set(1.15, 0.5, 1.05);
        put(new THREE.SphereGeometry(0.022, 8, 6), top, a + 0.012, 0.05, b).scale.y = 0.6;
        put(new THREE.SphereGeometry(0.015, 8, 6), herb, a - 0.022, 0.046, b + 0.016).scale.y = 0.5;
      }
    }
  }
}
