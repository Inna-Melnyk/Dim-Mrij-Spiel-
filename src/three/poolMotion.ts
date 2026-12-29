import { PlacedFurniture, PoolShape } from '../types/game';
import { isWater, shapeOf } from '../engine/pool';
import { BOARD, SLIDE_WAY, WATER_Y } from './poolModel';

/** Everything a Sim does at a pool. The Sim itself stands on dry ground; the way into the water and back is drawn from here. */
export const POOL_KINDS = /^(swim|float|tread|poolsit|pooljump|dive|poolslide|ringfloat|skate)$/;

type XZ = { x: number; z: number };
/** Middle of a piece of the rim; n points to the water */
interface Edge extends XZ {
  nx: number;
  nz: number;
}
interface Plan {
  edges: Edge[];
  lanes: Array<[XZ, XZ]>;
  spots: XZ[];
  wet(x: number, z: number): boolean;
}

const plans = new WeakMap<PoolShape, Plan>();
function planOf(shape: PoolShape): Plan {
  const known = plans.get(shape);
  if (known) return known;
  const has = (x: number, z: number) => `${x},${z}` in shape;
  const cells = Object.keys(shape).map((k) => k.split(',').map(Number) as [number, number]);
  const edges: Edge[] = [];
  const depth = new Map<string, number>();
  for (const [x, z] of cells) {
    if (!has(x, z - 1)) edges.push({ x: x + 0.5, z, nx: 0, nz: 1 });
    if (!has(x, z + 1)) edges.push({ x: x + 0.5, z: z + 1, nx: 0, nz: -1 });
    if (!has(x - 1, z)) edges.push({ x, z: z + 0.5, nx: 1, nz: 0 });
    if (!has(x + 1, z)) edges.push({ x: x + 1, z: z + 0.5, nx: -1, nz: 0 });
    // How far it is to dry land
    let r = 1;
    while (
      r < 6 &&
      [...Array(2 * r + 1)].every(
        (_, i) => has(x - r + i, z - r) && has(x - r + i, z + r) && has(x - r, z - r + i) && has(x + r, z - r + i)
      )
    )
      r++;
    depth.set(`${x},${z}`, r);
  }
  // Straight lanes, the longest first; no two of them share a cell
  const runs: Array<{ a: [number, number]; n: number; dx: number; dz: number }> = [];
  for (const [x, z] of cells)
    for (const [dx, dz] of [
      [1, 0],
      [0, 1],
    ]) {
      if (has(x - dx, z - dz)) continue;
      let n = 1;
      while (has(x + dx * n, z + dz * n)) n++;
      if (n >= 3) runs.push({ a: [x, z], n, dx, dz });
    }
  const middle = { x: cells.reduce((s, c) => s + c[0], 0) / cells.length, z: cells.reduce((s, c) => s + c[1], 0) / cells.length };
  const off = (r: (typeof runs)[number]) => Math.abs(r.dx ? r.a[1] - middle.z : r.a[0] - middle.x);
  runs.sort((p, q) => q.n - p.n || off(p) - off(q));
  const used = new Set<string>();
  const lanes: Plan['lanes'] = [];
  for (const r of runs) {
    const way = [...Array(r.n)].map((_, i) => `${r.a[0] + r.dx * i},${r.a[1] + r.dz * i}`);
    if (way.some((k) => used.has(k))) continue;
    way.forEach((k) => used.add(k));
    lanes.push([
      { x: r.a[0] + (r.dx ? 0 : 0.5), z: r.a[1] + (r.dz ? 0 : 0.5) },
      { x: r.a[0] + (r.dx ? r.n : 0.5), z: r.a[1] + (r.dz ? r.n : 0.5) },
    ]);
  }
  // Places to stay at: deep ones, far from each other
  const spots: XZ[] = [];
  const rest = cells.map(([x, z]) => ({ x: x + 0.5, z: z + 0.5, r: Math.min(2, depth.get(`${x},${z}`)!) }));
  while (spots.length < 10 && rest.length) {
    let best = 0;
    let top = -1;
    rest.forEach((c, i) => {
      const near = spots.length ? Math.min(...spots.map((s) => Math.hypot(s.x - c.x, s.z - c.z))) : 1;
      const score = Math.min(near, 2.2) + c.r * 0.6;
      if (score > top) [top, best] = [score, i];
    });
    const [c] = rest.splice(best, 1);
    if (!spots.length || spots.every((s) => Math.hypot(s.x - c.x, s.z - c.z) > 0.9)) spots.push({ x: c.x, z: c.z });
  }
  const plan: Plan = {
    edges,
    lanes,
    spots,
    wet: (x, z) => has(Math.floor(x), Math.floor(z)),
  };
  plans.set(shape, plan);
  return plan;
}

