import * as THREE from 'three';
import { addFire, addHitBox, addServedMealDisplay, addSizzle, makeCeramicMat, makeStandard, makeWoodMat } from './models';
import { bowl, box, cabinet, carved, CEIL, clay, DBL, flat, front, jug, knob, lathe, mealOn, mug, shadowed, WALL, type Build, type EthnoHit } from './modelsEthno';
import { ball, cyl, marble, rb, type Kit } from './modelsVariants';
import { ornament } from './textiles';

/**
 * The second part of the country collection: corner kitchen, soft furniture and round wooden tables. As in
 * modelsEthno.ts, seats and tops keep the places of their base pieces.
 */
type P2 = [number, number];
const DIAG = Math.PI / 4;
const TILE = () => flat('#ffffff', ornament('tiles'), 0.35);
const stone = (k: Kit) => marble({ ...k, enamel: makeCeramicMat('#efebe3') });
/** Curly white wool */
const wool = (color: string, repeat: P2 = [7, 7]) => {
  const map = ornament('knots', '#fff', 4, repeat);
  return flat(color, map, 0.98, { bumpMap: map, bumpScale: 0.7 });
};

/** Draws into a group of its own that is turned and moved */
export function turned(g: THREE.Group, k: Kit, x: number, z: number, ry: number, draw: (k: Kit) => void) {
  const sub = new THREE.Group();
  sub.position.set(x, 0, z);
  sub.rotation.y = ry;
  g.add(sub);
  const put: Kit['put'] = (...a) => {
    const m = k.put(...a);
    sub.add(m);
    return m;
  };
  const rod: Kit['rod'] = (...a) => {
    const m = k.rod(...a);
    sub.add(m);
    return m;
  };
  draw({ ...k, put, rod });
}
/** An upright block over an outline on the floor (x, z) */
export function block(k: Kit, mat: THREE.Material, pts: P2[], y: number, h: number, bevel = 0) {
  const s = new THREE.Shape(pts.map(([x, z]) => new THREE.Vector2(x, -z)));
  const geo = new THREE.ExtrudeGeometry(s, { depth: h - bevel * 2, bevelEnabled: bevel > 0, bevelSize: bevel, bevelThickness: bevel, bevelOffset: -bevel, bevelSegments: 2 });
  return k.put(geo.rotateX(-Math.PI / 2), mat, 0, y + bevel, 0);
}
/** Outline turned by an angle inwards, for plinths and tops that stand back or out */
const grow = (pts: P2[], by: number): P2[] => {
  const n = pts.length;
  return pts.map((p, i) => {
    const [a, b] = [pts[(i + n - 1) % n], pts[(i + 1) % n]];
    const side = (u: P2, v: P2) => {
      const l = Math.hypot(v[0] - u[0], v[1] - u[1]);
      return [(v[1] - u[1]) / l, -(v[0] - u[0]) / l];
    };
    const [m, q] = [side(a, p), side(p, b)];
    const f = by / (1 + m[0] * q[0] + m[1] * q[1]);
    return [p[0] + (m[0] + q[0]) * f, p[1] + (m[1] + q[1]) * f];
  });
};
/** A soft band that follows a line seen from the side */
function band(line: P2[], thick: number, wide: number, bevel = 0.05) {
  const curve = new THREE.CatmullRomCurve3(line.map(([z, y]) => new THREE.Vector3(z, y, 0)));
  const mid = curve.getSpacedPoints(36);
  const [up, down]: [THREE.Vector2[], THREE.Vector2[]] = [[], []];
  const half = thick / 2 - bevel;
  mid.forEach((p, i) => {
    const t = curve.getTangentAt(i / 36);
    up.push(new THREE.Vector2(p.x - t.y * half, p.y + t.x * half));
    down.push(new THREE.Vector2(p.x + t.y * half, p.y - t.x * half));
  });
  const geo = new THREE.ExtrudeGeometry(new THREE.Shape([...up, ...down.reverse()]), { depth: wide - bevel * 2, bevelSize: bevel, bevelThickness: bevel, bevelSegments: 4 });
  // Its length runs along z, its width along x
  return geo.translate(0, 0, -wide / 2 + bevel).rotateY(-Math.PI / 2);
}
/** Doors and a drawer as wide as one cupboard */
function doors(k: Kit, carve = false) {
  front(k, 0, 0.755, 0.405, 0.88, 0.13);
  k.put(rb(0.16, 0.014, 0.018, 0.006), k.black, 0, 0.76, 0.43);
  for (const s of [-1, 1]) {
    front(k, s * 0.222, 0.39, 0.405, 0.43, 0.56, carve && s > 0 ? 'carve' : undefined);
    knob(k, s * 0.045, 0.56, 0.425, 0.014);
  }
}
function drawers(k: Kit, w: number, z: number, list: Array<[number, number]>) {
  for (const [y, h] of list) {
    front(k, 0, y, z, w, h, undefined, 0.03);
    knob(k, 0, y, z + 0.022, 0.015);
  }
}
const CORNER: P2[] = [[-0.95, -0.95], [1, -0.95], [1, -0.05], [-0.05, -0.05], [-0.05, 1], [-0.95, 1]];
/** Two arms along two walls; one stands where they meet */
function corner(g: THREE.Group, k: Kit, marbled: boolean, sink: boolean): EthnoHit {
  shadowed(g, 2, 2);
  block(k, k.dark, [[-0.93, -0.93], [0.99, -0.93], [0.99, -0.15], [-0.15, -0.15], [-0.15, 0.99], [-0.93, 0.99]], 0, 0.08);
  block(k, k.wood, [[-0.94, -0.94], [0.985, -0.94], [0.985, -0.105], [-0.105, -0.105], [-0.105, 0.985], [-0.94, 0.985]], 0.08, 0.76);
  if (marbled) block(k, stone(k), CORNER, 0.84, 0.074, 0.004);
  else {
    block(k, k.wood, CORNER, 0.837, 0.07, 0.006);
    block(k, TILE(), CORNER, 0.907, 0.007);
  }
  const edge = marbled ? stone(k) : TILE();
  k.put(box(1.95, 0.1, 0.022), edge, 0.025, 0.96, -0.935);
  k.put(box(0.022, 0.1, 1.95), edge, -0.935, 0.96, 0.025);
  turned(g, k, 0.45, -0.5, 0, (q) => doors(q, sink));
  turned(g, k, -0.5, 0.45, Math.PI / 2, (q) => doors(q));
  if (sink)
    turned(g, k, -0.36, -0.36, DIAG, (q) => {
      const white = makeStandard('#f6f4ef', 0.25);
      q.put(rb(0.62, 0.018, 0.44, 0.008), white, 0, 0.918, 0);
      q.put(box(0.5, 0.004, 0.32), makeStandard('#c9c6bf', 0.3), 0, 0.9285, 0.02);
      q.put(cyl(0.022, 0.022, 0.005, 16), q.gold, 0, 0.932, 0.02);
      const tap = new THREE.CatmullRomCurve3([[0, 0.92, -0.29], [0, 1.17, -0.29], [0, 1.26, -0.22], [0, 1.22, -0.12], [0, 1.16, -0.1]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
      q.put(new THREE.TubeGeometry(tap, 30, 0.013, 8), q.gold, 0, 0, 0);
      for (const s of [-1, 1]) q.rod(q.gold, [s * 0.02, 0.97, -0.29], [s * 0.085, 1.0, -0.29], 0.009);
    });
  // The second arm has a touch area of its own; the corner between them is floor
  addHitBox(g, 0.92, 1, 0.98, 0, 0.5);
  g.children[g.children.length - 1].position.x = -0.5;
  return [1.95, sink ? 1.25 : 1, 0.92, 0, -0.5];
}

/** One cell where two rows meet: as deep as the cupboards beside it, and level with them */
function joint(g: THREE.Group, k: Kit, top: 'tiles' | 'stone' | 'white'): EthnoHit {
  shadowed(g, 1, 1);
  const outline = (back: number, front: number): P2[] => [[back, back], [0.5, back], [0.5, front], [front, front], [front, 0.5], [back, 0.5]];
  if (top === 'white') block(k, k.wood, outline(-0.42, 0.42), 0, 0.84);
  else {
    block(k, k.dark, outline(-0.4, 0.36), 0, 0.08);
    block(k, k.wood, outline(-0.42, 0.4), 0.08, 0.76);
  }
  if (top === 'white') block(k, k.white, outline(-0.44, 0.44), 0.8375, 0.075, 0.006);
  else if (top === 'stone') block(k, stone(k), outline(-0.45, 0.45), 0.84, 0.074, 0.004);
  else {
    block(k, k.wood, outline(-0.45, 0.45), 0.837, 0.07, 0.006);
    block(k, TILE(), outline(-0.45, 0.45), 0.907, 0.007);
  }
  return [0.96, 0.92, 0.96];
}

/** Lower cupboard with a stone top */
function stoneTop(g: THREE.Group, k: Kit, face: 'drawers' | 'doors' | 'none') {
  shadowed(g, 1.02, 0.96);
  k.put(box(0.94, 0.08, 0.76), k.dark, 0, 0.04, -0.02);
  k.put(rb(0.98, 0.76, 0.82, 0.006), k.wood, 0, 0.46, -0.01);
  k.put(rb(1.0, 0.074, 0.9, 0.006), stone(k), 0, 0.877, 0);
  if (face === 'drawers') drawers(k, 0.93, 0.405, [[0.735, 0.17], [0.5, 0.27], [0.215, 0.27]]);
  if (face === 'doors')
    for (const s of [-1, 1]) {
      front(k, s * 0.234, 0.455, 0.405, 0.46, 0.73);
      knob(k, s * 0.045, 0.7, 0.425, 0.014);
    }
}
/** A door with a raised arch in it */
function arched(k: Kit, x: number, y: number, z: number, w: number, h: number) {
  k.put(rb(w, h, 0.022, 0.005), k.wood, x, y, z);
  const r = w / 2 - 0.055;
  const s = new THREE.Shape();
  s.moveTo(-r, -h / 2 + 0.06);
  s.lineTo(r, -h / 2 + 0.06);
  s.lineTo(r, h / 2 - 0.06 - r);
  s.absarc(0, h / 2 - 0.06 - r, r, 0, Math.PI, false);
  s.closePath();
  const inner = new THREE.Path(s.getPoints(20).map((p) => new THREE.Vector2(p.x * 0.88, p.y * (1 - 0.024 / h) - 0.002)));
  s.holes.push(inner);
  k.put(new THREE.ExtrudeGeometry(s, { depth: 0.006, bevelEnabled: false, curveSegments: 20 }), makeStandard(k.shade(-0.1), 0.6), x, y, z + 0.009);
}
const slabTop = (pts: P2[], h: number, mat: THREE.Material, k: Kit, y: number) => {
  const curve = new THREE.CatmullRomCurve3(pts.map(([x, z]) => new THREE.Vector3(x, 0, z)), true);
  return block(k, mat, curve.getSpacedPoints(56).slice(0, 56).map((p) => [p.x, p.z] as P2), y, h, 0.012);
};
const barStool = (k: Kit, x: number, z: number, away: number) => {
  // Its back is on the side away from the worktop
  k.put(rb(0.36, 0.04, 0.32, 0.016), k.wood, x, 0.63, z);
  for (const sx of [-1, 1]) {
    k.rod(k.wood, [x + sx * 0.17, 0, z - away * 0.14], [x + sx * 0.14, 0.62, z - away * 0.11], 0.015);
    k.rod(k.wood, [x + sx * 0.17, 0, z + away * 0.15], [x + sx * 0.15, 0.62, z + away * 0.13], 0.015);
    k.rod(k.wood, [x + sx * 0.15, 0.62, z + away * 0.13], [x + sx * 0.155, 0.86, z + away * 0.17], 0.014);
    k.rod(k.wood, [x + sx * 0.16, 0.22, z - 0.13], [x + sx * 0.16, 0.22, z + 0.13], 0.01);
  }
  k.rod(k.wood, [x - 0.16, 0.2, z - away * 0.135], [x + 0.16, 0.2, z - away * 0.135], 0.01);
  k.put(rb(0.35, 0.09, 0.022, 0.01), k.wood, x, 0.85, z + away * 0.168);
};

export const FOLK: Record<string, Build> = {
  // ---- Corner kitchen ----
  kitchen_corner: (g, k) => corner(g, k, false, false),
  corner_stone: (g, k) => corner(g, k, true, false),
  kitchen_sink_corner: (g, k) => corner(g, k, false, true),
  counter_corner: (g, k) => joint(g, k, 'tiles'),
  counter_corner_stone: (g, k) => joint(g, k, 'stone'),
  counter_corner_white: (g, k) => joint(g, k, 'white'),
  cab_corner: (g, k) => {
    const [y0, h, d] = [1.42, 0.68, 0.33];
    const f = WALL + d;
    block(k, k.wood, [[WALL, WALL], [0.5, WALL], [0.5, f], [f, f], [f, 0.5], [WALL, 0.5]], y0, h);
    const w = 0.5 - f - 0.02;
    for (const ry of [0, Math.PI / 2])
      turned(g, k, 0, 0, ry, (q) => {
        const x = (ry ? -1 : 1) * (f + 0.015 + w / 2);
        front(q, x, y0 + h / 2, f + 0.005, w, h - 0.02);
        knob(q, x - (ry ? -1 : 1) * (w / 2 - 0.03), y0 + 0.1, f + 0.024, 0.014);
      });
    addHitBox(g, 0.36, h, 0.9, y0, 0.05);
    g.children[g.children.length - 1].position.x = WALL + d / 2;
    return [0.98, h, 0.36, y0, WALL + d / 2];
  },
  cab_corner_glass: (g, k) => {
    const [y0, h, f] = [1.42, 0.72, WALL + 0.33];
    const p: P2[] = [[WALL, WALL], [0.5, WALL], [0.5, f], [f, 0.5], [WALL, 0.5]];
    for (const y of [y0, y0 + h - 0.025]) block(k, k.wood, p, y, 0.025);
    for (const y of [y0 + 0.24, y0 + 0.47]) block(k, k.wood, grow(p, -0.03), y, 0.016);
    k.put(box(0.9, h, 0.014), k.wood, 0.05, y0 + h / 2, WALL + 0.007);
    k.put(box(0.014, h, 0.9), k.wood, WALL + 0.007, y0 + h / 2, 0.05);
    k.put(box(0.02, h, 0.33), k.wood, 0.49, y0 + h / 2, WALL + 0.165);
    k.put(box(0.33, h, 0.02), k.wood, WALL + 0.165, y0 + h / 2, 0.49);
    const dish = clay('#f0e8da');
    for (const y of [y0 + 0.025, y0 + 0.256, y0 + 0.486])
      for (const [x, z] of [[-0.12, 0.14], [0.14, -0.12]]) for (let i = 0; i < 2; i++) bowl(k, x, y + i * 0.028, z, 0.085, dish);
    turned(g, k, (0.5 + f) / 2, (0.5 + f) / 2, DIAG, (q) => {
      const w = (0.5 - f) * Math.SQRT2;
      const pane = q.glass('#e4f0ee', 0.22);
      for (const s of [-1, 1]) {
        const x = (s * w) / 4;
        const own = w / 2 - 0.01;
        for (const e of [-1, 1]) {
          q.put(box(0.045, h - 0.02, 0.022), q.wood, x + e * (own / 2 - 0.0225), y0 + h / 2, 0.006);
          q.put(box(own, 0.045, 0.022), q.wood, x, y0 + h / 2 + e * (h / 2 - 0.033), 0.006);
        }
        q.put(box(own - 0.08, h - 0.1, 0.004), pane, x, y0 + h / 2, 0.004, false);
        knob(q, s * 0.03, y0 + 0.16, 0.026, 0.013);
      }
    });
    return [0.92, h, 0.92, y0];
  },
  cab_end: (g, k) => {
    // Open shelves with a round corner: the end of a row
    const [y0, h, d] = [1.42, 0.68, 0.33];
    const p: P2[] = [[-0.5, WALL], [-0.2, WALL], [-0.2, WALL + 0.06]];
    for (let i = 1; i <= 8; i++) p.push([-0.47 + Math.cos((i / 8) * (Math.PI / 2)) * 0.27, WALL + 0.06 + Math.sin((i / 8) * (Math.PI / 2)) * 0.27]);
    p.push([-0.5, WALL + d]);
    for (let i = 0; i < 4; i++) block(k, k.wood, p, y0 + (i * (h - 0.022)) / 3, 0.022);
    k.put(box(0.3, h, 0.015), k.wood, -0.35, y0 + h / 2, WALL + 0.008);
    k.put(box(0.02, h, d), k.wood, -0.49, y0 + h / 2, WALL + d / 2);
    jug(k, -0.36, y0 + 0.022, WALL + 0.14, 0.8, clay());
    bowl(k, -0.35, y0 + 0.241, WALL + 0.14, 0.09, clay('#eadfcb'));
    bowl(k, -0.35, y0 + 0.265, WALL + 0.14, 0.09, clay('#eadfcb'));
    mug(k, -0.38, y0 + 0.46, WALL + 0.12, clay('#c98a62'));
    addHitBox(g, 0.32, h, 0.36, y0, WALL + d / 2);
    g.children[g.children.length - 1].position.x = -0.35;
    return [0.01, h, 0.01, y0, WALL + d / 2];
  },
  cab_arch: (_g, k) => {
    const c = cabinet(k, false, 1.36, 0.92);
    for (const s of [-1, 1]) {
      arched(k, s * 0.244, c.y0 + c.h / 2, c.face + 0.005, 0.475, c.h - 0.015);
      knob(k, s * 0.04, c.y0 + 0.1, c.face + 0.026, 0.013);
    }
    return [0.98, c.h, 0.36, c.y0, c.z];
  },
  tall_corner: (g, k) => {
    shadowed(g, 1, 1);
    const p: P2[] = [[-0.45, -0.45], [0.46, -0.45], [0.46, -0.1], [-0.1, 0.46], [-0.45, 0.46]];
    const inner = grow(p, -0.02);
    block(k, k.dark, grow(p, -0.05), 0, 0.09);
    block(k, k.wood, inner, 0.09, 0.62);
    k.put(box(0.9, 1.26, 0.02), k.wood, 0, 1.33, -0.43);
    k.put(box(0.02, 1.26, 0.9), k.wood, -0.43, 1.33, 0);
    k.put(box(0.03, 1.26, 0.34), k.wood, 0.435, 1.33, -0.27);
    k.put(box(0.34, 1.26, 0.03), k.wood, -0.27, 1.33, 0.435);
    for (const y of [0.95, 1.21, 1.47, 1.73]) block(k, k.wood, grow(p, -0.03), y, 0.02);
    block(k, k.wood, inner, 1.93, 0.13);
    block(k, k.wood, grow(p, 0.03), 2.06, 0.04, 0.008);
    turned(g, k, 0.18, 0.18, DIAG, (q) => {
      for (const s of [-1, 1]) {
        q.put(rb(0.07, 1.98, 0.03, 0.006), q.wood, s * 0.36, 1.07, -0.012);
        front(q, s * 0.16, 0.4, -0.008, 0.31, 0.56);
        knob(q, s * 0.03, 0.55, 0.014, 0.014);
      }
      q.put(box(0.76, 0.1, 0.01), carved(q, 'meander', [1, 1]), 0, 1.99, -0.012);
    });
    const pale = clay('#eadfcb');
    jug(k, -0.02, 0.71, -0.02, 0.95, clay());
    jug(k, 0.2, 0.71, -0.2, 0.75, pale);
    for (let i = 0; i < 3; i++) bowl(k, 0, 0.97 + i * 0.024, 0, 0.12, i === 1 ? clay() : pale);
    jug(k, 0.16, 1.23, -0.18, 0.7, clay('#c98a62'));
    jug(k, -0.16, 1.23, 0.14, 0.75, pale);
    for (let i = 0; i < 4; i++) k.put(cyl(0.13, 0.09, 0.014, 24), pale, 0, 1.5 + i * 0.016, 0);
    mug(k, 0.02, 1.75, 0.02, clay());
    mug(k, 0.18, 1.75, -0.16, pale);
    return [0.96, 2.1, 0.96];
  },
  // ---- Oak and stone ----
  counter_stone: (g, k, dyn) => {
    stoneTop(g, k, 'drawers');
    if (dyn?.servedMeal) addServedMealDisplay(g, dyn.servedMeal, 0.915, 0.14, 0.1, false);
    return [1, 1, 0.94];
  },
  sink_steel: (g, k) => {
    stoneTop(g, k, 'doors');
    k.put(rb(0.62, 0.008, 0.46, 0.003), k.chrome, 0, 0.916, 0.04);
    k.put(box(0.54, 0.004, 0.38), makeStandard('#7b858f', 0.35, 0.6), 0, 0.921, 0.04);
    k.put(cyl(0.022, 0.022, 0.005, 16), k.black, 0, 0.924, 0.04);
    const tap = new THREE.CatmullRomCurve3([[0, 0.91, -0.28], [0, 1.18, -0.28], [0, 1.27, -0.19], [0, 1.2, -0.1], [0, 1.15, -0.09]].map(([x, y, z]) => new THREE.Vector3(x, y, z)));
    k.put(new THREE.TubeGeometry(tap, 30, 0.012, 8), k.chrome, 0, 0, 0);
    k.rod(k.chrome, [0.02, 0.98, -0.28], [0.09, 1.0, -0.28], 0.008);
    return [1, 1.25, 0.94];
  },
  stove_stone: (g, k, dyn) => {
    stoneTop(g, k, 'none');
    front(k, 0, 0.13, 0.405, 0.93, 0.1);
    k.put(rb(0.9, 0.62, 0.02, 0.008), k.chrome, 0, 0.5, 0.41);
    k.put(rb(0.72, 0.34, 0.008, 0.012), makeStandard('#171c24', 0.12, 0.3), 0, 0.42, 0.42);
    k.put(rb(0.2, 0.06, 0.006, 0.004), makeStandard('#10151c', 0.2, 0.2), 0, 0.745, 0.421);
    k.put(cyl(0.011, 0.011, 0.74, 10), k.chrome, 0, 0.65, 0.45).rotation.z = Math.PI / 2;
    for (const x of [-0.34, -0.22, 0.22, 0.34]) k.put(cyl(0.022, 0.024, 0.025, 16), k.black, x, 0.745, 0.43).rotation.x = Math.PI / 2;
    k.put(rb(0.8, 0.008, 0.56, 0.003), makeStandard('#11151c', 0.16, 0.2), 0, 0.918, 0.02);
    const cooks = dyn?.activeCookingColor;
    ([[-0.2, -0.12, 0.1], [0.2, -0.12, 0.08], [-0.2, 0.16, 0.08], [0.2, 0.17, 0.11]] as const).forEach(([x, z, r], i) => {
      k.put(new THREE.TorusGeometry(r, 0.004, 6, 34), cooks && i === 3 ? k.glow('#f97316', 1.6) : makeStandard('#6b7480', 0.4), x, 0.923, z, false).rotation.x = Math.PI / 2;
    });
    if (cooks) addSizzle(g, cooks);
    return [1, 1, 0.94];
  },
  fridge_built: (g, k) => {
    shadowed(g, 1.02, 0.96);
    k.put(box(0.94, 0.08, 0.76), k.dark, 0, 0.04, -0.02);
    k.put(rb(0.98, 2.04, 0.84, 0.006), k.wood, 0, 1.1, -0.01);
    front(k, 0, 0.27, 0.415, 0.94, 0.34);
    k.put(cyl(0.01, 0.01, 0.42, 10), k.black, 0, 0.36, 0.45).rotation.z = Math.PI / 2;
    for (const s of [-1, 1]) {
      front(k, s * 0.237, 0.96, 0.415, 0.465, 1.0);
      k.put(cyl(0.011, 0.011, 0.5, 10), k.black, s * 0.045, 0.98, 0.452);
      arched(k, s * 0.237, 1.78, 0.415, 0.465, 0.6);
      knob(k, s * 0.04, 1.55, 0.437, 0.013);
    }
    return [1, 2.14, 0.92];
  },
  island_marble: (g, k, dyn) => {
    shadowed(g, 1.95, 1.15);
    k.put(box(1.7, 0.08, 0.56), k.dark, 0, 0.04, -0.12);
    k.put(rb(1.78, 0.78, 0.64, 0.006), k.wood, 0, 0.47, -0.12);
    for (let i = 0; i < 17; i++) k.put(box(0.006, 0.76, 0.004), makeWoodMat(k.shade(-0.12), 4, 0.25), -0.8 + i * 0.1, 0.47, 0.201, false);
    k.put(rb(1.88, 0.075, 0.84, 0.008), stone(k), 0, 0.8905, -0.05);
    for (const x of [-0.45, 0.45]) barStool(k, x, 0.55, 1);
    if (dyn?.servedMeal) addServedMealDisplay(g, dyn.servedMeal, 0.93, 0, -0.04);
    return [1.9, 1.05, 1.05];
  },
  cupboard_arch: (g, k) => {
    shadowed(g, 0.98, 0.6);
    const [r, d, z, spring] = [0.45, 0.42, -0.2, 1.62];
    const outer = (q: number) => {
      const s = new THREE.Shape();
      s.moveTo(-q, 0.74);
      s.lineTo(q, 0.74);
      s.lineTo(q, spring);
      s.absarc(0, spring, q, 0, Math.PI, false);
      s.closePath();
      return s;
    };
    const plate = (s: THREE.Shape, t: number) => new THREE.ExtrudeGeometry(s, { depth: t, bevelEnabled: false, curveSegments: 26 });
    k.put(plate(outer(r), 0.02), makeWoodMat(k.shade(-0.05), 4, 0.25), 0, 0, z - d / 2);
    const ring = outer(r);
    ring.holes.push(new THREE.Path(outer(r - 0.05).getPoints(26)));
    k.put(plate(ring, 0.03), k.wood, 0, 0, z + d / 2 - 0.03);
    const shell = outer(r);
    shell.holes.push(new THREE.Path(outer(r - 0.018).getPoints(26)));
    k.put(plate(shell, d - 0.02), k.wood, 0, 0, z - d / 2);
    k.put(rb(0.9, 0.66, d, 0.006), k.wood, 0, 0.42, z);
    k.put(rb(0.94, 0.03, d + 0.03, 0.008), k.wood, 0, 0.755, z);
    k.legs(k.wood, 0.4, 0.16, 0.12, 0.03, 0, 0.026, z);
    for (const s of [-1, 1]) {
      front(k, s * 0.212, 0.42, z + d / 2 + 0.004, 0.41, 0.58);
      knob(k, s * 0.035, 0.56, z + d / 2 + 0.024, 0.014);
    }
    for (const y of [1.05, 1.34, 1.62]) k.put(box(0.86, 0.02, d - 0.05), k.wood, 0, y, z - 0.005);
    const [pale, warm] = [clay('#efe7d8'), clay()];
    const dish = k.put(cyl(0.12, 0.08, 0.014, 28), pale, -0.16, 1.76, z - 0.1);
    dish.rotation.x = 1.25;
    jug(k, 0.05, 1.63, z, 0.7, pale);
    jug(k, 0.22, 1.63, z, 0.6, warm);
    for (const [x, y] of [[-0.28, 1.35], [-0.14, 1.35], [0.0, 1.35]]) mug(k, x, y, z + 0.02, pale, 0.4);
    jug(k, 0.16, 1.35, z, 0.75, warm);
    jug(k, 0.31, 1.35, z, 0.65, pale);
    for (let i = 0; i < 3; i++) bowl(k, 0.24, 1.06 + i * 0.022, z, 0.1, pale);
    for (let i = 0; i < 2; i++) bowl(k, 0.0, 1.06 + i * 0.022, z, 0.09, warm);
    jug(k, -0.26, 1.06, z, 0.95, pale);
    for (let i = 0; i < 5; i++) k.put(cyl(0.12, 0.08, 0.012, 24), pale, -0.22, 0.777 + i * 0.014, z);
    jug(k, 0.2, 0.77, z, 1.05, warm);
    return [0.94, 2.1, 0.5, 0, z];
  },
  // ---- Living room ----
  sofa_module: (g, k) => {
    shadowed(g, 2.05, 2.05);
    const { put } = k;
    const base = makeStandard('#3a2c24', 0.9);
    put(box(1.76, 0.06, 0.76), base, 0, 0.03, -0.48);
    put(box(0.8, 0.06, 1.7), base, -0.48, 0.03, 0);
    // The long part, the seat beside it, and a back on each
    put(rb(0.93, 0.41, 1.86, 0.09), k.cloth, -0.475, 0.265, 0.01);
    put(rb(0.93, 0.41, 0.94, 0.09), k.cloth, 0.475, 0.265, -0.45);
    for (const x of [-0.475, 0.475]) put(rb(0.92, 0.5, 0.26, 0.1), k.cloth, x, 0.6, -0.79);
    put(rb(0.24, 0.26, 0.9, 0.09), k.cloth, 0.82, 0.56, -0.45);
    const own = k.fabric(k.shade(-0.03));
    for (const [x, ry] of [[-0.62, 0.25], [0.45, -0.2]]) put(rb(0.36, 0.34, 0.14, 0.06), own, x, 0.66, -0.58).rotation.set(-0.25, ry, 0);
    return [1.92, 0.9, 1.92];
  },
  arm_boucle: (g, k) => {
    shadowed(g, 0.95, 0.92);
    const w = wool(k.color);
    k.put(lathe([[0.001, 0.03], [0.3, 0.03], [0.4, 0.09], [0.42, 0.2], [0.38, 0.3], [0.001, 0.32]], 36), w, 0, 0, 0.01);
    k.put(rb(0.56, 0.2, 0.62, 0.09), w, 0, 0.4, 0.08);
    // Arms and back in one thick curl
    for (const [r, y, rise, t] of [[0.33, 0.36, 0.06, 0.13], [0.33, 0.5, 0.26, 0.125]] as const) {
      const pts: THREE.Vector3[] = [];
      for (let i = 0; i <= 14; i++) {
        const q = -1 + i / 7;
        const a = -Math.PI / 2 + q * 2.0;
        pts.push(new THREE.Vector3(Math.cos(a) * r, y + rise * Math.cos((q * Math.PI) / 2) ** 1.4, Math.sin(a) * r * 0.95));
      }
      k.put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), 44, t, 14), w, 0, 0, 0);
      for (const e of [pts[0], pts[14]]) k.put(ball(t, 16), w, e.x, e.y, e.z);
    }
    k.put(rb(0.34, 0.2, 0.15, 0.07), w, 0, 0.6, -0.15).rotation.x = -0.25;
    return [0.92, 0.9, 0.9];
  },
  arm_wave: (g, k) => {
    shadowed(g, 0.8, 0.98);
    k.put(band([[-0.38, 0.98], [-0.35, 0.78], [-0.27, 0.56], [-0.1, 0.42], [0.06, 0.425], [0.18, 0.37], [0.24, 0.22], [0.23, 0.08]], 0.17, 0.62, 0.055), wool(k.color), 0, 0, 0);
    k.put(band([[-0.27, 0.5], [-0.33, 0.32], [-0.33, 0.14], [-0.24, 0.07], [-0.06, 0.07]], 0.13, 0.56, 0.045), wool(k.color), 0, 0, 0);
    return [0.72, 1.08, 0.94];
  },
  bench_curved: (g, k) => {
    shadowed(g, 1.8, 0.6);
    for (const s of [-1, 1]) {
      const end = k.put(band([[0.66, 0.02], [0.665, 0.2], [0.7, 0.36], [0.79, 0.47], [0.83, 0.58]], 0.11, 0.46, 0.03), k.wood, 0, 0, 0);
      end.rotation.y = (s * Math.PI) / 2;
    }
    k.put(rb(1.5, 0.05, 0.38, 0.02), k.wood, 0, 0.375, 0);
    k.put(rb(1.42, 0.085, 0.42, 0.04), wool('#f1ebdf'), 0, 0.434, 0);
    return [1.76, 0.6, 0.5];
  },
  coffee_round: (g, k) => {
    shadowed(g, 0.98, 0.98);
    k.put(cyl(0.45, 0.435, 0.05, 52), k.wood, 0, 0.386, 0);
    for (let i = 0; i < 4; i++) {
      const a = (i / 4) * Math.PI * 2 + DIAG;
      k.put(rb(0.17, 0.36, 0.09, 0.02), k.wood, Math.cos(a) * 0.23, 0.18, Math.sin(a) * 0.23).rotation.y = -a;
    }
    return [0.92, 0.45, 0.92];
  },
  coffee_kidney: (g, k) => {
    shadowed(g, 1, 0.8);
    slabTop([[-0.45, 0.02], [-0.34, -0.25], [-0.05, -0.3], [0.25, -0.3], [0.45, -0.1], [0.4, 0.17], [0.18, 0.28], [-0.04, 0.24], [-0.26, 0.28]], 0.05, k.wood, k, 0.361);
    for (const [x, ry] of [[-0.24, 0.5], [0.22, -0.4]]) {
      const l = k.put(cyl(0.09, 0.1, 0.362, 20), k.wood, x, 0.181, -0.01);
      l.scale.z = 2.1;
      l.rotation.y = ry;
    }
    return [0.94, 0.45, 0.66];
  },
  trunk_iron: (g, k) => {
    shadowed(g, 1, 0.68);
    const iron = makeStandard('#2f2b28', 0.45, 0.6);
    k.put(rb(0.88, 0.36, 0.54, 0.008), k.wood, 0, 0.2, 0);
    k.put(rb(0.9, 0.13, 0.56, 0.014), k.wood, 0, 0.455, 0);
    k.put(box(0.885, 0.008, 0.545), makeStandard('#2a1c12', 0.9), 0, 0.386, 0);
    for (const x of [-0.39, 0, 0.39]) {
      for (const z of [-0.274, 0.274]) k.put(box(0.055, 0.36, 0.008), iron, x, 0.2, z);
      k.put(rb(0.055, 0.142, 0.575, 0.012), iron, x, 0.455, 0);
      for (const y of [0.08, 0.2, 0.32]) k.put(ball(0.008, 6), iron, x, y, 0.28);
    }
    for (const y of [0.05]) k.put(rb(0.9, 0.05, 0.56, 0.008), iron, 0, y, 0);
    k.put(rb(0.09, 0.12, 0.016, 0.004), iron, 0, 0.36, 0.286);
    k.put(cyl(0.012, 0.012, 0.01, 12), k.gold, 0, 0.35, 0.295).rotation.x = Math.PI / 2;
    for (const s of [-1, 1]) {
      const h = k.put(new THREE.TorusGeometry(0.06, 0.01, 8, 18, Math.PI), iron, s * 0.45, 0.27, 0);
      h.rotation.set(Math.PI, Math.PI / 2, 0);
    }
    return [0.92, 0.55, 0.6];
  },
  sideboard_carved: (g, k) => {
    shadowed(g, 1.8, 0.6);
    for (const x of [-0.72, 0.72]) for (const z of [-0.14, 0.14]) k.rod(k.wood, [x * 1.05, 0, z * 1.35], [x, 0.18, z], 0.016, 0.024);
    k.put(rb(1.66, 0.6, 0.46, 0.01), k.wood, 0, 0.47, 0);
    k.put(rb(1.7, 0.03, 0.48, 0.008), k.wood, 0, 0.785, 0);
    for (const s of [-1, 1]) {
      front(k, s * 0.41, 0.47, 0.232, 0.78, 0.55, undefined, 0.02);
      for (const y of [0.66, 0.28]) k.put(box(0.73, 0.1, 0.008), carved(k, 'meander', [1.2, 1]), s * 0.41, y, 0.246);
      k.put(box(0.73, 0.26, 0.008), carved(k, 'carve', [2.4, 1]), s * 0.41, 0.47, 0.246);
      knob(k, s * 0.045, 0.47, 0.262, 0.016);
    }
    return [1.72, 0.84, 0.54];
  },
  fireplace_round: (g, k) => {
    shadowed(g, 0.85, 0.85);
    const [r, gap] = [0.3, 0.62];
    const tile = makeStandard(k.color, 0.22, 0.02, DBL);
    const seam = makeStandard(k.shade(-0.16), 0.5);
    const soot = makeStandard('#171311', 0.95, 0, DBL);
    const ring = (y: number, h: number, q = 0.02) => k.put(rbRing(r + q, h), tile, 0, y, 0);
    k.put(cyl(r + 0.035, r + 0.045, 0.08, 40), tile, 0, 0.04, 0);
    k.put(cyl(r, r, 0.26, 40), tile, 0, 0.21, 0);
    k.put(cyl(r, r, 0.78, 40), tile, 0, 1.25, 0);
    k.put(new THREE.CylinderGeometry(r, r, 0.52, 36, 1, true, gap, Math.PI * 2 - gap * 2), tile, 0, 0.6, 0);
    k.put(new THREE.CylinderGeometry(r - 0.03, r - 0.03, 0.52, 30, 1, true, gap - 0.1, Math.PI * 2 - gap * 2 + 0.2), soot, 0, 0.6, 0);
    k.put(cyl(r - 0.02, r - 0.02, 0.02, 32), soot, 0, 0.35, 0);
    k.put(cyl(r - 0.02, r - 0.02, 0.02, 32), soot, 0, 0.85, 0);
    for (const y of [0.31, 0.88, 1.2, 1.62]) ring(y, 0.035);
    k.put(cyl(r - 0.02, r + 0.03, 0.05, 40), tile, 0, 1.665, 0);
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      for (const [y, h] of [[1.04, 0.28], [1.41, 0.38], [0.2, 0.2]]) k.put(box(0.006, h, 0.004), seam, Math.sin(a) * r, y, Math.cos(a) * r, false).rotation.y = a;
      if (Math.cos(a) < Math.cos(gap)) k.put(box(0.006, 0.52, 0.004), seam, Math.sin(a) * r, 0.6, Math.cos(a) * r, false).rotation.y = a;
    }
    // The door: a black frame with glass that follows the curve
    for (const y of [0.355, 0.845]) k.put(new THREE.CylinderGeometry(r + 0.008, r + 0.008, 0.035, 20, 1, true, -gap, gap * 2), applyDark(), 0, y, 0);
    for (const s of [-1, 1]) k.put(rb(0.03, 0.52, 0.022, 0.005), applyDark(), Math.sin(s * gap) * (r + 0.004), 0.6, Math.cos(gap) * (r + 0.004)).rotation.y = s * gap;
    k.put(new THREE.CylinderGeometry(r + 0.004, r + 0.004, 0.46, 20, 1, true, -gap, gap * 2), k.glass('#ffe9d0', 0.1), 0, 0.6, 0, false);
    k.rod(k.gold, [Math.sin(0.5) * 0.33, 0.54, Math.cos(0.5) * 0.33], [Math.sin(0.5) * 0.33, 0.66, Math.cos(0.5) * 0.33], 0.009);
    for (const [x, z, ry] of [[-0.02, 0.02, 0.3], [0.03, 0.1, -0.5], [0, 0.05, 1.3]]) {
      const log = k.put(cyl(0.032, 0.036, 0.3, 10), k.dark, x, 0.39 + ry * 0.012, z);
      log.rotation.set(0, ry, Math.PI / 2);
    }
    k.put(cyl(0.075, 0.075, 0.03, 24), k.black, 0, 1.7, 0);
    k.put(cyl(0.06, 0.06, CEIL - 1.7, 24), makeStandard('#26262a', 0.55, 0.35), 0, (CEIL + 1.7) / 2, 0);
    addFire(g, [
      ['#f97316', '#fb923c', 1.4, 0.09, 0.3, -0.06, 0.4, 0.08],
      ['#facc15', '#fde047', 1.5, 0.07, 0.24, 0.06, 0.4, 0.12],
      ['#fb923c', '#f97316', 1.3, 0.06, 0.2, 0.0, 0.4, 0.16],
    ]);
    return [0.74, 1.75, 0.74];
  },
  // ---- Dining ----
  table_slab: (g, k, dyn) => {
    shadowed(g, 2.95, 1);
    k.put(rb(2.8, 0.06, 0.92, 0.014), k.wood, 0, 0.741, 0);
    for (const s of [-1, 1]) {
      k.put(rb(0.1, 0.71, 0.62, 0.014), k.wood, s * 0.92, 0.355, 0);
      k.put(rb(0.34, 0.71, 0.09, 0.014), k.wood, s * 0.8, 0.355, 0);
    }
    const meal = mealOn(dyn);
    if (meal) addServedMealDisplay(g, meal, 0.785, 0, 0, true);
    return [2.84, 0.9, 0.96];
  },
  chair_curved: (g, k) => {
    shadowed(g, 0.56, 0.56);
    for (const s of [-1, 1]) {
      k.rod(k.wood, [s * 0.215, 0, 0.19], [s * 0.2, 0.46, 0.17], 0.02, 0.022);
      k.rod(k.wood, [s * 0.2, 0, -0.22], [s * 0.2, 0.46, -0.18], 0.02, 0.022);
      k.rod(k.wood, [s * 0.2, 0.46, -0.18], [s * 0.212, 0.94, -0.19], 0.02, 0.016);
    }
    k.put(rb(0.45, 0.045, 0.43, 0.016), k.wood, 0, 0.445, 0);
    k.put(rb(0.43, 0.06, 0.41, 0.028), k.fabric('#f1ebdf'), 0, 0.476, 0.005);
    const back = k.put(new THREE.CylinderGeometry(0.36, 0.34, 0.22, 26, 1, true, Math.PI - 0.66, 1.32), makeWoodMat(k.color, 4, 0.3), 0, 0.84, 0.1);
    (back.material as THREE.Material).side = THREE.DoubleSide;
    for (const [y, r] of [[0.95, 0.36], [0.73, 0.34]]) {
      const e = k.put(new THREE.TorusGeometry(r, 0.013, 8, 26, 1.32), k.wood, 0, y, 0.1);
      e.rotation.set(Math.PI / 2, 0, -Math.PI / 2 - 0.66);
    }
    return [0.5, 0.98, 0.54];
  },
  stool_back: (g, k) => {
    shadowed(g, 0.46, 0.46);
    k.put(rb(0.37, 0.045, 0.34, 0.018), k.wood, 0, 0.484, 0);
    for (const sx of [-1, 1]) {
      k.rod(k.wood, [sx * 0.18, 0, 0.16], [sx * 0.15, 0.48, 0.13], 0.016);
      k.rod(k.wood, [sx * 0.18, 0, -0.17], [sx * 0.155, 0.48, -0.14], 0.016);
      k.rod(k.wood, [sx * 0.155, 0.48, -0.14], [sx * 0.165, 0.76, -0.19], 0.015);
      k.rod(k.wood, [sx * 0.17, 0.2, -0.15], [sx * 0.17, 0.2, 0.15], 0.01);
    }
    for (const z of [-0.155, 0.15]) k.rod(k.wood, [-0.165, 0.16, z], [0.165, 0.16, z], 0.01);
    k.put(rb(0.37, 0.09, 0.022, 0.01), k.wood, 0, 0.74, -0.188);
    k.put(rb(0.33, 0.04, 0.018, 0.008), k.wood, 0, 0.61, -0.166);
    return [0.44, 0.8, 0.44];
  },
};
const applyDark = () => makeStandard('#1d1b1c', 0.45, 0.5, DBL);
/** A rounded hoop around the stove */
const rbRing = (r: number, h: number) => lathe([[r - 0.03, -h / 2], [r - 0.004, -h / 2], [r, -h / 4], [r, h / 4], [r - 0.004, h / 2], [r - 0.03, h / 2]], 44);

