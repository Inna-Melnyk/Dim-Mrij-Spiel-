import * as THREE from 'three';
import { FIND_MAP, type FindShape } from '../data/finds';
import { PRODUCE_MAP } from '../data/produce';
import { isBuried } from '../engine/finds';
import type { CropTypeId, Find } from '../types/game';

const mat = (color: string, roughness = 0.6, metalness = 0) => new THREE.MeshStandardMaterial({ color, roughness, metalness });

/** A find standing on y = 0, about 0.2 high and wide */
export function buildFind(item: string): THREE.Group {
  const g = new THREE.Group();
  const crop = PRODUCE_MAP[item];
  const d: { color: string; color2: string; shape: FindShape | CropTypeId } | undefined = FIND_MAP[item] ?? (crop && { ...crop, shape: crop.id });
  if (!d) return g;
  const a = mat(d.color);
  const b = mat(d.color2);
  const put = (geo: THREE.BufferGeometry, m: THREE.Material, x = 0, y = 0, z = 0) => {
    const o = new THREE.Mesh(geo, m);
    o.position.set(x, y, z);
    o.castShadow = true;
    g.add(o);
    return o;
  };
  const flat = (points: Array<[number, number]>, depth = 0.012) => {
    const s = new THREE.Shape(points.map(([x, y]) => new THREE.Vector2(x, y)));
    return new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false }).translate(0, 0, -depth / 2);
  };
  switch (d.shape) {
    case 'strawberries':
    case 'tomatoes': {
      const berry = d.shape === 'strawberries';
      for (const [x, z, y] of [[-0.06, 0.03, 0.05], [0.06, 0.02, 0.05], [0, -0.05, 0.055], [0, 0.01, 0.125]]) {
        put(new THREE.SphereGeometry(0.055, 16, 12), a, x, y, z).scale.set(berry ? 0.85 : 1.08, berry ? 1.1 : 0.9, berry ? 0.85 : 1.08);
        for (let i = 0; i < 5; i++) {
          const t = (i / 5) * Math.PI * 2;
          const leaf = put(new THREE.SphereGeometry(0.018, 6, 4), b, x + Math.cos(t) * 0.02, y + 0.052, z + Math.sin(t) * 0.02);
          leaf.scale.set(1.3, 0.3, 0.6);
          leaf.rotation.y = -t;
        }
      }
      break;
    }
    case 'potatoes': {
      for (const [x, z, y, s, t] of [[-0.07, 0.03, 0.045, 1, 0.4], [0.06, 0.05, 0.045, 0.9, 1.7], [0.02, -0.05, 0.05, 1.05, 2.6], [0, 0.02, 0.115, 0.85, 0.9]]) {
        const one = put(new THREE.SphereGeometry(0.058 * s, 14, 10), s > 0.95 ? a : b, x, y, z);
        one.scale.set(1.35, 0.85, 1);
        one.rotation.y = t;
      }
      break;
    }
    case 'beets': {
      for (const [x, z] of [[-0.065, 0], [0.065, 0.02]]) {
        put(new THREE.SphereGeometry(0.065, 16, 12), a, x, 0.075, z).scale.y = 0.95;
        put(new THREE.ConeGeometry(0.014, 0.05, 8), a, x, 0.01, z).rotation.x = Math.PI;
        for (let i = 0; i < 4; i++) {
          const leaf = put(new THREE.SphereGeometry(0.03, 8, 6), b, x + (i - 1.5) * 0.026, 0.185, z + (i % 2 ? 0.012 : -0.012));
          leaf.scale.set(0.7, 1.7, 0.3);
          leaf.rotation.z = (1.5 - i) * 0.3;
        }
      }
      break;
    }
    case 'cabbage': {
      put(new THREE.SphereGeometry(0.095, 18, 14), a, 0, 0.1, 0);
      for (let i = 0; i < 6; i++) {
        const t = (i / 6) * Math.PI * 2;
        const leaf = put(new THREE.SphereGeometry(0.075, 12, 8), b, Math.cos(t) * 0.075, 0.075, Math.sin(t) * 0.075);
        leaf.scale.set(0.35, 1, 0.95);
        leaf.rotation.set(0, -t, 0);
        leaf.rotateZ(-0.35);
      }
      break;
    }
    case 'stone': {
      a.flatShading = true;
      put(new THREE.DodecahedronGeometry(0.1, 0), a, 0, 0.065, 0).scale.set(1.15, 0.72, 0.9);
      put(new THREE.TorusGeometry(0.092, 0.009, 6, 20), b, 0, 0.068, 0).rotation.set(1.2, 0.35, 0);
      break;
    }
    case 'geode': {
      a.flatShading = true;
      put(new THREE.SphereGeometry(0.11, 10, 6, 0, Math.PI * 2, Math.PI / 2, Math.PI / 2), a, 0, 0.1, 0).scale.y = 0.85;
      put(new THREE.CircleGeometry(0.106, 18).rotateX(-Math.PI / 2), mat('#e9e2ee'), 0, 0.099, 0);
      const c = new THREE.MeshPhysicalMaterial({ color: d.color2, roughness: 0.12, clearcoat: 1, flatShading: true, emissive: d.color2, emissiveIntensity: 0.12 });
      for (let i = 0; i < 9; i++) {
        const t = i * 2.4;
        const r = i ? 0.025 + (i / 9) * 0.05 : 0;
        const p = put(new THREE.ConeGeometry(0.019, 0.06 + (i % 3) * 0.022, 5), c, Math.cos(t) * r, 0.125, Math.sin(t) * r);
        p.rotation.set(Math.sin(t) * r * 5, 0, -Math.cos(t) * r * 5);
      }
      break;
    }
    case 'amber': {
      const m = new THREE.MeshPhysicalMaterial({ color: d.color, roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.82, emissive: d.color, emissiveIntensity: 0.25 });
      put(new THREE.SphereGeometry(0.095, 18, 14), m, 0, 0.075, 0).scale.set(1.1, 0.8, 0.85);
      put(new THREE.SphereGeometry(0.016, 8, 6), b, 0, 0.08, 0).scale.x = 1.8;
      break;
    }
    case 'butterfly': {
      const top = new THREE.MeshStandardMaterial({ color: d.color, roughness: 0.6, side: THREE.DoubleSide });
      const rim = new THREE.MeshStandardMaterial({ color: d.color2, roughness: 0.6, side: THREE.DoubleSide });
      const wing = new THREE.Shape();
      wing.moveTo(0, 0.01);
      wing.bezierCurveTo(0.03, 0.11, 0.14, 0.13, 0.13, 0.06);
      wing.bezierCurveTo(0.125, 0.025, 0.07, 0, 0, 0);
      const low = new THREE.Shape();
      low.moveTo(0, 0);
      low.bezierCurveTo(0.06, 0.005, 0.11, -0.03, 0.085, -0.075);
      if (item === 'swallowtail') low.lineTo(0.075, -0.115);
      low.bezierCurveTo(0.05, -0.1, 0.015, -0.05, 0, -0.01);
      const wings: THREE.Group[] = [];
      for (const s of [1, -1]) {
        const w = new THREE.Group();
        for (const sh of [wing, low]) {
          const big = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8).rotateX(-Math.PI / 2), rim);
          const small = new THREE.Mesh(new THREE.ShapeGeometry(sh, 8).rotateX(-Math.PI / 2).scale(0.82, 1, 0.8), top);
          const under = small.clone();
          small.position.y = 0.002;
          under.position.y = -0.002;
          w.add(big, small, under);
        }
        const dot = new THREE.Mesh(new THREE.CircleGeometry(0.012, 10).rotateX(-Math.PI / 2), rim);
        dot.position.set(0.075, 0.004, -0.06);
        w.add(dot);
        w.scale.x = s;
        wings.push(w);
        g.add(w);
      }
      put(new THREE.CapsuleGeometry(0.007, 0.075, 3, 8).rotateX(Math.PI / 2), mat('#2b2320'), 0, 0.004, 0);
      g.userData.wings = wings;
      wings.forEach((w, i) => (w.rotation.z = (i ? -1 : 1) * 0.35));
      break;
    }
    case 'mushroom':
      put(new THREE.CylinderGeometry(0.032, 0.05, 0.11, 14), b, 0, 0.055, 0);
      put(new THREE.SphereGeometry(0.095, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2), mat(d.color, 0.4), 0, 0.1, 0).scale.y = 0.75;
      put(new THREE.CircleGeometry(0.093, 20).rotateX(Math.PI / 2), b, 0, 0.101, 0);
      break;
    case 'cone':
      put(new THREE.SphereGeometry(0.055, 10, 10), a, 0, 0.085, 0).scale.y = 1.45;
      for (let r = 0; r < 6; r++)
        for (let i = 0; i < 7; i++) {
          const t = (i / 7) * Math.PI * 2 + r * 0.45;
          const w = Math.sin(((r + 1.1) / 7.2) * Math.PI) * 0.062;
          const s = put(new THREE.SphereGeometry(0.02, 6, 5), i % 2 ? a : b, Math.cos(t) * w, 0.025 + r * 0.024, Math.sin(t) * w);
          s.scale.y = 0.5;
        }
      break;
    case 'acorn':
      put(new THREE.SphereGeometry(0.055, 16, 12), a, 0, 0.065, 0).scale.y = 1.2;
      put(new THREE.SphereGeometry(0.062, 16, 8, 0, Math.PI * 2, 0, Math.PI / 2), b, 0, 0.09, 0).scale.y = 0.75;
      put(new THREE.CylinderGeometry(0.006, 0.008, 0.035, 6), b, 0, 0.15, 0);
      g.children.forEach((c) => c.position.applyAxisAngle(new THREE.Vector3(0, 0, 1), 0.3));
      g.children.forEach((c) => (c.rotation.z += 0.3));
      break;
    case 'leaf': {
      const pts: Array<[number, number]> = [[0, 0.2], [0.03, 0.14], [0.055, 0.155], [0.05, 0.11], [0.11, 0.13], [0.095, 0.095], [0.125, 0.075], [0.06, 0.04], [0.065, 0.015], [0.008, 0.02]];
      const o = put(flat([...pts, ...pts.slice().reverse().map(([x, y]): [number, number] => [-x, y])], 0.006), a, 0, 0.02, 0);
      o.rotation.x = -1.05;
      const v = put(new THREE.CylinderGeometry(0.004, 0.005, 0.2, 6), b, 0, 0.062, -0.075);
      v.rotation.x = Math.PI / 2 - 1.05;
      break;
    }
    case 'flower':
      for (let i = 0; i < 3; i++) {
        const t = i * 2.1;
        const x = Math.cos(t) * 0.04;
        const z = Math.sin(t) * 0.04;
        put(new THREE.CylinderGeometry(0.005, 0.006, 0.14, 6), b, x, 0.07, z);
        for (let k = 0; k < 3; k++) {
          const q = put(new THREE.SphereGeometry(0.02, 8, 8), a, x + Math.cos(k * 2.1) * 0.012, 0.135, z + Math.sin(k * 2.1) * 0.012);
          q.scale.set(0.65, 1.5, 0.65);
        }
        const l = put(new THREE.SphereGeometry(0.05, 6, 6), b, x * 1.5, 0.045, z * 1.5);
        l.scale.set(0.16, 1, 0.3);
      }
      break;
    case 'berries':
      for (let i = 0; i < 3; i++) {
        const l = put(new THREE.SphereGeometry(0.05, 8, 6), b, Math.cos(i * 2.1) * 0.055, 0.05, Math.sin(i * 2.1) * 0.055);
        l.scale.set(1.1, 0.2, 0.9);
        const c = put(new THREE.SphereGeometry(0.032, 12, 10), a, Math.cos(i * 2.1 + 1) * 0.045, 0.06, Math.sin(i * 2.1 + 1) * 0.045);
        c.scale.y = 1.25;
      }
      break;
    case 'coin':
      for (let i = 0; i < 2; i++) {
        const c = put(new THREE.CylinderGeometry(0.075, 0.075, 0.014, 26), mat(d.color, 0.35, 0.7), i * 0.05 - 0.02, 0.01 + i * 0.016, i * 0.03);
        c.rotation.z = i * 0.18;
      }
      put(new THREE.TorusGeometry(0.056, 0.005, 6, 24).rotateX(Math.PI / 2), mat(d.color2, 0.4, 0.6), 0.03, 0.036, 0.03).rotation.z = 0.18;
      break;
    case 'button':
      put(new THREE.CylinderGeometry(0.085, 0.078, 0.02, 28), mat(d.color, 0.35, 0.6), 0, 0.012, 0);
      put(new THREE.TorusGeometry(0.076, 0.009, 8, 28).rotateX(Math.PI / 2), mat(d.color, 0.3, 0.7), 0, 0.022, 0);
      for (let i = 0; i < 4; i++) put(new THREE.CylinderGeometry(0.01, 0.01, 0.024, 10), b, Math.cos(i * 1.571 + 0.785) * 0.026, 0.013, Math.sin(i * 1.571 + 0.785) * 0.026);
      break;
    case 'horseshoe': {
      const m = mat(d.color, 0.45, 0.6);
      const o = put(new THREE.TorusGeometry(0.08, 0.017, 6, 24, Math.PI * 1.45), m, 0, 0.1, 0);
      o.rotation.z = -Math.PI * 0.225;
      o.scale.z = 0.6;
      for (const s of [-1, 1]) put(new THREE.BoxGeometry(0.036, 0.018, 0.022), mat(d.color2, 0.5, 0.5), s * 0.056, 0.036, 0);
      break;
    }
    case 'key': {
      const m = mat(d.color, 0.4, 0.65);
      put(new THREE.TorusGeometry(0.036, 0.01, 8, 20), m, 0, 0.185, 0);
      put(new THREE.CylinderGeometry(0.01, 0.01, 0.14, 10), m, 0, 0.08, 0);
      put(new THREE.BoxGeometry(0.042, 0.014, 0.012), m, 0.022, 0.024, 0);
      put(new THREE.BoxGeometry(0.03, 0.014, 0.012), m, 0.016, 0.05, 0);
      break;
    }
    case 'watch': {
      const m = mat(d.color, 0.25, 0.8);
      put(new THREE.CylinderGeometry(0.082, 0.082, 0.026, 30).rotateX(Math.PI / 2), m, 0, 0.09, 0);
      put(new THREE.CircleGeometry(0.068, 28), b, 0, 0.09, 0.0145);
      put(new THREE.BoxGeometry(0.006, 0.045, 0.003), mat('#1f2937'), 0, 0.108, 0.017);
      put(new THREE.BoxGeometry(0.032, 0.006, 0.003), mat('#1f2937'), 0.014, 0.09, 0.017);
      put(new THREE.TorusGeometry(0.018, 0.005, 8, 16), m, 0, 0.192, 0);
      break;
    }
    case 'jug': {
      const pts = [[0, 0], [0.05, 0], [0.085, 0.06], [0.08, 0.11], [0.042, 0.15], [0.04, 0.175], [0.054, 0.195]].map(([x, y]) => new THREE.Vector2(x, y));
      a.side = THREE.DoubleSide;
      put(new THREE.LatheGeometry(pts, 24), a);
      put(new THREE.TorusGeometry(0.0855, 0.006, 6, 26).rotateX(Math.PI / 2), b, 0, 0.085, 0);
      put(new THREE.TorusGeometry(0.04, 0.009, 8, 16, Math.PI), a, 0.062, 0.135, 0).rotation.z = -Math.PI / 2;
      break;
    }
    case 'shell':
      for (let i = 0; i < 9; i++) {
        const t = (i / 8 - 0.5) * 2;
        const r = put(new THREE.SphereGeometry(0.022, 8, 8), i % 2 ? b : a, Math.sin(t) * 0.05, 0.03 + Math.cos(t) * 0.055, 0);
        r.scale.set(0.8, 3.2, 0.9);
        r.rotation.z = -t;
      }
      break;
    case 'snail':
      for (let i = 0; i < 16; i++) {
        const t = i * 0.62;
        const r = 0.066 * (1 - i / 17);
        put(new THREE.SphereGeometry(0.012 + r * 0.42, 10, 8), i % 4 === 3 ? b : a, Math.cos(t) * r, 0.08 + Math.sin(t) * r, i * 0.0022);
      }
      break;
    case 'feather': {
      const o = put(flat([[0, 0], [0.022, 0.05], [0.032, 0.12], [0.02, 0.19], [0, 0.23], [-0.018, 0.17], [-0.026, 0.1], [-0.016, 0.045]], 0.004), a, -0.02, 0.01, 0);
      o.rotation.z = -0.3;
      const q = put(new THREE.CylinderGeometry(0.003, 0.004, 0.23, 6), b, 0.012, 0.11, 0.003);
      q.rotation.z = -0.3;
      break;
    }
    case 'driftwood': {
      const main = put(new THREE.CylinderGeometry(0.018, 0.034, 0.24, 8), a, 0, 0.045, 0);
      main.rotation.z = 1.35;
      const twig = put(new THREE.CylinderGeometry(0.008, 0.016, 0.13, 7), b, -0.04, 0.095, 0.01);
      twig.rotation.z = 0.5;
      put(new THREE.CylinderGeometry(0.007, 0.014, 0.1, 7), a, 0.05, 0.085, -0.015).rotation.set(0.4, 0, -0.5);
      break;
    }
    case 'bottle': {
      const m = new THREE.MeshPhysicalMaterial({ color: d.color, roughness: 0.08, transparent: true, opacity: 0.45, clearcoat: 1 });
      put(new THREE.CylinderGeometry(0.018, 0.018, 0.09, 12), b, 0, 0.065, 0).rotation.z = 0.12;
      put(new THREE.CylinderGeometry(0.045, 0.045, 0.12, 20), m, 0, 0.06, 0);
      put(new THREE.CylinderGeometry(0.017, 0.045, 0.045, 20), m, 0, 0.1425, 0);
      put(new THREE.CylinderGeometry(0.017, 0.017, 0.035, 14), m, 0, 0.182, 0);
      put(new THREE.CylinderGeometry(0.016, 0.014, 0.025, 12), mat('#a9713f'), 0, 0.208, 0);
      break;
    }
    case 'fish': {
      // Every kind has its own build: long pike, flat bream, a catfish with whiskers
      const [long, high, thick] = ({ bream: [0.115, 0.085, 0.03], carp: [0.125, 0.066, 0.045], pike: [0.15, 0.036, 0.032], catfish: [0.14, 0.045, 0.046], perch: [0.11, 0.055, 0.036] } as Record<string, [number, number, number]>)[item] ?? [0.1, 0.062, 0.036];
      a.roughness = 0.35;
      const y = 0.1;
      const body = put(new THREE.SphereGeometry(1, 24, 16), a, 0, y, 0);
      body.scale.set(long, high, thick);
      const belly = put(new THREE.SphereGeometry(1, 20, 12), mat('#efe9d6', 0.4), 0, y - high * 0.16, 0);
      belly.scale.set(long * 0.9, high * 0.86, thick * 0.97);
      const tail = put(flat([[0, 0], [-0.075, 0.062], [-0.055, 0], [-0.075, -0.062]], 0.01), b, -long * 0.88, y, 0);
      tail.scale.setScalar(0.75 + high * 5);
      put(flat([[-0.05, 0], [-0.045, 0.035], [0.02, 0.028], [0.045, 0]], 0.008), b, item === 'pike' ? -long * 0.5 : 0, y + high * 0.86, 0);
      for (const s of [-1, 1]) {
        const fin = put(flat([[0, 0], [-0.045, -0.012], [-0.04, -0.034]], 0.006), b, long * 0.3, y - high * 0.3, s * thick * 0.92);
        fin.rotation.y = s * 0.4;
        put(new THREE.SphereGeometry(0.0105, 10, 8), mat('#fdf6d8', 0.3), long * 0.7, y + high * 0.2, s * thick * 0.62);
        put(new THREE.SphereGeometry(0.006, 8, 6), mat('#141414', 0.2), long * 0.72, y + high * 0.2, s * (thick * 0.62 + 0.007));
        if (item === 'catfish') put(new THREE.CylinderGeometry(0.0015, 0.004, 0.11, 6), b, long * 0.98, y - 0.035, s * 0.035).rotation.set(s * 0.6, 0, 0.5);
      }
      if (item === 'perch' || item === 'pike')
        for (let i = 0; i < 4; i++) {
          const stripe = put(new THREE.TorusGeometry(1, 0.09, 6, 20), mat(item === 'pike' ? d.color2 : '#4c5a26', 0.5), -long * 0.55 + i * long * 0.34, y, 0);
          const k = Math.sqrt(1 - (-0.55 + i * 0.34) ** 2) * 0.985;
          stripe.scale.set(thick * k, high * k, 0.05);
          stripe.rotation.y = Math.PI / 2;
        }
      break;
    }
    case 'pearl': {
      for (const s of [0, 1]) {
        const o = put(new THREE.SphereGeometry(0.09, 20, 8, 0, Math.PI * 2, 0, Math.PI / 2), new THREE.MeshStandardMaterial({ color: d.color2, roughness: 0.5, side: THREE.DoubleSide }), 0, s ? 0.075 : 0.035, s ? -0.055 : 0);
        o.scale.y = 0.4;
        o.rotation.x = s ? -1.15 : Math.PI;
      }
      put(new THREE.SphereGeometry(0.032, 20, 16), new THREE.MeshPhysicalMaterial({ color: d.color, roughness: 0.15, clearcoat: 1, sheen: 1, sheenColor: new THREE.Color('#f7c6d9') }), 0, 0.055, 0.02);
      break;
    }
  }
  return g;
}