export interface Trip {
  key: string;
  pool: string;
  kind: string;
  /** Where the Sim gets in and out */
  edge: Edge;
  /** In the water in front of it */
  gate: XZ;
  /** On the rim */
  deck: XZ;
  lane?: [XZ, XZ];
  laneNo?: number;
  spot?: XZ;
  /** Turned to: where a board or a slide points */
  item?: XZ & { nx: number; nz: number };
  splashed?: number;
  /** Is there water at this place? */
  wet(x: number, z: number): boolean;
  /** Where people skate in winter: middle and radii */
  rink?: XZ & { rx: number; rz: number };
  /** The way the head points while floating on the back */
  lie?: number;
}

export interface PoolPlace {
  x: number;
  y: number;
  z: number;
  rot: number;
  pitch: number;
  pose: string;
  /** 0..1: how far a movement with an end has got */
  phase: number;
  /** Fast movements follow their path exactly */
  exact: boolean;
  /** A splash happens when this number changes; the size goes with it */
  splash?: { no: number; power: number; x: number; z: number; dir?: number };
  /** On the mattress of the pool */
  mattress?: { x: number; z: number; rot: number };
}

const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const smooth = (v: number) => {
  const u = clamp(v, 0, 1);
  return u * u * (3 - 2 * u);
};
const mix = (a: number, b: number, u: number) => a + (b - a) * u;
const { sin, cos, PI } = Math;

/** What somebody who keeps afloat does with the hands: waves, or slaps the water */
export function treadBeat(t: number, seed: number): { wave: number; slap: number; no: number } {
  const u = (t + seed * 5.3) / 9;
  const n = Math.floor(u);
  const s = (u - n) * 9;
  const bell = (a: number, b: number) => smooth((s - a) / 0.5) * (1 - smooth((s - b + 0.5) / 0.5));
  return n % 2
    ? { wave: bell(3, 5.6), slap: 0, no: -1 }
    : { wave: 0, slap: bell(3, 5.7), no: s > 3.5 && s < 5.3 ? n * 4 + Math.floor((s - 3.5) / 0.6) : -1 };
}

