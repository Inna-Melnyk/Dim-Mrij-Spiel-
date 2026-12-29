/**
 * A home on the map of the town: the very house the family lives in, wall by wall, with its roof,
 * second floor and garden, only simpler and smaller.
 */
import * as THREE from 'three';
import { CATALOG_MAP, FLOOR_STYLES, WALL_STYLES } from '../data/catalog';
import { computeAutoRoofRects, coveredRects, getEnclosedIndoorCells, isStarterWindow, parseFloorTileValue } from '../engine/gameLogic';
import { isUp, openEdges, UP_DX, UP_Y } from '../engine/levels';
import { LOT, LOT_DEPTH, LOT_GATE_CELL } from '../engine/lot';
import { cellsOf, isWater } from '../engine/pool';
import type { HouseLayout, PlacedFurniture, WallSegment, WallSideCoating } from '../types/game';
import { buildRoofSection, chimneySection } from './roofs';

/** Side of a lot on the map, in map units */
const SIDE = 11.5;
const SCALE = SIDE / LOT_DEPTH;
const MIDDLE = { x: (LOT.minX + LOT.maxX) / 2, z: (LOT.minZ + LOT.maxZ) / 2 };

export interface HomeKit {
  mat: (color: string, roughness?: number) => THREE.MeshStandardMaterial;
  box: (p: THREE.Object3D, w: number, h: number, d: number, c: string, x: number, y: number, z: number, cast?: boolean) => THREE.Mesh;
  cyl: (p: THREE.Object3D, r1: number, r2: number, h: number, c: string, x: number, y: number, z: number, n?: number) => THREE.Mesh;
  /** Plants stand in the map itself: these take map coordinates and sizes */
  tree: (x: number, z: number, s: number, autumn: boolean) => void;
  bush: (x: number, z: number, s: number, c: string) => void;
  flower: (x: number, z: number, s: number, c: string) => void;
}

/** Garden things without a drawing of their own are plain blocks this high */
const HEIGHT: Record<string, number> = {
  outdoor_bench: 0.5,
  sun_lounger: 0.35,
  sandbox: 0.2,
  camp_log: 0.35,
  camp_fire: 0.25,
  beach_towel: 0.05,
  trash_container: 0.8,
  bbq_grill: 1,
  kids_slide: 1.3,
};
const FLAT_GREEN = '#4f8a35';
const PETALS = ['#f472b6', '#fbbf24', '#f87171', '#c4b5fd', '#ffffff'];

const shade = (hex: string, by: number) => `#${new THREE.Color(hex).multiplyScalar(by).getHexString()}`;

