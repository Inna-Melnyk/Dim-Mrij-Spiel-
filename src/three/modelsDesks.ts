import * as THREE from 'three';
import { getDynamicComputerScreenTexture } from './textures';
import { makeCeramicMat, makeFabricMat, makeMetalMat, makeStandard, makeWoodMat, type FurnitureDynamicState } from './models';
import { box, carved, lathe, shadowed, small, type Build, type EthnoHit } from './modelsEthno';
import { block } from './modelsFolk';
import { ball, cyl, marble, rb, type Kit } from './modelsVariants';

/**
 * Empty writing desks, chairs on castors that go with them, and computers to put on top. All tops end at
 * 0.761; the front edge is the one of engine/desks.ts, where the chair is pushed up to.
 */
type P2 = [number, number];
const TAU = Math.PI * 2;
const TOP = 0.761;
const BACK = -0.46;
const brass = () => makeMetalMat('#c9a14e', 0.3);
const iron = () => makeMetalMat('#22262b', 0.45);

/** Depth and middle of a top that ends at `front` */
const span = (front: number) => ({ d: front - BACK, z: (front + BACK) / 2 });
const S = span(0.14);
const W = span(0.2);
const slab = (k: Kit, m: THREE.Material, w: number, s: typeof S, h = 0.04, r = 0.012) => k.put(rb(w, h, s.d, r), m, 0, TOP - h / 2, s.z);
/** Drawer front with a small handle */
const front = (k: Kit, m: THREE.Material, grip: THREE.Material, x: number, y: number, z: number, w: number, h: number, bar = 0.09) => {
  k.put(rb(w, h, 0.02, 0.006), m, x, y, z);
  k.put(rb(Math.min(bar, w * 0.6), 0.012, 0.014, 0.005), grip, x, y + h * 0.12, z + 0.016);
};
/** Chest under the top with drawers */
const chest = (k: Kit, m: THREE.Material, face: THREE.Material, grip: THREE.Material, x: number, w: number, s: typeof S, n: number, y0 = 0.05) => {
  const h = TOP - 0.04 - y0;
  k.put(rb(w, h, s.d - 0.05, 0.008), m, x, y0 + h / 2, s.z - 0.01);
  for (let i = 0; i < n; i++) front(k, face, grip, x, y0 + ((i + 0.5) * h) / n, s.z + s.d / 2 - 0.035, w - 0.03, h / n - 0.012);
};
/** Rounded outline of a top */
const rounded = (w: number, z0: number, z1: number, r: number): P2[] => {
  const out: P2[] = [];
  for (const [cx, cz, a] of [[w / 2 - r, z1 - r, 0], [-w / 2 + r, z1 - r, 1], [-w / 2 + r, z0 + r, 2], [w / 2 - r, z0 + r, 3]])
    for (let i = 0; i <= 8; i++) out.push([cx + Math.cos(((a + i / 8) * Math.PI) / 2) * r, cz + Math.sin(((a + i / 8) * Math.PI) / 2) * r]);
  return out;
};

/** Five castors, a gas spring and what is on it; the seat is as high as that of a dining chair */
function castors(k: Kit, metal: THREE.Material) {
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * TAU + 0.3;
    const [x, z] = [Math.cos(a) * 0.235, Math.sin(a) * 0.235];
    k.rod(metal, [0, 0.12, 0], [x, 0.07, z], 0.018, 0.012);
    k.put(ball(0.028, 12), makeStandard('#2b2f34', 0.6), x, 0.028, z);
  }
  k.put(cyl(0.022, 0.028, 0.32, 14), metal, 0, 0.27, 0);
  k.put(rb(0.22, 0.03, 0.22, 0.01), metal, 0, 0.43, 0);
}
/** Curved back seen from above: from one radius to the other around (0, z) */
const arc = (r0: number, r1: number, wide: number, z: number): P2[] => {
  const at = (r: number, i: number): P2 => [Math.sin((i / 8) * wide) * r, z - Math.cos((i / 8) * wide) * r];
  const steps = Array.from({ length: 17 }, (_, i) => i - 8);
  return [...steps.map((i) => at(r0, i)), ...steps.reverse().map((i) => at(r1, i))];
};