/** Plans the way once, when somebody comes to the pool */
export function startTrip(kind: string, key: string, pool: PlacedFurniture, furn: PlacedFurniture, at: XZ, others: Trip[]): Trip {
  const plan = planOf(shapeOf(pool));
  const [ox, oz] = [pool.gridX, pool.gridZ];
  const mates = others.filter((o) => o.pool === pool.instanceId);
  const turn = (furn.rotation * PI) / 2;
  const own = !isWater(furn.catalogId);
  const long = furn.catalogId === 'pool_board' || furn.catalogId === 'pool_slide' || furn.catalogId === 'pool_mattress' ? 2 : 1;
  const [w, d] = furn.rotation % 2 ? [long, 1] : [1, long];
  const item = own
    ? { x: furn.gridX + w / 2, z: furn.gridZ + d / 2, nx: Math.round(sin(turn)), nz: Math.round(cos(turn)) }
    : undefined;
  const from = furn.catalogId === 'pool_ladder' ? item! : at;
  const lip = kind === 'dive' || kind === 'poolslide' ? { x: item!.x + item!.nx, z: item!.z + item!.nz } : undefined;
  let edge = plan.edges[0];
  let best = Infinity;
  for (const e of plan.edges) {
    const [x, z] = [e.x + ox, e.z + oz];
    let score = Math.hypot(x - e.nx * 0.4 - from.x, z - e.nz * 0.4 - from.z);
    for (const o of mates)
      if (Math.hypot(o.edge.x - x, o.edge.z - z) < 0.6) score += kind === 'poolsit' && o.kind === 'poolsit' ? 5 : 0.7;
    // Nobody climbs out where the board is
    if (lip && Math.hypot(lip.x - x, lip.z - z) < 0.6) score += 9;
    if (score < best) {
      best = score;
      edge = e;
    }
  }
  const e: Edge = { ...edge, x: edge.x + ox, z: edge.z + oz };
  const deep = plan.wet(edge.x + edge.nx * 1.4, edge.z + edge.nz * 1.4) ? 0.95 : 0.55;
  const trip: Trip = {
    key,
    pool: pool.instanceId,
    kind,
    edge: e,
    gate: { x: e.x + e.nx * deep, z: e.z + e.nz * deep },
    deck: { x: e.x - e.nx * 0.16, z: e.z - e.nz * 0.16 },
    item,
    wet: (x, z) => plan.wet(x - ox, z - oz),
  };
  if (kind === 'skate') {
    // The widest ellipse of ice around the middle
    const xs = plan.edges.map((q) => q.x);
    const zs = plan.edges.map((q) => q.z);
    const [x0, x1, z0, z1] = [Math.min(...xs), Math.max(...xs), Math.min(...zs), Math.max(...zs)];
    let best = { x: (x0 + x1) / 2, z: (z0 + z1) / 2, rx: 0.5, rz: 0.5 };
    for (let x = x0 + 1.5; x < x1; x += 0.5)
      for (let z = z0 + 1.5; z < z1; z += 0.5)
        for (let rx = 1.5; rx <= 5; rx += 0.5)
          for (let rz = 1.5; rz <= rx; rz += 0.5) {
            if (rx * rz <= best.rx * best.rz) continue;
            const free = [...Array(48)].every((_, i) => plan.wet(x + cos((i * PI) / 24) * (rx + 0.6), z + sin((i * PI) / 24) * (rz + 0.6)));
            if (free) best = { x, z, rx, rz };
          }
    trip.rink = { ...best, x: best.x + ox, z: best.z + oz };
    return trip;
  }
  const start = { x: trip.gate.x - ox, z: trip.gate.z - oz };
  // Everything else happens where the Sim can get to in a straight line through water
  const sees = (p: XZ) => {
    const len = Math.hypot(p.x - start.x, p.z - start.z);
    for (let s = 0; s <= len; s += 0.2) {
      const x = start.x + ((p.x - start.x) * s) / (len || 1);
      const z = start.z + ((p.z - start.z) * s) / (len || 1);
      if (
        ![
          [0.22, 0],
          [-0.22, 0],
          [0, 0.22],
          [0, -0.22],
        ].every(([a, b]) => plan.wet(x + a, z + b))
      )
        return false;
    }
    return true;
  };
  /** Distance to the lane somebody swims in */
  const off = (l: [XZ, XZ], p: XZ) => {
    const [dx, dz] = [l[1].x - l[0].x, l[1].z - l[0].z];
    const k = clamp(((p.x - l[0].x) * dx + (p.z - l[0].z) * dz) / (dx * dx + dz * dz || 1), 0, 1);
    return Math.hypot(l[0].x + dx * k - p.x, l[0].z + dz * k - p.z);
  };
  const nearLane = (p: XZ) => Math.min(9, ...mates.map((o) => (o.lane ? off(o.lane, { x: p.x + ox, z: p.z + oz }) * 1.4 : 9)));
  const far = (p: XZ) =>
    Math.min(nearLane(p), ...mates.map((o) => (o.spot ? Math.hypot(o.spot.x - p.x - ox, o.spot.z - p.z - oz) : 9)));
  if (kind === 'swim') {
    const short = (l: [XZ, XZ]): [XZ, XZ] => {
      const len = Math.hypot(l[1].x - l[0].x, l[1].z - l[0].z);
      const k = 0.5 / len;
      return [
        { x: mix(l[0].x, l[1].x, k), z: mix(l[0].z, l[1].z, k) },
        { x: mix(l[1].x, l[0].x, k), z: mix(l[1].z, l[0].z, k) },
      ];
    };
    const free = plan.lanes
      .map((l, no) => ({
        l: short(l),
        no,
        n: mates.reduce(
          (n, o) => n + (o.laneNo === no ? 3 : o.spot && off(l, { x: o.spot.x - ox, z: o.spot.z - oz }) < 0.9 ? 1 : 0),
          0
        ),
      }))
      .filter((q) => sees(q.l[0]) && sees(q.l[1]));
    free.sort((p, q) => p.n - q.n);
    if (free[0]) {
      trip.lane = free[0].l.map((p) => ({ x: p.x + ox, z: p.z + oz })) as [XZ, XZ];
      trip.laneNo = free[0].no;
    }
  }
  if (item && (furn.catalogId === 'pool_ring' || furn.catalogId === 'pool_mattress')) trip.spot = { x: item.x, z: item.z };
  else if (!trip.lane) {
    const s = plan.spots.filter(sees).sort((p, q) => Math.min(far(q), 1.3) - Math.min(far(p), 1.3))[0] ?? start;
    trip.spot = { x: s.x + ox, z: s.z + oz };
    if (kind === 'float') Object.assign(trip, floatPlace(trip, plan.spots.filter(sees), far, ox, oz, inwards(e)));
  }
  return trip;
}