/** A little heap of loose earth: something lies underneath */
function buildMound(): THREE.Group {
  const g = new THREE.Group();
  const earth = mat('#6b4a30', 1);
  const dark = mat('#4f3522', 1);
  earth.flatShading = dark.flatShading = true;
  const put = (r: number, m: THREE.Material, x: number, z: number, h: number) => {
    const o = new THREE.Mesh(new THREE.IcosahedronGeometry(r, 1), m);
    o.position.set(x, 0, z);
    o.scale.y = h;
    o.castShadow = o.receiveShadow = true;
    g.add(o);
  };
  put(0.17, earth, 0, 0, 0.42);
  for (let i = 0; i < 13; i++) {
    const r = 0.12 + ((i * 7) % 5) * 0.027;
    put(0.016 + (i % 4) * 0.006, i % 2 ? dark : earth, Math.cos(i * 2.4) * r, Math.sin(i * 2.4) * r, r < 0.17 ? 3.4 : 1);
  }
  return g;
}

/** Everything lying about on the lawn, with a glint now and then so that it can be noticed */
export class FindsLayer {
  readonly group = new THREE.Group();
  private shown: Find[] | null = null;
  private glint = new THREE.MeshBasicMaterial({ color: '#fff3b0', transparent: true, opacity: 0.9, depthWrite: false, side: THREE.DoubleSide });
  private star = (() => {
    const pts: THREE.Vector2[] = [];
    for (let i = 0; i < 8; i++) pts.push(new THREE.Vector2(Math.cos((i * Math.PI) / 4), Math.sin((i * Math.PI) / 4)).multiplyScalar(i % 2 ? 0.018 : 0.085));
    return new THREE.ShapeGeometry(new THREE.Shape(pts));
  })();