/** Frames and covers over the mattress of the base bed; false when the bed is not one of these */
export function folkBed(id: string, g: THREE.Group, k: Kit): boolean {
  const { put } = k;
  const rest = g.userData.duvetResting as THREE.Group;
  /** Goes away with the made bed when somebody sleeps here */
  const lay = (geo: THREE.BufferGeometry, mat: THREE.Material, x: number, y: number, z: number) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = m.receiveShadow = true;
    rest.add(m);
    return m;
  };
  switch (id) {
    case 'bed_d_terra': {
      const cream = wool('#efe8db');
      put(rb(1.94, 0.32, 1.94, 0.07), cream, 0, 0.2, 0);
      put(rb(1.96, 1.02, 0.17, 0.08), cream, 0, 0.56, -0.89);
      const quilt = k.fabric(k.color);
      const olive = k.fabric('#8a8a5c');
      lay(rb(1.82, 0.05, 1.22, 0.02), quilt, 0, 0.585, 0.29);
      for (const s of [-1, 1]) lay(rb(0.03, 0.22, 1.22, 0.012), quilt, s * 0.905, 0.49, 0.29);
      lay(rb(1.82, 0.022, 0.16, 0.01), k.fabric(k.shade(0.12)), 0, 0.61, -0.26);
      const plaid = lay(rb(1.86, 0.018, 0.5, 0.008), olive, 0, 0.618, 0.5);
      plaid.rotation.y = 0.12;
      for (const s of [-1, 1]) lay(rb(0.02, 0.26, 0.5, 0.008), olive, s * 0.93, 0.49, 0.5 - s * 0.11);
      for (const x of [-0.45, 0.45]) put(rb(0.62, 0.38, 0.16, 0.07), quilt, x, 0.72, -0.72).rotation.x = -0.42;
      for (const x of [-0.42, 0.42]) put(rb(0.5, 0.32, 0.14, 0.06), olive, x, 0.68, -0.57).rotation.x = -0.5;
      put(rb(0.4, 0.25, 0.12, 0.05), k.fabric('#d9cfa8'), 0, 0.65, -0.44).rotation.x = -0.55;
      return true;
    }
  }
  return false;
}