const inwards = (e: Edge) => Math.atan2(e.nx, e.nz);

/** Somebody who floats is as long as they are tall: a place and a direction with water from head to toe */
function floatPlace(trip: Trip, spots: XZ[], far: (p: XZ) => number, ox: number, oz: number, first: number) {
  let best: { spot: XZ; lie: number } = { spot: trip.spot!, lie: first + PI / 2 };
  let top = -Infinity;
  for (const s of spots)
    for (let i = 0; i < 4; i++) {
      const lie = first + PI / 2 + (i * PI) / 2;
      let room = 0;
      for (const along of [-1.05, -0.5, 0.5, 1.05])
        for (const across of [-0.3, 0.3])
          if (trip.wet(s.x + ox + sin(lie) * along + cos(lie) * across, s.z + oz + cos(lie) * along - sin(lie) * across)) room++;
      const score = room * 10 + Math.min(far(s), 1.3) - i * 0.01;
      if (score > top) [top, best] = [score, { spot: { x: s.x + ox, z: s.z + oz }, lie }];
    }
  return best;
}

/** Moves whoever is in the water so far from the wall that no part of the body goes through it */
function clearOfWalls(trip: Trip, p: PoolPlace, scale: number): PoolPlace {
  const flat = sin(p.pitch) * scale;
  const [dx, dz] = [sin(p.rot) * flat, cos(p.rot) * flat];
  const upright = Math.abs(p.pitch) < 0.5;
  const parts: Array<[number, number]> = upright ? [[0, 0.46], [1.7, 0.46]] : p.pose === 'float' ? [[0, 0.09], [0.8, 0.48], [1.72, 0.12]] : [[0, 0.1], [0.8, 0.24], [1.74, 0.15]];
  let { x, z } = p;
  for (let round = 0; round < 6; round++) {
    let moved = false;
    for (const [s, r] of parts) {
      const at = () => ({ x: x + dx * s, z: z + dz * s });
      for (const axis of ['x', 'z'] as const) {
        const q = at();
        const wet = (by: number) => (axis === 'x' ? trip.wet(q.x + by, q.z) : trip.wet(q.x, q.z + by));
        let lo = wet(-r);
        let hi = wet(r);
        if (lo && hi) continue;
        let off = 0;
        if (lo === hi) {
          // Right inside the wall: where does the water begin?
          while (off < 1.2 && !wet(off) && !wet(-off)) off += 0.05;
          if (off >= 1.2 || (wet(off) && wet(-off))) continue;
          if (Math.abs(axis === 'x' ? dx : dz) * 1.2 < Math.abs(axis === 'x' ? dz : dx) && s > 0) continue;
          hi = wet(off);
          lo = !hi;
          if (lo) off = -off;
        }
        // Up to the line between water and wall, and the radius of the body away from it
        const v = q[axis];
        const by = lo ? Math.floor(v + (off || r)) + (off ? 1 : 0) - r - v : Math.ceil(v + (off || -r)) - (off ? 1 : 0) + r - v;
        if (axis === 'x') x += by * 1.001;
        else z += by * 1.001;
        moved ||= Math.abs(by) > 1e-4;
      }
    }
    if (!moved) break;
  }
  return x === p.x && z === p.z
    ? p
    : { ...p, x, z, mattress: p.mattress && { ...p.mattress, x: p.mattress.x + x - p.x, z: p.mattress.z + z - p.z } };
}

/** How high the feet of somebody who keeps the head above water are */
const treadY = (scale: number) => WATER_Y - 1.13 * scale;
const swimPitch = (scale: number) => PI / 2 - Math.asin(Math.min(0.5, 0.29 / (1.46 * scale)));
const SWIM_Y = WATER_Y - 0.247;
const BODY = 0.8;

/**
 * Where somebody is `t` seconds after coming to the pool, and what they are doing there.
 * `look`: another person in the water to turn to.
 */
export function poolPlace(trip: Trip, t: number, scale: number, seed: number, look?: XZ): PoolPlace {
  const p = placeAt(trip, t, scale, seed, look);
  return /^(swim|tread|float|ringfloat)$/.test(p.pose) && !(p.pose === 'float' && trip.item) ? clearOfWalls(trip, p, scale) : p;
}