const screen = (dyn: FurnitureDynamicState | undefined) => {
  const s = dyn?.computerState;
  const map = getDynamicComputerScreenTexture(s?.projectType, s?.progress ?? 0, s?.skillLevel ?? 1, 4);
  return new THREE.MeshStandardMaterial({ map, emissive: '#ffffff', emissiveMap: map, emissiveIntensity: s ? 0.62 : 0.36, roughness: 0.18, metalness: 0.1 });
};
/** Keyboard with rows of keys and a mouse, in front of the screen */
function keys(k: Kit, body: THREE.Material, cap: THREE.Material, glow?: THREE.Material) {
  k.put(rb(0.34, 0.016, 0.115, 0.006), body, -0.035, 0.008, 0.155);
  if (glow) k.put(rb(0.346, 0.005, 0.121, 0.002), glow, -0.035, 0.0035, 0.155, false);
  for (let r = 0; r < 4; r++) for (let i = 0; i < 13; i++) k.put(box(0.0195, 0.006, 0.02), cap, -0.189 + i * 0.0255, 0.018, 0.118 + r * 0.0245, false);
  const mouse = k.put(new THREE.SphereGeometry(0.03, 16, 8, 0, TAU, 0, Math.PI / 2), body, 0.2, 0.001, 0.16);
  mouse.scale.set(0.85, 0.75, 1.35);
}