/** `at` is the lot on the map: its front, where the gate is, looks along +z before it is turned */
export function addTownHome(kit: HomeKit, at: THREE.Object3D, house: HouseLayout): void {
  const { mat, box, cyl } = kit;
  const g = new THREE.Group();
  g.scale.setScalar(SCALE);
  g.position.set(-MIDDLE.x * SCALE, 0.17, -MIDDLE.z * SCALE);
  at.add(g);
  const up = new THREE.Group();
  up.position.set(-UP_DX, UP_Y, 0);
  g.add(up);
  at.updateWorldMatrix(true, false);
  g.updateMatrixWorld(true);
  const onMap = (x: number, z: number) => {
    const v = g.localToWorld(new THREE.Vector3(x, 0, z));
    return [v.x, v.z] as const;
  };

  const inside = getEnclosedIndoorCells(house);
  const roofStyle = house.roofStyle ?? 'gable';
  const coatColor = (c?: WallSideCoating) =>
    (c ? c.color : house.wallColor) ?? WALL_STYLES.find((s) => s.id === (c?.styleId ?? house.wallStyleId))?.color ?? '#e9e2d3';

  // --- Floors: terraces and paths, and the rooms of a house without a roof
  for (const [key, value] of Object.entries(house.floorTiles)) {
    if (inside.has(key) && roofStyle !== 'none') continue;
    const [x, z] = key.split(',').map(Number);
    const { styleId, colorOverride } = parseFloorTileValue(value);
    const color = colorOverride ?? FLOOR_STYLES.find((f) => f.id === styleId)?.color ?? '#b5afa5';
    box(isUp(x) ? up : g, 1, 0.09, 1, color, x + 0.5, 0.02, z + 0.5, false);
  }
  for (let z = 11; z < LOT.maxZ - 1; z++)
    if (!house.floorTiles[`${LOT_GATE_CELL.x},${z}`]) box(g, 0.84, 0.07, 0.56, '#c9c3b8', LOT_GATE_CELL.x + 0.5, 0.03, z + 0.5, false);

  // --- Walls with their doors and windows
  const cellsBeside = (w: WallSegment) =>
    w.orientation === 'h' ? [`${w.x},${w.z - 1}`, `${w.x},${w.z}`] : [`${w.x - 1},${w.z}`, `${w.x},${w.z}`];
  for (const w of house.walls) {
    const [before, behind] = cellsBeside(w).map((k) => inside.has(k));
    if (before && behind && roofStyle !== 'none') continue;
    const piece = new THREE.Group();
    piece.position.set(w.orientation === 'h' ? w.x + 0.5 : w.x, 0, w.orientation === 'h' ? w.z : w.z + 0.5);
    if (w.orientation === 'v') piece.rotation.y = Math.PI / 2;
    (isUp(w.x) ? up : g).add(piece);
    box(piece, 1.08, 2.42, 0.15, coatColor(before ? w.coatB : w.coatA), 0, 1.21, 0);
    if (isUp(w.x)) box(piece, 1.08, 0.24, 0.15, coatColor(before ? w.coatB : w.coatA), 0, -0.1, 0);
    else box(piece, 1.14, 0.16, 0.24, '#9e978e', 0, 0.06, 0, false);
    if (w.opening === 'door') {
      const color = w.openingColor ?? house.doorColor ?? '#b8844c';
      box(piece, 0.9, 2, 0.22, shade(color, 0.7), 0, 1, 0, false);
      box(piece, 0.72, 1.86, 0.27, color, 0, 0.96, 0, false);
    } else if (w.opening === 'window' || isStarterWindow(w)) {
      box(piece, 0.88, 1.18, 0.22, w.openingColor ?? house.windowColor ?? '#8f6034', 0, 1.4, 0, false);
      const glass = new THREE.Mesh(new THREE.BoxGeometry(0.7, 1, 0.27), mat('#7fb0c8', 0.25));
      glass.position.set(0, 1.4, 0);
      piece.add(glass);
    }
  }

  // --- Second floor: its slab, and railings where it is open
  for (const r of coveredRects(house)) box(g, r.maxX - r.minX + 0.2, 0.24, r.maxZ - r.minZ + 0.2, '#e8e4dc', (r.minX + r.maxX) / 2, UP_Y - 0.1, (r.minZ + r.maxZ) / 2);
  for (const e of openEdges(house)) {
    const [x, z, w, d] = e.orientation === 'h' ? [e.x + 0.5, e.z, 1, 0.06] : [e.x, e.z + 0.5, 0.06, 1];
    box(up, w, 0.07, d, '#39424e', x, 0.95, z);
    box(up, w, 0.05, d, '#39424e', x, 0.5, z, false);
    box(up, 0.07, 0.95, 0.07, '#39424e', x, 0.48, z, false);
  }

  // --- The roof of the game itself
  if (roofStyle !== 'none') {
    const roofs = house.roofSections?.length ? house.roofSections : computeAutoRoofRects(house);
    const main = chimneySection(house, roofs);
    for (const sec of roofs) {
      const color = sec.color ?? house.roofColor ?? '#475569';
      const roof = buildRoofSection(sec, sec.shape ?? roofStyle, {
        roof: mat(color, 0.74),
        ridge: mat(shade(color, 0.76), 0.66),
        fascia: mat('#e8e4dc'),
        chimney: sec === main ? mat('#9a5844') : undefined,
        gable: (orient, atMin) => {
          const line = orient === 'x' ? (atMin ? sec.minX : sec.maxX) : atMin ? sec.minZ : sec.maxZ;
          const under = house.walls.find((w) =>
            orient === 'x'
              ? w.orientation === 'v' && w.x === line && w.z >= sec.minZ && w.z < sec.maxZ
              : w.orientation === 'h' && w.z === line && w.x >= sec.minX && w.x < sec.maxX
          );
          return { material: mat(coatColor(atMin ? under?.coatA : under?.coatB)), faces: [] };
        },
      });
      (isUp(sec.minX) ? up : g).add(roof);
    }
  }

  // --- The garden
  for (const f of house.furniture) if (!inside.has(`${f.gridX},${f.gridZ}`) && !isUp(f.gridX)) garden(f);

  function garden(f: PlacedFurniture) {
    const id = f.catalogId;
    const cells = cellsOf(f);
    if (isWater(id)) {
      const wet = new Set(cells.map((c) => `${c.x},${c.z}`));
      for (const c of cells) {
        const water = new THREE.Mesh(new THREE.BoxGeometry(1, 0.1, 1), mat('#46b3d2', 0.2));
        water.position.set(c.x + 0.5, 0.06, c.z + 0.5);
        g.add(water);
        for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
          if (!wet.has(`${c.x + dx},${c.z + dz}`)) box(g, dx ? 0.2 : 1.2, 0.16, dx ? 1.2 : 0.2, '#e9e4da', c.x + 0.5 + dx * 0.55, 0.07, c.z + 0.5 + dz * 0.55, false);
      }
      return;
    }
    const [x0, z0] = [Math.min(...cells.map((c) => c.x)), Math.min(...cells.map((c) => c.z))];
    const [w, d] = [Math.max(...cells.map((c) => c.x)) + 1 - x0, Math.max(...cells.map((c) => c.z)) + 1 - z0];
    const [cx, cz] = [x0 + w / 2, z0 + d / 2];
    const [mx, mz] = onMap(cx, cz);
    const color = f.color || CATALOG_MAP[id]?.defaultColor || '#b0804f';
    const piece = new THREE.Group();
    piece.position.set(cx, 0, cz);
    piece.rotation.y = (f.rotation * Math.PI) / 2;
    g.add(piece);
    const rail = (turn: number) => {
      const side = new THREE.Group();
      side.rotation.y = turn;
      piece.add(side);
      for (const y of [0.4, 0.8]) box(side, 1.08, 0.12, 0.06, color, 0, y, -0.45, false);
      for (const x of [-0.5, -0.17, 0.17]) box(side, 0.12, 1, 0.09, color, x, 0.5, -0.45);
    };
    if (id === 'fence_wood') rail(0);
    else if (id === 'fence_corner') {
      rail(0);
      rail(Math.PI / 2);
    } else if (id === 'fence_gate') {
      for (const x of [-0.5, 0.5]) box(piece, 0.16, 1.25, 0.16, color, x, 0.62, -0.45);
    } else if (id === 'garden_tree') {
      const c = new THREE.Color(color);
      kit.tree(mx, mz, 0.52, c.r > c.g);
    } else if (id === 'garden_hedge') kit.bush(mx, mz, 0.3, FLAT_GREEN);
    else if (/^(flower_bed|garden_planter|garden_pot|plant_)/.test(id)) {
      box(piece, 0.86 * (f.rotation % 2 ? d : w), 0.22, 0.6 * (f.rotation % 2 ? w : d), '#7a5136', 0, 0.12, 0, false);
      const n = Math.max(3, w * d * 3);
      for (let i = 0; i < n; i++) {
        const [x, z] = onMap(cx + (((i * 7) % n) / n - 0.4) * w * 0.8, cz + (((i * 5) % 3) / 3 - 0.33) * d * 0.7);
        if (i % 2 || id !== 'flower_bed') kit.bush(x, z, 0.11, FLAT_GREEN);
        if (id === 'flower_bed') kit.flower(x, z, 0.08, PETALS[i % PETALS.length]);
      }
    } else if (/^column_/.test(id)) box(piece, 0.3, 2.42, 0.3, color, 0, 1.21, 0);
    else if (id === 'garden_lamp') {
      cyl(piece, 0.05, 0.07, 1.7, '#1f2937', 0, 0.85, 0, 6);
      box(piece, 0.22, 0.26, 0.22, '#fff3cf', 0, 1.8, 0, false);
    } else if (id === 'mailbox') {
      box(piece, 0.09, 0.9, 0.09, '#6b4530', 0, 0.45, 0, false);
      box(piece, 0.3, 0.28, 0.5, color, 0, 1, 0);
    } else if (id === 'garden_fountain') {
      cyl(piece, 0.95, 0.95, 0.4, color, 0, 0.2, 0, 16);
      cyl(piece, 0.8, 0.8, 0.44, '#58c0dd', 0, 0.21, 0, 16);
      cyl(piece, 0.3, 0.16, 1.1, color, 0, 0.7, 0, 10);
    } else if (/^(patio_table|beach_parasol)$/.test(id)) {
      cyl(piece, 0.04, 0.04, 2.1, '#cbd5e1', 0, 1.05, 0, 6);
      cyl(piece, 0.05, 1.05, 0.45, color, 0, 2.1, 0, 10);
      if (id === 'patio_table') cyl(piece, 0.6, 0.6, 0.08, '#e7e5e4', 0, 0.75, 0, 12);
    } else if (/^(garden_swing|play_swing|garden_arch|wedding_arch)$/.test(id)) {
      const long = f.rotation % 2 ? d : w;
      for (const s of [-1, 1]) box(piece, 0.1, 1.9, 0.1, color, s * (long / 2 - 0.1), 0.95, 0);
      box(piece, long, 0.1, 0.12, color, 0, 1.9, 0);
      if (id.endsWith('swing')) box(piece, long * 0.65, 0.1, 0.45, shade(color, 0.8), 0, 0.5, 0);
    } else if (CATALOG_MAP[id] && !CATALOG_MAP[id].isCeiling) {
      const h = HEIGHT[id] ?? (CATALOG_MAP[id].isWalkable ? 0.05 : 0.6);
      box(piece, 0.8 * (f.rotation % 2 ? d : w), h, 0.7 * (f.rotation % 2 ? w : d), color, 0, h / 2 + 0.04, 0);
    }
  }
}