  /** The find nearest to the finger, if one is within its reach. `px`: how far off the finger is */
  near(pointer: THREE.Vector2, camera: THREE.Camera, w: number, h: number): { find: Find; screen: THREE.Vector2; distance: number; px: number } | null {
    let best: { find: Find; screen: THREE.Vector2; distance: number; px: number } | null = null;
    const at = new THREE.Vector3();
    this.group.children.forEach((g, i) => {
      const { body } = g.userData as { body: THREE.Group };
      at.copy(body.position).applyMatrix4(g.matrixWorld);
      at.y += 0.1;
      const distance = at.distanceTo(camera.position);
      const top = at.clone().setY(at.y + 0.2).project(camera).y;
      at.project(camera);
      if (at.z > 1) return;
      const px = Math.hypot(((at.x - pointer.x) * w) / 2, ((at.y - pointer.y) * h) / 2);
      // A fingertip, or more when the camera is close to it
      const reach = Math.max(30, (Math.abs(top - at.y) * h) / 2);
      if (px < reach && (!best || px < best.px)) best = { find: this.shown![i], screen: new THREE.Vector2(at.x, at.y), distance, px };
    });
    return best;
  }

  update(finds: Find[], elapsed: number, camera: THREE.Camera) {
    if (finds !== this.shown) {
      this.shown = finds;
      for (const c of [...this.group.children]) {
        c.traverse((o) => {
          const m = o as THREE.Mesh;
          if (!m.isMesh || m.geometry === this.star) return;
          m.geometry.dispose();
          (m.material as THREE.Material).dispose();
        });
        this.group.remove(c);
      }
      finds.forEach((f, i) => {
        const g = new THREE.Group();
        const body = isBuried(f.item) ? buildMound() : buildFind(f.item);
        if (!isBuried(f.item)) body.scale.setScalar(FIND_MAP[f.item]?.shape === 'butterfly' ? 1.4 : 1.2);
        const star = new THREE.Mesh(this.star, this.glint);
        g.add(body, star);
        g.position.set(f.x, 0.03, f.z);
        g.rotation.y = i * 1.7;
        g.userData = { body, star, wings: body.userData.wings, phase: i * 1.37 };
        this.group.add(g);
      });
    }
    for (const g of this.group.children) {
      const { body, star, wings, phase } = g.userData as { body: THREE.Group; star: THREE.Mesh; wings?: THREE.Group[]; phase: number };
      const t = elapsed + phase * 3;
      if (wings) {
        // Round and round over the flowers, resting on the way
        const a = t * 0.7;
        body.position.set(Math.cos(a) * 0.3, 0.45 + Math.sin(t * 1.9) * 0.14, Math.sin(a * 1.3) * 0.3);
        body.rotation.y = -a + Math.PI / 2;
        const beat = 0.25 + (Math.sin(t * 17) * 0.5 + 0.5) * 1.05;
        wings[0].rotation.z = beat;
        wings[1].rotation.z = -beat;
      }
      const k = Math.max(0, Math.sin(t * 1.6));
      star.visible = k > 0.02;
      star.scale.setScalar(k * 1.25);
      star.position.set(body.position.x + 0.09, body.position.y + (wings ? 0.14 : 0.3), body.position.z);
      star.quaternion.copy(g.quaternion).invert().multiply(camera.quaternion);
    }
  }
}