export const DESKS: Record<string, Build> = {
  // ---- One cell ----
  /** Oak slab with a slim drawer on two black frames */
  desk_open: (g, k) => {
    shadowed(g, 0.95, 0.65);
    const m = iron();
    slab(k, k.wood, 0.94, S);
    k.put(rb(0.62, 0.07, S.d - 0.1, 0.006), k.wood, 0, 0.686, S.z);
    front(k, k.wood, m, 0, 0.686, S.z + S.d / 2 - 0.045, 0.6, 0.06, 0.14);
    for (const x of [-0.41, 0.41]) {
      for (const z of [S.z - 0.25, S.z + 0.25]) k.put(box(0.028, 0.721, 0.028), m, x, 0.36, z);
      for (const y of [0.014, 0.707]) k.put(box(0.028, 0.028, 0.5), m, x, y, S.z);
    }
    k.put(box(0.82, 0.028, 0.028), m, 0, 0.24, S.z - 0.25);
    return [0.96, 0.78, 0.66, 0, S.z] as EthnoHit;
  },
  /** White top, two drawers, tapered oak legs */
  desk_nord: (g, k) => {
    shadowed(g, 0.95, 0.65);
    slab(k, k.enamel, 0.94, S, 0.028, 0.012);
    k.put(rb(0.84, 0.1, S.d - 0.08, 0.012), k.enamel, 0, 0.684, S.z);
    const pull = makeStandard('#a8703f', 0.8);
    for (const x of [-0.205, 0.205]) {
      k.put(rb(0.39, 0.08, 0.02, 0.008), k.enamel, x, 0.684, S.z + S.d / 2 - 0.035);
      k.put(rb(0.05, 0.03, 0.012, 0.005), pull, x, 0.692, S.z + S.d / 2 - 0.02);
    }
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) k.rod(k.oak, [sx * 0.43, 0, S.z + sz * 0.27], [sx * 0.37, 0.64, S.z + sz * 0.21], 0.013, 0.024);
    return [0.96, 0.78, 0.66, 0, S.z];
  },
  /** Carved front and turned legs, in country style */
  desk_folk: (g, k) => {
    shadowed(g, 0.95, 0.65);
    slab(k, k.wood, 0.95, S, 0.036, 0.014);
    k.put(rb(0.86, 0.12, S.d - 0.06, 0.008), k.wood, 0, 0.665, S.z);
    k.put(rb(0.76, 0.098, 0.02, 0.006), carved(k, 'carve', [3, 1]), 0, 0.664, S.z + S.d / 2 - 0.025);
    for (const x of [-0.18, 0.18]) k.put(ball(0.015, 12), brass(), x, 0.664, S.z + S.d / 2 - 0.004);
    const leg = lathe([[0.02, 0], [0.026, 0.03], [0.018, 0.07], [0.028, 0.2], [0.034, 0.36], [0.022, 0.44], [0.034, 0.48], [0.022, 0.52], [0.032, 0.56], [0.032, 0.61]], 18);
    for (const x of [-0.4, 0.4]) for (const z of [S.z - 0.24, S.z + 0.24]) k.put(leg.clone(), k.wood, x, 0, z);
    return [0.96, 0.78, 0.66, 0, S.z];
  },
  /** Glass on a thin brass frame with a shelf below */
  desk_glass: (g, k) => {
    shadowed(g, 0.9, 0.6);
    const m = k.metal;
    k.put(rb(0.92, 0.014, S.d - 0.02, 0.006), k.glass('#dcefe9', 0.42), 0, TOP - 0.007, S.z, false);
    for (const x of [-0.44, 0.44]) for (const z of [S.z - 0.27, S.z + 0.27]) k.put(cyl(0.011, 0.011, 0.745, 10), m, x, 0.372, z);
    for (const y of [0.738, 0.2]) {
      for (const z of [S.z - 0.27, S.z + 0.27]) if (y > 0.5 || z < S.z) k.rod(m, [-0.44, y, z], [0.44, y, z], 0.009);
      for (const x of [-0.44, 0.44]) k.rod(m, [x, y, S.z - 0.27], [x, y, S.z + 0.27], 0.009);
    }
    k.put(rb(0.88, 0.01, 0.2, 0.004), k.glass('#dcefe9', 0.42), 0, 0.212, S.z - 0.17, false);
    k.rod(m, [-0.44, 0.2, S.z - 0.07], [0.44, 0.2, S.z - 0.07], 0.007);
    return [0.94, 0.78, 0.64, 0, S.z];
  },

  // ---- Two cells ----
  /** Oak wave: the top runs down to the floor on one side, drawers on the other */
  desk_wide: (g, k) => {
    shadowed(g, 1.9, 0.72);
    slab(k, k.wood, 1.88, W, 0.05, 0.01);
    k.put(rb(0.05, TOP - 0.02, W.d, 0.01), k.wood, -0.915, (TOP - 0.02) / 2, W.z);
    const face = makeWoodMat(k.shade(0.05), 4, 0.3);
    chest(k, k.wood, face, iron(), 0.785, 0.29, W, 3);
    k.put(rb(1.5, 0.22, 0.02, 0.005), k.wood, -0.13, 0.6, BACK + 0.06);
    return [1.9, 0.78, 0.7, 0, W.z];
  },
  /** Thick plank with bark-coloured edge on crossed steel */
  desk_loft: (g, k) => {
    shadowed(g, 1.9, 0.72);
    const m = iron();
    slab(k, k.wood, 1.9, W, 0.058, 0.016);
    k.put(rb(1.904, 0.02, W.d + 0.004, 0.008), makeWoodMat(k.shade(-0.14), 4, 0.3), 0, TOP - 0.05, W.z);
    for (const x of [-0.82, 0.82]) {
      for (const z of [W.z - 0.27, W.z + 0.27]) k.put(box(0.04, 0.7, 0.04), m, x, 0.35, z);
      for (const y of [0.02, 0.682]) k.put(box(0.04, 0.04, 0.54), m, x, y, W.z);
    }
    k.rod(m, [-0.82, 0.06, W.z - 0.27], [0.82, 0.66, W.z - 0.27], 0.011);
    k.rod(m, [0.82, 0.06, W.z - 0.27], [-0.82, 0.66, W.z - 0.27], 0.011);
    k.put(cyl(0.045, 0.045, 0.016, 18), m, 0, 0.36, W.z - 0.27).rotation.x = Math.PI / 2;
    return [1.92, 0.78, 0.7, 0, W.z];
  },
  /** Marble on velvet-coloured drawers and brass */
  desk_marble: (g, k) => {
    shadowed(g, 1.9, 0.72);
    const gold = brass();
    slab(k, marble({ ...k, enamel: makeCeramicMat('#f3f0ea') }), 1.88, W, 0.034, 0.008);
    k.put(rb(1.8, 0.012, W.d - 0.05, 0.003), gold, 0, TOP - 0.04, W.z);
    k.put(rb(1.76, 0.1, W.d - 0.08, 0.01), k.enamel, 0, 0.664, W.z);
    for (const x of [-0.585, 0, 0.585]) front(k, k.enamel, gold, x, 0.664, W.z + W.d / 2 - 0.035, 0.56, 0.084, 0.16);
    for (const sx of [-1, 1]) {
      for (const sz of [-1, 1]) k.rod(gold, [sx * 0.86, 0, W.z + sz * 0.29], [sx * 0.82, 0.62, W.z + sz * 0.24], 0.011, 0.018);
      k.rod(gold, [sx * 0.853, 0.1, W.z - 0.282], [sx * 0.853, 0.1, W.z + 0.282], 0.008);
    }
    return [1.9, 0.78, 0.7, 0, W.z];
  },
  /** The study of a grandfather: leather inlay, two chests, brass */
  desk_cabinet: (g, k) => {
    shadowed(g, 1.92, 0.74);
    const gold = brass();
    const face = makeWoodMat(k.shade(0.03), 4, 0.3);
    slab(k, k.wood, 1.9, W, 0.045, 0.016);
    // Flush with the top, so whatever stands on it does not sink in
    k.put(box(1.42, 0.002, 0.44), makeStandard('#2c5a49', 0.65), 0, TOP, W.z, false);
    for (const [w, d, x, z] of [[1.43, 0.006, 0, 0.222], [1.43, 0.006, 0, -0.222], [0.006, 0.45, 0.713, 0], [0.006, 0.45, -0.713, 0]]) k.put(box(w, 0.0024, d), gold, x, TOP, W.z + z, false);
    for (const s of [-1, 1]) {
      chest(k, k.wood, face, gold, s * 0.79, 0.28, W, 4, 0.08);
      k.put(rb(0.31, 0.08, W.d - 0.02, 0.01), makeWoodMat(k.shade(-0.06), 4, 0.3), s * 0.79, 0.04, W.z);
    }
    k.put(rb(1.32, 0.07, W.d - 0.1, 0.006), k.wood, 0, 0.684, W.z);
    for (const x of [-0.32, 0.32]) front(k, face, gold, x, 0.684, W.z + W.d / 2 - 0.045, 0.6, 0.058, 0.12);
    k.put(rb(1.32, 0.42, 0.02, 0.005), k.wood, 0, 0.5, BACK + 0.05);
    return [1.92, 0.78, 0.72, 0, W.z];
  },
  /** Soft corners on two fluted drums */
  desk_round: (g, k) => {
    shadowed(g, 1.9, 0.72);
    block(k, k.wood, rounded(1.9, BACK, 0.2, 0.32), TOP - 0.045, 0.045, 0.008);
    for (const s of [-1, 1]) {
      k.put(cyl(0.21, 0.21, 0.69, 40), makeWoodMat(k.shade(-0.05), 4, 0.3), s * 0.66, 0.37, W.z);
      const slat = cyl(0.0165, 0.0165, 0.68, 8);
      for (let i = 0; i < 40; i++) k.put(slat.clone(), k.wood, s * 0.66 + Math.cos((i / 40) * TAU) * 0.21, 0.372, W.z + Math.sin((i / 40) * TAU) * 0.21);
      k.put(cyl(0.2, 0.2, 0.03, 40), brass(), s * 0.66, 0.015, W.z);
    }
    return [1.92, 0.78, 0.7, 0, W.z];
  },
  /** For players: a line of light around the black top */
  desk_neon: (g, k) => {
    shadowed(g, 1.9, 0.72);
    const m = iron();
    const light = k.glow(k.color, 1);
    slab(k, makeStandard('#262a31', 0.55, 0.1), 1.88, W, 0.036, 0.01);
    k.put(rb(1.894, 0.016, W.d + 0.014, 0.006), light, 0, TOP - 0.024, W.z, false);
    for (const s of [-1, 1]) {
      k.rod(m, [s * 0.78, 0.03, W.z + 0.27], [s * 0.72, 0.72, W.z - 0.05], 0.028);
      k.rod(m, [s * 0.78, 0.03, W.z - 0.27], [s * 0.72, 0.72, W.z + 0.05], 0.028);
      k.put(rb(0.06, 0.03, W.d - 0.02, 0.01), m, s * 0.78, 0.018, W.z);
      k.rod(light, [s * 0.812, 0.06, W.z + 0.262], [s * 0.754, 0.68, W.z - 0.03], 0.011);
    }
    k.put(rb(1.42, 0.07, 0.03, 0.008), m, 0, 0.62, W.z - 0.02);
    return [1.9, 0.78, 0.7, 0, W.z];
  },

  // ---- Chairs on castors ----
  chair_swivel: (g, k) => {
    shadowed(g, 0.56, 0.56);
    const m = makeMetalMat('#b9bec4', 0.35);
    castors(k, m);
    k.put(rb(0.45, 0.07, 0.43, 0.034), k.cloth, 0, 0.475, 0.01);
    block(k, k.cloth, arc(0.31, 0.36, 0.62, 0.12), 0.64, 0.34, 0.02);
    block(k, makeWoodMat('#b98549', 4, 0.3), arc(0.355, 0.375, 0.56, 0.12), 0.67, 0.28, 0.004);
    k.rod(m, [0, 0.43, -0.1], [0, 0.5, -0.24], 0.014);
    k.rod(m, [0, 0.5, -0.24], [0, 0.72, -0.24], 0.014);
    return [0.54, 1, 0.56];
  },
  chair_boss: (g, k) => {
    shadowed(g, 0.58, 0.58);
    const m = brass();
    castors(k, m);
    const skin = makeFabricMat(k.color, 4);
    k.put(rb(0.48, 0.1, 0.45, 0.045), skin, 0, 0.46, 0.01);
    k.put(rb(0.46, 0.68, 0.1, 0.048), skin, 0, 0.84, -0.225).rotation.x = -0.09;
    for (const y of [0.66, 0.8, 0.94]) k.put(rb(0.4, 0.125, 0.04, 0.02), skin, 0, y, -0.165 - (y - 0.8) * 0.09).rotation.x = -0.09;
    k.put(rb(0.32, 0.13, 0.05, 0.024), skin, 0, 1.09, -0.19).rotation.x = -0.09;
    for (const s of [-1, 1]) {
      k.rod(m, [s * 0.235, 0.46, -0.06], [s * 0.255, 0.65, -0.06], 0.011);
      k.put(rb(0.05, 0.03, 0.24, 0.014), skin, s * 0.255, 0.665, -0.08);
    }
    return [0.58, 1.2, 0.58];
  },
  chair_gamer: (g, k) => {
    shadowed(g, 0.58, 0.58);
    const m = iron();
    castors(k, m);
    const dark = makeFabricMat('#23272e', 4);
    k.put(rb(0.34, 0.08, 0.44, 0.035), dark, 0, 0.47, 0.01);
    k.put(rb(0.32, 0.72, 0.08, 0.036), dark, 0, 0.87, -0.225).rotation.x = -0.1;
    for (const s of [-1, 1]) {
      k.put(rb(0.09, 0.11, 0.44, 0.04), k.cloth, s * 0.2, 0.48, 0.01).rotation.z = s * 0.25;
      const wing = k.put(rb(0.1, 0.5, 0.11, 0.045), k.cloth, s * 0.19, 0.84, -0.2);
      wing.rotation.set(-0.1, s * -0.35, s * -0.04);
      k.rod(m, [s * 0.22, 0.44, -0.08], [s * 0.265, 0.65, -0.08], 0.012);
      k.put(rb(0.055, 0.03, 0.22, 0.012), makeStandard('#2f343b', 0.7), s * 0.265, 0.665, -0.08);
    }
    k.put(rb(0.22, 0.1, 0.05, 0.024), k.cloth, 0, 1.13, -0.205).rotation.x = -0.1;
    return [0.58, 1.26, 0.58];
  },

  // ---- To stand on a desk ----
  decor_computer: (g, k, dyn) =>
    small(g, () => {
      const m = k.metal;
      k.put(rb(0.2, 0.012, 0.14, 0.005), m, 0, 0.006, -0.1);
      k.put(rb(0.04, 0.16, 0.016, 0.005), m, 0, 0.09, -0.135);
      k.put(rb(0.54, 0.33, 0.022, 0.008), m, 0, 0.285, -0.12);
      const s = k.put(new THREE.PlaneGeometry(0.516, 0.306), screen(dyn), 0, 0.285, -0.1085, false);
      s.receiveShadow = false;
      keys(k, m, makeStandard(k.shade(0.12), 0.6));
      return [0.56, 0.47, 0.42];
    }),
  /** Everything in one: a coloured chin below the screen */
  computer_candy: (g, k, dyn) =>
    small(g, () => {
      const white = makeCeramicMat('#f6f4ef');
      k.put(rb(0.18, 0.01, 0.15, 0.004), k.metal, 0, 0.005, -0.1);
      k.put(rb(0.17, 0.17, 0.01, 0.004), k.metal, 0, 0.085, -0.155).rotation.x = 0.16;
      k.put(rb(0.52, 0.37, 0.016, 0.008), k.enamel, 0, 0.29, -0.125);
      k.put(rb(0.52, 0.31, 0.005, 0.002), white, 0, 0.32, -0.1155);
      k.put(new THREE.PlaneGeometry(0.49, 0.28), screen(dyn), 0, 0.322, -0.1125, false);
      keys(k, white, k.enamel);
      return [0.54, 0.49, 0.42];
    }),
  /** Wide and curved, with coloured light */
  computer_player: (g, k, dyn) =>
    small(g, () => {
      const m = iron();
      const light = k.glow(k.color, 1);
      for (const s of [-1, 1]) k.rod(m, [0, 0.02, -0.15], [s * 0.15, 0.008, -0.06], 0.009);
      k.rod(m, [0, 0.01, -0.15], [0, 0.26, -0.15], 0.014);
      const half = 0.36;
      // The hollow side of a tube faces the player; seen from inside its picture is not mirrored
      const curved = (r: number, h: number) => new THREE.CylinderGeometry(r, r, h, 24, 1, true, Math.PI - half, half * 2);
      const casing = makeStandard('#1b1e23', 0.5, 0.2, { side: THREE.DoubleSide });
      const picture = screen(dyn);
      picture.side = THREE.BackSide;
      const geo = curved(0.82, 0.255);
      const uv = geo.attributes.uv;
      for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i));
      k.put(curved(0.828, 0.285), casing, 0, 0.29, 0.7);
      k.put(geo, picture, 0, 0.29, 0.7, false);
      k.put(curved(0.834, 0.012), k.glow(k.color, 1), 0, 0.29, 0.7, false);
      keys(k, makeStandard('#1b1e23', 0.5), light, light);
      return [0.6, 0.45, 0.42];
    }),
};
