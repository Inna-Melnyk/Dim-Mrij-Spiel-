import { getPaintingQualityLabel } from './gameLogic';
import type { EaselPaintingState, HouseLayout, HungPicture, SimAction, SimCharacter, WallSegment } from '../types/game';
import { getEnclosedIndoorCells, getFurnitureFootprint } from './gameLogic';
import { facesTaken } from './layers';
import { buildNavGrid, findNearestWalkableCell } from './pathfinding';

export type WallSide = 'A' | 'B';
export interface WallFace {
  wallId: string;
  side: WallSide;
}

/** Pictures a home can hold, on the walls and in the storeroom together */
export const MAX_PICTURES = 60;

const faceKey = (wallId: string, side: WallSide) => `${wallId}|${side}`;
const isSolid = (w?: WallSegment) => !!w && (!w.opening || w.opening === 'none');

/** The cell one stands on in front of a wall face */
export const cellBefore = (w: WallSegment, side: WallSide) => ({
  x: w.orientation === 'v' && side === 'A' ? w.x - 1 : w.x,
  z: w.orientation === 'h' && side === 'A' ? w.z - 1 : w.z,
});

/** Middle of a wall face and the way it looks (radians around y) */
export function faceAt(w: WallSegment, side: WallSide) {
  const out = side === 'A' ? -1 : 1;
  return w.orientation === 'h'
    ? { x: w.x + 0.5, z: w.z, nx: 0, nz: out, rotY: out > 0 ? 0 : Math.PI }
    : { x: w.x, z: w.z + 0.5, nx: out, nz: 0, rotY: (out * Math.PI) / 2 };
}

/**
 * Splits the pictures into those on a wall and those in the storeroom. A picture whose wall was
 * torn down, or got a door or window, is in the storeroom, so none is ever lost.
 */
export function sortPictures(house: HouseLayout): { hung: Array<HungPicture & WallFace>; stored: HungPicture[] } {
  const hung: Array<HungPicture & WallFace> = [];
  const stored: HungPicture[] = [];
  if (!house.pictures?.length) return { hung, stored };
  const walls = new Map(house.walls.map((w) => [w.id, w]));
  const taken = new Set<string>();
  for (const p of house.pictures) {
    const key = p.wallId && p.side ? faceKey(p.wallId, p.side) : '';
    if (key && isSolid(walls.get(p.wallId!)) && !taken.has(key)) {
      taken.add(key);
      hung.push(p as HungPicture & WallFace);
    } else stored.push(p);
  }
  return { hung, stored };
}

/** Too tall to see a picture behind it */
const TALL = /wardrobe|fridge|bookshelf|office_shelf|shower|bath_mirror|mirror_floor|vanity_sink|dresser_vanity|tv_/;

/** Indoor wall faces with room for a picture; `moving` may stay where it is */
export function freeFaces(house: HouseLayout, moving?: string): WallFace[] {
  const taken = new Set(sortPictures(house).hung.filter((p) => p.id !== moving).map((p) => faceKey(p.wallId, p.side)));
  for (const k of facesTaken(house.furniture)) taken.add(k);
  const indoor = getEnclosedIndoorCells(house);
  const hidden = new Set<string>();
  for (const f of house.furniture) {
    if (!TALL.test(f.catalogId)) continue;
    const fp = getFurnitureFootprint(f.catalogId, f.gridX, f.gridZ, f.rotation);
    for (let x = 0; x < fp.w; x++) for (let z = 0; z < fp.d; z++) hidden.add(`${f.gridX + x},${f.gridZ + z}`);
  }
  const out: WallFace[] = [];
  for (const w of house.walls) {
    if (!isSolid(w)) continue;
    for (const side of ['A', 'B'] as const) {
      const c = cellBefore(w, side);
      const cell = `${c.x},${c.z}`;
      if ((indoor.has(cell) || house.floorTiles[cell]) && !hidden.has(cell) && !taken.has(faceKey(w.id, side)))
        out.push({ wallId: w.id, side });
    }
  }
  return out;
}

export type PictureSource = { easelId: string } | { pictureId: string };

export function sourceArt(house: HouseLayout, from: PictureSource): EaselPaintingState | undefined {
  if ('pictureId' in from) return house.pictures?.find((p) => p.id === from.pictureId)?.art;
  const art = house.furniture.find((f) => f.instanceId === from.easelId)?.easelState;
  return art && art.progress >= 100 ? art : undefined;
}

/** Puts a picture on a wall, or into the storeroom without a face. Returns the same house when it cannot be done. */
export function placePicture(house: HouseLayout, from: PictureSource, face: WallFace | null): HouseLayout {
  const art = sourceArt(house, from);
  if (!art) return house;
  const pictureId = 'pictureId' in from ? from.pictureId : undefined;
  if (face && !freeFaces(house, pictureId).some((f) => f.wallId === face.wallId && f.side === face.side)) return house;
  const place = { wallId: face?.wallId, side: face?.side };
  if (pictureId) return { ...house, pictures: house.pictures!.map((p) => (p.id === pictureId ? { ...p, ...place } : p)) };
  if ((house.pictures?.length ?? 0) >= MAX_PICTURES) return house;
  const id = `pic_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`;
  return {
    ...house,
    pictures: [...(house.pictures ?? []), { id, art, ...place }],
    furniture: house.furniture.map((f) => (f.instanceId === (from as { easelId: string }).easelId ? { ...f, easelState: undefined } : f)),
  };
}

export const withoutPicture = (house: HouseLayout, id: string): HouseLayout => ({
  ...house,
  pictures: house.pictures?.filter((p) => p.id !== id),
});

/** Standing in front of a picture for a while; the better it is, the longer the mood lasts */
export function admireAction(house: HouseLayout, picture: HungPicture & WallFace, sim: SimCharacter): SimAction | null {
  const wall = house.walls.find((w) => w.id === picture.wallId);
  if (!wall) return null;
  const face = faceAt(wall, picture.side);
  const cell = findNearestWalkableCell(buildNavGrid(house), face.x + face.nx * 0.9, face.z + face.nz * 0.9);
  const { quality, title, painterName } = picture.art;
  const best = quality === 'masterpiece';
  return {
    id: `admire_${Date.now()}`,
    label: `Милується: «${title}»`,
    targetX: cell.x + 0.5,
    targetZ: cell.z + 0.5,
    lookAt: { x: face.x, z: face.z },
    durationSec: 12,
    elapsedSec: 0,
    needEffects: { fun: best ? 26 : quality === 'great' ? 18 : 12 },
    animation: 'idle',
    selfMoodlet: {
      emotion: best ? 'excited' : 'happy',
      label: painterName === sim.name ? 'Пишається своєю картиною' : best ? 'Шедевр на стіні' : 'Гарна картина',
      durationHours: best ? 8 : quality === 'great' ? 5 : 3,
    },
  };
}

export const pictureInfo = (art: EaselPaintingState): string => `${getPaintingQualityLabel(art.quality)} · ${art.painterName}`;