function placeAt(trip: Trip, t: number, scale: number, seed: number, look?: XZ): PoolPlace {
  const { edge: e, gate, deck, kind, item } = trip;
  const inwards = Math.atan2(e.nx, e.nz);
  const y0 = treadY(scale);
  const place = (x: number, y: number, z: number, rot: number, pose: string, more: Partial<PoolPlace> = {}): PoolPlace => ({
    x,
    y,
    z,
    rot,
    pitch: 0,
    pose,
    phase: 0,
    exact: false,
    ...more,
  });
  /** Lies in the water; x, z is the middle of the body */
  const lying = (x: number, z: number, rot: number, pose: string, more: Partial<PoolPlace> = {}): PoolPlace =>
    place(x - sin(rot) * BODY * scale, SWIM_Y, z - cos(rot) * BODY * scale, rot, pose, { pitch: swimPitch(scale), ...more });

  /** Between lying (0) and upright (1); x, z is the middle of the body */
  const tilt = (x: number, z: number, rot: number, up: number): PoolPlace => {
    const pitch = swimPitch(scale) * (1 - up);
    const back = (BODY * scale * sin(pitch)) / sin(swimPitch(scale));
    return place(x - sin(rot) * back, mix(SWIM_Y, y0, up), z - cos(rot) * back, rot, up > 0.4 ? 'tread' : 'swim', { pitch });
  };
  /** Turns on the spot: comes upright, turns round, lies down again. Nobody sweeps the pool with the head */
  const wheel = (x: number, z: number, from: number, by: number, u: number): PoolPlace => {
    const up = smooth(u / 0.36) * (1 - smooth((u - 0.64) / 0.36));
    return tilt(x, z, from + by * smooth((u - 0.3) / 0.4), up);
  };

  if (kind === 'skate') {
    // Off the bank and round and round on the ice, everybody the same way
    const c = trip.rink!;
    const r = 1 - 0.16 * ((seed * 0.73) % 1);
    const from = Math.atan2((deck.z - c.z) / c.rz, (deck.x - c.x) / c.rx);
    const a = from + 0.3 + ((seed * 1.9) % 1) * 1.5 + smooth(t / 3) * Math.max(0, t - 1) * (scale < 0.8 ? 0.36 : 0.46) * (0.9 + 0.2 * ((seed * 0.37) % 1));
    const k = smooth(t / 3.2);
    const [x, z] = [c.x + cos(a) * c.rx * r, c.z + sin(a) * c.rz * r];
    const way = Math.atan2(-sin(a) * c.rx, cos(a) * c.rz);
    const off = Math.atan2(sin(way - inwards), cos(way - inwards));
    return place(mix(deck.x, x, k), mix(0.056, WATER_Y + 0.012, smooth(t / 0.8)), mix(deck.z, z, k), inwards + off * smooth((t - 0.6) / 2), 'skate', { exact: t > 3.2 });
  }

  if (kind === 'poolsit') {
    if (t < 0.7) return place(deck.x, 0.056, deck.z, inwards, 'poolready', { phase: 0 });
    const slap = (t + seed * 3) % 7;
    return place(e.x - e.nx * 0.1, 0.056, e.z - e.nz * 0.1, inwards, 'poolsit', {
      splash:
        slap > 4.6 && slap < 6.4
          ? {
              no: Math.floor((t + seed * 3) / 0.45),
              power: 0.1,
              x: e.x + e.nx * 0.42 * scale,
              z: e.z + e.nz * 0.42 * scale,
              dir: inwards,
            }
          : undefined,
    });
  }

  const goes = kind === 'pooljump' || kind === 'dive' || kind === 'poolslide';
  if (!goes) {
    // In with a hop, up again, and then to the place
    if (t < 0.75) return place(deck.x, 0.056, deck.z, inwards, 'poolready', { phase: smooth((t - 0.2) / 0.5) });
    if (t < 1.45) {
      const u = (t - 0.75) / 0.7;
      return place(
        mix(deck.x, gate.x, u),
        mix(0.056, y0 - 0.15, u * u) + 0.28 * 4 * u * (1 - u),
        mix(deck.z, gate.z, u),
        inwards,
        'hop',
        {
          phase: u,
          exact: true,
          splash: u > 0.62 ? { no: 1, power: 0.6, x: gate.x, z: gate.z } : undefined,
        }
      );
    }
    if (t < 2.4) return place(gate.x, y0 - 0.22 * (1 - smooth((t - 1.45) / 0.8)), gate.z, inwards, 'tread');
    const SET = 1.5;
    const s = t - 2.4 - SET;
    /** From where the Sim came up: turns to the goal, then lies down */
    const setOff = (rot: number) => {
      const u = 1 + s / SET;
      const d = Math.atan2(sin(rot - inwards), cos(rot - inwards));
      return tilt(gate.x, gate.z, inwards + d * smooth(u / 0.5), 1 - smooth((u - 0.5) / 0.5));
    };
    if (trip.lane) {
      let [a, b] = trip.lane;
      if (Math.hypot(b.x - gate.x, b.z - gate.z) < Math.hypot(a.x - gate.x, a.z - gate.z)) [a, b] = [b, a];
      // The body stops where the hands reach the wall
      const len = Math.hypot(b.x - a.x, b.z - a.z);
      const pad = Math.min(len / 2 - 0.12, 0.98 * scale - 0.45);
      const p = { x: mix(a.x, b.x, pad / len), z: mix(a.z, b.z, pad / len) };
      const q = { x: mix(b.x, a.x, pad / len), z: mix(b.z, a.z, pad / len) };
      const first = Math.hypot(p.x - gate.x, p.z - gate.z);
      const there = first / 0.75;
      const ahead = Math.atan2(b.x - a.x, b.z - a.z);
      const out = first > 0.5 ? Math.atan2(p.x - gate.x, p.z - gate.z) : ahead;
      const turned = (from: number, to: number, u: number) => {
        const d = Math.atan2(sin(to - from), cos(to - from));
        return from + d * u;
      };
      if (s < 0) return setOff(out);
      if (s < there) return lying(mix(gate.x, p.x, s / there), mix(gate.z, p.z, s / there), out, 'swim');
      const TURN = 2.2;
      const FIRST = first > 0.5 ? TURN : 0;
      if (s < there + FIRST) return wheel(p.x, p.z, out, turned(out, ahead, 1) - out, (s - there) / TURN);
      const way = Math.hypot(q.x - p.x, q.z - p.z);
      const half = way / 0.62 + TURN;
      const c = (s - there - FIRST) / half;
      const n = Math.floor(c);
      const k = (c - n) * half;
      const go = smooth(Math.min(1, k / (half - TURN)) * 0.9 + 0.05) * 1.0144 - 0.0072;
      const [f, g] = n % 2 ? [q, p] : [p, q];
      const facing = ahead + (n % 2 ? PI : 0);
      return k > half - TURN
        ? wheel(g.x, g.z, facing, PI, (k - half + TURN) / TURN)
        : lying(mix(f.x, g.x, go), mix(f.z, g.z, go), facing, 'swim');
    }
    const to = trip.spot ?? gate;
    const dist = Math.hypot(to.x - gate.x, to.z - gate.z);
    const there = dist / 0.75;
    const RISE = 1;
    const heading = Math.atan2(to.x - gate.x, to.z - gate.z);
    if (dist > 0.7) {
      if (s < 0) return setOff(heading);
      // Comes upright before the head reaches the wall
      const reach = 1.1 * scale;
      let len = dist;
      while (len > 0.1 && !trip.wet(gate.x + sin(heading) * (len + reach), gate.z + cos(heading) * (len + reach))) len -= 0.05;
      const stop = { x: mix(gate.x, to.x, len / dist), z: mix(gate.z, to.z, len / dist) };
      if (s < there) return lying(mix(gate.x, stop.x, s / there), mix(gate.z, stop.z, s / there), heading, 'swim');
      if (s < there + RISE) {
        const u = (s - there) / RISE;
        return tilt(mix(stop.x, to.x, smooth((u - 0.5) / 0.5)), mix(stop.z, to.z, smooth((u - 0.5) / 0.5)), heading, smooth(u / 0.6));
      }
    }
    const w = dist > 0.7 ? s - there - RISE : s + SET;
    if (kind === 'float') {
      const drift = item ? 0 : sin(w * 0.2 + seed) * 0.12;
      const face = item ? Math.atan2(item.nx, item.nz) : (trip.lie ?? inwards + PI / 2) + drift;
      // Lies on the back: the feet point the way the Sim looks
      const bob = sin(w * 1.2 + seed) * 0.012;
      // Leans back slowly, the middle of the body stays where it is
      const back = smooth(w - 1);
      const tip = (-PI / 2 + 0.03) * back;
      const root = { x: to.x - sin(face) * BODY * scale * sin(tip), z: to.z - cos(face) * BODY * scale * sin(tip) };
      return w < 1
        ? place(to.x, y0 + 0.2 * smooth(w), to.z, face, 'tread')
        : place(root.x, mix(y0 + 0.2, WATER_Y + 0.17 + bob, back), root.z, face, 'float', {
            pitch: tip,
            mattress: item || back < 0.3 ? undefined : { x: to.x, z: to.z, rot: face + PI },
          });
    }
    if (kind === 'ringfloat')
      return place(
        to.x,
        WATER_Y - 1.02 * scale + sin(w * 1.5 + seed) * 0.02,
        to.z,
        inwards + PI + sin(w * 0.25 + seed) * 0.9,
        'ringfloat'
      );
    const beat = treadBeat(t, seed);
    const x = to.x + 0.14 * sin(w * 0.5 + seed);
    const z = to.z + 0.14 * cos(w * 0.4 + seed * 2);
    const face = look ? Math.atan2(look.x - x, look.z - z) : inwards + PI + sin(w * 0.23 + seed) * 1.3;
    return place(x, y0 + 0.022 * sin(w * 2.3), z, face, 'tread', {
      splash:
        beat.no >= 0
          ? { no: 100 + beat.no, power: 0.22, x: x + sin(face) * 0.6 * scale, z: z + cos(face) * 0.6 * scale, dir: face }
          : undefined,
    });
  }

  // ---- Round after round: up, down, splash, back to the edge, out of the water ----
  const lead = kind === 'poolslide' ? 3.9 : kind === 'dive' ? 2.6 : 1.1;
  const air = kind === 'poolslide' ? 0.3 : kind === 'dive' ? 0.8 : 0.72;
  // Where the water is hit
  const [sx, sz, nx, nz] = item && kind !== 'pooljump' ? [item.x, item.z, item.nx, item.nz] : [deck.x, deck.z, e.nx, e.nz];
  const hitAt =
    kind === 'poolslide' ? 1.75 : kind === 'dive' ? BOARD.tip + 0.95 : Math.hypot(gate.x - deck.x, gate.z - deck.z) + 0.1;
  const hit = { x: sx + nx * hitAt, z: sz + nz * hitAt };
  const back = Math.hypot(hit.x - gate.x, hit.z - gate.z) / 0.8;
  const SPLASH = lead + air;
  const UP = SPLASH + 1.1;
  const PLAY = UP + 2.4;
  const HOME = PLAY + back;
  const OUT = HOME + 1.5;
  const REST = OUT + (item && kind !== 'pooljump' ? 0.6 + Math.hypot(sx - nx * 1.3 - deck.x, sz - nz * 1.3 - deck.z) / 1.3 : 1.3);
  const n = Math.floor(t / REST);
  const c = t - n * REST;
  const rot = Math.atan2(nx, nz);
  const at = (s: number, y: number, pose: string, more: Partial<PoolPlace> = {}) =>
    place(sx + nx * s, y, sz + nz * s, rot, pose, more);
  const splash = { no: n + 1, power: kind === 'poolslide' ? 0.75 : kind === 'dive' ? 0.7 : 1, x: hit.x, z: hit.z };
  if (c < lead) {
    if (kind === 'pooljump') return at(0, 0.056, 'poolready', { phase: smooth((c - 0.35) / 0.7) });
    if (kind === 'dive') {
      // Steps up at the back, walks to the tip and bounces
      if (c < 0.7)
        return at(-0.95 + 0.4 * smooth(c / 0.7), 0.032 + BOARD.top * smooth(c / 0.7), 'climbstep', {
          phase: c / 0.7,
          exact: true,
        });
      if (c < 1.8) return at(mix(-0.55, BOARD.tip - 0.16, (c - 0.7) / 1.1), 0.032 + BOARD.top, 'walk', { exact: true });
      return at(BOARD.tip - 0.16, 0.032 + BOARD.top, 'poolready', { phase: smooth((c - 1.8) / 0.7), exact: true });
    }
    const top = SLIDE_WAY[0][1] + 0.06;
    if (c < 1.7)
      return at(mix(-1.12, -0.72, smooth((c - 0.9) / 0.8)), 0.032 + (top - 0.12) * (c / 1.7), 'climbstep', {
        phase: (c * 1.6) % 1,
        exact: true,
      });
    const u = clamp((c - 2.3) / 1.6, 0, 1);
    const s = mix(SLIDE_WAY[0][0], SLIDE_WAY[SLIDE_WAY.length - 1][0], u * u * 0.75 + u * 0.25);
    const i = Math.max(0, SLIDE_WAY.findIndex((p, k) => k && p[0] >= s) - 1);
    const [p, q] = [SLIDE_WAY[i], SLIDE_WAY[i + 1]];
    const y = mix(p[1], q[1], (s - p[0]) / (q[0] - p[0])) + 0.06;
    return at(s, y, 'slidesit', {
      phase: smooth((c - 1.7) / 0.5) * (c < 2.3 ? 0.999 : 1),
      exact: c > 2.2,
      pitch: -0.35 * smooth((c - 2.3) / 0.6) * (1 - u * 0.6),
    });
  }
  if (c < SPLASH) {
    const u = (c - lead) / air;
    if (kind === 'poolslide')
      return at(mix(1.4, hitAt, u), mix(0.26, y0 + 0.5 * scale, u * u), 'slidesit', {
        phase: 1,
        exact: true,
        splash: u > 0.3 ? splash : undefined,
      });
    if (kind === 'dive') {
      // The middle of the body flies, the body turns around it
      const pitch = 2.25 * smooth(u * 1.05);
      const m = 0.85 * scale;
      const cy = mix(BOARD.top + m, WATER_Y - 0.35, u * u) + 0.42 * 4 * u * (1 - u);
      const s = mix(BOARD.tip - 0.16, hitAt, u);
      return at(s - sin(pitch) * m, cy - cos(pitch) * m, 'dive', {
        pitch,
        phase: u,
        exact: true,
        splash: u > 0.78 ? splash : undefined,
      });
    }
    return at(mix(0, hitAt, u), mix(0.056, y0 - 0.1, u * u) + 0.62 * 4 * u * (1 - u), 'pooljump', {
      phase: u,
      exact: true,
      splash: u > 0.72 ? splash : undefined,
    });
  }
  if (c < UP) {
    const u = (c - SPLASH) / 1.1;
    return place(hit.x, y0 - (kind === 'dive' ? 0.3 : 0.26) * sin(Math.min(1, u * 1.15) * PI) * (1 - u), hit.z, rot, 'tread', {
      exact: kind !== 'dive',
      phase: 0,
    });
  }
  if (c < PLAY) {
    const u = smooth((c - UP) / 1.4);
    const home = Math.atan2(gate.x - hit.x, gate.z - hit.z);
    const to = back > 0.6 ? home : inwards + PI;
    return place(hit.x, y0 + 0.022 * sin(c * 2.3), hit.z, rot + Math.atan2(sin(to - rot), cos(to - rot)) * u, 'tread');
  }
  if (c < HOME) {
    const u = (c - PLAY) / back;
    return back > 0.9
      ? tilt(
          mix(hit.x, gate.x, u),
          mix(hit.z, gate.z, u),
          Math.atan2(gate.x - hit.x, gate.z - hit.z),
          Math.max(1 - smooth((c - PLAY) / 0.7), smooth((c - HOME + 0.7) / 0.7))
        )
      : place(mix(hit.x, gate.x, u), y0, mix(hit.z, gate.z, u), inwards + PI, 'tread');
  }
  if (c < OUT) return climbOut(trip, (c - HOME) / 1.5, scale);
  if (item && kind !== 'pooljump') {
    // Around to the back of the board
    const u = (c - OUT) / (REST - OUT);
    const s = -1.3;
    const to = { x: sx + nx * s, z: sz + nz * s };
    return u < 0.9
      ? place(mix(deck.x, to.x, u / 0.9), 0.032, mix(deck.z, to.z, u / 0.9), Math.atan2(to.x - deck.x, to.z - deck.z), 'walk')
      : place(to.x, 0.032, to.z, rot, 'idle');
  }
  return place(deck.x, 0.056, deck.z, inwards, 'poolready');
}

/** Up over the rim: to the wall, hands on the stone, up, a knee, standing */
export function climbOut(trip: Trip, u: number, scale: number): PoolPlace {
  const { edge: e, gate, deck } = trip;
  const wall = { x: e.x + e.nx * 0.3, z: e.z + e.nz * 0.3 };
  const y0 = treadY(scale);
  const near = smooth(u / 0.25);
  const up = smooth((u - 0.2) / 0.55);
  const over = smooth((u - 0.6) / 0.35);
  return {
    x: mix(mix(gate.x, wall.x, near), deck.x, over),
    z: mix(mix(gate.z, wall.z, near), deck.z, over),
    y: mix(y0, 0.056, up),
    rot: Math.atan2(-e.nx, -e.nz),
    pitch: 0,
    pose: u < 0.16 ? 'tread' : 'climbout',
    phase: u,
    exact: u > 0.1,
  };
}
