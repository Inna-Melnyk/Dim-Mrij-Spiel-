import React, { useEffect, useRef, useState } from 'react';
import { Hand } from 'lucide-react';
import * as THREE from 'three';
import { cotOf } from '../engine/babies';
import { followSeason, setSeason, Snowfall, underRoof } from '../three/season';
import { PetActors } from '../three/pets';
import { HomeEffects } from '../three/homeEffects';
import { SnowFun, type SnowWork } from '../three/snowFun';
import { snowmenOf } from '../engine/snowmen';
import { TwoFingers } from '../three/twoFingers';
import { WeatherFx, type WeatherFrame } from '../three/weatherFx';
import { hasUmbrella, isFrosty, isHot, puddlesLeft, puddleSpots } from '../engine/weather';
import { FindsLayer } from '../three/finds';
import { Fireworks } from '../three/fireworks';
import { Garlands } from '../three/garlands';
import { Confetti } from '../three/partyModels';
import { musicAt } from '../engine/party';
import { isRoofRectSupported, ROOF_POST_RE } from '../engine/roofSupport';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { BACK_TO_EDGE, CLIMB } from '../engine/swimming';
import { awayPlace, WATER_PACE } from '../engine/gameTime';
import { crawlsNow, gaitOf } from '../engine/toddler';
import { FRONT_WALK_Z, Passer, StreetLife, UMBRELLAS } from '../three/streetLife';
import { GateVehicles } from '../three/gateVehicles';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { FrameKeeper } from '../three/frameKeeper';
import { pictureTarget, SoftShadePass } from '../three/softShade';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { SMAAPass } from 'three/addons/postprocessing/SMAAPass.js';
import { BAKED_LAYER, StaticBatcher } from '../three/batcher';
import { applyFace, bearingOf, FaceState } from '../three/simFace';
import { BURST_S, mannerOf, type Burst } from '../three/simFeelings';
import { sceneSound } from '../audio/sceneSound';
import { soundEngine } from '../audio/soundEngine';
import { seasonOf } from '../engine/seasons';
import { isComputer, isOpenDesk } from '../engine/desks';
import { chairsAt, seatX, tuckOf } from '../engine/tables';
import { carrierOf, isCushion, isSmallDecor, placeOn, ridersOf, standsAt, topFor } from '../engine/surfaces';
import { openBetween } from '../engine/company';
import { elbowRoom, type Body } from '../three/elbowRoom';
import { notebooksOn } from '../engine/notebooks';
import { buildNotebook } from '../three/notebook';
import { clearTop } from '../three/modelsDecor';
import { cellsOf, isPoolThing, isWater, LAKE_ID, POOL_CELL_PRICE, POOL_ID, poolOf, shapeOf, strokeCells, waterCells, type PoolStroke } from '../engine/pool';
import { buildMattress, flatGeometry, outlineOf, Splashes, tickPool, WATER_Y, type PoolCorner } from '../three/poolModel';
import { kidSlidePlace } from '../three/venueModels';
import { buildRoofSection, chimneySection, roofJoins } from '../three/roofs';
import { roofCoversRoom } from '../engine/roofSupport';
import { edgesTaken } from '../engine/placement';
import { tickLake } from '../three/lakeModel';
import { climbOut, POOL_KINDS, poolPlace, startTrip, type PoolPlace, type Trip } from '../three/poolMotion';
import { getUiPrefs } from '../ui/uiPrefs';
import { createRoomLightMask } from '../three/roomLightMask';
import { ALWAYS_ON_AT_NIGHT_IDS, FIRE_IDS, FIREPLACE_IDS, POOL_LIGHT_IDS, SWITCHABLE_LIGHT_IDS } from '../data/lighting';
import { CATALOG_MAP, itemOf, baseOf, FLOOR_STYLES, WALL_STYLES } from '../data/catalog';
import { faceAt, freeFaces, sortPictures, sourceArt } from '../engine/gallery';
import type { PictureSource, WallFace } from '../engine/gallery';
import type { Practising } from '../engine/skills';
import {
  applyPose,
  keepsPlace,
  kindOf,
  LOOSE_CHAIRS,
  poseFor,
  SEATS,
  sitsDown,
  strideOf,
  THROW,
  type Kind,
  type Seat,
} from '../three/simMotion';
import { workSpot } from '../data/workSpots';
import { workPlace } from '../engine/standing';
import { SWING_PIVOT_Y } from '../three/modelsExtra';
import { holdProp, layItem } from '../three/simProps';
import { buildFramedPicture, buildFreeSpot, PICTURE_Y } from '../three/gallery';
import {
  canPlaceDoorOnWall,
  canDig,
  canPlaceFurniture,
  getFurnitureCenterWorld,
  canPlaceWindowOnWall,
  computeAutoRoofRects,
  coveredRects,
  getEnclosedIndoorCells,
  getFurnitureFootprint,
  getSimEmotion,
  isStarterWindow,
  getSimMood,
  parseFloorTileValue,
} from '../engine/gameLogic';
import { buildNavGrid, canCrossOrthogonal, getRoomCells, getWallZoneCells, isCellWalkable, type NavGrid } from '../engine/pathfinding';
import { getPregnancyProgress } from '../engine/lifecycle';
import { LOT, LOT_GATE_CELL, hasMailWaiting, isCellInLot } from '../engine/lot';
import { seatsUnder, wallsBeside } from '../engine/byStairs';
import { flat, hasUpper, isStairs, isUp, lotAt, stairsOf, UP_DX, UP_Y, upperFloor } from '../engine/levels';
import { buildRailings, buildSlabs, climbedTo, hideRails, liftPoint } from '../three/upperFloor';
import {
  buildFurnitureModel,
  buildStylizedTree,
  getGardenStage,
  getPaintingStage,
} from '../three/models';
import { CLOTHES } from '../three/simClothes';
import { dressed, wornSlot } from '../engine/wardrobe';
import { buildSimCharacterModel, SimRig, tallness } from '../three/simModel';
import { isRealistic, whenHumansReady } from '../three/humanData';
import {
  getFloorTextureSet,
  getGrassTextureSet,
  getWallTextureSet,
} from '../three/textures';
import { aimAt, aimNew, freeNear, isFine, type Aim } from '../engine/finePlace';
import { ObjectBar } from '../ui/build/ObjectBar';
import { aimed, hangsHigher, isTv, isWallThing, layerOf, wallBehind } from '../engine/layers';
import { isGlazed } from '../three/coverings';
import { fitWallPattern, wallEnds } from '../three/wallUv';

/** A touch on a wall or floor paints only after the finger moved this far (px) ... */
const WALL_PAINT_TOUCH_SLOP_PX = 12;
/** ... and stayed the only finger for this long (ms): a zoom or rotate adds its second finger sooner */
const WALL_PAINT_TOUCH_DELAY_MS = 180;
import {
  PlacedFurniture,
  CameraPreset,
  Find,
  FloatingFeedback,
  OutfitSlot,
  GameState,
  Pet,
  GameMode,
  HouseLayout,
  RoofSection,
  RoofShapeId,
  SimCharacter,
  WallDisplayMode,
  WeatherType,
} from '../types/game';

/** Pieces that move up to a table (engine/tables.ts) */
const CHAIR_LIKE = /^(dining_chair|bar_stool)$/;

export interface BuildToolState {
  kind: 'select' | 'move' | 'delete' | 'furniture' | 'floor' | 'wall' | 'wall_paint' | 'roof' | 'pool';
  poolMode?: PoolStroke;
  poolColor?: string;
  catalogId?: string;
  color?: string;
  rotation: 0 | 1 | 2 | 3;
  /** Turned by the player: from then on it does not turn by itself */
  turned?: boolean;
  /** One more of what stands here */
  near?: { x: number; z: number };
  floorStyleId?: string;
  floorColor?: string;
  wallStyleId?: string;
  wallColor?: string;
  movingInstanceId?: string;
  wallOpeningMode?: 'build' | 'erase' | 'window' | 'door' | 'move_opening' | 'toggle';
  openingColor?: string;
  movingOpening?: {
    sourceWallId: string;
    opening: 'door' | 'window';
    openingColor?: string;
  };
  roofToolMode?: 'add' | 'erase';
  roofShape?: Exclude<RoofShapeId, 'none'>;
  roofColor?: string;
  roofOrientation?: 'x' | 'z';
}

/** A tile pulled out of the catalog with the finger; screen points */
export interface PullFromCatalog {
  start: (catalogId: string, color: string) => void;
  move: (x: number, y: number) => void;
  end: (dropped: boolean) => void;
}

const NO_FINDS: Find[] = [];

interface SceneViewportProps {
  house: HouseLayout;
  sims: SimCharacter[];
  selectedSimId: string;
  day?: number;
  /** Game speed level (0 = paused) */
  speed: number;
  timeOfDay: number;
  weather?: WeatherType;
  puddlesUntil?: number;
  mode: GameMode;
  wallMode: WallDisplayMode;
  /** The floor the player looks at and builds on */
  level?: 1 | 2;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  buildTool: BuildToolState;
  selectedFurnitureId: string | null;
  floatingFeedbacks: FloatingFeedback[];
  /** Lying on the lawn here */
  finds?: Find[];
  /** What stands in the showcase */
  treasures?: string[];
  /** What the shop at home looks like (engine/business.ts shopLook) */
  shop?: string;
  /** Something in the home is burning */
  fire?: GameState['fire'];
  party?: GameState['party'];
  /** Garlands hang in the rooms today */
  garlands?: boolean;
  /** A celebration away from home: music from the loudspeaker there */
  festive?: boolean;
  /** Fireworks in the sky */
  salute?: boolean;
  /** One of the town's holidays: people on the street are dressed up */
  holiday?: boolean;
  /** The camera glides here whenever `n` changes */
  lookHere?: { x: number; z: number; n: number };
  /** Unpaid bill: no lamp shines */
  powerOff?: boolean;
  pets?: Pet[];
  onPetClick?: (id: string, screenX: number, screenY: number) => void;
  /** Skill bars above those who are learning something */
  practising?: Practising[];
  /** A painting waiting for its place: free spots on the walls glow until one is tapped */
  hanging?: PictureSource | null;
  onHangAt?: (face: WallFace) => void;
  onPictureClick?: (id: string, screenX: number, screenY: number) => void;
  onNotebookClick?: (simId: string, screenX: number, screenY: number) => void;
  /** Round signs over things that need the player */
  pins?: ScenePin[];
  onFloorClick: (gridX: number, gridZ: number, worldX: number, worldZ: number, on?: PlacedFurniture['on'], screen?: { x: number; y: number }) => void;
  onFloorPaintCells: (cells: Array<{ x: number; z: number }>, isStrokeStart: boolean) => void;
  /** Tap or swipe along walls, strictly bounded to the touched room or exterior faces. */
  onWallPaintFaces?: (targets: Array<{ wallId: string; side: 'A' | 'B' }>, isStrokeStart: boolean) => void;
  /** Long-press drag-to-move start & drop handlers for placed furniture. */
  onBeginDragMove?: (instanceId: string) => void;
  onCancelDragMove?: () => void;
  /** The buttons over the picked thing. `from`: how the thing in hand is turned at this moment */
  onTurn?: (delta: -1 | 1, from?: number) => void;
  onSellSelected?: () => void;
  onDuplicateSelected?: () => void;
  onLetGo?: () => void;
  paletteOn?: boolean;
  onPalette?: () => void;
  pullRef?: React.RefObject<PullFromCatalog | null>;
  onPullOut?: (catalogId: string, color: string) => void;
  /** The table is full */
  onNoRoom?: () => void;
  onFinishDragMove?: (instanceId: string, gridX: number, gridZ: number, on?: PlacedFurniture['on'], at?: { x: number; z: number }) => void;
  /** Hammer/Delete mode one-tap handlers for furniture and floor tiles. */
  onDeleteFurnitureAt?: (instanceId: string) => void;
  onDeleteFloorAt?: (gridX: number, gridZ: number) => void;
  /** Finger/mouse drag with the wall tool: every wall edge along the straight line (build or erase). */
  onWallStroke?: (edges: Array<{ x: number; z: number; orientation: 'h' | 'v' }>, mode: 'build' | 'erase') => void;
  /** Finger/mouse drag with a fence piece: cells along the line, rotation chosen from the drag direction. */
  onFenceStroke?: (cells: Array<{ x: number; z: number }>, rotation: 0 | 1 | 2 | 3) => void;
  onFurnitureClick: (instanceId: string, screenX: number, screenY: number, onMeal?: boolean) => void;
  onSimClick: (simId: string, screenX: number, screenY: number) => void;
  /** People of the town who may walk by */
  passers?: Passer[];
  onPasserClick?: (id: string, screenX: number, screenY: number, z: number) => void;
  onWallEdgeClick: (x: number, z: number, orientation: 'h' | 'v') => void;
  /** Hammer on a door or window: take the opening out, the wall stays */
  onRemoveOpening?: (wallId: string) => void;
  onPickWallOpening: (wallId: string) => void;
  /** Drag-to-draw custom rectangular roof section on the lot grid. */
  onRoofSectionAdd?: (rect: { minX: number; minZ: number; maxX: number; maxZ: number }) => void;
  /** Tap a roof section (or cell under it) to erase it. */
  /** Cells to dig a pool in, or to fill in again */
  /** What the family can spend while building */
  money?: number;
  onPoolStroke?: (cells: Array<{ x: number; z: number }>, mode: PoolStroke) => void;
  onRoofSectionEraseAt?: (sectionId: string | null, cellX: number, cellZ: number) => void;
}

export interface ScenePin {
  id: string;
  icon: string;
  label: string;
  x: number;
  y: number;
  z: number;
  urgent?: boolean;
  /** Stays on the screen even when the thing itself is out of view */
  sticky?: boolean;
  onTap: (screenX: number, screenY: number) => void;
}

/** Height of the wall tops: the roof tool's grid and picking plane. */
const ROOF_GRID_Y = 2.42;
/**
 * Ceiling lights shine from above the ceiling line with a gentle falloff, so a room gets an even,
 * diffuse light instead of a bright circle on the floor under the fitting.
 */
const CEILING_LIGHT_Y = 2.75;

/** What a step on this floor sounds like */
const FLOOR_SOUND = new Map<string, 'wood' | 'tile' | 'soft'>(
  FLOOR_STYLES.map((f) => [f.id, /wood|herring|deck/.test(f.pattern) ? 'wood' : f.pattern === 'carpet' ? 'soft' : 'tile'])
);
const floorSound = (id: string) => FLOOR_SOUND.get(id) ?? 'tile';

/**
 * Build-mode grid over the whole lot: a light tint, clearly visible cell lines (thin quads, so they
 * stay visible on tablets where WebGL lines are 1px) and a brighter lot border.
 */
function buildLotGrid(
  area: { minX: number; minZ: number; maxX: number; maxZ: number } = LOT
): THREE.Group {
  const LOT = area;
  const g = new THREE.Group();
  const w = LOT.maxX - LOT.minX;
  const d = LOT.maxZ - LOT.minZ;
  const tint = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({ color: '#d1fae5', transparent: true, opacity: 0.14, depthWrite: false })
  );
  tint.rotation.x = -Math.PI / 2;
  tint.position.set(LOT.minX + w / 2, 0.05, LOT.minZ + d / 2);
  g.add(tint);

  const addLines = (thickness: number, color: string, opacity: number, y: number, border: boolean) => {
    const geos: THREE.BufferGeometry[] = [];
    const quad = (cx: number, cz: number, sx: number, sz: number) => {
      const q = new THREE.PlaneGeometry(sx, sz);
      q.rotateX(-Math.PI / 2);
      q.translate(cx, y, cz);
      geos.push(q);
    };
    for (let x = LOT.minX; x <= LOT.maxX; x++) {
      const edge = x === LOT.minX || x === LOT.maxX;
      if (edge === border) quad(x, LOT.minZ + d / 2, thickness, d + thickness);
    }
    for (let z = LOT.minZ; z <= LOT.maxZ; z++) {
      const edge = z === LOT.minZ || z === LOT.maxZ;
      if (edge === border) quad(LOT.minX + w / 2, z, w + thickness, thickness);
    }
    const merged = mergeQuads(geos);
    geos.forEach((q) => q.dispose());
    const mesh = new THREE.Mesh(
      merged,
      new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity,
        depthWrite: false,
        polygonOffset: true,
        polygonOffsetFactor: -2,
        polygonOffsetUnits: -2,
      })
    );
    mesh.renderOrder = 2;
    g.add(mesh);
  };
  addLines(0.035, '#ffffff', 0.78, 0.056, false);
  addLines(0.09, '#34d399', 0.95, 0.058, true);
  return g;
}

/** Merges simple non-indexed-compatible plane geometries into one buffer (positions only). */
function mergeQuads(geos: THREE.BufferGeometry[]): THREE.BufferGeometry {
  const positions: number[] = [];
  for (const geo of geos) {
    const pos = geo.getAttribute('position');
    const idx = geo.getIndex();
    if (idx) {
      for (let i = 0; i < idx.count; i++) {
        const k = idx.getX(i);
        positions.push(pos.getX(k), pos.getY(k), pos.getZ(k));
      }
    } else {
      for (let k = 0; k < pos.count; k++) positions.push(pos.getX(k), pos.getY(k), pos.getZ(k));
    }
  }
  const out = new THREE.BufferGeometry();
  out.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
  return out;
}

type FurnLookup<F> = { byId: Map<string, F>; byCatalog: Map<string, F> };
const furnLookupCache = new WeakMap<object, FurnLookup<unknown>>();
/** id -> furniture and catalogId -> first such furniture, rebuilt only when the furniture array changes */
function furnLookup<F extends { instanceId: string; catalogId: string }>(list: F[]): FurnLookup<F> {
  let lk = furnLookupCache.get(list) as FurnLookup<F> | undefined;
  if (!lk) {
    lk = { byId: new Map(), byCatalog: new Map() };
    for (const f of list) {
      lk.byId.set(f.instanceId, f);
      if (!lk.byCatalog.has(f.catalogId)) lk.byCatalog.set(f.catalogId, f);
    }
    furnLookupCache.set(list, lk as FurnLookup<unknown>);
  }
  return lk;
}

/**
 * Sunlight entering through one window: a light shaft from the window opening down to the floor
 * and the sunlit patch where it lands. Both are rebuilt from the real sun direction each frame.
 */
interface WindowBeam {
  /** The 4 corners of the opening on the inner face of the wall: bottom-left, bottom-right, top-right, top-left */
  corners: THREE.Vector3[];
  /** Horizontal direction pointing into the room */
  inX: number;
  inZ: number;
  shaft: THREE.Mesh;
  pool: THREE.Mesh;
  shaftMat: THREE.MeshBasicMaterial;
  poolMat: THREE.MeshBasicMaterial;
  /** Soft daylight from the sky under every window, whatever side the sun is on */
  skyMat: THREE.MeshBasicMaterial;
}

const BEAM_FLOOR_Y = 0.046;
/** Beyond this horizontal reach (low sun) the patch would run through the room, so it fades out */
const BEAM_FULL_REACH = 2.4;
const BEAM_MAX_REACH = 3.6;

let sunPatchTexture: THREE.CanvasTexture | null = null;
/** Soft-edged window-shaped light patch with the shadow of the cross mullions */
function getSunPatchTexture(): THREE.CanvasTexture {
  if (sunPatchTexture) return sunPatchTexture;
  const size = 128;
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const g = c.getContext('2d')!;
  g.fillStyle = '#000';
  g.fillRect(0, 0, size, size);
  g.filter = 'blur(5px)';
  g.fillStyle = '#fff';
  g.fillRect(12, 12, size - 24, size - 24);
  g.fillStyle = '#000';
  g.fillRect(size / 2 - 3, 0, 6, size);
  g.fillRect(0, size / 2 - 3, size, 6);
  sunPatchTexture = new THREE.CanvasTexture(c);
  sunPatchTexture.colorSpace = THREE.SRGBColorSpace;
  return sunPatchTexture;
}

const _beamL = new THREE.Vector3();
/**
 * Projects every window opening along the sun direction onto the floor. `strength` is the global
 * daylight factor (0 at night, lower when cloudy).
 */
function updateWindowBeams(beams: WindowBeam[], sunPos: THREE.Vector3, sunTarget: THREE.Vector3, strength: number) {
  _beamL.copy(sunTarget).sub(sunPos).normalize();
  for (const b of beams) {
    b.skyMat.opacity = 0.1 * strength;
    b.skyMat.visible = strength > 0.03;
    const facing = _beamL.x * b.inX + _beamL.z * b.inZ;
    if (strength < 0.03 || facing < 0.06 || _beamL.y > -0.08) {
      b.shaft.visible = false;
      b.pool.visible = false;
      continue;
    }
    const sPos = b.shaft.geometry.getAttribute('position') as THREE.BufferAttribute;
    const pPos = b.pool.geometry.getAttribute('position') as THREE.BufferAttribute;
    let reach = 0;
    for (let i = 0; i < 4; i++) {
      const c = b.corners[i];
      const t = (c.y - BEAM_FLOOR_Y) / -_beamL.y;
      const qx = c.x + _beamL.x * t;
      const qz = c.z + _beamL.z * t;
      reach = Math.max(reach, Math.hypot(qx - c.x, qz - c.z));
      sPos.setXYZ(i, c.x, c.y, c.z);
      sPos.setXYZ(i + 4, qx, BEAM_FLOOR_Y, qz);
      pPos.setXYZ(i, qx, BEAM_FLOOR_Y, qz);
    }
    sPos.needsUpdate = true;
    pPos.needsUpdate = true;
    b.shaft.geometry.computeBoundingSphere();
    b.pool.geometry.computeBoundingSphere();
    // Grazing sun (almost parallel to the wall) and very long patches (low sun) fade out smoothly
    const grazing = Math.min(1, (facing - 0.06) / 0.3);
    const reachFade = Math.max(0, Math.min(1, 1 - (reach - BEAM_FULL_REACH) / (BEAM_MAX_REACH - BEAM_FULL_REACH)));
    const k = strength * grazing * reachFade;
    // The mid-air shaft read as a milky veil over the room, so only the sunlit patch remains
    b.shaftMat.opacity = 0;
    b.poolMat.opacity = 0.22 * k;
    b.shaft.visible = false;
    b.pool.visible = k > 0.02;
  }
}

// Appearance objects are replaced, never mutated, so their JSON can be cached per object
const appearanceSigCache = new WeakMap<object, string>();
function appearanceSig(appearance: object): string {
  let sig = appearanceSigCache.get(appearance);
  if (sig === undefined) {
    sig = JSON.stringify(appearance);
    appearanceSigCache.set(appearance, sig);
  }
  return sig;
}

interface Clothes {
  on: OutfitSlot | 'day';
  next: OutfitSlot | 'day';
  wait: number;
}
function changeClothes(c: Clothes, wants: Clothes['on'], dt: number): Clothes {
  if (wants !== c.next) {
    c.next = wants;
    c.wait = 0;
  } else if (c.on !== wants && (c.wait += dt) > 0.5) c.on = wants;
  return c;
}

/** How tall people are at each age (see buildSimCharacterModel) */
const NOBODY: Passer[] = [];
const AGE_SCALE: Record<string, number> = { newborn: 0.28, infant: 0.34, toddler: 0.5, child: 0.72, teen: 0.9, elder: 0.97 };

const NO_ANGELS: never[] = [];
const _vec3A = new THREE.Vector3();
const _skyDayTop = new THREE.Color('#4a90d9');
const _skyDayBot = new THREE.Color('#d7ecfa');
const _skySunsetTop = new THREE.Color('#2e3568');
const _skySunsetBot = new THREE.Color('#eb925c');
const _skyNightTop = new THREE.Color('#040814');
const _skyNightBot = new THREE.Color('#0c162c');
const _skyCloudyTop = new THREE.Color('#64748b');
const _skyCloudyBot = new THREE.Color('#cbd5e1');
const _skyRainTop = new THREE.Color('#334155');
const _skyRainBot = new THREE.Color('#94a3b8');
const _curTop = new THREE.Color();
const _curBot = new THREE.Color();

const _sunDay = new THREE.Color('#fff6e5');
const _sunSunset = new THREE.Color('#ff9c54');
const _sunNight = new THREE.Color('#6d92cf');
const _sunCur = new THREE.Color();

const _hemiSkyDay = new THREE.Color('#d9eeff');
const _hemiSkySunset = new THREE.Color('#f6b488');
const _hemiSkyNight = new THREE.Color('#132240');
const _hemiGndDay = new THREE.Color('#6ca338');
const _hemiGndNight = new THREE.Color('#070c16');
const _rimDay = new THREE.Color('#c4dfff');
const _rimNight = new THREE.Color('#273d6b');
const _tvLightCol = new THREE.Color();

interface FixtureLightCandidate {
  x: number;
  y: number;
  z: number;
  color: number;
  intensity: number;
  distance: number;
  decay: number;
  priority: number;
  distSq: number;
}

const _projVec = new THREE.Vector3();

function disposeObject3D(obj: THREE.Object3D) {
  const geometries = new Set<THREE.BufferGeometry>();
  const materials = new Set<THREE.Material>();
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (mesh.isMesh) {
      if (mesh.geometry) geometries.add(mesh.geometry);
      if (Array.isArray(mesh.material)) {
        mesh.material.forEach((m) => materials.add(m));
      } else if (mesh.material) {
        materials.add(mesh.material);
      }
    }
  });
  geometries.forEach((g) => g.dispose());
  materials.forEach((m) => m.dispose());
}

function getCameraPresetTarget(
  preset: CameraPreset,
  selectedSim?: SimCharacter
): { pos: [number, number, number]; target: [number, number, number] } {
  switch (preset) {
    case 'closeup': {
      const sx = selectedSim ? selectedSim.x : 5.5;
      const sz = selectedSim ? selectedSim.z : 6;
      return { pos: [sx + 4.1, 4.2, sz + 4.6], target: [sx, 0.9, sz] };
    }
    case 'topdown':
      return { pos: [6, 17.5, 8.2], target: [6, 0, 5.8] };
    case 'garden':
      return { pos: [12.5, 6.0, 16.0], target: [5.5, 0.6, 8.5] };
    case 'isometric':
    default:
      return { pos: [15.2, 11.8, 16.2], target: [5.8, 0.4, 5.8] };
  }
}

/** A tap with a shape puts down a ready pool with the finger in its middle; the brush takes the one cell */
const tapPool = (mode: PoolStroke, x: number, z: number) =>
  mode === 'brush' || mode === 'erase' ? [{ x, z }] : strokeCells(mode, x - 2, z - 1, x + 2, z + (mode === 'oval' ? 2 : 1));

/** Tools that draw under a dragged finger */
const drawsByDrag = (t: BuildToolState): boolean =>
  t.kind === 'floor' || t.kind === 'wall_paint' || t.kind === 'pool' || (t.kind === 'roof' && (t.roofToolMode ?? 'add') === 'add') || (t.kind === 'wall' && /^(build|erase)$/.test(t.wallOpeningMode ?? 'build')) || (t.kind === 'furniture' && t.catalogId === 'fence_wood');

export const SceneViewport: React.FC<SceneViewportProps> = (props) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const skillElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const pinElsRef = useRef<Map<string, HTMLButtonElement>>(new Map());
  const feedbackElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const barRef = useRef<HTMLDivElement>(null);
  const putRef = useRef<() => void>(() => undefined);
  const [contextLost, setContextLost] = useState(false);
  /**
   * Floors, wall coverings, walls and fences: until the first tap a finger moves the camera, after it the finger
   * draws. `cells`: the room that was tapped; a drag that starts somewhere else still moves the camera.
   */
  const armedRef = useRef<{ cells?: Set<string> } | null>(null);
  const [armed, setArmed] = useState(false);
  const arm = (a: { cells?: Set<string> } | null) => {
    armedRef.current = a;
    setArmed(Boolean(a));
  };
  const drawing = props.mode === 'build' && drawsByDrag(props.buildTool);
  const drawKey = drawing ? JSON.stringify([props.buildTool.kind, props.buildTool.floorStyleId, props.buildTool.floorColor, props.buildTool.wallStyleId, props.buildTool.wallColor, props.buildTool.wallOpeningMode, props.buildTool.poolMode, props.buildTool.catalogId]) : '';
  useEffect(() => arm(null), [drawKey]);

  const inHand = props.buildTool.kind === 'furniture' && props.buildTool.catalogId !== 'fence_wood' ? CATALOG_MAP[props.buildTool.catalogId ?? ''] : undefined;
  const picked = props.buildTool.kind === 'select' || props.buildTool.kind === 'move' ? props.house.furniture.find((f) => f.instanceId === props.selectedFurnitureId) : undefined;

  const propsRef = useRef(props);
  propsRef.current = props;

  const sceneObjectsRef = useRef<{
    scene?: THREE.Scene;
    maxAniso: number;
    floorGroup?: THREE.Group;
    wallGroup?: THREE.Group;
    furnitureGroup?: THREE.Group;
    simGroup?: THREE.Group;
    gridHelper?: THREE.Object3D;
    ghostGroup?: THREE.Group;
    wallGhost?: THREE.Mesh;
    floorBrushCursor?: THREE.Mesh;
    selectionBox?: THREE.Mesh;
    walkRipple?: THREE.Mesh;
    walkRippleAge: number;
    furnitureMap: Map<string, { sig: string; group: THREE.Group; pressed?: number }>;
    /** Cells under a roof */
    indoor?: Set<string>;
    simMap: Map<
      string,
      {
        sig: string;
        /** What is worn, what would be better and for how long already */
        clothes: Clothes;
        rig: SimRig;
        felt?: { levels: number; mood: ReturnType<typeof getSimEmotion>['id']; at: number };
    burst?: { kind: Burst; since: number; waited?: number };
    face?: FaceState;
        vx: number;
        vy: number;
        vz: number;
        vRotY: number;
        vPitch: number;
        walkPhase: number;
        walkBlend: number;
        /** Speed over the ground in body lengths, smoothed */
        pace: number;
        /** What the Sim is doing and for how many seconds */
        stage: string;
        since: number;
        /** The seat taken on a piece of furniture */
        slot?: { id: string; n: number };
        slotFor?: string;
        bedSide?: number;
        /** The way into a pool and what happens there */
        trip?: Trip;
        /** Seconds since then, at the pace of the water */
        tripT: number;
        /** In the water right now */
        wet?: boolean;
        leftAt?: { t: number; x: number; z: number };
        rippled?: number;
        mattress?: THREE.Group;
        /** Where the body belongs, before it makes room for others */
        body?: Body;
        hugs?: string;
        inited: boolean;
      }
    >;
    windowBeams: WindowBeam[];
    flowerTuftItems: Array<{ group: THREE.Group; cx: number; cz: number }>;
    doors: Array<{
      id: string;
      pivot: THREE.Group;
      wx: number;
      wz: number;
      isH: boolean;
      angle: number;
      targetAngle: number;
      holdTimer: number;
      isOpen: boolean;
    }>;
    floorSig: string;
    floorTilesRef: unknown;
    wallSig: string;
    /** Inputs of the last wall signature: rebuild the string only when one of them changes */
    wallSigInputs: { house: unknown; key: string } | null;
    ghostSig: string;
    /** Where the decor in hand would stand on a table */
    hoveredOn?: PlacedFurniture['on'];
    /** Outer walls out of the way of the view, by the side of the house they stand on */
    wallsDown: Record<'n' | 's' | 'w' | 'e', boolean>;
    camTargetPos: THREE.Vector3 | null;
    camTargetLook: THREE.Vector3 | null;
    hoveredCell: { x: number; z: number; wx?: number; wz?: number; face?: string; over?: string } | null;
    /** Where the thing in hand would go, kept while neither the finger nor the house moves */
    byMouse?: boolean;
    ghostAim?: { key: string; house: HouseLayout; spot: Aim; valid: boolean };
    roofGrid?: THREE.Group;
    roofGridSig?: string;
    hoveredWallEdge: { x: number; z: number; orientation: 'h' | 'v' } | null;
  }>({
    maxAniso: 4,
    walkRippleAge: 99,
    furnitureMap: new Map(),
    simMap: new Map(),
    windowBeams: [],
    flowerTuftItems: [],
    doors: [],
    floorSig: '',
    floorTilesRef: null,
    wallSig: '',
    wallSigInputs: null,
    ghostSig: '',
    wallsDown: { n: false, s: true, w: false, e: false },
    camTargetPos: null,
    camTargetLook: null,
    hoveredCell: null,
    hoveredWallEdge: null,
  });

  useEffect(() => {
    const selectedSim = props.sims.find((s) => s.id === props.selectedSimId);
    const { pos, target } = getCameraPresetTarget(props.cameraPreset, selectedSim);
    sceneObjectsRef.current.camTargetPos = new THREE.Vector3(...pos);
    sceneObjectsRef.current.camTargetLook = new THREE.Vector3(...target);
  }, [props.cameraPreset, props.cameraTrigger]);

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const isSoftwareGl = (() => {
      const probe = document.createElement('canvas').getContext('webgl2');
      if (!probe) return true;
      const ext = probe.getExtension('WEBGL_debug_renderer_info');
      const param = ext ? ext.UNMASKED_RENDERER_WEBGL : probe.RENDERER;
      const gpu = String(probe.getParameter(param));
      probe.getExtension('WEBGL_lose_context')?.loseContext();
      return /SwiftShader|llvmpipe|softpipe|Software|Basic Render/i.test(gpu);
    })();

    const width = container.clientWidth || window.innerWidth;
    const height = container.clientHeight || window.innerHeight;

    const renderer = new THREE.WebGLRenderer({
      antialias: !isSoftwareGl,
      powerPreference: 'high-performance',
    });
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 0.94;
    // Phones and tablets have 3x screens and weak GPUs: 1.5x looks almost as sharp and draws
    // about half the pixels of 2x
    const isTouchDevice = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const sharpness = isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, isTouchDevice ? 1.5 : 2);
    renderer.setPixelRatio(sharpness);
    renderer.setSize(width, height);
    // ?shadows forces shadows on in software GL (used for screenshots on machines without a GPU)
    renderer.shadowMap.enabled = !isSoftwareGl || new URLSearchParams(window.location.search).has('shadows');
    let enhanced = getUiPrefs().enhancedGraphics;
    renderer.shadowMap.type = enhanced ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    sceneObjectsRef.current.maxAniso = maxAniso;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#c8e4f8');
    scene.fog = new THREE.FogExp2('#d7ecfa', 0.005);
    // Draws nothing on screen but still casts shadows (see the hidden-roof light blocker)
    const roofShadowOnlyMat = new THREE.MeshBasicMaterial({ colorWrite: false, depthWrite: false });
    sceneObjectsRef.current.scene = scene;

    // Atmospheric Gradient Sky Dome
    const skyUniforms = {
      uTopColor: { value: _skyDayTop.clone() },
      uBottomColor: { value: _skyDayBot.clone() },
    };
    const skyDome = new THREE.Mesh(
      new THREE.SphereGeometry(72, 24, 16),
      new THREE.ShaderMaterial({
        uniforms: skyUniforms,
        side: THREE.BackSide,
        depthWrite: false,
        vertexShader: `
          varying vec3 vWorldPos;
          void main() {
            vec4 wp = modelMatrix * vec4(position, 1.0);
            vWorldPos = wp.xyz;
            gl_Position = projectionMatrix * viewMatrix * wp;
          }
        `,
        fragmentShader: `
          uniform vec3 uTopColor;
          uniform vec3 uBottomColor;
          varying vec3 vWorldPos;
          void main() {
            float h = clamp(normalize(vWorldPos).y * 1.4, 0.0, 1.0);
            vec3 col = mix(uBottomColor, uTopColor, pow(h, 0.65));
            gl_FragColor = vec4(col, 1.0);
          }
        `,
      })
    );
    skyDome.position.set(6, 0, 6);
    scene.add(skyDome);

    // Twinkling night starfield on upper sky hemisphere (fades in smoothly after dusk)
    const STAR_COUNT = 180;
    const starPositions = new Float32Array(STAR_COUNT * 3);
    for (let i = 0; i < STAR_COUNT; i++) {
      const u = ((i * 73.137) % 1000) / 1000;
      const v = ((i * 31.719 + 0.17) % 1000) / 1000;
      const theta = u * Math.PI * 2;
      const phi = Math.acos(0.24 + v * 0.74);
      const r = 57;
      starPositions[i * 3] = 6 + r * Math.sin(phi) * Math.cos(theta);
      starPositions[i * 3 + 1] = r * Math.cos(phi);
      starPositions[i * 3 + 2] = 6 + r * Math.sin(phi) * Math.sin(theta);
    }
    const starGeo = new THREE.BufferGeometry();
    starGeo.setAttribute('position', new THREE.BufferAttribute(starPositions, 3));
    const starMat = new THREE.PointsMaterial({
      color: '#e6eeff',
      size: 0.44,
      transparent: true,
      opacity: 0,
      depthWrite: false,
      fog: false,
    });
    const starPoints = new THREE.Points(starGeo, starMat);
    starPoints.visible = false;
    scene.add(starPoints);

    // Studio PBR Environment Reflection (RoomEnvironment — dynamically dimmed at night!)
    const pmremGenerator = new THREE.PMREMGenerator(renderer);
    const envTex = pmremGenerator.fromScene(new RoomEnvironment(), 0.04).texture;
    scene.environment = envTex;
    scene.environmentIntensity = 0.46;
    pmremGenerator.dispose();

    // Camera & Controls
    const camera = new THREE.PerspectiveCamera(40, width / height, 0.2, 160);
    camera.position.set(15.2, 11.8, 16.2);

    const controls = new OrbitControls(camera, renderer.domElement);
    controls.target.set(5.8, 0.4, 5.8);
    controls.enableDamping = !isSoftwareGl;
    controls.dampingFactor = 0.07;
    controls.screenSpacePanning = false;
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.PAN,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.minDistance = 4.8;
    controls.maxDistance = 26;
    controls.minPolarAngle = 0.22;
    controls.maxPolarAngle = Math.PI / 2.22;
    // Fingers are read below (onPointerDown and moveCameraByTwo): here only mouse and trackpad
    controls.touches = { ONE: null, TWO: null };
    controls.panSpeed = 1.0;
    controls.rotateSpeed = 0.78;
    controls.update();

    controls.addEventListener('start', () => {
      sceneObjectsRef.current.camTargetPos = null;
      sceneObjectsRef.current.camTargetLook = null;
    });

    // Balanced warm architectural daylight (rich wall & floor textures, realistic dark moonlight at night)
    const hemiLight = new THREE.HemisphereLight('#d9eeff', '#6ca338', 0.66);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff4de', 1.42);
    sunLight.position.set(14, 20, 12);
    sunLight.target.position.set(6, 0, 6);
    scene.add(sunLight.target);
    sunLight.castShadow = renderer.shadowMap.enabled;
    sunLight.shadow.mapSize.width = 2048;
    sunLight.shadow.mapSize.height = 2048;
    sunLight.shadow.camera.near = 2;
    sunLight.shadow.camera.far = 52;
    sunLight.shadow.camera.left = -15;
    sunLight.shadow.camera.right = 15;
    sunLight.shadow.camera.top = 15;
    sunLight.shadow.camera.bottom = -15;
    sunLight.shadow.bias = -0.0004;
    sunLight.shadow.normalBias = 0.022;
    scene.add(sunLight);

    const rimLight = new THREE.DirectionalLight('#c4dfff', 0.3);
    rimLight.position.set(-12, 11, -10);
    scene.add(rimLight);

    // Pre-allocated pool of localized PointLights driven by real placed lamps, fireplaces, active TVs & outdoor lanterns
    // Every PointLight in the scene adds work to the shader of every lit material, even at
    // intensity 0, so keep the pool small: the nearest / most important fixtures get one.
    const MAX_FIXTURE_LIGHTS = 8;
    const fixtureLights: THREE.PointLight[] = [];
    for (let i = 0; i < MAX_FIXTURE_LIGHTS; i++) {
      const pl = new THREE.PointLight('#ffe0a8', 0, 5, 1.9);
      pl.castShadow = false;
      scene.add(pl);
      fixtureLights.push(pl);
    }
    const fixtureLightScratch: FixtureLightCandidate[] = [];
    // Each lamp lights only its own room: walls stop the light
    const roomLightMask = createRoomLightMask();

    // Rich sunlit spring meadow lawn with bump depth
    const grassSet = getGrassTextureSet(maxAniso);
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassSet.map,
      bumpMap: grassSet.bumpMap,
      bumpScale: 0.036,
      roughness: 0.9,
      metalness: 0.0,
    });
    followSeason(grassMat, 'ground');
    const groundMesh = new THREE.Mesh<THREE.BufferGeometry, THREE.Material>(new THREE.PlaneGeometry(110, 110), grassMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(6, -0.025, 6);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Note: Exterior foundation plinth & welcome doormat are generated dynamically inside wallGroup
    // along true outer house perimeters so room extensions always stay flush and seamless.

    /** The lawn with a hole for every pool in it */
    const digGround = (pools: HouseLayout['furniture']) => {
      const holes: Array<Array<{ x: number; z: number }>> = [];
      const geos: THREE.BufferGeometry[] = [];
      const uvOf = (x: number, z: number): [number, number] => [(x + 49) / 110, (61 - z) / 110];
      for (const pf of pools) {
        const move = (l: Array<{ x: number; z: number }>) => l.map((q) => ({ x: q.x + pf.gridX, z: q.z + pf.gridZ }));
        for (const b of outlineOf(shapeOf(pf)).basins) {
          holes.push(move(b.outer));
          for (const i of b.islands) geos.push(flatGeometry(move(i), [], 0, uvOf));
        }
      }
      const lawn = [{ x: -49, z: -49 }, { x: 61, z: -49 }, { x: 61, z: 61 }, { x: -49, z: 61 }];
      geos.push(flatGeometry(lawn, holes, 0, uvOf));
      for (const m of [groundMesh, ...groundMesh.children] as THREE.Mesh[]) m.geometry.dispose();
      groundMesh.clear();
      groundMesh.rotation.x = 0;
      groundMesh.position.set(0, -0.025, 0);
      groundMesh.geometry = geos.pop()!;
      for (const g of geos) {
        const island = new THREE.Mesh(g, grassMat);
        island.receiveShadow = true;
        groundMesh.add(island);
      }
    };
    let poolSig = '';
    /** Corners of round pools, where a floor tile is cut or a piece of floor remains */
    let poolCorners: { fills: PoolCorner[]; cuts: PoolCorner[]; wet: Set<string>; beach?: boolean } = { fills: [], cuts: [], wet: new Set() };
    const slabs: THREE.Mesh[] = [];
    const splashes = new Splashes();
    scene.add(splashes.group);

    // Pale cream stepping-stone walkway leading cleanly from the front door across the lawn
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#ebe7de', roughness: 0.84, metalness: 0.02 });
    for (let s = 0; s < 9; s++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.034, 0.56), stoneMat);
      slab.position.set(LOT_GATE_CELL.x + 0.5, 0.005, 9.95 + s * 0.98);
      slab.receiveShadow = true;
      scene.add(slab);
      slabs.push(slab);
    }

    // Pale paved sidewalk + neighborhood asphalt road with crisp white dashed center line
    const sidewalkMat = new THREE.MeshStandardMaterial({ color: '#dcd7cf', roughness: 0.86, metalness: 0.02 });
    const backSidewalk = new THREE.Mesh(new THREE.BoxGeometry(110, 0.06, 1.55), sidewalkMat);
    backSidewalk.position.set(6, 0.01, -2.7);
    backSidewalk.receiveShadow = true;
    scene.add(backSidewalk);

    const backRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 4.6),
      new THREE.MeshStandardMaterial({ color: '#9ca3af', roughness: 0.88, metalness: 0.03 })
    );
    backRoad.rotation.x = -Math.PI / 2;
    backRoad.position.set(6, -0.004, -5.8);
    backRoad.receiveShadow = true;
    scene.add(backRoad);

    const dashMat = new THREE.MeshBasicMaterial({ color: '#f8fafc' });
    for (let dx = -34; dx <= 46; dx += 3.2) {
      const dash = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.16), dashMat);
      dash.rotation.x = -Math.PI / 2;
      dash.position.set(dx, 0.005, -5.8);
      scene.add(dash);
    }

    const frontRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(110, 4.4),
      new THREE.MeshStandardMaterial({ color: '#8f97a3', roughness: 0.88, metalness: 0.04 })
    );
    frontRoad.rotation.x = -Math.PI / 2;
    frontRoad.position.set(6, -0.006, 21.4);
    frontRoad.receiveShadow = true;
    scene.add(frontRoad);

    for (let dx = -34; dx <= 46; dx += 3.2) {
      const dashF = new THREE.Mesh(new THREE.PlaneGeometry(1.5, 0.16), dashMat);
      dashF.rotation.x = -Math.PI / 2;
      dashF.position.set(dx, 0.004, 21.4);
      scene.add(dashF);
    }

    const curbMesh = new THREE.Mesh(
      new THREE.BoxGeometry(110, 0.09, 0.28),
      new THREE.MeshStandardMaterial({ color: '#e2e8f0', roughness: 0.84, metalness: 0.02 })
    );
    curbMesh.position.set(6, 0.03, LOT.maxZ + 0.14);
    curbMesh.receiveShadow = true;
    scene.add(curbMesh);
    const farWalk = new THREE.Mesh(new THREE.BoxGeometry(110, 0.06, 1.55), sidewalkMat);
    farWalk.position.set(6, 0.01, FRONT_WALK_Z);
    farWalk.receiveShadow = true;
    scene.add(farWalk);
    const gateVehicles = new GateVehicles(scene);
    const street = new StreetLife(scene, maxAniso);
    whenHumansReady(() => {});

    // The lot fence, gate, mailbox, trash container, trees and lamps are placeable furniture now
    // (see buildLotYard in data/content.ts), so the player can rebuild the yard freely.
    const fenceGroup = new THREE.Group();

    // Vibrant sunlit front flowerbed beside the porch (automatically hidden where rooms/floors expand!)
    const leafFlowerMat = new THREE.MeshStandardMaterial({ color: '#4d8f34', roughness: 0.8 });
    const flowerPalette = ['#f43f8e', '#60a5fa', '#fde047', '#fb7185', '#93c5fd'];
    const flowerSpots: Array<[number, number]> = [
      [1.4, 9.6], [1.9, 9.95], [2.4, 9.55], [2.9, 9.9], [3.35, 9.55],
      [1.6, 10.4], [2.2, 10.55], [2.75, 10.35], [3.2, 10.45],
      [7.8, 9.65], [8.5, 9.85], [9.2, 9.6],
    ];
    sceneObjectsRef.current.flowerTuftItems = [];
    flowerSpots.forEach(([fx, fz], i) => {
      const tuftGroup = new THREE.Group();
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), leafFlowerMat);
      tuft.scale.set(1.25, 0.45, 1.15);
      tuft.position.set(fx, 0.08, fz);
      tuftGroup.add(tuft);
      const bMat = new THREE.MeshStandardMaterial({
        color: flowerPalette[i % flowerPalette.length],
        roughness: 0.52,
      });
      for (let b = 0; b < 3; b++) {
        const bl = new THREE.Mesh(new THREE.SphereGeometry(0.055, 8, 8), bMat);
        bl.position.set(
          fx + Math.cos(b * 2.1 + i) * 0.1,
          0.16 + (b % 2) * 0.04,
          fz + Math.sin(b * 2.1 + i) * 0.1
        );
        tuftGroup.add(bl);
      }
      fenceGroup.add(tuftGroup);
      sceneObjectsRef.current.flowerTuftItems.push({
        group: tuftGroup,
        cx: Math.floor(fx),
        cz: Math.floor(fz),
      });
    });
    scene.add(fenceGroup);

    // Outer neighborhood grove (mix of sunlit greens & warm golden foliage)
    const treeCoords: Array<[number, number, number, string]> = [
      [-4.8, -3.5, 1.24, '#4d9638'],
      [1.4, -9.2, 1.18, '#5ca844'],
      [8.2, -9.4, 1.28, '#d9982c'],
      [16.2, -3.4, 1.18, '#559e3c'],
      [17.8, 3.2, 1.26, '#488c34'],
      [17.4, 10.6, 1.12, '#d98f24'],
      [16.8, 16.4, 1.18, '#4d9638'],
      [-5.6, 3.2, 1.14, '#569e3e'],
      [-6.2, 10.8, 1.24, '#468a32'],
      [-5.2, 16.2, 1.08, '#d9952a'],
    ];
    treeCoords.forEach(([tx, tz, sc, tint]) => {
      const tree = buildStylizedTree(sc, tint, maxAniso, false);
      tree.position.set(tx, 0, tz);
      tree.rotation.y = tx * 0.7 + tz * 0.3;
      scene.add(tree);
    });

    // Dynamic groups
    const floorGroup = new THREE.Group();
    const wallGroup = new THREE.Group();
    const pictureGroup = new THREE.Group();
    const spotGroup = new THREE.Group();
    scene.add(pictureGroup, spotGroup);
    /** Walls standing at full height right now */
    const tallWalls = new Set<string>();
    let navFor: { house: HouseLayout; nav: NavGrid } | null = null;
    let notebooksSig = '';
    let picturesFor: { house: HouseLayout; wallSig: string; hanging: unknown } | null = null;
    let pictureSig = '';
    let spotSig = '';
    const furnitureGroup = new THREE.Group();
    const simGroup = new THREE.Group();
    const ghostGroup = new THREE.Group();
    scene.add(floorGroup, wallGroup, furnitureGroup, simGroup, ghostGroup);
    // The second floor: the same things in the coordinates of the engine, lifted over the house
    const upper = new THREE.Group();
    upper.position.set(-UP_DX, UP_Y, 0);
    const floorUp = new THREE.Group();
    const wallUp = new THREE.Group();
    const pictureUp = new THREE.Group();
    const notebookGroup = new THREE.Group();
    const notebookUp = new THREE.Group();
    scene.add(notebookGroup);
    const spotUp = new THREE.Group();
    const furnitureUp = new THREE.Group();
    const simUp = new THREE.Group();
    upper.add(floorUp, wallUp, pictureUp, notebookUp, spotUp, furnitureUp, simUp);
    upper.visible = false;
    scene.add(upper);
    const viewUp = () => propsRef.current.level === 2 && hasUpper(propsRef.current.house);
    /** What can be tapped: the second floor only while it is on the picture */
    const shown = (ground: THREE.Group, up: THREE.Group) => (upper.visible ? [...ground.children, ...up.children] : ground.children);
    const lotNow = () => lotAt(viewUp());

    // Pre-allocated 3D Rain Weather Particle System (zero per-frame allocations)
    const RAIN_COUNT = 220;
    const rainPositions = new Float32Array(RAIN_COUNT * 6);
    for (let i = 0; i < RAIN_COUNT; i++) {
      const rx = -4 + Math.random() * 20;
      const ry = 0.5 + Math.random() * 13;
      const rz = -4 + Math.random() * 20;
      const idx = i * 6;
      rainPositions[idx] = rx;
      rainPositions[idx + 1] = ry;
      rainPositions[idx + 2] = rz;
      rainPositions[idx + 3] = rx - 0.08;
      rainPositions[idx + 4] = ry - 0.55;
      rainPositions[idx + 5] = rz + 0.05;
    }
    const rainGeo = new THREE.BufferGeometry();
    const rainPosAttr = new THREE.BufferAttribute(rainPositions, 3);
    rainGeo.setAttribute('position', rainPosAttr);
    const rainLines = new THREE.LineSegments(
      rainGeo,
      new THREE.LineBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.45,
        depthWrite: false,
      })
    );
    rainLines.visible = false;
    scene.add(rainLines);

    // Build mode grid overlay
    const gridHelper = buildLotGrid();
    gridHelper.visible = false;
    scene.add(gridHelper);

    // Crisp illuminated selection pad beneath selected furniture
    const selectionBox = new THREE.Mesh(
      new THREE.BoxGeometry(1, 0.08, 1),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    selectionBox.visible = false;
    scene.add(selectionBox);

    // Tap-to-walk ripple indicator
    const walkRipple = new THREE.Mesh(
      new THREE.RingGeometry(0.18, 0.28, 28),
      new THREE.MeshBasicMaterial({
        color: '#34d399',
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 0.85,
      })
    );
    walkRipple.rotation.x = -Math.PI / 2;
    walkRipple.position.y = 0.055;
    walkRipple.visible = false;
    scene.add(walkRipple);
    const homeEffects = new HomeEffects();
    scene.add(homeEffects.group);
    const snowFun = new SnowFun();
    scene.add(snowFun.group);
    const weatherFx = new WeatherFx();
    scene.add(weatherFx.group);
    const fxFrame: WeatherFrame = { rain: false, puddles: 0, spots: [], throws: [], splashes: [], breaths: [], elapsed: 0 };
    const findsLayer = new FindsLayer();
    scene.add(findsLayer.group);
    const confetti = new Confetti();
    const garlands = new Garlands();
    scene.add(garlands.group);
    const fireworks = new Fireworks();
    scene.add(fireworks.points);
    const glide = { n: 0, until: 0 };
    scene.add(confetti.mesh);
    const snowfall = new Snowfall();
    scene.add(snowfall.points);
    const petActors = new PetActors();
    scene.add(petActors.group);

    // Translucent 3D wall/door/window placement preview on hovered grid edge
    const wallGhost = new THREE.Mesh(
      new THREE.BoxGeometry(1.04, 2.36, 0.2),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.42,
        depthWrite: false,
      })
    );
    wallGhost.visible = false;
    scene.add(wallGhost);

    // 1x1 Floor tile brush preview cursor when painting or swiping floor tiles
    const floorBrushCursor = new THREE.Mesh(
      new THREE.PlaneGeometry(0.96, 0.96),
      new THREE.MeshBasicMaterial({
        color: '#f59e0b',
        transparent: true,
        opacity: 0.44,
        side: THREE.DoubleSide,
        depthWrite: false,
      })
    );
    floorBrushCursor.rotation.x = -Math.PI / 2;
    floorBrushCursor.position.y = 0.052;
    floorBrushCursor.visible = false;
    scene.add(floorBrushCursor);

    sceneObjectsRef.current.floorGroup = floorGroup;
    sceneObjectsRef.current.wallGroup = wallGroup;
    sceneObjectsRef.current.furnitureGroup = furnitureGroup;
    sceneObjectsRef.current.simGroup = simGroup;
    sceneObjectsRef.current.gridHelper = gridHelper;
    sceneObjectsRef.current.ghostGroup = ghostGroup;
    sceneObjectsRef.current.wallGhost = wallGhost;
    sceneObjectsRef.current.floorBrushCursor = floorBrushCursor;
    sceneObjectsRef.current.selectionBox = selectionBox;
    sceneObjectsRef.current.walkRipple = walkRipple;

    // Ground raycast plane
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    /** With the roof tool the grid and picking sit on top of the walls, where roof sections go. */
    const roofPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), -ROOF_GRID_Y);
    const buildPlane = () => {
      const bp = propsRef.current;
      return bp.mode === 'build' && bp.buildTool.kind === 'roof' ? roofPlane : groundPlane;
    };
    const raycaster = new THREE.Raycaster();
    raycaster.layers.enable(BAKED_LAYER);
    const levelPlane = new THREE.Plane();
    /** Where the finger meets a plane of the floor on view, as a place on the grid (into _vec3A) */
    const pick = (plane: THREE.Plane, exact = false): boolean => {
      if (!exact) {
        // With a shelf or a mirror in hand the finger points at the wall, not at the floor behind it
        aimed.face = '';
        const { mode: m, buildTool: t } = propsRef.current;
        // A rug pushed under a table, or a lamp over it, goes to its middle
        const flat = m === 'build' && t.catalogId && (t.kind === 'furniture' || t.kind === 'move') && isFine(t.catalogId) && /rug|ceiling/.test(layerOf(baseOf(t.catalogId)));
        aimed.over = flat ? pieceUnderFinger(t.movingInstanceId) : '';
        const face = m === 'build' && (t.kind === 'furniture' || t.kind === 'move') && t.catalogId && isWallThing(t.catalogId) ? findWallFaceHit() : null;
        const seg = face && !face.gableFaces && propsRef.current.house.walls.find((w) => w.id === face.wallId);
        if (seg) {
          const c = getAdjCellForWallSide(seg, face.side);
          aimed.face = `${seg.orientation}_${seg.x}_${seg.z}|${face.side}`;
          // Along the wall it is the exact point that counts
          const hit = onPlan(face.hitPoint, seg);
          const inside = (v: number, from: number) => Math.max(from + 0.01, Math.min(from + 0.99, v));
          _vec3A.set(seg.orientation === 'h' ? inside(hit.x, c.x) : c.x + 0.5, 0, seg.orientation === 'h' ? c.z + 0.5 : inside(hit.z, c.z));
          return true;
        }
      }
      const up = viewUp();
      levelPlane.copy(plane);
      if (up && !exact) levelPlane.constant -= UP_Y;
      if (!raycaster.ray.intersectPlane(levelPlane, _vec3A)) return false;
      if (!up) return true;
      _vec3A.x += UP_DX;
      // Past the edge of the second floor the finger lands in the garden
      const live = propsRef.current.mode === 'live';
      if (live && !exact && !upperFloor(propsRef.current.house).has(`${Math.floor(_vec3A.x)},${Math.floor(_vec3A.z)}`))
        return Boolean(raycaster.ray.intersectPlane(plane, _vec3A));
      return true;
    };
    const onPlan = (at: THREE.Vector3, seg: { x: number }) => at.clone().setX(at.x + (isUp(seg.x) ? UP_DX : 0));
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTime = 0;

    // Multi-touch aware swipe-to-paint state for single-room floor covering
    const activePointers = new Set<number>();
    const touchPoints = new Map<number, { x: number; y: number }>();
    let touchGestureMoved = false;
    let touchWasMulti = false;
    /** `rest`: what is left of a two-finger gesture, moves the picture only after a clear pull */
    let prevSingleTouch: { id: number; x: number; y: number; rest?: boolean } | null = null;
    let prevTwoTouch: TwoFingers | null = null;
    let twoTouchMoved = false;
    const _camRight = new THREE.Vector3();

    const readSortedTwoTouches = (): [
      { id: number; x: number; y: number },
      { id: number; x: number; y: number }
    ] | null => {
      if (touchPoints.size < 2) return null;
      const entries = Array.from(touchPoints.entries()).sort((a, b) => a[0] - b[0]);
      return [
        { id: entries[0][0], x: entries[0][1].x, y: entries[0][1].y },
        { id: entries[1][0], x: entries[1][1].x, y: entries[1][1].y },
      ];
    };

    const startTwoTouch = () => {
      const pair = readSortedTwoTouches();
      prevTwoTouch = pair && new TwoFingers(...pair);
    };
    const moveCameraByTwo = () => {
      twoTouchMoved = false;
      const pair = readSortedTwoTouches();
      if (pair) prevTwoTouch?.move(...pair, camera, controls);
    };

    /** Forgets fingers whose lifting never got here: a screenshot, a message of the system, another app */
    const forgetTouches = (keep?: number) => {
      for (const id of [...touchPoints.keys()]) {
        if (id === keep) continue;
        touchPoints.delete(id);
        activePointers.delete(id);
      }
      prevTwoTouch = null;
      if (touchPoints.size === 0) {
        prevSingleTouch = null;
        controls.enabled = true;
      }
    };
    const onTouchesLeft = (ev: TouchEvent) => {
      if (ev.touches.length === 0 && touchPoints.size > 0) forgetTouches();
    };
    const onAway = () => {
      clearPendingLongPress();
      cancelDrag();
      forgetTouches();
      activePointers.clear();
    };

    const clampCameraTarget = () => {
      const clampedX = THREE.MathUtils.clamp(controls.target.x, LOT.minX, LOT.maxX);
      const clampedZ = THREE.MathUtils.clamp(controls.target.z, LOT.minZ, LOT.maxZ);
      const dx = clampedX - controls.target.x;
      const dz = clampedZ - controls.target.z;
      if (dx !== 0 || dz !== 0) {
        controls.target.x = clampedX;
        controls.target.z = clampedZ;
        camera.position.x += dx;
        camera.position.z += dz;
      }
      // The camera rises with the floor it looks at
      const wantY = 0.4 + (viewUp() ? UP_Y : 0);
      const dy = Math.abs(wantY - controls.target.y) < 0.01 ? wantY - controls.target.y : (wantY - controls.target.y) * 0.14;
      controls.target.y += dy;
      camera.position.y += dy;
    };

    /** The first touch with a covering in hand: a tap paints and lets the next drags paint, a drag moves the camera */
    let firstTap: { pointerId: number; cells?: Set<string>; paint?: () => void } | null = null;
    let floorStroke: {
      pointerId: number;
      roomCells: Set<string>;
      painted: Set<string>;
      lastX: number;
      lastZ: number;
      /** Like wall painting: a touch waits until it is clearly a one-finger stroke or tap */
      pending: { cell: { x: number; z: number }; startMs: number; startX: number; startY: number } | null;
    } | null = null;

    let wallPaintStroke: {
      pointerId: number;
      zoneCells: Set<string>;
      planeY: number;
      lastWorldX: number;
      lastWorldZ: number;
      paintedKeys: Set<string>;
      /**
       * Touch strokes wait before painting anything: the first finger of a two-finger zoom or
       * rotate lands a moment before the second one and must not paint the wall under it.
       * Set while waiting; null once the stroke is commiddled.
       */
      pending: { faces: Array<{ wallId: string; side: 'A' | 'B' }>; startMs: number; startX: number; startY: number } | null;
    } | null = null;

    let pendingLongPress: {
      pointerId: number;
      instanceId: string;
      startX: number;
      startY: number;
      timer: number;
    } | null = null;

    /** On its way under the finger: something that stands in the house, or (no `instanceId`) the new thing in hand */
    let dragMove: {
      pointerId: number;
      instanceId: string;
      /** From the finger to its middle, so that it does not jump when it is taken by its top */
      dx: number;
      dz: number;
      moved: boolean;
      /** Pulled out of the catalog: the finger has not reached the lot yet */
      inPanel?: boolean;
      x: number;
      y: number;
      /** Past these lines the view moves on: left, right, top, bottom. The place where it was taken lies within */
      edge: [number, number, number, number];
    } | null = null;
    /** The finger rests on the picked thing: the first pull takes it along */
    let grab: { pointerId: number; instanceId: string; x: number; y: number } | null = null;
    const TAP_SLOP = 10;
    const edgesFrom = (x: number, y: number): [number, number, number, number] => {
      const w = container?.clientWidth || window.innerWidth;
      return [Math.min(56, x - 30), Math.max(w - 56, x + 30), Math.min(70, y - 30), Math.max(catalogTop() - 30, y + 30)];
    };
    const catalogTop = () => document.querySelector('[data-build-catalog]')?.getBoundingClientRect().top ?? window.innerHeight;
    const cancelDrag = () => {
      grab = null;
      if (dragMove?.instanceId) propsRef.current.onCancelDragMove?.();
      if (dragMove) sceneObjectsRef.current.hoveredOn = undefined;
      dragMove = null;
    };
    const aimRay = (x: number, y: number) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.set(((x - rect.left) / rect.width) * 2 - 1, 1 - ((y - rect.top) / rect.height) * 2);
      raycaster.setFromCamera(pointer, camera);
    };
    /** The thing in hand goes where the finger points */
    const carry = (d: { dx: number; dz: number; x: number; y: number }) => {
      aimRay(d.x, d.y);
      const { buildTool: tool, wallMode } = propsRef.current;
      const so = sceneObjectsRef.current;
      // A picture stays on its wall when the finger slips off over the edge
      const offWall = pick(groundPlane) && !aimed.face && wallMode === 'full' && isWallThing(tool.catalogId ?? '') && so.hoveredCell;
      if (offWall) return;
      if (pick(groundPlane)) {
        const [wx, wz] = [_vec3A.x + d.dx, _vec3A.z + d.dz];
        const [gx, gz] = [Math.floor(wx), Math.floor(wz)];
        if (isCellInLot(gx, gz)) sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx, wz, face: aimed.face, over: aimed.over };
      }
      aimDecor();
    };
    const startDrag = (pointerId: number, instanceId: string, x: number, y: number) => {
      const so = sceneObjectsRef.current;
      const p = propsRef.current;
      const placed = instanceId ? furnLookup(p.house.furniture).byId.get(instanceId) : undefined;
      if (instanceId && !placed) return;
      const id = placed?.catalogId ?? baseOf(p.buildTool.catalogId ?? '');
      let [dx, dz] = [0, 0];
      // What hangs on a wall or stands on a table goes exactly where the finger is
      if (!isWallThing(id) && !isSmallDecor(id)) {
        aimRay(x, y);
        const spot = so.ghostAim?.spot;
        const middle = placed ? getFurnitureCenterWorld(placed) : spot && getFurnitureCenterWorld({ instanceId: '', catalogId: id, color: '', gridX: spot.x, gridZ: spot.z, rotation: spot.rotation, off: spot.off });
        if (middle && pick(groundPlane)) [dx, dz] = [middle.x - _vec3A.x, middle.z - _vec3A.z];
      }
      dragMove = { pointerId, instanceId, dx, dz, moved: false, x, y, edge: edgesFrom(x, y) };
      controls.enabled = false;
      prevSingleTouch = null;
      touchGestureMoved = false;
      if (instanceId) {
        so.hoveredCell = null;
        so.hoveredOn = undefined;
        p.onBeginDragMove?.(instanceId);
      }
    };
    /** Close to the edge of the picture the view moves on */
    const slideAtEdge = (dt: number) => {
      const d = dragMove;
      if (!d?.moved || d.inPanel) return;
      const [left, right, top, bottom] = d.edge;
      const push = (v: number, lo: number, hi: number) => (v < lo ? Math.max(-1, (v - lo) / 50) : v > hi ? Math.min(1, (v - hi) / 50) : 0);
      const [px, py] = [push(d.x, left, right), push(d.y, top, bottom)];
      if (!px && !py) return;
      _camRight.setFromMatrixColumn(camera.matrixWorld, 0).setY(0).normalize();
      const step = Math.min(dt, 0.05) * camera.position.distanceTo(controls.target) * 0.5;
      const [mx, mz] = [(_camRight.x * px - _camRight.z * py) * step, (_camRight.z * px + _camRight.x * py) * step];
      controls.target.x += mx;
      controls.target.z += mz;
      camera.position.x += mx;
      camera.position.z += mz;
      clampCameraTarget();
      camera.lookAt(controls.target);
      camera.updateMatrixWorld();
      carry(d);
    };
    /** Puts the thing in hand where it is shown */
    const putHere = () => {
      const p = propsRef.current;
      const { hoveredOn: on, hoveredCell: at } = sceneObjectsRef.current;
      if (p.mode !== 'build' || p.buildTool.kind !== 'furniture') return;
      const carrier = on && furnLookup(p.house.furniture).byId.get(on.id);
      if (carrier) {
        sceneObjectsRef.current.hoveredOn = undefined;
        p.onFloorClick(carrier.gridX, carrier.gridZ, carrier.gridX + 0.5, carrier.gridZ + 0.5, on);
      } else if (at) {
        aimed.face = at.face ?? '';
        aimed.over = at.over ?? '';
        p.onFloorClick(at.x, at.z, at.wx ?? at.x + 0.5, at.wz ?? at.z + 0.5);
      }
    };
    putRef.current = putHere;
    if (propsRef.current.pullRef)
      propsRef.current.pullRef.current = {
        start: (catalogId, color) => {
          cancelDrag();
          const so = sceneObjectsRef.current;
          so.hoveredCell = null;
          so.hoveredOn = undefined;
          propsRef.current.onPullOut?.(catalogId, color);
          dragMove = { pointerId: -1, instanceId: '', dx: 0, dz: 0, moved: true, inPanel: true, x: 0, y: 0, edge: edgesFrom(100, 100) };
        },
        move: (x, y) => {
          if (dragMove?.pointerId !== -1) return;
          // A little above the finger, where it can be seen
          Object.assign(dragMove, { x, y: y - 36 });
          if (dragMove.y < dragMove.edge[3]) dragMove.inPanel = false;
          if (!dragMove.inPanel && propsRef.current.buildTool.kind === 'furniture') carry(dragMove);
        },
        end: (dropped) => {
          const d = dragMove;
          if (d?.pointerId !== -1) return;
          dragMove = null;
          if (dropped && !d.inPanel && d.y < d.edge[3] + 30) putHere();
          else propsRef.current.onLetGo?.();
        },
      };
    /** What has just been picked in the catalog shows itself at once, on a free place in the middle of the view */
    let shownPick = '';
    const showPicked = () => {
      const p = propsRef.current;
      const { kind, catalogId: id, near, rotation, turned } = p.buildTool;
      const key = p.mode === 'build' && kind === 'furniture' && id && id !== 'fence_wood' ? `${id}|${near?.x},${near?.z}` : '';
      if (key === shownPick) return;
      shownPick = key;
      if (!key || dragMove) return;
      let at = near;
      if (!at) {
        // The middle of what the panels leave free
        const h = container?.clientHeight || window.innerHeight;
        raycaster.setFromCamera(_near.set(0, 1 - (60 + catalogTop() - 40) / h), camera);
        if (!pick(groundPlane)) return;
        const lot = lotNow();
        at = { x: THREE.MathUtils.clamp(_vec3A.x, lot.minX + 0.5, lot.maxX - 0.5), z: THREE.MathUtils.clamp(_vec3A.z, lot.minZ + 0.5, lot.maxZ - 0.5) };
      }
      const fits = (x: number, z: number, r: 0 | 1 | 2 | 3, off?: PlacedFurniture['off']) => canPlaceFurniture(p.house, id!, x, z, r, undefined, off);
      sceneObjectsRef.current.hoveredOn = undefined;
      if (!near && isWallThing(id!)) {
        // On a wall that is seen from its front, as near to the middle as possible
        const h = container?.clientHeight || window.innerHeight;
        const mid = 1 - (60 + catalogTop() - 40) / h;
        const highest = 1 - (2 * ((container?.clientWidth || window.innerWidth) < 680 ? 140 : 70)) / h;
        const points = [0, 0.18, -0.18, 0.36, -0.36, 0.54, -0.54].flatMap((x) => [0, 0.15, 0.3, 0.45].map((y) => [x, mid + y]));
        points.sort((a, b) => Math.hypot(a[0], a[1] - mid) - Math.hypot(b[0], b[1] - mid));
        for (const [x, y] of points) {
          raycaster.setFromCamera(pointer.set(x, y), camera);
          if (y > highest || !pick(groundPlane) || !aimed.face) continue;
          const [wx, wz] = [_vec3A.x, _vec3A.z];
          const a = aimNew(p.house, id!, { x: wx, z: wz }, rotation, turned, fits);
          if (!isCellInLot(Math.floor(wx), Math.floor(wz)) || !fits(a.x, a.z, a.rotation, a.off)) continue;
          sceneObjectsRef.current.hoveredCell = { x: Math.floor(wx), z: Math.floor(wz), wx, wz, face: aimed.face, over: '' };
          return;
        }
      }
      aimed.face = '';
      aimed.over = '';
      const spot = freeNear(p.house, id!, at, rotation, turned, fits) ?? at;
      sceneObjectsRef.current.hoveredCell = { x: Math.floor(spot.x), z: Math.floor(spot.z), wx: spot.x, wz: spot.z, face: '', over: '' };
    };

    const clearPendingLongPress = () => {
      if (pendingLongPress) {
        window.clearTimeout(pendingLongPress.timer);
        pendingLongPress = null;
      }
    };

    // Straight-line drag for walls (on grid lines) and fences (along cells), axis-locked like in classic builders
    let lineStroke: {
      pointerId: number;
      kind: 'wall' | 'fence';
      wallMode: 'build' | 'erase';
      startX: number;
      startZ: number;
      fracX: number;
      fracZ: number;
      endX: number;
      endZ: number;
    } | null = null;

    let roofStroke: {
      pointerId: number;
      startX: number;
      startZ: number;
      endX: number;
      endZ: number;
      /** Touch: nothing is drawn until the finger clearly drags (a second finger cancels) */
      pending: { startMs: number; startX: number; startY: number } | null;
    } | null = null;

    let poolStroke: {
      pointerId: number;
      startX: number;
      startZ: number;
      endX: number;
      endZ: number;
      pending: { startMs: number; startX: number; startY: number } | null;
      cells: Map<string, { x: number; z: number }>;
    } | null = null;

    const strokePreview = new THREE.Group();
    const strokePreviewGeo = new THREE.BoxGeometry(1, 1, 1);
    const strokeMatBuild = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.6, depthWrite: false });
    const strokeMatErase = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.6, depthWrite: false });
    const strokeMatFence = new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.65, depthWrite: false });
    const strokeMatRoof = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.5, depthWrite: false });
    const strokeMatRoofFloor = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.24, depthWrite: false });
    scene.add(strokePreview);

    const refreshRoofPreview = () => {
      strokePreview.clear();
      const rs = roofStroke;
      if (!rs || rs.pending) return;
      const minX = Math.min(rs.startX, rs.endX);
      const maxX = Math.max(rs.startX, rs.endX) + 1;
      const minZ = Math.min(rs.startZ, rs.endZ);
      const maxZ = Math.max(rs.startZ, rs.endZ) + 1;
      const w = maxX - minX;
      const d = maxZ - minZ;
      const cx = (minX + maxX) / 2;
      const cz = (minZ + maxZ) / 2;
      // Red when nothing holds this roof up (no walls under it)
      const ok = isRoofRectSupported(propsRef.current.house, { minX, minZ, maxX, maxZ });
      // Footprint on the wall-top grid
      const floorPlate = new THREE.Mesh(strokePreviewGeo, ok ? strokeMatRoofFloor : strokeMatErase);
      floorPlate.position.set(cx, ROOF_GRID_Y + 0.07, cz);
      floorPlate.scale.set(w, 0.04, d);
      strokePreview.add(floorPlate);
      // Elevated 3D roof volume preview
      const roofVol = new THREE.Mesh(strokePreviewGeo, ok ? strokeMatRoof : strokeMatErase);
      roofVol.position.set(cx, 2.74, cz);
      roofVol.scale.set(w + 0.4, 0.62, d + 0.4);
      strokePreview.add(roofVol);
    };

    const endRoofStroke = () => {
      roofStroke = null;
      strokePreview.clear();
      if (touchPoints.size === 0) controls.enabled = true;
    };

    const sizeLabel = document.createElement('canvas');
    sizeLabel.width = 512;
    sizeLabel.height = 128;
    const sizeLabelTex = new THREE.CanvasTexture(sizeLabel);
    sizeLabelTex.colorSpace = THREE.SRGBColorSpace;
    const sizeSprite = new THREE.Sprite(new THREE.SpriteMaterial({ map: sizeLabelTex, transparent: true, depthTest: false, depthWrite: false }));
    sizeSprite.scale.set(3.2, 0.8, 1);
    sizeSprite.renderOrder = 20;

    /** The water the finger is drawing: blue where it can be dug, red where something is in the way */
    const refreshPoolPreview = () => {
      strokePreview.clear();
      const st = poolStroke;
      if (!st || st.pending) return;
      const p = propsRef.current;
      const mode = p.buildTool.poolMode ?? 'rect';
      const cells = mode === 'brush' || mode === 'erase' ? [...st.cells.values()] : strokeCells(mode, st.startX, st.startZ, st.endX, st.endZ);
      const water = waterCells(p.house);
      const fresh = cells.filter((c) => !water.has(`${c.x},${c.z}`));
      const bad = mode === 'erase' ? new Set(cells.map((c) => `${c.x},${c.z}`)) : canDig(p.house, fresh).blocked;
      for (const c of cells) {
        const plate = new THREE.Mesh(strokePreviewGeo, bad.has(`${c.x},${c.z}`) ? strokeMatErase : strokeMatRoof);
        plate.position.set(c.x + 0.5, 0.08, c.z + 0.5);
        plate.scale.set(0.96, 0.05, 0.96);
        strokePreview.add(plate);
      }
      if (mode === 'erase' || cells.length === 0) return;
      const w = Math.abs(st.endX - st.startX) + 1;
      const d = Math.abs(st.endZ - st.startZ) + 1;
      const cost = fresh.length * POOL_CELL_PRICE;
      const ctx = sizeLabel.getContext('2d')!;
      ctx.clearRect(0, 0, 512, 128);
      ctx.fillStyle = 'rgba(10,28,38,0.86)';
      ctx.beginPath();
      ctx.roundRect(6, 14, 500, 100, 50);
      ctx.fill();
      ctx.font = '700 54px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillStyle = bad.size || cost > (p.money ?? Infinity) ? '#fda4af' : '#a5f3fc';
      ctx.fillText(`${mode === 'brush' ? '' : `${w} × ${d}  ·  `}§${cost.toLocaleString('uk-UA')}`, 256, 66);
      sizeLabelTex.needsUpdate = true;
      const mid = mode === 'brush' ? { x: st.endX + 0.5, z: st.endZ + 0.5 } : { x: (st.startX + st.endX + 1) / 2, z: (st.startZ + st.endZ + 1) / 2 };
      sizeSprite.position.set(mid.x, 1.5, mid.z);
      strokePreview.add(sizeSprite);
    };
    const endPoolStroke = () => {
      poolStroke = null;
      strokePreview.clear();
      if (touchPoints.size === 0) controls.enabled = true;
    };

    const wallEdgesForStroke = (st: NonNullable<typeof lineStroke>) => {
      const edges: Array<{ x: number; z: number; orientation: 'h' | 'v' }> = [];
      const dxv = st.endX - st.startX;
      const dzv = st.endZ - st.startZ;
      if (dxv === 0 && dzv === 0) return edges;
      if (Math.abs(dxv) >= Math.abs(dzv)) {
        const z = st.startZ;
        if (z < lotNow().minZ + 1 || z > lotNow().maxZ - 1) return edges;
        for (let x = Math.min(st.startX, st.endX); x < Math.max(st.startX, st.endX); x++) {
          if (x >= lotNow().minX && x <= lotNow().maxX - 1) edges.push({ x, z, orientation: 'h' });
        }
      } else {
        const x = st.startX;
        if (x < lotNow().minX + 1 || x > lotNow().maxX - 1) return edges;
        for (let z = Math.min(st.startZ, st.endZ); z < Math.max(st.startZ, st.endZ); z++) {
          if (z >= lotNow().minZ && z <= lotNow().maxZ - 1) edges.push({ x, z, orientation: 'v' });
        }
      }
      return edges;
    };

    const fenceCellsForStroke = (st: NonNullable<typeof lineStroke>) => {
      const dxv = st.endX - st.startX;
      const dzv = st.endZ - st.startZ;
      const cells: Array<{ x: number; z: number }> = [];
      let rotation: 0 | 1 | 2 | 3;
      if (Math.abs(dxv) >= Math.abs(dzv)) {
        rotation = st.fracZ < 0.5 ? 0 : 2;
        for (let x = Math.min(st.startX, st.endX); x <= Math.max(st.startX, st.endX); x++) {
          if (isCellInLot(x, st.startZ)) cells.push({ x, z: st.startZ });
        }
      } else {
        rotation = st.fracX < 0.5 ? 1 : 3;
        for (let z = Math.min(st.startZ, st.endZ); z <= Math.max(st.startZ, st.endZ); z++) {
          if (isCellInLot(st.startX, z)) cells.push({ x: st.startX, z });
        }
      }
      return { cells, rotation };
    };

    const refreshStrokePreview = () => {
      strokePreview.clear();
      const st = lineStroke;
      if (!st) return;
      if (st.kind === 'wall') {
        const taken = edgesTaken(propsRef.current.house);
        for (const e of wallEdgesForStroke(st)) {
          const free = st.wallMode !== 'erase' && !taken.has(`${e.orientation}_${e.x}_${e.z}`);
          const m = new THREE.Mesh(strokePreviewGeo, free ? strokeMatBuild : strokeMatErase);
          if (e.orientation === 'h') {
            m.position.set(e.x + 0.5, 0.6, e.z);
            m.scale.set(1, 1.2, 0.14);
          } else {
            m.position.set(e.x, 0.6, e.z + 0.5);
            m.scale.set(0.14, 1.2, 1);
          }
          strokePreview.add(m);
        }
      } else {
        const { cells, rotation } = fenceCellsForStroke(st);
        for (const c of cells) {
          const m = new THREE.Mesh(strokePreviewGeo, strokeMatFence);
          const off = 0.05;
          if (rotation === 0) m.position.set(c.x + 0.5, 0.5, c.z + off);
          else if (rotation === 2) m.position.set(c.x + 0.5, 0.5, c.z + 1 - off);
          else if (rotation === 1) m.position.set(c.x + off, 0.5, c.z + 0.5);
          else m.position.set(c.x + 1 - off, 0.5, c.z + 0.5);
          if (rotation === 0 || rotation === 2) m.scale.set(1, 1, 0.12);
          else m.scale.set(0.12, 1, 1);
          strokePreview.add(m);
        }
      }
    };

    const updateLineStrokeEnd = (ev: PointerEvent) => {
      const st = lineStroke;
      if (!st) return;
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      if (!pick(groundPlane)) return;
      const nx = st.kind === 'wall' ? Math.round(_vec3A.x) : Math.floor(_vec3A.x);
      const nz = st.kind === 'wall' ? Math.round(_vec3A.z) : Math.floor(_vec3A.z);
      const cx = Math.max(lotNow().minX, Math.min(st.kind === 'wall' ? lotNow().maxX : lotNow().maxX - 1, nx));
      const cz = Math.max(lotNow().minZ, Math.min(st.kind === 'wall' ? lotNow().maxZ : lotNow().maxZ - 1, nz));
      if (cx !== st.endX || cz !== st.endZ) {
        st.endX = cx;
        st.endZ = cz;
        refreshStrokePreview();
      }
    };

    const endLineStroke = () => {
      lineStroke = null;
      strokePreview.clear();
      if (touchPoints.size === 0) controls.enabled = true;
    };

    const traceGridLine = (x0: number, z0: number, x1: number, z1: number): Array<{ x: number; z: number }> => {
      const pts: Array<{ x: number; z: number }> = [];
      let cx = x0;
      let cz = z0;
      const dx = Math.abs(x1 - x0);
      const dz = Math.abs(z1 - z0);
      const sx = x0 < x1 ? 1 : -1;
      const sz = z0 < z1 ? 1 : -1;
      let err = dx - dz;
      for (let guard = 0; guard < 36; guard++) {
        pts.push({ x: cx, z: cz });
        if (cx === x1 && cz === z1) break;
        const e2 = 2 * err;
        if (e2 > -dz) {
          err -= dz;
          cx += sx;
        }
        if (e2 < dx) {
          err += dx;
          cz += sz;
        }
      }
      return pts;
    };

    const updatePointer = (ev: PointerEvent) => {
      const rect = renderer.domElement.getBoundingClientRect();
      pointer.x = ((ev.clientX - rect.left) / rect.width) * 2 - 1;
      pointer.y = -((ev.clientY - rect.top) / rect.height) * 2 + 1;
    };

    const computeWallEdgeFromPoint = (
      wx: number,
      wz: number
    ): { x: number; z: number; orientation: 'h' | 'v' } | null => {
      if (wx < lotNow().minX - 0.3 || wx > lotNow().maxX + 0.3 || wz < lotNow().minZ - 0.3 || wz > lotNow().maxZ + 0.3) return null;
      const dxEdge = Math.abs(wx - Math.round(wx));
      const dzEdge = Math.abs(wz - Math.round(wz));
      if (dxEdge < dzEdge) {
        const ex = Math.max(lotNow().minX + 1, Math.min(lotNow().maxX - 1, Math.round(wx)));
        const ez = Math.max(lotNow().minZ, Math.min(lotNow().maxZ - 1, Math.floor(wz)));
        return { x: ex, z: ez, orientation: 'v' };
      }
      const ex = Math.max(lotNow().minX, Math.min(lotNow().maxX - 1, Math.floor(wx)));
      const ez = Math.max(lotNow().minZ + 1, Math.min(lotNow().maxZ - 1, Math.round(wz)));
      return { x: ex, z: ez, orientation: 'h' };
    };

    /** Something visible and solid of the house (a roof or a full wall) in front of a hit point */
    const isShownSolid = (o: THREE.Object3D): boolean => {
      for (let cur: THREE.Object3D | null = o; cur; cur = cur.parent) if (!cur.visible) return false;
      const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
      const mat = Array.isArray(m) ? m[0] : m;
      if (!mat || !mat.colorWrite) return false;
      return !(mat.transparent && mat.opacity < 0.6);
    };
    const nearestHouseBlocker = (): number => {
      for (const hit of raycaster.intersectObjects([...shown(wallGroup, wallUp), ...(upper.visible ? floorUp.children : [])], true)) {
        // Roof meshes are skipped by wall painting, but they do hide what is inside
        if (hit.object.userData.ignoreWallHit && !hit.object.userData.roofSectionId) continue;
        // While building, a pane is a thing of its own: from outside the finger takes the window, not the room behind it
        if (isShownSolid(hit.object) || (hit.object.userData.openingWallId && propsRef.current.mode === 'build')) return hit.distance;
      }
      return Infinity;
    };

    const pieceUnderFinger = (ignoreId?: string): string => {
      for (const hit of raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true)) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.furnitureId) cur = cur.parent;
        const f = cur && furnLookup(propsRef.current.house.furniture).byId.get(cur.userData.furnitureId as string);
        if (!f || f.instanceId === ignoreId || layerOf(f.catalogId) !== 'floor') continue;
        return hit.distance > nearestHouseBlocker() + 0.02 ? '' : f.instanceId;
      }
      return '';
    };

    /** Really there to be touched: not a touch area, a shadow on the ground or a pane of glass */
    const isTouchable = (o: THREE.Object3D): boolean => {
      const mat = (o as THREE.Mesh).material as THREE.Material | undefined;
      return isShownSolid(o) && !(mat && !Array.isArray(mat) && mat.transparent && !mat.depthWrite);
    };
    const _near = new THREE.Vector2();
    const _onGround = new THREE.Vector3();
    /** Does the finger, as wide as it is, touch the thing itself? */
    const touches = (thing: THREE.Object3D, px: number, throughWalls = false): boolean => {
      const { clientWidth: w, clientHeight: h } = renderer.domElement;
      let found = false;
      for (let i = 0; i < 8 && !found; i++) {
        const a = (i * Math.PI) / 4;
        raycaster.setFromCamera(_near.set(pointer.x + (Math.cos(a) * px * 2) / w, pointer.y + (Math.sin(a) * px * 2) / h), camera);
        const hit = raycaster.intersectObject(thing, true).find((h) => isTouchable(h.object));
        found = Boolean(hit) && (throughWalls || hit!.distance <= nearestHouseBlocker() + 0.02);
      }
      raycaster.setFromCamera(pointer, camera);
      return found;
    };

    /**
     * What is seen under the finger counts. The invisible touch area around a thing only helps where the finger is
     * next to the thing itself, or points at the ground it stands on; what lies flat comes last.
     */
    const findFurnitureHit = (): string | null => {
      const hits = raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true);
      if (!hits.length) return null;
      // Nothing inside can be picked through the roof or a wall
      const blockAt = nearestHouseBlocker();
      const lookup = furnLookup(propsRef.current.house.furniture).byId;
      const list: Array<{ o: THREE.Object3D; f?: PlacedFurniture; id: string; direct: boolean; flat: boolean }> = [];
      for (const hit of hits) {
        if (hit.distance > blockAt + 0.02) break;
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.furnitureId) cur = cur.parent;
        // A ceiling light hidden with the walls lowered can't be tapped
        if (!cur || cur.userData.ceilingShown === false) continue;
        const id = cur.userData.furnitureId as string;
        const f = lookup.get(id);
        list.push({ o: cur, f, id, direct: isTouchable(hit.object), flat: Boolean(f && layerOf(f.catalogId) === 'rug') });
      }
      if (!list.length) return null;
      const tried = new Map<string, boolean>();
      const beside = (c: (typeof list)[number], px: number) => {
        const key = `${c.id}|${px}`;
        if (!tried.has(key)) tried.set(key, touches(c.o, px));
        return tried.get(key)!;
      };
      let ground: string | null = null;
      const onItsGround = (f?: PlacedFurniture) => {
        if (!f) return true;
        ground ??= pick(groundPlane) && blockAt > raycaster.ray.origin.distanceTo(_onGround.set(flat(_vec3A.x), _vec3A.y, _vec3A.z)) - 0.1 ? `${Math.floor(_vec3A.x)},${Math.floor(_vec3A.z)}` : '-';
        return cellsOf(f).some((c) => `${c.x},${c.z}` === ground);
      };
      const found =
        list.find((c) => !c.flat && (c.direct || beside(c, 7))) ?? list.find((c) => !c.flat && (beside(c, 18) || onItsGround(c.f))) ?? list.find((c) => c.flat);
      if (!found) return null;
      let { id } = found;
      // People want to sit down, not to use the cushion
      const live = propsRef.current.mode === 'live';
      if (live && found.f?.on && isCushion(found.f.catalogId)) id = found.f.on.id;
      // The generous touch area of a table reaches over the vase on it
      const riders = ridersOf(propsRef.current.house.furniture, id);
      if (riders.length) {
        const on = list.find((c) => riders.some((r) => r.instanceId === c.id && !(live && isCushion(r.catalogId))));
        if (on) return on.id;
      }
      return id;
    };

    /** A cone or a shell in the grass is small: the finger takes the nearest one that can be seen */
    const findOnLawn = (): Find | null => {
      const { clientWidth: w, clientHeight: h } = renderer.domElement;
      const near = findsLayer.near(pointer, camera, w, h);
      if (!near) return null;
      const inFront = (at: THREE.Vector2, far: number) => {
        raycaster.setFromCamera(at, camera);
        const hits = raycaster.intersectObjects([...shown(furnitureGroup, furnitureUp), ...shown(wallGroup, wallUp), ...shown(simGroup, simUp).filter((c) => c.visible)], true);
        return hits.some((hit) => hit.distance < far && isTouchable(hit.object));
      };
      const hidden = inFront(near.screen, near.distance - 0.15);
      // The finger on something else needs to be closer to the find than one on the open lawn
      const busy = !hidden && near.px > 16 && inFront(pointer, Infinity);
      raycaster.setFromCamera(pointer, camera);
      return hidden || busy ? null : near.find;
    };

    /** Small decor in hand and a table under the finger: where on its top it goes. 'full': no room left there */
    const _onRay = new THREE.Ray();
    const _onInv = new THREE.Matrix4();
    const decorSpot = (movingId?: string): PlacedFurniture['on'] | 'full' => {
      const p = propsRef.current;
      const id = p.buildTool.catalogId;
      if (p.mode !== 'build' || (p.buildTool.kind !== 'furniture' && p.buildTool.kind !== 'move') || !id || !isSmallDecor(id)) return undefined;
      const list = p.house.furniture;
      const lifted = movingId ?? p.buildTool.movingInstanceId;
      const hits = raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true);
      const blockAt = hits.length > 0 ? nearestHouseBlocker() : Infinity;
      for (const hit of hits) {
        if (hit.distance > blockAt + 0.02) return undefined;
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.furnitureId) cur = cur.parent;
        const f = cur && furnLookup(list).byId.get(cur.userData.furnitureId as string);
        if (!f || f.instanceId === lifted || CATALOG_MAP[f.catalogId]?.isCeiling || CATALOG_MAP[f.catalogId]?.isWalkable) continue;
        const carrier = carrierOf(list, f) ?? f;
        const top = topFor(id, carrier);
        const group = sceneObjectsRef.current.furnitureMap.get(carrier.instanceId)?.group;
        if (!top || !group) return undefined;
        // In the frame of the table, on either floor
        _onRay.copy(raycaster.ray).applyMatrix4(_onInv.copy(group.matrixWorld).invert());
        const t = (top.y - _onRay.origin.y) / _onRay.direction.y;
        if (!(t > 0)) return undefined;
        return placeOn(list, carrier, id, _onRay.origin.x + _onRay.direction.x * t, _onRay.origin.z + _onRay.direction.z * t, lifted) ?? 'full';
      }
      return undefined;
    };
    const aimDecor = () => {
      const on = decorSpot();
      sceneObjectsRef.current.hoveredOn = on === 'full' ? undefined : on;
    };

    /** The food on that table is what was tapped, not the table around it */
    const mealTapped = (id: string): boolean => {
      for (const h of raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true)) {
        let meal = false;
        for (let o: THREE.Object3D | null = h.object; o; o = o.parent) {
          meal ||= Boolean(o.userData.isMeal);
          if (meal && o.userData.furnitureId) return o.userData.furnitureId === id;
        }
      }
      return false;
    };

    const findNotebookHit = (): string | null => {
      const hit = raycaster.intersectObjects(shown(notebookGroup, notebookUp), true)[0];
      if (!hit || hit.distance > nearestHouseBlocker() + 0.02) return null;
      const sim = raycaster.intersectObjects(shown(simGroup, simUp).filter((c) => c.visible), true)[0];
      if (sim && sim.distance < hit.distance) return null;
      const before = raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true).find((h) => isShownSolid(h.object));
      if (before && before.distance < hit.distance - 0.12) return null;
      let o: THREE.Object3D | null = hit.object;
      while (o && !o.userData.notebookOf) o = o.parent;
      return (o?.userData.notebookOf as string) ?? null;
    };

    const findPictureHit = (): string | null => {
      const hit = raycaster.intersectObjects(shown(pictureGroup, pictureUp), true)[0];
      if (!hit || hit.distance > nearestHouseBlocker() + 0.02) return null;
      // What is really in front of it, not the generous touch area around a thing
      const before = raycaster.intersectObjects(shown(furnitureGroup, furnitureUp), true).find((h) => isShownSolid(h.object));
      return before && before.distance < hit.distance ? null : ((hit.object.parent?.userData.pictureId as string) ?? null);
    };

    const findWallOpeningHit = (): string | null => {
      const hits = raycaster.intersectObjects(shown(wallGroup, wallUp), true);
      for (const hit of hits) {
        if (hit.object.userData.ignoreWallHit) continue;
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.openingWallId) cur = cur.parent;
        if (cur?.userData.openingWallId) {
          return cur.userData.openingWallId as string;
        }
        // A wall in front: the door on the far side of the house is not meant
        if (isShownSolid(hit.object)) return null;
      }
      return null;
    };

    const getAdjCellForWallSide = (
      seg: { x: number; z: number; orientation: 'h' | 'v' },
      side: 'A' | 'B'
    ): { x: number; z: number } => {
      if (seg.orientation === 'h') {
        return side === 'A' ? { x: seg.x, z: seg.z - 1 } : { x: seg.x, z: seg.z };
      }
      return side === 'A' ? { x: seg.x - 1, z: seg.z } : { x: seg.x, z: seg.z };
    };

    const findWallFaceHit = (): {
      wallId: string;
      side: 'A' | 'B';
      hitPoint: THREE.Vector3;
      /** A roof gable: painting it paints the outer faces of the walls under it */
      gableFaces?: Array<{ wallId: string; side: 'A' | 'B' }>;
    } | null => {
      const hits = raycaster.intersectObjects(shown(wallGroup, wallUp), true);
      const houseWalls = propsRef.current.house.walls;
      for (const hit of hits) {
        const gableFaces = hit.object.userData.gableFaces as Array<{ wallId: string; side: 'A' | 'B' }> | undefined;
        if (gableFaces && gableFaces.length > 0) {
          return { wallId: gableFaces[0].wallId, side: gableFaces[0].side, hitPoint: hit.point.clone().setX(hit.point.x + (houseWalls.find((w) => w.id === gableFaces[0].wallId && isUp(w.x)) ? UP_DX : 0)), gableFaces };
        }
        if (hit.object.userData.ignoreWallHit) continue;
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.wallSegId) cur = cur.parent;
        if (!cur?.userData.wallSegId) continue;
        const seg = houseWalls.find((w) => w.id === cur!.userData.wallSegId);
        if (!seg) continue;
        const n = hit.face?.normal;
        let side: 'A' | 'B';
        if (seg.orientation === 'h') {
          if (n && Math.abs(n.z) >= 0.5) {
            side = n.z > 0 ? 'B' : 'A';
          } else {
            const dz = hit.point.z - seg.z;
            side = Math.abs(dz) > 0.015 ? (dz > 0 ? 'B' : 'A') : camera.position.z >= seg.z ? 'B' : 'A';
          }
        } else {
          if (n && Math.abs(n.x) >= 0.5) {
            side = n.x > 0 ? 'B' : 'A';
          } else {
            const dx = hit.point.x - flat(seg.x);
            side = Math.abs(dx) > 0.015 ? (dx > 0 ? 'B' : 'A') : camera.position.x >= flat(seg.x) ? 'B' : 'A';
          }
        }
        return { wallId: seg.id, side, hitPoint: onPlan(hit.point, seg) };
      }
      return null;
    };

    const findRoofSectionHit = (): string | null => {
      const hits = raycaster.intersectObjects(shown(wallGroup, wallUp), true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.roofSectionId) cur = cur.parent;
        if (cur?.userData.roofSectionId) {
          return cur.userData.roofSectionId as string;
        }
      }
      return null;
    };

    /**
     * Resolves the targeted wall edge for door/window placement & relocation by raycasting
     * actual 3D wall/opening meshes FIRST (so tall walls select accurately!), then falling
     * back to the ground plane edge.
     */
    const resolveOpeningWallEdge = (): { x: number; z: number; orientation: 'h' | 'v' } | null => {
      const houseWalls = propsRef.current.house.walls;
      const hitOpeningId = findWallOpeningHit();
      if (hitOpeningId) {
        const seg = houseWalls.find((w) => w.id === hitOpeningId);
        if (seg) return { x: seg.x, z: seg.z, orientation: seg.orientation };
      }
      const hitFace = findWallFaceHit();
      if (hitFace) {
        const seg = houseWalls.find((w) => w.id === hitFace.wallId);
        if (seg) return { x: seg.x, z: seg.z, orientation: seg.orientation };
      }
      if (pick(groundPlane)) {
        return computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
      }
      return null;
    };

    const distPointToSeg2D = (
      px: number,
      pz: number,
      ax: number,
      az: number,
      bx: number,
      bz: number
    ): number => {
      const vx = bx - ax;
      const vz = bz - az;
      const lenSq = vx * vx + vz * vz;
      if (lenSq < 1e-6) return Math.hypot(px - ax, pz - az);
      const t = Math.max(0, Math.min(1, ((px - ax) * vx + (pz - az) * vz) / lenSq));
      return Math.hypot(px - (ax + t * vx), pz - (az + t * vz));
    };

    const sweepPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);

    const onPointerDown = (ev: PointerEvent) => {
      // The first finger of a new gesture: whatever else is still noted down has long been lifted
      if (ev.pointerType === 'touch' && ev.isPrimary && touchPoints.size > 0) forgetTouches();
      activePointers.add(ev.pointerId);
      sceneObjectsRef.current.byMouse = ev.pointerType === 'mouse';
      downX = ev.clientX;
      downY = ev.clientY;
      firstTap = null;

      if (ev.pointerType === 'touch') {
        touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        controls.enabled = false;
        sceneObjectsRef.current.camTargetPos = null;
        sceneObjectsRef.current.camTargetLook = null;

        if (touchPoints.size === 1) {
          touchGestureMoved = false;
          touchWasMulti = false;
          prevSingleTouch = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
          prevTwoTouch = null;
        } else {
          // 2+ fingers: switch cleanly into Pinch Zoom + Twist Rotate mode!
          touchWasMulti = true;
          touchGestureMoved = true;
          prevSingleTouch = null;
          clearPendingLongPress();
          cancelDrag();
          floorStroke = null;
          wallPaintStroke = null;
          if (poolStroke) {
            poolStroke = null;
            strokePreview.clear();
          }
          if (roofStroke) {
            roofStroke = null;
            strokePreview.clear();
          }
          if (lineStroke) {
            lineStroke = null;
            strokePreview.clear();
          }
          startTwoTouch();
          return;
        }
      } else if (activePointers.size > 1) {
        clearPendingLongPress();
        cancelDrag();
        wallPaintStroke = null;
        if (floorStroke) {
          floorStroke = null;
          controls.enabled = true;
        }
        return;
      }

      const p = propsRef.current;
      if (p.mode === 'build') {
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);

        // Room/Exterior-bounded swipe painting along wall faces
        if (p.buildTool.kind === 'wall_paint' && ev.button === 0) {
          const hit = findWallFaceHit();
          if (hit) {
            const seg = p.house.walls.find((w) => w.id === hit.wallId);
            if (seg) {
              const adj = getAdjCellForWallSide(seg, hit.side);
              const { cells: zoneCells } = getWallZoneCells(p.house, adj.x, adj.z);
              const face = { wallId: hit.wallId, side: hit.side };
              const faces = hit.gableFaces ?? [face];
              if (!armedRef.current?.cells?.has(`${adj.x},${adj.z}`)) {
                firstTap = { pointerId: ev.pointerId, cells: zoneCells, paint: () => propsRef.current.onWallPaintFaces?.(faces, true) };
                return;
              }
              controls.enabled = false;
              const deferred = ev.pointerType !== 'mouse';
              wallPaintStroke = {
                pointerId: ev.pointerId,
                zoneCells,
                planeY: Math.max(0.22, Math.min(2.2, hit.hitPoint.y)),
                lastWorldX: hit.hitPoint.x,
                lastWorldZ: hit.hitPoint.z,
                paintedKeys: new Set(faces.map((f) => `${f.wallId}:${f.side}`)),
                pending: deferred
                  ? { faces, startMs: performance.now(), startX: ev.clientX, startY: ev.clientY }
                  : null,
              };
              if (!deferred) p.onWallPaintFaces?.(faces, true);
              return;
            }
          }
        }

        // The picked thing goes along with the first pull
        const holds = p.buildTool.kind === 'furniture' && p.buildTool.catalogId !== 'fence_wood';
        const onFinger = (o?: THREE.Object3D) => Boolean(o?.visible) && (raycaster.intersectObject(o!, true).length > 0 || touches(o!, 14, true));
        if (holds && ev.button === 0 && onFinger(ghostGroup)) {
          grab = { pointerId: ev.pointerId, instanceId: '', x: ev.clientX, y: ev.clientY };
          controls.enabled = false;
          return;
        }
        // The thing in hand waits where it is while the finger moves the camera
        if (holds && ev.pointerType === 'touch') return;
        // Anything else after a moment of rest, so that a finger on the furniture can still move the camera
        if (ev.button === 0 && p.buildTool.kind === 'select') {
          const hitFurnId = findFurnitureHit();
          const picked = p.selectedFurnitureId ? furnLookup(p.house.furniture).byId.get(p.selectedFurnitureId) : undefined;
          if (picked && picked.catalogId !== POOL_ID && (hitFurnId === picked.instanceId || (!hitFurnId && onFinger(sceneObjectsRef.current.furnitureMap.get(picked.instanceId)?.group)))) {
            grab = { pointerId: ev.pointerId, instanceId: picked.instanceId, x: ev.clientX, y: ev.clientY };
            controls.enabled = false;
            return;
          }
          if (hitFurnId) {
            clearPendingLongPress();
            const ptrId = ev.pointerId;
            const sx = ev.clientX;
            const sy = ev.clientY;
            const timer = window.setTimeout(() => {
              if (!pendingLongPress || pendingLongPress.pointerId !== ptrId) return;
              pendingLongPress = null;
              startDrag(ptrId, hitFurnId, sx, sy);
            }, 300);
            pendingLongPress = { pointerId: ptrId, instanceId: hitFurnId, startX: sx, startY: sy, timer };
          }
        }

        if (pick(buildPlane())) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z };
            aimDecor();

            // Single-finger / left-mouse swipe floor painting strictly within one room!
            if (p.buildTool.kind === 'floor' && ev.button === 0 && !armedRef.current?.cells?.has(`${gx},${gz}`)) {
              firstTap = {
                pointerId: ev.pointerId,
                cells: getRoomCells(p.house, gx, gz),
                paint: () => propsRef.current.onFloorPaintCells([{ x: gx, z: gz }], true),
              };
            } else if (p.buildTool.kind === 'floor' && ev.button === 0) {
              const roomCells = getRoomCells(p.house, gx, gz);
              controls.enabled = false;
              const deferred = ev.pointerType !== 'mouse';
              floorStroke = {
                pointerId: ev.pointerId,
                roomCells,
                painted: new Set([`${gx},${gz}`]),
                lastX: gx,
                lastZ: gz,
                pending: deferred
                  ? { cell: { x: gx, z: gz }, startMs: performance.now(), startX: ev.clientX, startY: ev.clientY }
                  : null,
              };
              if (!deferred) p.onFloorPaintCells([{ x: gx, z: gz }], true);
            }

            // Drag-to-draw custom rectangular roof section on the lot grid
            if (
              p.buildTool.kind === 'roof' &&
              (p.buildTool.roofToolMode ?? 'add') === 'add' &&
              ev.button === 0 &&
              p.onRoofSectionAdd &&
              !armedRef.current
            ) {
              firstTap = { pointerId: ev.pointerId };
            } else if (
              p.buildTool.kind === 'roof' &&
              (p.buildTool.roofToolMode ?? 'add') === 'add' &&
              ev.button === 0 &&
              p.onRoofSectionAdd
            ) {
              controls.enabled = false;
              roofStroke = {
                pointerId: ev.pointerId,
                startX: gx,
                startZ: gz,
                endX: gx,
                endZ: gz,
                pending:
                  ev.pointerType === 'mouse'
                    ? null
                    : { startMs: performance.now(), startX: ev.clientX, startY: ev.clientY },
              };
              refreshRoofPreview();
            }

            // Draw a pool with the finger: a rectangle, an oval, or cell by cell
            if (p.buildTool.kind === 'pool' && ev.button === 0 && !armedRef.current) {
              const mode = p.buildTool.poolMode ?? 'rect';
              firstTap = { pointerId: ev.pointerId, paint: () => propsRef.current.onPoolStroke?.(tapPool(mode, gx, gz), mode) };
            } else if (p.buildTool.kind === 'pool' && ev.button === 0 && p.onPoolStroke) {
              controls.enabled = false;
              poolStroke = {
                pointerId: ev.pointerId,
                startX: gx,
                startZ: gz,
                endX: gx,
                endZ: gz,
                cells: new Map([[`${gx},${gz}`, { x: gx, z: gz }]]),
                pending: { startMs: performance.now(), startX: ev.clientX, startY: ev.clientY },
              };
            }

            // Drag a straight fence line: one piece per cell, turned to follow the drag
            if (
              p.buildTool.kind === 'furniture' &&
              p.buildTool.catalogId === 'fence_wood' &&
              armedRef.current &&
              ev.button === 0 &&
              p.onFenceStroke
            ) {
              controls.enabled = false;
              lineStroke = {
                pointerId: ev.pointerId,
                kind: 'fence',
                wallMode: 'build',
                startX: gx,
                startZ: gz,
                fracX: _vec3A.x - gx,
                fracZ: _vec3A.z - gz,
                endX: gx,
                endZ: gz,
              };
            }
          }

          // Drag walls along grid lines (build or erase)
          const wMode = p.buildTool.wallOpeningMode ?? 'build';
          if (
            p.buildTool.kind === 'wall' &&
            (wMode === 'build' || wMode === 'erase') &&
            armedRef.current &&
            ev.button === 0 &&
            p.onWallStroke
          ) {
            const vx = Math.max(lotNow().minX, Math.min(lotNow().maxX, Math.round(_vec3A.x)));
            const vz = Math.max(lotNow().minZ, Math.min(lotNow().maxZ, Math.round(_vec3A.z)));
            controls.enabled = false;
            lineStroke = {
              pointerId: ev.pointerId,
              kind: 'wall',
              wallMode: wMode,
              startX: vx,
              startZ: vz,
              fracX: 0,
              fracZ: 0,
              endX: vx,
              endZ: vz,
            };
          }
          if (
            p.buildTool.kind === 'wall' &&
            (wMode === 'door' || wMode === 'window' || wMode === 'move_opening')
          ) {
            sceneObjectsRef.current.hoveredWallEdge = resolveOpeningWallEdge();
          } else {
            sceneObjectsRef.current.hoveredWallEdge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
          }
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
      if (pendingLongPress && ev.pointerId === pendingLongPress.pointerId) {
        if (Math.hypot(ev.clientX - pendingLongPress.startX, ev.clientY - pendingLongPress.startY) > TAP_SLOP) {
          clearPendingLongPress();
        }
      }
      if (grab?.pointerId === ev.pointerId) {
        if (Math.hypot(ev.clientX - grab.x, ev.clientY - grab.y) < 7) return;
        const g = grab;
        grab = null;
        startDrag(g.pointerId, g.instanceId, g.x, g.y);
      }

      // Live finger/pointer drag-move for picked-up furniture (60fps smooth ghost tracking)
      if (dragMove && ev.pointerId === dragMove.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        const p = propsRef.current;
        if (p.mode !== 'build') {
          dragMove = null;
          if (touchPoints.size === 0) controls.enabled = true;
          return;
        }
        // A finger that only rests on it does not shift it
        if (!dragMove.moved && Math.hypot(ev.clientX - dragMove.x, ev.clientY - dragMove.y) < 5) return;
        Object.assign(dragMove, { moved: true, x: ev.clientX, y: ev.clientY });
        carry(dragMove);
        return;
      }

      // Room/Exterior-bounded swipe along walls
      if (wallPaintStroke && ev.pointerId === wallPaintStroke.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        const p = propsRef.current;
        if (p.mode !== 'build' || p.buildTool.kind !== 'wall_paint') {
          wallPaintStroke = null;
          if (touchPoints.size === 0) controls.enabled = true;
          return;
        }
        const pend = wallPaintStroke.pending;
        if (pend) {
          // Start painting only once a single finger has clearly been dragging for a moment
          const moved = Math.hypot(ev.clientX - pend.startX, ev.clientY - pend.startY);
          if (moved < WALL_PAINT_TOUCH_SLOP_PX || performance.now() - pend.startMs < WALL_PAINT_TOUCH_DELAY_MS) {
            return;
          }
          wallPaintStroke.pending = null;
          p.onWallPaintFaces?.(pend.faces, true);
        }
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        const directHit = findWallFaceHit();
        sweepPlane.constant = -wallPaintStroke.planeY;
        let curX = wallPaintStroke.lastWorldX;
        let curZ = wallPaintStroke.lastWorldZ;
        if (directHit) {
          curX = directHit.hitPoint.x;
          curZ = directHit.hitPoint.z;
        } else if (pick(sweepPlane, true)) {
          curX = _vec3A.x;
          curZ = _vec3A.z;
        }

        const targets: Array<{ wallId: string; side: 'A' | 'B' }> = [];
        const tryAddFace = (wallId: string, side: 'A' | 'B') => {
          const key = `${wallId}:${side}`;
          if (wallPaintStroke!.paintedKeys.has(key)) return;
          wallPaintStroke!.paintedKeys.add(key);
          targets.push({ wallId, side });
        };

        if (directHit) {
          const seg = p.house.walls.find((w) => w.id === directHit.wallId);
          if (seg) {
            const adj = getAdjCellForWallSide(seg, directHit.side);
            if (wallPaintStroke.zoneCells.has(`${adj.x},${adj.z}`)) {
              tryAddFace(seg.id, directHit.side);
            } else {
              // If user grazed opposite edge while moving within the room, check the opposite side facing zoneCells
              const opp: 'A' | 'B' = directHit.side === 'A' ? 'B' : 'A';
              const oppAdj = getAdjCellForWallSide(seg, opp);
              if (wallPaintStroke.zoneCells.has(`${oppAdj.x},${oppAdj.z}`)) {
                tryAddFace(seg.id, opp);
              }
            }
          }
        }

        // Sweep across contiguous wall segments strictly adjacent to zoneCells
        for (const seg of p.house.walls) {
          const wcx = seg.orientation === 'h' ? seg.x + 0.5 : seg.x;
          const wcz = seg.orientation === 'h' ? seg.z : seg.z + 0.5;
          const dist = distPointToSeg2D(
            wcx,
            wcz,
            wallPaintStroke.lastWorldX,
            wallPaintStroke.lastWorldZ,
            curX,
            curZ
          );
          if (dist > 0.56) continue;
          const adjA = getAdjCellForWallSide(seg, 'A');
          const adjB = getAdjCellForWallSide(seg, 'B');
          const inA = wallPaintStroke.zoneCells.has(`${adjA.x},${adjA.z}`);
          const inB = wallPaintStroke.zoneCells.has(`${adjB.x},${adjB.z}`);
          if (inA && !inB) {
            tryAddFace(seg.id, 'A');
          } else if (inB && !inA) {
            tryAddFace(seg.id, 'B');
          } else if (inA && inB) {
            // Freestanding partition wall inside the same room: pick the side facing the sweep cursor
            const faceSide: 'A' | 'B' =
              seg.orientation === 'h' ? (curZ >= seg.z ? 'B' : 'A') : curX >= seg.x ? 'B' : 'A';
            tryAddFace(seg.id, faceSide);
          }
        }

        wallPaintStroke.lastWorldX = curX;
        wallPaintStroke.lastWorldZ = curZ;
        if (targets.length > 0) {
          p.onWallPaintFaces?.(targets, false);
        }
        return;
      }

      if (roofStroke && ev.pointerId === roofStroke.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (propsRef.current.mode !== 'build' || propsRef.current.buildTool.kind !== 'roof') {
          endRoofStroke();
          return;
        }
        const rp = roofStroke.pending;
        if (rp) {
          const moved = Math.hypot(ev.clientX - rp.startX, ev.clientY - rp.startY);
          if (moved < WALL_PAINT_TOUCH_SLOP_PX || performance.now() - rp.startMs < WALL_PAINT_TOUCH_DELAY_MS) return;
          roofStroke.pending = null;
        }
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (pick(roofPlane)) {
          const gx = Math.max(lotNow().minX, Math.min(lotNow().maxX - 1, Math.floor(_vec3A.x)));
          const gz = Math.max(lotNow().minZ, Math.min(lotNow().maxZ - 1, Math.floor(_vec3A.z)));
          if (rp || gx !== roofStroke.endX || gz !== roofStroke.endZ) {
            roofStroke.endX = gx;
            roofStroke.endZ = gz;
            refreshRoofPreview();
          }
        }
        return;
      }

      if (poolStroke && ev.pointerId === poolStroke.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (propsRef.current.mode !== 'build' || propsRef.current.buildTool.kind !== 'pool') {
          endPoolStroke();
          return;
        }
        const rp = poolStroke.pending;
        if (rp) {
          const moved = Math.hypot(ev.clientX - rp.startX, ev.clientY - rp.startY);
          if (moved < WALL_PAINT_TOUCH_SLOP_PX || (ev.pointerType !== 'mouse' && performance.now() - rp.startMs < WALL_PAINT_TOUCH_DELAY_MS)) return;
          poolStroke.pending = null;
        }
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (pick(groundPlane)) {
          const gx = Math.max(lotNow().minX, Math.min(lotNow().maxX - 1, Math.floor(_vec3A.x)));
          const gz = Math.max(lotNow().minZ, Math.min(lotNow().maxZ - 1, Math.floor(_vec3A.z)));
          if (rp || gx !== poolStroke.endX || gz !== poolStroke.endZ) {
            for (const c of traceGridLine(poolStroke.endX, poolStroke.endZ, gx, gz)) poolStroke.cells.set(`${c.x},${c.z}`, c);
            poolStroke.endX = gx;
            poolStroke.endZ = gz;
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z };
            refreshPoolPreview();
          }
        }
        return;
      }

      if (lineStroke && ev.pointerId === lineStroke.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        if (propsRef.current.mode !== 'build') {
          endLineStroke();
          return;
        }
        updateLineStrokeEnd(ev);
        return;
      }
      // Live single-room swipe-to-paint floor stroke (unthrottled for crisp tablet response!)
      if (floorStroke && ev.pointerId === floorStroke.pointerId) {
        if (ev.pointerType === 'touch') {
          touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });
        }
        const p = propsRef.current;
        if (p.mode !== 'build' || p.buildTool.kind !== 'floor') {
          floorStroke = null;
          if (touchPoints.size === 0) controls.enabled = true;
          return;
        }
        const pend = floorStroke.pending;
        if (pend) {
          const moved = Math.hypot(ev.clientX - pend.startX, ev.clientY - pend.startY);
          if (moved < WALL_PAINT_TOUCH_SLOP_PX || performance.now() - pend.startMs < WALL_PAINT_TOUCH_DELAY_MS) {
            return;
          }
          floorStroke.pending = null;
          p.onFloorPaintCells([pend.cell], true);
        }
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z };
            if (gx !== floorStroke.lastX || gz !== floorStroke.lastZ) {
              const line = traceGridLine(floorStroke.lastX, floorStroke.lastZ, gx, gz);
              const toPaint: Array<{ x: number; z: number }> = [];
              for (const pt of line) {
                const key = `${pt.x},${pt.z}`;
                if (floorStroke.roomCells.has(key) && !floorStroke.painted.has(key)) {
                  floorStroke.painted.add(key);
                  toPaint.push(pt);
                }
              }
              floorStroke.lastX = gx;
              floorStroke.lastZ = gz;
              if (toPaint.length > 0) {
                p.onFloorPaintCells(toPaint, false);
              }
            }
          }
        }
        return;
      }

      // Tablet Touch Camera Gestures:
      // - 1 finger drag => Pan smoothly along ground plane
      // - 2 fingers spread/pinch => Zoom in/out
      // - 2 fingers twist / sweep 1 finger around the other => Rotate camera around the house
      // - 2 fingers parallel vertical drag => Gentle vertical tilt
      if (ev.pointerType === 'touch' && touchPoints.has(ev.pointerId)) {
        touchPoints.set(ev.pointerId, { x: ev.clientX, y: ev.clientY });

        if (touchPoints.size >= 2) {
          twoTouchMoved = true;
          return;
        }

        if (touchPoints.size === 1 && prevSingleTouch && prevSingleTouch.id === ev.pointerId) {
          if (prevSingleTouch.rest && Math.hypot(ev.clientX - prevSingleTouch.x, ev.clientY - prevSingleTouch.y) < 12) return;
          if (prevSingleTouch.rest) prevSingleTouch = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
          const dx = ev.clientX - prevSingleTouch.x;
          const dy = ev.clientY - prevSingleTouch.y;
          const totalDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
          if (totalDist > TAP_SLOP) {
            touchGestureMoved = true;
          }
          if (touchGestureMoved) {
            const viewH = Math.max(1, container.clientHeight || window.innerHeight);
            const camDist = camera.position.distanceTo(controls.target);
            const worldPerPx =
              (2 * camDist * Math.tan(THREE.MathUtils.degToRad(camera.fov * 0.5))) / viewH;

            camera.updateMatrixWorld();
            _camRight.setFromMatrixColumn(camera.matrixWorld, 0);
            _camRight.y = 0;
            if (_camRight.lengthSq() > 1e-6) _camRight.normalize();
            else _camRight.set(1, 0, 0);

            // Ground-plane screen-down vector pointing toward the camera on XZ
            const downXDir = -_camRight.z;
            const downZDir = _camRight.x;

            // The ground stays under the finger, however steep the view
            const slant = Math.min(2.2, camDist / Math.max(0.01, camera.position.y - controls.target.y));
            const moveX = (-dx * _camRight.x - dy * downXDir * slant) * worldPerPx;
            const moveZ = (-dx * _camRight.z - dy * downZDir * slant) * worldPerPx;

            controls.target.x += moveX;
            controls.target.z += moveZ;
            camera.position.x += moveX;
            camera.position.z += moveZ;
            clampCameraTarget();
            camera.lookAt(controls.target);
          }
          prevSingleTouch = { id: ev.pointerId, x: ev.clientX, y: ev.clientY };
          return;
        }
      }

      if (grab) return;
      if (ev.pointerType === 'mouse') sceneObjectsRef.current.byMouse = true;
      const now = performance.now();
      if (now - lastHoverTime < 40) return;
      lastHoverTime = now;
      if (propsRef.current.mode !== 'build') {
        sceneObjectsRef.current.hoveredCell = null;
        sceneObjectsRef.current.hoveredWallEdge = null;
        return;
      }
      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const pHover = propsRef.current;
      const hoverWallMode = pHover.buildTool.kind === 'wall' ? pHover.buildTool.wallOpeningMode ?? 'build' : null;
      if (
        hoverWallMode === 'door' ||
        hoverWallMode === 'window' ||
        hoverWallMode === 'move_opening'
      ) {
        sceneObjectsRef.current.hoveredWallEdge = resolveOpeningWallEdge();
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          sceneObjectsRef.current.hoveredCell = isCellInLot(gx, gz) ? { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z } : null;
        }
      } else if (pick(buildPlane())) {
        const gx = Math.floor(_vec3A.x);
        const gz = Math.floor(_vec3A.z);
        aimDecor();
        if (isCellInLot(gx, gz)) {
          sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z };
        } else {
          sceneObjectsRef.current.hoveredCell = null;
        }
        sceneObjectsRef.current.hoveredWallEdge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
      }
    };

    const releaseTouchPointer = (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') return;
      if (twoTouchMoved) moveCameraByTwo();
      touchPoints.delete(ev.pointerId);
      if (touchPoints.size === 0) {
        prevSingleTouch = null;
        prevTwoTouch = null;
        controls.enabled = true;
      } else if (touchPoints.size === 1) {
        // Transition smoothly back to remaining finger without any camera jump
        const [[remId, remPt]] = Array.from(touchPoints.entries());
        prevSingleTouch = { id: remId, x: remPt.x, y: remPt.y, rest: true };
        prevTwoTouch = null;
      } else {
        startTwoTouch();
      }
    };

    const onPointerCancel = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);
      clearPendingLongPress();
      cancelDrag();
      releaseTouchPointer(ev);
      if (activePointers.size === 0) controls.enabled = true;
      if (roofStroke && ev.pointerId === roofStroke.pointerId) endRoofStroke();
      if (poolStroke && ev.pointerId === poolStroke.pointerId) endPoolStroke();
      if (lineStroke && ev.pointerId === lineStroke.pointerId) endLineStroke();
      if (floorStroke && ev.pointerId === floorStroke.pointerId) {
        floorStroke = null;
        if (touchPoints.size === 0) controls.enabled = true;
      }
      if (wallPaintStroke && ev.pointerId === wallPaintStroke.pointerId) {
        wallPaintStroke = null;
        if (touchPoints.size === 0) controls.enabled = true;
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);
      clearPendingLongPress();

      if (dragMove && ev.pointerId === dragMove.pointerId) {
        const dm = dragMove;
        dragMove = null;
        releaseTouchPointer(ev);
        if (touchPoints.size === 0) controls.enabled = true;
        // Only held for a moment: it stays where it is, and picked
        if (!dm.moved) {
          propsRef.current.onCancelDragMove?.();
          return;
        }
        // A finger that rolls a little as it is lifted does not count
        if (Math.hypot(ev.clientX - dm.x, ev.clientY - dm.y) > 3) Object.assign(dm, { x: ev.clientX, y: ev.clientY });
        carry(dm);
        if (!dm.instanceId) {
          putHere();
          return;
        }
        const dropCell = sceneObjectsRef.current.hoveredCell;
        const on = decorSpot(dm.instanceId);
        sceneObjectsRef.current.hoveredOn = undefined;
        if (dropCell || on) {
          if (on === 'full') propsRef.current.onNoRoom?.();
          const orig = propsRef.current.house.furniture.find((f) => f.instanceId === dm.instanceId);
          const at = dropCell ?? { x: orig?.gridX ?? 0, z: orig?.gridZ ?? 0 };
          // Nowhere to put it: it stays where it was
          if (on === 'full' && orig) propsRef.current.onFinishDragMove?.(dm.instanceId, orig.gridX, orig.gridZ, orig.on);
          else propsRef.current.onFinishDragMove?.(dm.instanceId, at.x, at.z, on === 'full' ? undefined : on, dropCell?.wx !== undefined ? { x: dropCell.wx, z: dropCell.wz! } : undefined);
        } else {
          const orig = propsRef.current.house.furniture.find((f) => f.instanceId === dm.instanceId);
          if (orig) propsRef.current.onFinishDragMove?.(dm.instanceId, orig.gridX, orig.gridZ, orig.on);
        }
        return;
      }

      if (roofStroke && ev.pointerId === roofStroke.pointerId) {
        const rs = roofStroke;
        const wasMulti = touchWasMulti;
        // The section is what the preview showed: the cells picked on the wall-top grid
        if (!rs.pending) {
          updatePointer(ev);
          raycaster.setFromCamera(pointer, camera);
          if (pick(roofPlane)) {
            rs.endX = Math.max(lotNow().minX, Math.min(lotNow().maxX - 1, Math.floor(_vec3A.x)));
            rs.endZ = Math.max(lotNow().minZ, Math.min(lotNow().maxZ - 1, Math.floor(_vec3A.z)));
          }
        }
        releaseTouchPointer(ev);
        endRoofStroke();
        // A touch that never became a clear drag (a tap, or the start of a camera gesture) builds nothing
        if (rs.pending || wasMulti) return;
        const rect = {
          minX: Math.min(rs.startX, rs.endX),
          minZ: Math.min(rs.startZ, rs.endZ),
          maxX: Math.max(rs.startX, rs.endX) + 1,
          maxZ: Math.max(rs.startZ, rs.endZ) + 1,
        };
        propsRef.current.onRoofSectionAdd?.(rect);
        return;
      }

      if (poolStroke && ev.pointerId === poolStroke.pointerId) {
        const st = poolStroke;
        const wasMulti = touchWasMulti;
        const p = propsRef.current;
        const mode = p.buildTool.poolMode ?? 'rect';
        const tapped = Boolean(st.pending) && Math.hypot(ev.clientX - st.pending!.startX, ev.clientY - st.pending!.startY) < WALL_PAINT_TOUCH_SLOP_PX;
        releaseTouchPointer(ev);
        endPoolStroke();
        if (wasMulti || (st.pending && !tapped)) return;
        const cells = tapped
          ? tapPool(mode, st.startX, st.startZ)
          : mode === 'brush' || mode === 'erase'
          ? [...st.cells.values()]
          : strokeCells(mode, st.startX, st.startZ, st.endX, st.endZ);
        p.onPoolStroke?.(cells, mode);
        return;
      }

      if (wallPaintStroke && ev.pointerId === wallPaintStroke.pointerId) {
        const pend = wallPaintStroke.pending;
        wallPaintStroke = null;
        const wasMulti = touchWasMulti;
        releaseTouchPointer(ev);
        if (touchPoints.size === 0) controls.enabled = true;
        // A plain single-finger tap on a wall paints that one face
        if (
          pend &&
          !wasMulti &&
          Math.hypot(ev.clientX - pend.startX, ev.clientY - pend.startY) < WALL_PAINT_TOUCH_SLOP_PX
        ) {
          propsRef.current.onWallPaintFaces?.(pend.faces, true);
        }
        return;
      }

      if (lineStroke && ev.pointerId === lineStroke.pointerId) {
        const st = lineStroke;
        updateLineStrokeEnd(ev);
        const moved = st.endX !== st.startX || st.endZ !== st.startZ;
        releaseTouchPointer(ev);
        endLineStroke();
        if (moved) {
          const p = propsRef.current;
          if (st.kind === 'wall') {
            const edges = wallEdgesForStroke(st);
            if (edges.length > 0) p.onWallStroke?.(edges, st.wallMode);
          } else {
            const { cells, rotation } = fenceCellsForStroke(st);
            if (cells.length > 0) p.onFenceStroke?.(cells, rotation);
          }
          return;
        }
        // No movement: handle as a normal tap below
        touchGestureMoved = false;
        touchWasMulti = false;
      }
      const held = grab;
      grab = null;
      if (held && touchPoints.size <= 1) controls.enabled = true;
      const wasTouchDragOrMulti =
        ev.pointerType === 'touch' && (touchWasMulti || touchGestureMoved);
      releaseTouchPointer(ev);

      if (floorStroke && ev.pointerId === floorStroke.pointerId) {
        const pend = floorStroke.pending;
        floorStroke = null;
        if (touchPoints.size === 0) controls.enabled = true;
        // A plain single-finger tap paints the one tile under it
        if (
          pend &&
          !touchWasMulti &&
          Math.hypot(ev.clientX - pend.startX, ev.clientY - pend.startY) < WALL_PAINT_TOUCH_SLOP_PX
        ) {
          propsRef.current.onFloorPaintCells([pend.cell], true);
        }
        return;
      }

      const first = firstTap;
      firstTap = null;
      if (wasTouchDragOrMulti) return;

      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (dist > TAP_SLOP + 2) return; // Ignore camera orbit/pan drags
      // A tap on the thing in hand puts it down
      if (held && !held.instanceId) {
        putHere();
        return;
      }
      if (first?.pointerId === ev.pointerId) {
        first.paint?.();
        arm({ cells: first.cells });
        return;
      }
      if (propsRef.current.mode === 'build' && drawsByDrag(propsRef.current.buildTool) && !armedRef.current && /^(wall|furniture)$/.test(propsRef.current.buildTool.kind)) arm({});

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const p = propsRef.current;

      // A painting is being hung: only the glowing spots count
      if (p.hanging) {
        const spot = raycaster.intersectObjects(shown(spotGroup, spotUp), true)[0]?.object.parent;
        if (spot) p.onHangAt?.(spot.userData.face as WallFace);
        return;
      }
      if (p.mode === 'build' ? p.buildTool.kind === 'select' || p.buildTool.kind === 'delete' : true) {
        const pictureId = findPictureHit();
        const sims = pictureId && p.mode === 'live' ? raycaster.intersectObjects(shown(simGroup, simUp).filter((c) => c.visible), true) : [];
        if (pictureId && sims.length === 0) {
          p.onPictureClick?.(pictureId, ev.clientX, ev.clientY);
          return;
        }
      }

      // 0. Build Mode: Hammer / Delete mode (1-tap delete roof, furniture, wall, or floor tile)
      if (p.mode === 'build' && p.buildTool.kind === 'delete') {
        if (p.wallMode === 'roof') {
          const hitRoofId = findRoofSectionHit();
          if (hitRoofId) {
            const gx = pick(groundPlane) ? Math.floor(_vec3A.x) : 0;
            const gz = Math.floor(_vec3A.z);
            p.onRoofSectionEraseAt?.(hitRoofId, gx, gz);
            return;
          }
        }
        const hitFurn = findFurnitureHit();
        if (hitFurn) {
          p.onDeleteFurnitureAt?.(hitFurn);
          return;
        }
        const hitOpeningWallId = findWallOpeningHit();
        if (hitOpeningWallId) {
          const seg = p.house.walls.find((w) => w.id === hitOpeningWallId);
          if (seg) {
            if (p.onRemoveOpening && seg.opening && seg.opening !== 'none') p.onRemoveOpening(seg.id);
            else p.onWallStroke?.([{ x: seg.x, z: seg.z, orientation: seg.orientation }], 'erase');
            return;
          }
        }
        const hitWall = findWallFaceHit();
        if (hitWall) {
          const seg = p.house.walls.find((w) => w.id === hitWall.wallId);
          if (seg) {
            p.onWallStroke?.([{ x: seg.x, z: seg.z, orientation: seg.orientation }], 'erase');
            return;
          }
        }
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz) && p.house.floorTiles[`${gx},${gz}`]) {
            p.onDeleteFloorAt?.(gx, gz);
          }
        }
        return;
      }

      // 0a. Build Mode: Roof erase tap
      if (p.mode === 'build' && p.buildTool.kind === 'roof' && p.buildTool.roofToolMode === 'erase') {
        const hitRoofId = findRoofSectionHit();
        let gx = 0;
        let gz = 0;
        if (pick(roofPlane)) {
          gx = Math.floor(_vec3A.x);
          gz = Math.floor(_vec3A.z);
        }
        p.onRoofSectionEraseAt?.(hitRoofId, gx, gz);
        return;
      }

      // 0b. Build Mode: Single-tap wall painting (when hit didn't trigger drag or desktop click)
      if (p.mode === 'build' && p.buildTool.kind === 'wall_paint') {
        const hit = findWallFaceHit();
        if (hit) {
          p.onWallPaintFaces?.(hit.gableFaces ?? [{ wallId: hit.wallId, side: hit.side }], true);
        }
        return;
      }

      // 1. Build Mode: Wall / Door / Window / Move Opening tool
      if (p.mode === 'build' && p.buildTool.kind === 'wall') {
        const wMode = p.buildTool.wallOpeningMode ?? 'build';
        if (wMode === 'move_opening' && !p.buildTool.movingOpening) {
          const edge = resolveOpeningWallEdge();
          if (edge) {
            p.onPickWallOpening(`${edge.orientation}_${edge.x}_${edge.z}`);
          }
          return;
        }
        if (wMode === 'door' || wMode === 'window' || wMode === 'move_opening') {
          const edge = resolveOpeningWallEdge();
          if (edge) {
            p.onWallEdgeClick(edge.x, edge.z, edge.orientation);
          }
          return;
        }
        if (pick(groundPlane)) {
          const edge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
          if (edge) {
            p.onWallEdgeClick(edge.x, edge.z, edge.orientation);
          }
        }
        return;
      }

      // 2. Build Mode: Floor painting tool (fallback single tap)
      if (p.mode === 'build' && p.buildTool.kind === 'floor') {
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            p.onFloorPaintCells([{ x: gx, z: gz }], true);
          }
        }
        return;
      }

      // Small decor goes onto the table that was tapped
      if (p.mode === 'build' && (p.buildTool.kind === 'move' || p.buildTool.kind === 'furniture')) {
        const on = decorSpot();
        if (on === 'full') {
          p.onNoRoom?.();
          return;
        }
        if (on) {
          const carrier = furnLookup(p.house.furniture).byId.get(on.id)!;
          sceneObjectsRef.current.hoveredOn = undefined;
          p.onFloorClick(carrier.gridX, carrier.gridZ, carrier.gridX + 0.5, carrier.gridZ + 0.5, on);
          return;
        }
      }

      // 3. Build Mode: Moving a selected furniture item -> drop onto tapped grid cell
      if (p.mode === 'build' && p.buildTool.kind === 'move') {
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z);
          }
        }
        return;
      }

      // 4. Build Mode: Placing new catalog furniture. Where it does not fit it waits, shown in red
      if (p.mode === 'build' && p.buildTool.kind === 'furniture') {
        if (pick(groundPlane)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz, wx: _vec3A.x, wz: _vec3A.z, face: aimed.face, over: aimed.over };
            p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z);
          }
        }
        return;
      }

      // 5. Live Mode: Sim clicks
      if (p.mode === 'live') {
        const treasure = findOnLawn();
        if (treasure) {
          p.onFloorClick(Math.floor(treasure.x), Math.floor(treasure.z), treasure.x, treasure.z);
          return;
        }
        const petHit = raycaster.intersectObjects(petActors.group.children.filter((c) => c.visible), true)[0];
        const simNear = petHit && raycaster.intersectObjects(shown(simGroup, simUp).filter((c) => c.visible), true)[0];
        if (petHit && !(simNear && simNear.distance < petHit.distance - 0.25)) {
          let cur: THREE.Object3D | null = petHit.object;
          while (cur && !cur.userData.petId) cur = cur.parent;
          if (cur) {
            p.onPetClick?.(cur.userData.petId as string, ev.clientX, ev.clientY);
            return;
          }
        }
        const simHits = raycaster.intersectObjects(shown(simGroup, simUp).filter((c) => c.visible), true);
        const passer = p.onPasserClick && street.hit(raycaster);
        if (passer && !(simHits[0]?.distance < passer.distance)) {
          // Not through the house or its furniture
          const inFront = raycaster.intersectObjects([...shown(wallGroup, wallUp), ...shown(furnitureGroup, furnitureUp)], true).find((h) => isTouchable(h.object));
          if (!inFront || inFront.distance > passer.distance) {
            street.hold(passer.id, 7);
            p.onPasserClick!(passer.id, ev.clientX, ev.clientY, passer.z);
            return;
          }
        }
        if (simHits.length > 0) {
          let cur: THREE.Object3D | null = simHits[0].object;
          while (cur && !cur.userData.simId) cur = cur.parent;
          if (cur?.userData.simId) {
            p.onSimClick(cur.userData.simId as string, ev.clientX, ev.clientY);
            return;
          }
        }
      }

      const snowman = p.mode === 'live' && snowFun.hit(raycaster);
      if (snowman) {
        const inFront = raycaster.intersectObjects([...shown(wallGroup, wallUp), ...shown(furnitureGroup, furnitureUp)], true).find((h) => isTouchable(h.object));
        if (!inFront || inFront.distance > snowman.distance) {
          p.onFloorClick(Math.floor(snowman.x), Math.floor(snowman.z), snowman.x, snowman.z, undefined, { x: ev.clientX, y: ev.clientY });
          return;
        }
      }

      const notebook = p.mode === 'live' && findNotebookHit();
      if (notebook) {
        p.onNotebookClick?.(notebook, ev.clientX, ev.clientY);
        return;
      }

      // 6. Live Mode OR Build Mode Select tool: check furniture hits first
      const hitFurnitureId = findFurnitureHit();
      if (hitFurnitureId) {
        p.onFurnitureClick(hitFurnitureId, ev.clientX, ev.clientY, mealTapped(hitFurnitureId));
        return;
      }

      // 6b. Build Mode Select tool: tapping an existing door or window directly picks it up to move!
      if (p.mode === 'build' && p.buildTool.kind === 'select') {
        const hitOpeningWallId = findWallOpeningHit();
        if (hitOpeningWallId) {
          p.onPickWallOpening(hitOpeningWallId);
          return;
        }
      }

      // 7. Ground click (walk in Live Mode, or move selected / deselect in Build Mode)
      if (pick(groundPlane)) {
        const gx = Math.floor(_vec3A.x);
        const gz = Math.floor(_vec3A.z);
        if (isCellInLot(gx, gz)) {
          if (p.mode === 'live') {
            liftPoint(walkRipple.position.set(_vec3A.x, 0.055, _vec3A.z));
            walkRipple.scale.set(0.3, 0.3, 0.3);
            walkRipple.visible = true;
            sceneObjectsRef.current.walkRippleAge = 0;
          }
          p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z, undefined, { x: ev.clientX, y: ev.clientY });
        } else if (p.mode === 'build') {
          p.onFloorClick(-1, -1, _vec3A.x, _vec3A.z);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);
    // Pointer events come first, so by now every finger should be gone
    window.addEventListener('touchend', onTouchesLeft);
    window.addEventListener('touchcancel', onTouchesLeft);
    window.addEventListener('blur', onAway);
    document.addEventListener('visibilitychange', onAway);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    // Enhanced graphics: ambient occlusion (soft contact shadows in corners, under furniture and
    // around Sims) and SMAA edge smoothing. Built and torn down when the player toggles the setting.
    let composer: EffectComposer | null = null;
    const keeper = new FrameKeeper();
    const applyQuality = () => {
      const { sharp, shade } = keeper.quality;
      renderer.setPixelRatio(sharpness * sharp);
      composer?.setPixelRatio(sharpness * sharp);
      for (const pass of composer?.passes ?? []) if (pass instanceof SoftShadePass) pass.enabled = shade;
    };
    const buildComposer = () => {
      const w0 = container.clientWidth || window.innerWidth;
      const h0 = container.clientHeight || window.innerHeight;
      const c = new EffectComposer(renderer, pictureTarget(renderer));
      c.setPixelRatio(renderer.getPixelRatio());
      c.setSize(w0, h0);
      c.addPass(new RenderPass(scene, camera));
      const gtaoPass = new SoftShadePass(scene, camera, w0, h0);
      gtaoPass.blendIntensity = 0.85;
      gtaoPass.updateGtaoMaterial({ radius: 0.45, distanceExponent: 1.4, thickness: 1, scale: 1 });
      gtaoPass.enabled = keeper.quality.shade;
      c.addPass(gtaoPass);
      c.addPass(new OutputPass());
      c.addPass(new SMAAPass());
      return c;
    };
    const disposeComposer = () => {
      if (!composer) return;
      for (const pass of composer.passes) pass.dispose();
      composer.dispose();
      composer = null;
    };
    const applyGraphicsMode = (on: boolean) => {
      enhanced = on;
      if (on && !composer) composer = buildComposer();
      if (!on) disposeComposer();
      const type = on ? THREE.PCFSoftShadowMap : THREE.PCFShadowMap;
      if (renderer.shadowMap.type !== type) {
        renderer.shadowMap.type = type;
        // Shadow sampling is compiled into the shaders: recompile them
        scene.traverse((o) => {
          const m = (o as THREE.Mesh).material as THREE.Material | THREE.Material[] | undefined;
          if (!m) return;
          for (const mat of Array.isArray(m) ? m : [m]) mat.needsUpdate = true;
        });
      }
    };
    if (enhanced) composer = buildComposer();

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
      composer?.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const syncSceneFromProps = (elapsed: number, dt: number) => {
      const p = propsRef.current;
      const so = sceneObjectsRef.current;
      const up2 = viewUp();
      upper.visible = hasUpper(p.house) && (up2 || p.wallMode === 'roof');
      strokePreview.position.set(up2 ? -UP_DX : 0, up2 ? UP_Y : 0, 0);

      // 1. Realistic Atmospheric Day / Dawn / Sunset / Night Cycle
      const h = p.timeOfDay;
      let dayFactor = 0;
      let sunsetFactor = 0;
      if (h >= 7.5 && h <= 17.5) {
        dayFactor = 1;
      } else if (h > 4.5 && h < 7.5) {
        const t = (h - 4.5) / 3;
        dayFactor = t * t * (3 - 2 * t);
        sunsetFactor = Math.sin(t * Math.PI);
      } else if (h > 17.5 && h < 21) {
        const t = (h - 17.5) / 3.5;
        dayFactor = 1 - t * t * (3 - 2 * t);
        sunsetFactor = Math.sin(t * Math.PI);
      }
      const nightFactor = 1 - dayFactor;
      gateVehicles.update(p.sims, p.speed, nightFactor);
      const weather = p.weather ?? 'sunny';
      const sky = { day: p.day ?? 1, timeOfDay: p.timeOfDay, weather, puddlesUntil: p.puddlesUntil };
      street.update(p.mode === 'live' ? dt : 0, elapsed, { people: p.passers ?? NOBODY, night: nightFactor, hour: h, weather, frost: isFrosty(sky), speed: p.speed, holiday: Boolean(p.holiday) });
      petActors.upstairs = upper.visible;
      petActors.climb = (x, z) => climbedTo(p.house, x, z);
      petActors.update(p.pets, p.speed === 0 ? 0 : dt, elapsed);
      setSeason(p.day ?? 1, weather === 'snow');
      if (p.lookHere && p.lookHere.n !== glide.n) Object.assign(glide, { n: p.lookHere.n, until: elapsed + 1.4 });
      if (p.lookHere && elapsed < glide.until) {
        const k = 1 - Math.exp(-dt * 5);
        const [dx, dz] = [(p.lookHere.x - controls.target.x) * k, (p.lookHere.z - controls.target.z) * k];
        controls.target.x += dx;
        controls.target.z += dz;
        camera.position.x += dx;
        camera.position.z += dz;
      }
      {
        const at = p.party?.altar && !(p.party.done.ceremony ?? 0) ? p.party.altar : p.party?.floor;
        confetti.update(p.party?.confetti, at?.x ?? 0, at?.z ?? 0, elapsed);
        // Music plays the whole evening, and falls silent for the vows
        const music = p.festive || (p.party && !/^(ceremony|toast)$/.test(p.party.scene?.id ?? '')) ? musicAt(p.house) : null;
        if (music) sceneSound.radio('party', music);
      }
      garlands.update(Boolean(p.garlands), p.house.walls, p.house.floorTiles, tallWalls, so.wallSig);
      fireworks.update(Boolean(p.salute) && p.speed > 0, elapsed, camera, controls.target);
      {
        const [building, drawing]: SnowWork[][] = [[], []];
        for (const s of p.sims) {
          const a = s.currentAction;
          if (!a?.snow || s.path?.length || !a.elapsedSec) continue;
          const u = Math.min(1, a.elapsedSec / a.durationSec);
          if (a.id.startsWith('snowman_')) building.push({ ...a.snow, u });
          else if (a.id.startsWith('snowangel_')) drawing.push({ ...a.snow, u: Math.min(1, u * 1.5), size: (AGE_SCALE[s.appearance.ageGroup ?? ''] ?? 1) * tallness(s.appearance) });
        }
        snowFun.update(snowmenOf(p.house), p.house.snowAngels ?? NO_ANGELS, building, drawing);
      }
      findsLayer.update(p.finds ?? NO_FINDS, elapsed, camera);
      homeEffects.update(p.house.mess, p.fire, elapsed, upper.visible);
      // What the people did in the frame before
      weatherFx.update({ ...fxFrame, rain: weather === 'rain', puddles: puddlesLeft(sky), spots: puddleSpots(p.house), elapsed });
      fxFrame.throws = [];
      fxFrame.splashes = [];
      fxFrame.breaths = [];
      const lampPower = p.powerOff ? 0 : Math.max(
        0,
        // Grey weather only brings lamps on a bit earlier at dusk; in daylight they are off
        Math.min(
          1,
          nightFactor * 1.2 +
            (weather === 'rain' ? 0.25 : weather === 'cloudy' || weather === 'snow' ? 0.08 : 0) * Math.min(1, nightFactor * 3)
        )
      );

      _curTop.copy(_skyNightTop).lerp(_skyDayTop, dayFactor).lerp(_skySunsetTop, sunsetFactor * 0.65);
      _curBot.copy(_skyNightBot).lerp(_skyDayBot, dayFactor).lerp(_skySunsetBot, sunsetFactor * 0.72);
      if (weather === 'cloudy' || weather === 'snow') {
        _curTop.lerp(_skyCloudyTop, 0.45 * dayFactor + 0.08);
        _curBot.lerp(_skyCloudyBot, 0.42 * dayFactor + 0.06);
      } else if (weather === 'rain') {
        _curTop.lerp(_skyRainTop, 0.68 * dayFactor + 0.12);
        _curBot.lerp(_skyRainBot, 0.62 * dayFactor + 0.1);
      }
      skyUniforms.uTopColor.value.copy(_curTop);
      skyUniforms.uBottomColor.value.copy(_curBot);
      (scene.background as THREE.Color).copy(_curBot);
      const fog = scene.fog as THREE.FogExp2;
      fog.color.copy(_curBot);
      // Only a light haze on the far horizon; rain makes it a little thicker
      fog.density = weather === 'rain' ? 0.012 : weather === 'cloudy' || weather === 'snow' ? 0.008 : 0.005;

      // Twinkling stars visible on clear/partly-cloudy nights
      const starOpacity =
        weather === 'rain'
          ? 0
          : Math.max(0, (nightFactor - 0.32) * 1.42) * (weather === 'cloudy' ? 0.35 : weather === 'snow' ? 0 : 1);
      starMat.opacity = starOpacity;
      starPoints.visible = starOpacity > 0.02;

      // Physically responsive environment reflections & global sky/sun/moon illumination
      const weatherSunMult = weather === 'rain' ? 0.45 : weather === 'cloudy' || weather === 'snow' ? 0.72 : 1.0;
      const weatherEnvMult = weather === 'rain' ? 0.76 : weather === 'cloudy' || weather === 'snow' ? 0.88 : 1.0;
      scene.environmentIntensity = (0.055 + dayFactor * 0.405) * weatherEnvMult;

      _sunCur.copy(_sunNight).lerp(_sunDay, dayFactor).lerp(_sunSunset, sunsetFactor * 0.78);
      sunLight.color.copy(_sunCur);
      sunLight.intensity = (0.12 + dayFactor * 1.32 + sunsetFactor * 0.28) * weatherSunMult;

      hemiLight.color.copy(_hemiSkyNight).lerp(_hemiSkyDay, dayFactor).lerp(_hemiSkySunset, sunsetFactor * 0.55);
      hemiLight.groundColor.copy(_hemiGndNight).lerp(_hemiGndDay, dayFactor);
      hemiLight.intensity = (0.11 + dayFactor * 0.55) * (weather === 'rain' ? 0.78 : 1.0);

      rimLight.color.copy(_rimNight).lerp(_rimDay, dayFactor);
      rimLight.intensity = 0.04 + dayFactor * 0.26;

      // Dynamically illuminate indoor window sunbeams & sunlit floor pools during daylight only
      const beamStrength = Math.max(0, dayFactor * (weather === 'rain' ? 0.0 : weather === 'cloudy' || weather === 'snow' ? 0.25 : 1.0));
      updateWindowBeams(so.windowBeams, sunLight.position, sunLight.target.position, beamStrength);

      // Animate falling 3D raindrops when weather === 'rain'
      snowfall.update(weather === 'snow', dt, elapsed, p.house.floorTiles);
      rainLines.visible = weather === 'rain';
      if (weather === 'rain') {
        const dropSpeed = dt * 15.5;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const idx = i * 6;
          rainPositions[idx + 1] -= dropSpeed;
          rainPositions[idx + 4] -= dropSpeed;
          const dropY = rainPositions[idx + 1];
          if (dropY < 0.25 || (dropY < 2.6 && underRoof(p.house.floorTiles, rainPositions[idx], rainPositions[idx + 2]))) {
            const resetY = 12.8 + (i % 5) * 0.45;
            rainPositions[idx + 1] = resetY;
            rainPositions[idx + 4] = resetY - 0.55;
          }
        }
        rainPosAttr.needsUpdate = true;
      }

      if (h >= 5.5 && h <= 19.5) {
        const sunAngle = ((h - 5.5) / 14) * Math.PI;
        const clampedAngle = Math.max(0.24, Math.min(Math.PI - 0.24, sunAngle));
        sunLight.position.set(
          6 + Math.cos(clampedAngle) * 15,
          7 + Math.sin(clampedAngle) * 16,
          13
        );
      } else {
        // Moon arc across night sky so soft moonlight casts gentle night shadows
        const nightHours = h > 19.5 ? h - 19.5 : h + 4.5;
        const moonAngle = (nightHours / 10) * Math.PI;
        const clampedMoon = Math.max(0.32, Math.min(Math.PI - 0.32, moonAngle));
        sunLight.position.set(
          6 - Math.cos(clampedMoon) * 13,
          11 + Math.sin(clampedMoon) * 9,
          -9
        );
      }

      // 2. Grid visibility
      // Roof tool: a see-through grid lifted to the top of the walls, only over the house
      const roofToolOn = p.mode === 'build' && p.buildTool.kind === 'roof';
      gridHelper.visible = p.mode === 'build' && !roofToolOn && !up2;
      // Upstairs too the grid covers only the house
      const ownGrid = roofToolOn || (p.mode === 'build' && up2);
      if (ownGrid) {
        const LOT = lotNow();
        let minX = Infinity;
        let minZ = Infinity;
        let maxX = -Infinity;
        let maxZ = -Infinity;
        for (const w of p.house.walls) {
          if (isUp(w.x) !== up2) continue;
          minX = Math.min(minX, w.x);
          minZ = Math.min(minZ, w.z);
          maxX = Math.max(maxX, w.orientation === 'h' ? w.x + 1 : w.x);
          maxZ = Math.max(maxZ, w.orientation === 'v' ? w.z + 1 : w.z);
        }
        const area = Number.isFinite(minX)
          ? {
              minX: Math.max(LOT.minX, minX - 1),
              minZ: Math.max(LOT.minZ, minZ - 1),
              maxX: Math.min(LOT.maxX, maxX + 1),
              maxZ: Math.min(LOT.maxZ, maxZ + 1),
            }
          : LOT;
        // Columns in the garden get their own grid, so a pavilion roof is just as easy to aim
        const posts = p.house.furniture.filter((f) => ROOF_POST_RE.test(f.catalogId) && isUp(f.gridX) === up2 && roofToolOn);
        const postArea =
          posts.length >= 2
            ? {
                minX: Math.min(...posts.map((f) => f.gridX)),
                minZ: Math.min(...posts.map((f) => f.gridZ)),
                maxX: Math.max(...posts.map((f) => f.gridX)) + 1,
                maxZ: Math.max(...posts.map((f) => f.gridZ)) + 1,
              }
            : null;
        const sig = JSON.stringify([area, postArea, roofToolOn, up2]);
        if (sig !== so.roofGridSig) {
          if (so.roofGrid) {
            scene.remove(so.roofGrid);
            so.roofGrid.traverse((o) => {
              if (o instanceof THREE.Mesh) {
                o.geometry.dispose();
                (o.material as THREE.Material).dispose();
              }
            });
          }
          so.roofGrid = buildLotGrid(area);
          if (postArea) so.roofGrid.add(buildLotGrid(postArea));
          so.roofGrid.position.set(up2 ? -UP_DX : 0, (roofToolOn ? ROOF_GRID_Y : 0) + (up2 ? UP_Y : 0), 0);
          scene.add(so.roofGrid);
          so.roofGridSig = sig;
        }
      }
      if (so.roofGrid) so.roofGrid.visible = ownGrid;

      // 3. Sync PBR Floors with custom color support, bump & sheen
      // Stringify the floor only when the tiles object changed (state updates are immutable)
      // 3a. Pools: holes in the lawn and in the floors
      const liftedPool = p.mode === 'build' && p.buildTool.kind === 'move' ? p.buildTool.movingInstanceId : undefined;
      const pools = p.house.furniture.filter((f) => isWater(f.catalogId) && f.instanceId !== liftedPool);
      const nextPoolSig = pools.map((f) => `${f.gridX},${f.gridZ},${f.rotation}:${f.pool ? Object.entries(f.pool).join(';') : ''}`).join('|');
      const poolsChanged = nextPoolSig !== poolSig;
      if (poolsChanged) {
        poolSig = nextPoolSig;
        digGround(pools);
        poolCorners = { fills: [], cuts: [], wet: new Set(), beach: pools.some((f) => f.catalogId === LAKE_ID) };
        for (const pf of pools) {
          for (const c of cellsOf(pf)) poolCorners.wet.add(`${c.x},${c.z}`);
          const o = outlineOf(shapeOf(pf));
          const move = ({ cell, at, a, b }: PoolCorner): PoolCorner => {
            const [x, z] = cell.split(',').map(Number);
            const by = (q: [number, number]): [number, number] => [q[0] + pf.gridX, q[1] + pf.gridZ];
            return { cell: `${x + pf.gridX},${z + pf.gridZ}`, at: by(at), a: by(a), b: by(b) };
          };
          poolCorners.fills.push(...o.fills.map(move));
          poolCorners.cuts.push(...o.cuts.map(move));
        }
        for (const s of slabs) {
          const hit = [-0.4, 0.4].some((x) => [-0.4, 0.4].some((z) => poolCorners.wet.has(`${Math.floor(s.position.x + x)},${Math.floor(s.position.z + z)}`)));
          s.visible = !hit;
        }
      }
      const floorSig =
        p.house.floorTiles === so.floorTilesRef && !poolsChanged ? so.floorSig : JSON.stringify(p.house.floorTiles) + poolSig;
      so.floorTilesRef = p.house.floorTiles;
      if (floorSig !== so.floorSig) {
        so.floorSig = floorSig;
        disposeObject3D(floorGroup);
        floorGroup.clear();
        disposeObject3D(floorUp);
        floorUp.clear();
        const slabsUp = buildSlabs(p.house);
        if (slabsUp) floorUp.add(slabsUp);
        const tileGeo = new THREE.BoxGeometry(1.002, 0.042, 1.002);
        const matByKey = new Map<string, THREE.MeshPhysicalMaterial>();
        const tileMat = (tileVal: string) => {
          let mat = matByKey.get(tileVal);
          if (!mat) {
            const parsed = parseFloorTileValue(tileVal);
            const st = FLOOR_STYLES.find((f) => f.id === parsed.styleId) ?? FLOOR_STYLES[0];
            const texSet = getFloorTextureSet(st, so.maxAniso, parsed.colorOverride);
            const isGlossyTile = st.pattern === 'tile' || st.pattern === 'checker' || isGlazed(st.pattern);
            const isWood = /^(wood|herringbone|parquet|plank|chevron|diagonal|inlay)$/.test(st.pattern);
            const isCarpet = /^(carpet|linen|hemp)$/.test(st.pattern);
            mat = new THREE.MeshPhysicalMaterial({
              map: texSet.map,
              bumpMap: texSet.bumpMap,
              bumpScale: isCarpet ? 0.028 : isGlossyTile ? 0.015 : 0.02,
              // Satin, not lacquer: a glossy coat mirrored the sun, the moon and the studio
              // environment as milky blotches that wandered across the floor with the camera
              roughness: isGlossyTile ? 0.5 : isWood ? 0.68 : isCarpet ? 0.93 : 0.78,
              metalness: 0,
              clearcoat: isGlossyTile ? 0.12 : 0,
              clearcoatRoughness: 0.6,
              envMapIntensity: isGlossyTile ? 0.5 : 0.35,
            });
            matByKey.set(tileVal, mat);
          }
          return mat;
        };
        /** A piece of a tile: at the round corner of a pool */
        const piece = (pts: Array<[number, number]>, cell: string, tileVal: string) => {
          const [cx, cz] = cell.split(',').map(Number);
          const part = new THREE.Mesh(flatGeometry(pts.map(([x, z]) => ({ x, z })), [], 0.031, (x, z) => [x - cx, 1 - (z - cz)]), tileMat(tileVal));
          part.receiveShadow = true;
          floorGroup.add(part);
        };
        const tilesNow = p.house.floorTiles;
        for (const f of poolCorners.fills) {
          const [cx, cz] = f.cell.split(',').map(Number);
          const [dx, dz] = [f.at[0] > cx + 0.5 ? 1 : -1, f.at[1] > cz + 0.5 ? 1 : -1];
          const val = tilesNow[`${cx + dx},${cz}`] ?? tilesNow[`${cx},${cz + dz}`] ?? tilesNow[`${cx + dx},${cz + dz}`];
          if (val) piece([f.a, f.at, f.b], f.cell, val);
        }
        const cutAt = new Map<string, PoolCorner[]>();
        for (const c of poolCorners.cuts) cutAt.set(c.cell, [...(cutAt.get(c.cell) ?? []), c]);
        for (const [key, tileVal] of Object.entries(tilesNow)) {
          if (poolCorners.wet.has(key)) continue;
          const [xs, zs] = key.split(',');
          const x = Number(xs);
          const z = Number(zs);
          const cuts = cutAt.get(key);
          if (cuts) {
            const pts: Array<[number, number]> = [];
            for (const at of [[x, z], [x + 1, z], [x + 1, z + 1], [x, z + 1]] as Array<[number, number]>) {
              const c = cuts.find((q) => q.at[0] === at[0] && q.at[1] === at[1]);
              if (!c) {
                pts.push(at);
                continue;
              }
              // The two ends of the cut in the order of the way around the tile
              const last = pts[pts.length - 1] ?? [x, z + 1];
              const near = Math.hypot(c.a[0] - last[0], c.a[1] - last[1]) < Math.hypot(c.b[0] - last[0], c.b[1] - last[1]);
              pts.push(...(near ? [c.a, c.b] : [c.b, c.a]));
            }
            piece(pts, key, tileVal);
            continue;
          }
          const tile = new THREE.Mesh(tileGeo, tileMat(tileVal));
          tile.position.set(x + 0.5, 0.01, z + 0.5);
          tile.receiveShadow = true;
          (isUp(x) ? floorUp : floorGroup).add(tile);
        }
      }

      // 4. Sync PBR Walls with dynamic camera-aware cutaway, custom wall/door/window colors, transparent glass & roof mode
      let houseMinX = 1;
      let houseMaxX = 10;
      let houseMinZ = 1;
      let houseMaxZ = 9;
      if (p.house.walls.length > 0) {
        houseMinX = Infinity;
        houseMaxX = -Infinity;
        houseMinZ = Infinity;
        houseMaxZ = -Infinity;
        for (const w of p.house.walls) {
          const wx = flat(w.x);
          if (w.orientation === 'h') {
            if (wx < houseMinX) houseMinX = wx;
            if (wx + 1 > houseMaxX) houseMaxX = wx + 1;
            if (w.z < houseMinZ) houseMinZ = w.z;
            if (w.z > houseMaxZ) houseMaxZ = w.z;
          } else {
            if (wx < houseMinX) houseMinX = wx;
            if (wx > houseMaxX) houseMaxX = wx;
            if (w.z < houseMinZ) houseMinZ = w.z;
            if (w.z + 1 > houseMaxZ) houseMaxZ = w.z + 1;
          }
        }
      }
      const houseCx = (houseMinX + houseMaxX) / 2;
      const houseCz = (houseMinZ + houseMaxZ) / 2;

      if (p.wallMode === 'cutaway') {
        // Only the direction of the view counts, not the place of the camera: moving about and zooming never change
        // the walls. A wall goes down when it is looked at from outside, and not yet when it is seen along its side
        const [dx, dz] = [controls.target.x - camera.position.x, controls.target.z - camera.position.z];
        const len = Math.hypot(dx, dz);
        if (len > 0.01) {
          const facing = { n: -dz / len, s: dz / len, w: -dx / len, e: dx / len };
          for (const side of ['n', 's', 'w', 'e'] as const) {
            if (facing[side] < -0.42) so.wallsDown[side] = true;
            else if (facing[side] > -0.34) so.wallsDown[side] = false;
          }
        }
      }

      const cutawayQuadKey = p.wallMode === 'cutaway' ? JSON.stringify(so.wallsDown) : 'fixed';
      const wallInputsKey = `${up2 ? 2 : 1}|${p.wallMode}|${cutawayQuadKey}|${poolSig}`;
      const wallInputsSame =
        so.wallSigInputs !== null &&
        so.wallSigInputs.house === p.house &&
        so.wallSigInputs.key === wallInputsKey;
      so.wallSigInputs = { house: p.house, key: wallInputsKey };
      const wallSig = wallInputsSame ? so.wallSig : buildWallSig();
      function buildWallSig(): string {
        const roofSectionsSig = (p.house.roofSections ?? [])
          .map(
            (r) =>
              `${r.id}:${r.minX},${r.minZ},${r.maxX},${r.maxZ}:${r.shape ?? ''}:${r.orientation ?? ''}:${r.color ?? ''}`
          )
          .join(';');
        const floorKeysSig = Object.keys(p.house.floorTiles).sort().join(';');
        return `${p.house.wallStyleId}|${p.house.wallColor ?? ''}|${p.house.doorColor ?? ''}|${p.house.windowColor ?? ''}|${p.house.roofStyle ?? 'gable'}|${p.house.roofColor ?? ''}|${roofSectionsSig}|${p.wallMode}|${up2 ? 2 : 1}|${stairsOf(p.house).map((q) => `${q.top.x},${q.top.z}`).join(';')}|${cutawayQuadKey}|${floorKeysSig}|${poolSig}|${p.house.walls
          .map(
            (w) =>
              `${w.id}:${w.opening ?? ''}:${w.openingColor ?? ''}:${w.coatA?.styleId ?? ''}:${w.coatA?.color ?? ''}:${w.coatB?.styleId ?? ''}:${w.coatB?.color ?? ''}`
          )
          .join(',')}`;
      }
      if (wallSig !== so.wallSig) {
        const prevDoors = new Map(
          so.doors.map((d) => [
            d.id,
            { angle: d.angle, targetAngle: d.targetAngle, holdTimer: d.holdTimer, isOpen: d.isOpen },
          ])
        );
        so.wallSig = wallSig;
        disposeObject3D(wallGroup);
        wallGroup.clear();
        disposeObject3D(wallUp);
        wallUp.clear();
        wallUp.add(buildRailings(p.house));
        const wallBase = wallGroup;
        tallWalls.clear();
        so.windowBeams = [];
        so.doors = [];

        const indoorCells = getEnclosedIndoorCells(p.house);
        /** Opening of every wall there is */
        const openings = new Map(p.house.walls.map((w) => [w.id, isStarterWindow(w) ? 'window' : (w.opening ?? 'none')]));
        so.indoor = indoorCells;

        // Hide static entrance flowers automatically wherever rooms or floor tiles are built
        for (const ft of so.flowerTuftItems) {
          const k = `${ft.cx},${ft.cz}`;
          ft.group.visible = !poolCorners.beach && !p.house.floorTiles[k] && !indoorCells.has(k) && !poolCorners.wet.has(k);
        }

        const wallMatCache = new Map<string, THREE.MeshStandardMaterial>();
        const getWallFaceMat = (styleId: string, color?: string) => {
          const key = `${styleId}|${color ?? ''}`;
          const cached = wallMatCache.get(key);
          if (cached) return cached;
          const style = WALL_STYLES.find((w) => w.id === styleId) ?? WALL_STYLES[0];
          const wallTexSet = getWallTextureSet(style, so.maxAniso, color);
          const mat = new THREE.MeshStandardMaterial({
            color: '#f0ece4',
            map: wallTexSet.map,
            bumpMap: wallTexSet.bumpMap,
            bumpScale:
              /brick|stonewall|slats|flutes|shingles|reed|_carved|_three|_terra/.test(style.pattern)
                ? 0.032
                : style.pattern === 'subway'
                ? 0.02
                : 0.015,
            roughness: style.pattern === 'subway' ? 0.38 : isGlazed(style.pattern) ? 0.55 : 0.86,
            metalness: style.pattern === 'subway' ? 0.04 : 0.01,
            envMapIntensity: 0.42,
          });
          wallMatCache.set(key, mat);
          return mat;
        };
        // Crisp dark-charcoal architectural cutaway top cap
        const topCapMat = new THREE.MeshStandardMaterial({
          color: '#1e2429',
          roughness: 0.68,
          metalness: 0.08,
        });
        const knobMat = new THREE.MeshStandardMaterial({
          color: '#eab308',
          roughness: 0.22,
          metalness: 0.88,
        });
        // Dynamic exterior-only architectural stone plinth (only along true outer house perimeter!)
        const foundationPlinthMat = new THREE.MeshStandardMaterial({
          color: '#9e978e',
          roughness: 0.84,
          metalness: 0.03,
        });
        // Truly transparent architectural window glass (lets you see grass, trees & garden outside!)
        const glassMat = new THREE.MeshPhysicalMaterial({
          color: '#dff4ff',
          roughness: 0.05,
          metalness: 0.08,
          clearcoat: 1.0,
          transparent: true,
          opacity: 0.18,
          depthWrite: false,
        });

        const openingMatCache = new Map<string, THREE.MeshStandardMaterial>();
        const getOpeningMat = (hex: string, shade = 1, roughness = 0.54) => {
          const key = `${hex}_${shade.toFixed(2)}_${roughness.toFixed(2)}`;
          const cached = openingMatCache.get(key);
          if (cached) return cached;
          const col = new THREE.Color(hex);
          if (shade < 1) {
            col.multiplyScalar(shade);
          } else if (shade > 1) {
            col.lerp(new THREE.Color('#ffffff'), Math.min(0.65, shade - 1));
          }
          const mat = new THREE.MeshStandardMaterial({
            color: col,
            roughness,
            metalness: 0.04,
            envMapIntensity: 0.45,
          });
          openingMatCache.set(key, mat);
          return mat;
        };

        let frontDoormatCandidate: {
          wx: number;
          wz: number;
          outNx: number;
          outNz: number;
          isH: boolean;
          score: number;
        } | null = null;

        const wallById = new Map(p.house.walls.map((w) => [w.id, w]));
        for (const seg of p.house.walls) {
          const segUp = isUp(seg.x);
          const planX = flat(seg.x);
          const wallGroup = segUp ? wallUp : wallBase;
          const isH = seg.orientation === 'h';
          // Determine outward exterior normal (nx, nz) from enclosed indoor rooms & floor footprint
          let outNx = 0;
          let outNz = 0;
          let isTrueExteriorPerimeter = false;
          if (isH) {
            const inNorth = indoorCells.has(`${seg.x},${seg.z - 1}`);
            const inSouth = indoorCells.has(`${seg.x},${seg.z}`);
            const floorNorth = Boolean(p.house.floorTiles[`${seg.x},${seg.z - 1}`]);
            const floorSouth = Boolean(p.house.floorTiles[`${seg.x},${seg.z}`]);
            if (inNorth !== inSouth) {
              outNz = inSouth ? -1 : 1;
              isTrueExteriorPerimeter = !(floorNorth && floorSouth);
            } else if (!inNorth && !inSouth && floorNorth !== floorSouth) {
              outNz = floorSouth ? -1 : 1;
              isTrueExteriorPerimeter = true;
            } else if (!inNorth && !inSouth) {
              if (seg.z <= houseMinZ) outNz = -1;
              else if (seg.z >= houseMaxZ) outNz = 1;
              else outNz = seg.z < houseCz ? -1 : 1;
            }
          } else {
            const inWest = indoorCells.has(`${seg.x - 1},${seg.z}`);
            const inEast = indoorCells.has(`${seg.x},${seg.z}`);
            const floorWest = Boolean(p.house.floorTiles[`${seg.x - 1},${seg.z}`]);
            const floorEast = Boolean(p.house.floorTiles[`${seg.x},${seg.z}`]);
            if (inWest !== inEast) {
              outNx = inEast ? -1 : 1;
              isTrueExteriorPerimeter = !(floorWest && floorEast);
            } else if (!inWest && !inEast && floorWest !== floorEast) {
              outNx = floorEast ? -1 : 1;
              isTrueExteriorPerimeter = true;
            } else if (!inWest && !inEast) {
              if (planX <= houseMinX) outNx = -1;
              else if (planX >= houseMaxX) outNx = 1;
              else outNx = planX < houseCx ? -1 : 1;
            }
          }

          // Dynamic flush exterior plinth along true outer walls only (never inside rooms!)
          if (!segUp && isTrueExteriorPerimeter && (outNx !== 0 || outNz !== 0)) {
            const wxP = isH ? seg.x + 0.5 : seg.x;
            const wzP = isH ? seg.z : seg.z + 0.5;
            if (seg.opening !== 'door') {
              const plinth = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 1.12 : 0.08, 0.085, isH ? 0.08 : 1.12),
                foundationPlinthMat
              );
              plinth.position.set(wxP + outNx * 0.1, 0.032, wzP + outNz * 0.1);
              plinth.receiveShadow = true;
              plinth.userData.ignoreWallHit = true;
              wallGroup.add(plinth);
            } else {
              // Track best exterior front door for welcome doormat placement
              const score = outNz > 0 ? 100 + wzP : wzP;
              if (!frontDoormatCandidate || score > frontDoormatCandidate.score) {
                frontDoormatCandidate = { wx: wxP, wz: wzP, outNx, outNz, isH, score };
              }
            }
          }

          const isBackWall =
            (outNx !== 0 || outNz !== 0) && !so.wallsDown[outNz ? (outNz < 0 ? 'n' : 's') : outNx < 0 ? 'w' : 'e'];

          const height =
            up2 && !segUp
              ? 2.4
              : p.wallMode === 'low'
              ? 0.48
              : p.wallMode === 'full' || p.wallMode === 'roof'
              ? 2.4
              : isBackWall
              ? 2.4
              : 0.48;

          if (height > 2) tallWalls.add(seg.id);

          const thick = 0.15;
          // Neighbours meet edge to edge: two coverings in the same place would flicker
          const ends = wallEnds(wallById, seg);
          const length = 1 + ends[0] + ends[1];
          const shift = (ends[1] - ends[0]) / 2;
          const wx = isH ? seg.x + 0.5 : seg.x;
          const wz = isH ? seg.z : seg.z + 0.5;
          const matA = getWallFaceMat(
            seg.coatA?.styleId ?? p.house.wallStyleId,
            seg.coatA ? seg.coatA.color : p.house.wallColor
          );
          const matB = getWallFaceMat(
            seg.coatB?.styleId ?? p.house.wallStyleId,
            seg.coatB ? seg.coatB.color : p.house.wallColor
          );
          // BoxGeometry face slots: [+X, -X, +Y, -Y, +Z, -Z]
          // At a corner the end of this wall is part of the side of the other one
          const capOf = (i: 0 | 1, side: 'A' | 'B') => {
            const vx = seg.x + i;
            const round = isH && ends[i] > 0 ? (wallById.get(`v_${vx}_${seg.z}`) ?? wallById.get(`v_${vx}_${seg.z - 1}`)) : undefined;
            const coat = round && (side === 'A' ? round.coatA : round.coatB);
            return round ? getWallFaceMat(coat?.styleId ?? p.house.wallStyleId, coat ? coat.color : p.house.wallColor) : side === 'A' ? matA : matB;
          };
          const [capEast, capWest] = [capOf(1, 'B'), capOf(0, 'A')];
          const wallBoxMats = [capEast, capWest, topCapMat, matB, matB, matA];
          /** A piece of this wall from u to u along it, y the middle of its height */
          const wallPiece = (from: number, to: number, h: number, y: number, mats: THREE.Material[]) => {
            const mesh = new THREE.Mesh(new THREE.BoxGeometry(isH ? to - from : thick, h, isH ? thick : to - from), mats);
            const mid = (from + to) / 2;
            mesh.position.set(isH ? wx + mid : wx, y, isH ? wz : wz + mid);
            mesh.castShadow = true;
            mesh.receiveShadow = true;
            mesh.userData.wallSegId = seg.id;
            wallGroup.add(mesh);
          };
          const [endA, endB] = [-0.5 - ends[0], 0.5 + ends[1]];
          if (segUp && ![isH ? `${seg.x},${seg.z - 1}` : `${seg.x - 1},${seg.z}`, `${seg.x},${seg.z}`].some((k) => p.house.floorTiles[k])) {
            // Over the stairs there is no floor whose edge would close the gap to the wall below
            const skirt = new THREE.Mesh(new THREE.BoxGeometry(isH ? length : thick, 0.22, isH ? thick : length), wallBoxMats);
            skirt.position.set(isH ? wx + shift : wx, -0.11, isH ? wz : wz + shift);
            skirt.userData.ignoreWallHit = true;
            wallGroup.add(skirt);
          }
          const wallBoxMatsNoCap = [capEast, capWest, matB, matB, matB, matA];

          // Architectural Door Opening (customizable leaf + frame color!)
          if (seg.opening === 'door') {
            const doorHex = seg.openingColor ?? p.house.doorColor ?? '#b8844c';
            const doorLeafMat = getOpeningMat(doorHex, 1.0, 0.52);
            const doorTrimMat = getOpeningMat(doorHex, 0.78, 0.58);
            const doorPanelMat = getOpeningMat(doorHex, 0.88, 0.56);

            if (height > 2) {
              const headerH = 0.46;
              wallPiece(endA, endB, headerH, height - headerH / 2, wallBoxMats);
            }

            const pierH = height > 2 ? height - 0.46 : height;
            wallPiece(endA, -0.35, pierH, pierH / 2, wallBoxMats);
            wallPiece(0.35, endB, pierH, pierH / 2, wallBoxMats);
            const frameTop = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.84 : 0.2, 0.07, isH ? 0.2 : 0.84),
              doorTrimMat
            );
            frameTop.position.set(wx, 1.94, wz);
            frameTop.userData.openingWallId = seg.id;
            wallGroup.add(frameTop);

            [-0.39, 0.39].forEach((offset) => {
              const jamb = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 0.06 : 0.19, 1.94, isH ? 0.19 : 0.06),
                doorTrimMat
              );
              jamb.position.set(isH ? wx + offset : wx, 0.97, isH ? wz : wz + offset);
              jamb.userData.openingWallId = seg.id;
              wallGroup.add(jamb);
            });

            // Hinged 3D Door Pivot (swings open smoothly when a Sim walks through!)
            const doorPivot = new THREE.Group();
            doorPivot.userData.openingWallId = seg.id;
            doorPivot.position.set(isH ? wx - 0.36 : wx, 0, isH ? wz : wz - 0.36);

            const doorLeaf = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.72 : 0.056, 1.88, isH ? 0.056 : 0.72),
              doorLeafMat
            );
            doorLeaf.position.set(isH ? 0.36 : 0, 0.94, isH ? 0 : 0.36);
            doorLeaf.castShadow = true;
            doorLeaf.receiveShadow = true;
            doorPivot.add(doorLeaf);

            // Subtle upper & lower recessed door panels for realism in any color
            [1.36, 0.54].forEach((py) => {
              const panel = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 0.48 : 0.068, 0.58, isH ? 0.068 : 0.48),
                doorPanelMat
              );
              panel.position.set(isH ? 0.36 : 0, py, isH ? 0 : 0.36);
              doorPivot.add(panel);
            });

            // Brass hinge barrels along the jamb spine
            [0.38, 1.52].forEach((hy) => {
              const hinge = new THREE.Mesh(
                new THREE.CylinderGeometry(0.017, 0.017, 0.09, 8),
                knobMat
              );
              hinge.position.set(0, hy, 0);
              doorPivot.add(hinge);
            });

            // Brass door handles on both faces of the door
            [-0.048, 0.048].forEach((sideOff) => {
              const knob = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), knobMat);
              knob.position.set(isH ? 0.61 : sideOff, 0.96, isH ? sideOff : 0.61);
              doorPivot.add(knob);
            });

            const savedDoor = prevDoors.get(seg.id);
            const initAngle = savedDoor?.angle ?? 0;
            doorPivot.rotation.y = initAngle;
            wallGroup.add(doorPivot);
            so.doors.push({
              id: seg.id,
              pivot: doorPivot,
              wx,
              wz,
              isH,
              angle: initAngle,
              targetAngle: savedDoor?.targetAngle ?? 0,
              holdTimer: savedDoor?.holdTimer ?? 0,
              isOpen: savedDoor?.isOpen ?? false,
            });
            continue;
          }

          // Check if this wall segment has a window (explicit OR starter back-wall window)
          const wantsWindow = seg.opening === 'window' || isStarterWindow(seg);
          const hasWindow = height > 2 && wantsWindow;

          if (hasWindow) {
            const winHex = seg.openingColor ?? p.house.windowColor ?? '#8f6034';
            const winFrameMat = getOpeningMat(winHex, 1.0, 0.52);
            const winMullionMat = getOpeningMat(winHex, 1.24, 0.46);

            // TRUE HOLLOW ARCHITECTURAL WINDOW CUTOUT (4 wall pieces surrounding open glass!)
            const winBottom = 0.86;
            // Windows side by side become one wide window, unless a wall meets them in between
            const [joinA, joinB] = [-1, 1].map((s) => {
              const next = openings.get(isH ? `h_${seg.x + s}_${seg.z}` : `v_${seg.x}_${seg.z + s}`);
              const [nx, nz] = isH ? [seg.x + (s > 0 ? 1 : 0), seg.z] : [seg.x, seg.z + (s > 0 ? 1 : 0)];
              return next === 'window' && !(isH ? [`v_${nx}_${nz}`, `v_${nx}_${nz - 1}`] : [`h_${nx}_${nz}`, `h_${nx - 1}_${nz}`]).some((id) => openings.has(id));
            });
            const [u0, u1] = [joinA ? -0.5 : -0.37, joinB ? 0.5 : 0.37];
            const uMid = (u0 + u1) / 2;
            const uLen = u1 - u0;
            const at = (u: number, y: number) => new THREE.Vector3(isH ? wx + u : wx, y, isH ? wz : wz + u);
            const winTop = 1.94;
            const winH = winTop - winBottom; // 1.08
            const winY = (winBottom + winTop) / 2; // 1.40
            const headerH = height - winTop; // 0.46

            // 1. Lower wall under window sill
            wallPiece(endA, endB, winBottom, winBottom / 2, wallBoxMatsNoCap);

            // 2. Top header wall above window lintel (with dark cutaway cap on top)
            wallPiece(endA, endB, headerH, winTop + headerH / 2, wallBoxMats);

            // 3. Left & right side wall piers flanking the open glass aperture
            if (!joinA) wallPiece(endA, -0.37, winH, winY, wallBoxMatsNoCap);
            if (!joinB) wallPiece(0.37, endB, winH, winY, wallBoxMatsNoCap);

            // 4. Crisp recessed colored window frame (sill, lintel, side jambs)
            const sill = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? uLen + 0.1 : 0.24, 0.06, isH ? 0.24 : uLen + 0.1),
              winFrameMat
            );
            sill.position.copy(at(uMid, winBottom + 0.02));
            sill.userData.openingWallId = seg.id;
            wallGroup.add(sill);

            const lintel = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? uLen + 0.1 : 0.22, 0.055, isH ? 0.22 : uLen + 0.1),
              winFrameMat
            );
            lintel.position.copy(at(uMid, winTop - 0.02));
            lintel.userData.openingWallId = seg.id;
            wallGroup.add(lintel);

            // Between two halves of a wide window stands one slim post
            [u0, u1].forEach((offset, i) => {
              if (i === 0 && joinA) return;
              const wJamb = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 0.05 : 0.2, winH, isH ? 0.2 : 0.05),
                winFrameMat
              );
              wJamb.position.set(isH ? wx + offset : wx, winY, isH ? wz : wz + offset);
              wJamb.userData.openingWallId = seg.id;
              wallGroup.add(wJamb);
            });

            // 5. Slim colored multi-pane cross mullions
            const mullionV = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.028 : 0.05, winH - 0.08, isH ? 0.05 : 0.028),
              winMullionMat
            );
            mullionV.position.set(wx, winY, wz);
            mullionV.userData.openingWallId = seg.id;
            if (!joinA && !joinB) wallGroup.add(mullionV);

            const mullionH = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.72 : 0.05, 0.028, isH ? 0.05 : 0.72),
              winMullionMat
            );
            mullionH.position.set(wx, winY, wz);
            mullionH.userData.openingWallId = seg.id;
            if (!joinA && !joinB) wallGroup.add(mullionH);

            // 6. Crystal-clear thin glass pane (you see grass, flowers & golden trees right through!)
            const pane = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? uLen : 0.018, winH - 0.08, isH ? 0.018 : uLen),
              glassMat
            );
            pane.position.copy(at(uMid, winY));
            pane.renderOrder = 2;
            pane.userData.openingWallId = seg.id;
            wallGroup.add(pane);

            // 7. Real Sunlight Streaming Into the Room (angled warm sunbeam + sunlit floor patch!)
            const indoorSign = isH
              ? outNz !== 0
                ? -outNz
                : seg.z <= houseCz
                ? 1
                : -1
              : outNx !== 0
              ? -outNx
              : planX <= houseCx
              ? 1
              : -1;
            // Light shaft (4 side faces between the opening and its floor projection) and the
            // sunlit patch; their vertices follow the sun in updateWindowBeams()
            const inX = isH ? 0 : indoorSign;
            const inZ = isH ? indoorSign : 0;
            const faceOff = thick / 2 + 0.01;
            const ax = isH ? 1 : 0; // along the wall
            const az = isH ? 0 : 1;
            const lo = winBottom + 0.05;
            const hi = winTop - 0.05;
            const corners = [
              [-0.36, lo],
              [0.36, lo],
              [0.36, hi],
              [-0.36, hi],
            ].map(
              ([u, y]) => new THREE.Vector3(wx + ax * u + inX * faceOff, y, wz + az * u + inZ * faceOff)
            );

            const shaftGeo = new THREE.BufferGeometry();
            shaftGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(8 * 3), 3));
            // bright at the window, fading toward the floor (additive blending: darker = more transparent)
            const shaftCol = new Float32Array(8 * 3);
            for (let i = 0; i < 8; i++) {
              const f = i < 4 ? 1 : 0.18;
              shaftCol.set([1 * f, 0.93 * f, 0.74 * f], i * 3);
            }
            shaftGeo.setAttribute('color', new THREE.BufferAttribute(shaftCol, 3));
            // bottom, right, top, left side faces
            shaftGeo.setIndex([0, 1, 5, 0, 5, 4, 1, 2, 6, 1, 6, 5, 2, 3, 7, 2, 7, 6, 3, 0, 4, 3, 4, 7]);
            const shaftMat = new THREE.MeshBasicMaterial({
              vertexColors: true,
              transparent: true,
              opacity: 0,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            });
            const shaft = new THREE.Mesh(shaftGeo, shaftMat);
            shaft.frustumCulled = false;
            shaft.renderOrder = 3;
            shaft.visible = false;
            shaft.userData.ignoreWallHit = true;
            wallGroup.add(shaft);

            const poolGeo = new THREE.BufferGeometry();
            poolGeo.setAttribute('position', new THREE.BufferAttribute(new Float32Array(4 * 3), 3));
            poolGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
            poolGeo.setIndex([0, 1, 2, 0, 2, 3]);
            const poolMat = new THREE.MeshBasicMaterial({
              color: '#fff1c2',
              map: getSunPatchTexture(),
              transparent: true,
              opacity: 0,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            });
            const floorPool = new THREE.Mesh(poolGeo, poolMat);
            floorPool.frustumCulled = false;
            floorPool.renderOrder = 1;
            floorPool.visible = false;
            floorPool.userData.ignoreWallHit = true;
            wallGroup.add(floorPool);

            // Sky light: the opening projected steeply into the room, fixed (no direct sun needed)
            const skyGeo = new THREE.BufferGeometry();
            const skyPos = new Float32Array(4 * 3);
            corners.forEach((c, i) => {
              const t = c.y - BEAM_FLOOR_Y;
              skyPos.set([c.x + inX * t * 0.42, BEAM_FLOOR_Y, c.z + inZ * t * 0.42], i * 3);
            });
            skyGeo.setAttribute('position', new THREE.BufferAttribute(skyPos, 3));
            skyGeo.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 1, 1, 0, 1]), 2));
            skyGeo.setIndex([0, 1, 2, 0, 2, 3]);
            const skyMat = poolMat.clone();
            skyMat.color.set('#eaf3ff');
            const skyPool = new THREE.Mesh(skyGeo, skyMat);
            skyPool.renderOrder = 1;
            skyPool.userData.ignoreWallHit = true;
            wallGroup.add(skyPool);
            so.windowBeams.push({ corners, inX, inZ, shaft, pool: floorPool, shaftMat, poolMat, skyMat });
            continue;
          }

          // Standard Solid Wall Segment (with low cutaway window sill marker if window is on a low wall!)
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(isH ? length : thick, height, isH ? thick : length),
            wallBoxMats
          );
          mesh.position.set(isH ? wx + shift : wx, height / 2, isH ? wz : wz + shift);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
          mesh.userData.wallSegId = seg.id;
          if (wantsWindow) {
            mesh.userData.openingWallId = seg.id;
            const winHex = seg.openingColor ?? p.house.windowColor ?? '#8f6034';
            const lowSill = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.8 : 0.22, 0.055, isH ? 0.22 : 0.8),
              getOpeningMat(winHex, 1.05, 0.48)
            );
            lowSill.position.set(wx, height + 0.025, wz);
            lowSill.userData.openingWallId = seg.id;
            wallGroup.add(lowSill);
          }
          wallGroup.add(mesh);
        }

        fitWallPattern(wallBase);
        fitWallPattern(wallUp);

        // Dynamic Welcome Doormat placed outside the actual exterior front door
        if (frontDoormatCandidate) {
          const dm = new THREE.Mesh(
            new THREE.BoxGeometry(
              frontDoormatCandidate.isH ? 0.76 : 0.44,
              0.028,
              frontDoormatCandidate.isH ? 0.44 : 0.76
            ),
            new THREE.MeshStandardMaterial({ color: '#c48f4f', roughness: 0.94, metalness: 0 })
          );
          dm.position.set(
            frontDoormatCandidate.wx + frontDoormatCandidate.outNx * 0.34,
            0.015,
            frontDoormatCandidate.wz + frontDoormatCandidate.outNz * 0.34
          );
          dm.receiveShadow = true;
          dm.userData.ignoreWallHit = true;
          wallGroup.add(dm);
        }

        // Adaptive & Buildable 3D Roof System (covers every enclosed room & custom roof sections!)
        const globalRoofStyle = p.house.roofStyle ?? 'gable';
        const allRoofs: RoofSection[] =
          globalRoofStyle === 'none'
            ? []
            : p.house.roofSections && p.house.roofSections.length > 0
            ? p.house.roofSections
            : computeAutoRoofRects(p.house);
        // From the second floor one looks down on the roofs of the lower wings
        const activeRoofSections = allRoofs.filter((r) => p.wallMode === 'roof' || (up2 && !isUp(r.minX)));
        if (activeRoofSections.length > 0) {
          const defaultRoofHex = p.house.roofColor ?? '#475569';
          const gableWallMat = getWallFaceMat(p.house.wallStyleId, p.house.wallColor);
          /** Walls right under one gable end of a roof section, and which of their sides faces out */
          const gableWallsUnder = (
            sec: { minX: number; minZ: number; maxX: number; maxZ: number },
            orient: 'x' | 'z',
            atMin: boolean
          ) => {
            const segs =
              orient === 'x'
                ? p.house.walls.filter(
                    (w) => w.orientation === 'v' && w.x === (atMin ? sec.minX : sec.maxX) && w.z >= sec.minZ && w.z < sec.maxZ
                  )
                : p.house.walls.filter(
                    (w) => w.orientation === 'h' && w.z === (atMin ? sec.minZ : sec.maxZ) && w.x >= sec.minX && w.x < sec.maxX
                  );
            return { segs, side: (atMin ? 'A' : 'B') as 'A' | 'B' };
          };
          const mostCommonCoat = (segs: typeof p.house.walls, side: 'A' | 'B') => {
            const counts = new Map<string, { n: number; styleId?: string; color?: string }>();
            for (const w of segs) {
              const c = side === 'A' ? w.coatA : w.coatB;
              const styleId = c?.styleId ?? p.house.wallStyleId;
              const color = c ? c.color : p.house.wallColor;
              const key = `${styleId}|${color ?? ''}`;
              const e = counts.get(key) ?? { n: 0, styleId, color };
              e.n++;
              counts.set(key, e);
            }
            let best: { n: number; styleId?: string; color?: string } | null = null;
            for (const e of counts.values()) if (!best || e.n > best.n) best = e;
            return best;
          };
          const fasciaMat = new THREE.MeshStandardMaterial({
            color: '#e8e4dc',
            roughness: 0.78,
            metalness: 0.03,
          });
          const chimneyMat = new THREE.MeshStandardMaterial({
            color: '#9a5844',
            roughness: 0.85,
            metalness: 0.03,
          });

          const largest = chimneySection(p.house, activeRoofSections);

          activeRoofSections.forEach((sec) => {
            const roofHex = sec.color ?? defaultRoofHex;
            const secGroup = buildRoofSection(sec, sec.shape ?? globalRoofStyle, {
              roof: followSeason(getOpeningMat(roofHex, 1.0, 0.74), 'roof'),
              ridge: getOpeningMat(roofHex, 0.76, 0.66),
              fascia: sec.color ? getOpeningMat(roofHex, 0.76, 0.66) : fasciaMat,
              porch: !roofCoversRoom(p.house, sec),
              joins: roofJoins(p.house, allRoofs, sec, sec.shape ?? globalRoofStyle),
              chimney: sec === largest ? chimneyMat : undefined,
              gable: (orient, atMin) => {
                if (sec.gable) return { material: getWallFaceMat('wood_slats', sec.gable), faces: [] };
                // The gable continues the outside of the wall under it: same coating, painted with it
                const under = gableWallsUnder(sec, orient, atMin);
                const coat = mostCommonCoat(under.segs, under.side);
                return {
                  material: coat ? getWallFaceMat(coat.styleId ?? p.house.wallStyleId, coat.color) : gableWallMat,
                  faces: under.segs.map((w) => ({ wallId: w.id, side: under.side })),
                };
              },
            });
            secGroup.userData.roofSectionId = sec.id;
            secGroup.userData.ignoreWallHit = true;
            secGroup.traverse((m) => {
              m.userData.roofSectionId = sec.id;
              m.userData.ignoreWallHit = !m.userData.gableFaces;
            });
            (isUp(sec.minX) ? wallUp : wallGroup).add(secGroup);
          });
        }
        {
          // The roof is hidden while the camera looks into the rooms, but it must still keep the sun
          // and moon out: an invisible slab that only casts shadows, so light enters through windows
          const sections: RoofSection[] = [
            ...allRoofs.filter((r) => !activeRoofSections.includes(r)),
            // The second floor itself while it is out of sight
            ...(upper.visible ? [] : coveredRects(p.house)),
          ];
          for (const sec of sections) {
            const spanX = Math.max(1, sec.maxX - sec.minX);
            const spanZ = Math.max(1, sec.maxZ - sec.minZ);
            const slab = new THREE.Mesh(new THREE.BoxGeometry(spanX + 0.5, 0.12, spanZ + 0.5), roofShadowOnlyMat);
            slab.position.set((sec.minX + sec.maxX) / 2, 2.5, (sec.minZ + sec.maxZ) / 2);
            slab.castShadow = true;
            slab.userData.ignoreWallHit = true;
            slab.raycast = () => {};
            (isUp(sec.minX) ? wallUp : wallGroup).add(slab);
          }
        }
      }

      // 4a. Schoolwork on the desks
      const books = !p.onNotebookClick
        ? []
        : notebooksOn(p.house, p.sims).map((n) => ({ ...n, desk: p.house.furniture.find((f) => f.instanceId === n.deskId)! }));
      const bookSig = books.map((n) => `${n.simId}@${n.desk.gridX},${n.desk.gridZ},${n.desk.rotation},${n.x},${n.z},${n.open}`).join(';');
      if (bookSig !== notebooksSig) {
        notebooksSig = bookSig;
        for (const g of [notebookGroup, notebookUp]) {
          disposeObject3D(g);
          g.clear();
        }
        for (const n of books) {
          const { desk } = n;
          const mid = getFurnitureCenterWorld(desk);
          const turn = (desk.rotation * Math.PI) / 2;
          const at = new THREE.Group();
          at.position.set(mid.x + n.x * Math.cos(turn) + n.z * Math.sin(turn), 0.032 + n.y, mid.z - n.x * Math.sin(turn) + n.z * Math.cos(turn));
          at.rotation.y = turn;
          at.userData.notebookOf = n.simId;
          at.add(buildNotebook(p.sims.filter((s) => !s.isVisitor).findIndex((s) => s.id === n.simId), n.open));
          (isUp(at.position.x) ? notebookUp : notebookGroup).add(at);
        }
      }

      // 4b. Paintings on the walls, shown where the wall stands at full height
      if (!picturesFor || picturesFor.house !== p.house || picturesFor.wallSig !== so.wallSig || picturesFor.hanging !== p.hanging) {
        picturesFor = { house: p.house, wallSig: so.wallSig, hanging: p.hanging };
        const segs = new Map(p.house.walls.map((w) => [w.id, w]));
        const putOn = (g: THREE.Group, face: WallFace) => {
          const at = faceAt(segs.get(face.wallId)!, face.side);
          g.position.set(at.x + at.nx * 0.1, PICTURE_Y, at.z + at.nz * 0.1);
          g.rotation.y = at.rotY;
        };
        const moving = p.hanging && 'pictureId' in p.hanging ? p.hanging.pictureId : undefined;
        const shown = sortPictures(p.house).hung.filter((x) => tallWalls.has(x.wallId) && x.id !== moving);
        const sig = shown.map((x) => `${x.id}@${x.wallId}${x.side}`).join(';');
        if (sig !== pictureSig) {
          pictureSig = sig;
          disposeObject3D(pictureGroup);
          pictureGroup.clear();
          disposeObject3D(pictureUp);
          pictureUp.clear();
          for (const x of shown) {
            const g = buildFramedPicture(x.art, so.maxAniso);
            g.userData.pictureId = x.id;
            putOn(g, x);
            (isUp(g.position.x) ? pictureUp : pictureGroup).add(g);
          }
        }
        const art = p.hanging ? sourceArt(p.house, p.hanging) : undefined;
        const spots = art ? freeFaces(p.house, moving).filter((f) => tallWalls.has(f.wallId)) : [];
        const nextSpots = spots.length ? `${art!.size}|${spots.map((f) => f.wallId + f.side).join(';')}` : '';
        if (nextSpots !== spotSig) {
          spotSig = nextSpots;
          disposeObject3D(spotGroup);
          spotGroup.clear();
          disposeObject3D(spotUp);
          spotUp.clear();
          for (const f of spots) {
            const g = buildFreeSpot(art!);
            g.userData.face = f;
            putOn(g, f);
            (isUp(g.position.x) ? spotUp : spotGroup).add(g);
          }
        }
      }
      if (spotGroup.children.length + spotUp.children.length > 0) {
        const pulse = 0.78 + Math.sin(elapsed * 4) * 0.2;
        for (const g of [...spotGroup.children, ...spotUp.children]) ((g.children[0] as THREE.Mesh).material as THREE.MeshBasicMaterial).opacity = pulse;
      }

      // 5. Sync Placed Furniture (including progressive Easel & Garden visual stages!)
      const activeIds = new Set(p.house.furniture.map((f) => f.instanceId));
      for (const [id, entry] of so.furnitureMap.entries()) {
        if (!activeIds.has(id)) {
          entry.group.removeFromParent();
          disposeObject3D(entry.group);
          so.furnitureMap.delete(id);
        }
      }

      const movingId = p.mode === 'build' && p.buildTool.kind === 'move' ? p.buildTool.movingInstanceId : undefined;

      for (const pf of p.house.furniture) {
        const easelSig = pf.easelState
          ? `${pf.easelState.style}:${getPaintingStage(pf.easelState.progress)}:${Math.min(10, Math.floor(pf.easelState.skillLevel))}:${pf.easelState.seed}:${pf.easelState.technique ?? ''}:${pf.easelState.size ?? ''}:${pf.easelState.progress >= 100 ? pf.easelState.quality : ''}`
          : 'empty';
        const gardenSig = pf.gardenState
          ? `${pf.gardenState.crop}:${getGardenStage(pf.gardenState.progress)}:${pf.gardenState.watered ? 1 : 0}`
          : 'bare';
        const pcSig = pf.computerState
          ? `${pf.computerState.projectType}:${pf.computerState.progress >= 100 ? 100 : Math.floor(pf.computerState.progress / 10) * 10}`
          : 'idle';
        const mealSig = pf.servedMeal
          ? `${pf.servedMeal.recipeId}:${pf.servedMeal.servingsLeft}:${pf.servedMeal.color}:${pf.servedMeal.candlesLit ? 1 : 0}${pf.servedMeal.spoiled ? 'x' : ''}`
          : 'none';
        const hasMail =
          pf.catalogId === 'mailbox' && hasMailWaiting(pf.lastMailDay, p.day ?? 1, p.timeOfDay);
        const frozen = pf.catalogId === LAKE_ID && seasonOf(p.day ?? 1) === 'winter';
        const riders = ridersOf(p.house.furniture, pf.instanceId);
        const topSig = riders.length ? `|top${riders.map((o) => `${o.catalogId}${o.on!.x},${o.on!.z}`).join(';')}` : '';
        const sig = `${pf.catalogId.startsWith('biz_') ? `${p.shop}|` : ''}${frozen ? 'ice|' : ''}${pf.variant ?? pf.catalogId}|${pf.color}|${pf.materialFinish ?? 'default'}|${pf.gridX}|${pf.gridZ}|${pf.off ? `${pf.off.x},${pf.off.z}` : ''}|${pf.rotation}|${easelSig}|${gardenSig}|${pcSig}|${mealSig}|${pf.isOpen ? 1 : 0}|${pf.activeCookingColor ?? ''}|${hasMail ? 'mail' : ''}${pf.on ? 'on' : ''}${pf.catalogId === 'find_case' ? p.treasures?.join() : ''}${pf.pool ? `|${Object.entries(pf.pool).join(';')}` : ''}${topSig}`;
        const tuck = tuckOf(p.house.furniture, pf);
        const railless = isStairs(pf.catalogId) ? wallsBeside(p.house, pf) : null;
        let existing = so.furnitureMap.get(pf.instanceId);
        if (!existing || existing.sig !== sig) {
          if (existing) {
            existing.group.removeFromParent();
            disposeObject3D(existing.group);
          }
          const model = buildFurnitureModel(
            pf.on && isCushion(pf.catalogId) ? `${pf.catalogId}_soft` : (pf.variant ?? pf.catalogId),
            pf.color,
            so.maxAniso,
            {
              pool: isWater(pf.catalogId) ? shapeOf(pf) : undefined,
              frozen,
              easelState: pf.easelState,
              gardenState: pf.gardenState,
              computerState: pf.computerState,
              servedMeal: pf.servedMeal,
              isOpen: pf.isOpen,
              activeCookingColor: pf.activeCookingColor,
              hasMail,
              finds: p.treasures,
              shop: p.shop ?? 'bakery:0:0',
            },
            pf.materialFinish
          );
          if (riders.length) clearTop(model, pf, riders);
          const fp = getFurnitureFootprint(pf.catalogId, pf.gridX, pf.gridZ, pf.rotation, pf.pool);
          model.position.set(pf.gridX + fp.w / 2 + (pf.off?.x ?? 0), 0.032, pf.gridZ + fp.d / 2 + (pf.off?.z ?? 0));
          model.rotation.y = isWater(pf.catalogId) ? 0 : (pf.rotation * Math.PI) / 2;
          model.userData.furnitureId = pf.instanceId;
          (isUp(pf.gridX) ? furnitureUp : furnitureGroup).add(model);
          existing = { sig, group: model };
          so.furnitureMap.set(pf.instanceId, existing);
        }
        if (railless) hideRails(existing.group, railless);
        const carrier = carrierOf(p.house.furniture, pf);
        const on = carrier && standsAt(p.house.furniture, pf, getFurnitureCenterWorld(carrier));
        if (on) {
          existing.group.position.set(on.x, 0.032 + on.y, on.z);
          existing.group.rotation.y = on.rot;
          if (isCushion(pf.catalogId)) {
            // Whoever sits down leans on it, and nobody sleeps on a heap of cushions
            const inBed = carrier.catalogId.startsWith('bed_');
            let pressed = false;
            for (const s of p.sims) {
              if (s.currentAction?.furnitureId !== carrier.instanceId || s.currentAction.elapsedSec <= 0 || s.path?.length) continue;
              const body = so.simMap.get(s.id);
              if (inBed || (body && Math.hypot(body.vx - on.x, body.vz - on.z) < 0.55)) pressed = true;
            }
            existing.pressed = (existing.pressed ?? 0) + ((pressed ? 1 : 0) - (existing.pressed ?? 0)) * Math.min(1, dt * 7);
            const back = inBed ? 0 : 0.13 * existing.pressed;
            existing.group.position.x -= Math.sin(on.rot) * back;
            existing.group.position.z -= Math.cos(on.rot) * back;
            existing.group.scale.setScalar(inBed ? Math.max(0.001, 1 - existing.pressed) : 1);
          }
        }
        if (isWallThing(pf.catalogId)) existing.group.position.y = 0.032 + hangsHigher(p.house.furniture, pf);
        if (CHAIR_LIKE.test(pf.catalogId)) {
          existing.group.position.x = pf.gridX + 0.5 + (tuck?.x ?? 0);
          existing.group.position.z = pf.gridZ + 0.5 + (tuck?.z ?? 0);
          existing.group.rotation.y = (pf.rotation * Math.PI) / 2 + (tuck?.rot ?? 0);
        }
        // Keep furniture ALWAYS visible! When moving, only hide original if hovering over a DIFFERENT cell
        const movingOrig = movingId
          ? furnLookup(p.house.furniture).byId.get(movingId ?? '')
          : undefined;
        const ghostCell =
          so.hoveredCell ?? (movingOrig ? { x: movingOrig.gridX, z: movingOrig.gridZ } : null);
        existing.group.visible = pf.instanceId !== movingId || !(ghostCell || so.hoveredOn);
      }

      // Crisp illuminated selection pad beneath selected furniture
      if (p.mode === 'build' && p.selectedFurnitureId) {
        const sel = furnLookup(p.house.furniture).byId.get(p.selectedFurnitureId ?? '');
        if (sel) {
          const fp = getFurnitureFootprint(sel.catalogId, sel.gridX, sel.gridZ, sel.rotation, sel.pool);
          liftPoint(selectionBox.position.set(sel.gridX + fp.w / 2 + (sel.off?.x ?? 0), 0.056, sel.gridZ + fp.d / 2 + (sel.off?.z ?? 0)));
          selectionBox.scale.set(fp.w + 0.08, 1, fp.d + 0.08);
          const top = sel.on && so.furnitureMap.get(sel.instanceId)?.group.position;
          if (top) {
            liftPoint(selectionBox.position.set(top.x, top.y + 0.012, top.z));
            selectionBox.scale.set(0.34, 1, 0.34);
          }
          (selectionBox.material as THREE.MeshBasicMaterial).opacity =
            movingId ? 0.22 : 0.36 + Math.sin(elapsed * 4.5) * 0.1;
          selectionBox.visible = true;
        } else {
          selectionBox.visible = false;
        }
      } else {
        selectionBox.visible = false;
      }

      // 6. Build Mode Ghost Preview (ALWAYS visible in Move mode even on touchscreens before hover!)
      const movingTargetObj = movingId
        ? furnLookup(p.house.furniture).byId.get(movingId ?? '')
        : undefined;
      showPicked();
      const effectiveGhostCell =
        p.buildTool.kind === 'move'
          ? so.hoveredCell ?? (movingTargetObj ? { x: movingTargetObj.gridX, z: movingTargetObj.gridZ } : null)
          : so.hoveredCell;

      const isGhostActive =
        p.mode === 'build' &&
        (p.buildTool.kind === 'furniture' || p.buildTool.kind === 'move') &&
        p.buildTool.catalogId &&
        effectiveGhostCell;

      if (isGhostActive && p.buildTool.catalogId && effectiveGhostCell) {
        const ghostId = baseOf(p.buildTool.catalogId);
        const onTop = isSmallDecor(ghostId) ? so.hoveredOn ?? (so.hoveredCell ? undefined : movingTargetObj?.on) : undefined;
        const fits = (x: number, z: number, r: 0 | 1 | 2 | 3, off?: PlacedFurniture['off']) => Boolean(onTop) || canPlaceFurniture(p.house, p.buildTool.catalogId!, x, z, r, p.buildTool.movingInstanceId, off);
        const { wx, wz } = effectiveGhostCell as { wx?: number; wz?: number };
        const aimKey = `${p.buildTool.catalogId}|${effectiveGhostCell.x},${effectiveGhostCell.z}|${wx?.toFixed(2)},${wz?.toFixed(2)}|${p.buildTool.rotation}|${p.buildTool.turned}|${movingId}|${Boolean(onTop)}|${aimed.face}|${aimed.over}`;
        if (so.ghostAim?.key !== aimKey || so.ghostAim.house !== p.house) {
          const still = !so.hoveredCell && movingTargetObj && movingTargetObj.rotation === p.buildTool.rotation;
          const spot: Aim = still
            ? { x: movingTargetObj.gridX, z: movingTargetObj.gridZ, rotation: movingTargetObj.rotation, off: movingTargetObj.off }
            : p.buildTool.kind === 'furniture' && wx !== undefined
            ? aimNew(p.house, p.buildTool.catalogId, { x: wx, z: wz! }, p.buildTool.rotation, p.buildTool.turned, fits)
            : aimAt(p.house, p.buildTool.catalogId, effectiveGhostCell, wx === undefined ? undefined : { x: wx, z: wz! }, p.buildTool.rotation, fits, movingId);
          so.ghostAim = { key: aimKey, house: p.house, spot, valid: fits(spot.x, spot.z, spot.rotation, spot.off) };
        }
        const { spot, valid } = so.ghostAim;
        const ghostPool = ghostId === POOL_ID && movingTargetObj ? shapeOf(movingTargetObj) : undefined;
        const gSig = `${p.buildTool.catalogId}|${spot.rotation}|${valid}|${ghostPool ? movingId : ''}${onTop ? 'on' : ''}`;
        if (gSig !== so.ghostSig) {
          so.ghostSig = gSig;
          while (ghostGroup.children.length > 0) {
            const c = ghostGroup.children.pop()!;
            disposeObject3D(c);
          }
          const preview = buildFurnitureModel(
            onTop && isCushion(ghostId) ? `${ghostId}_soft` : p.buildTool.catalogId,
            valid ? (p.buildTool.color ?? '#34d399') : '#ef4444',
            so.maxAniso,
            ghostPool ? { pool: ghostPool } : undefined
          );
          const cloneGhostMat = (raw: THREE.Material): THREE.Material => {
            if (!raw || typeof raw.clone !== 'function') return raw;
            const mat = raw.clone() as THREE.MeshStandardMaterial;
            mat.transparent = true;
            mat.opacity = 0.78;
            if ('emissive' in mat && mat.emissive) {
              mat.emissive = new THREE.Color(valid ? '#10b981' : '#dc2626');
              mat.emissiveIntensity = valid ? 0.28 : 0.52;
            }
            return mat;
          };
          preview.traverse((ch) => {
            const m = ch as THREE.Mesh;
            if (m.isMesh && m.material && !m.userData.isHitBox) {
              m.material = Array.isArray(m.material)
                ? m.material.map(cloneGhostMat)
                : cloneGhostMat(m.material);
              m.castShadow = false;
            }
          });
          ghostGroup.add(preview);
        }
        const fp = getFurnitureFootprint(ghostId, spot.x, spot.z, spot.rotation, ghostPool);
        const liftY = p.buildTool.kind === 'move' ? 0.12 : 0.045;
        const higher = hangsHigher(p.house.furniture, { catalogId: ghostId, gridX: spot.x, gridZ: spot.z, rotation: spot.rotation, off: spot.off });
        liftPoint(ghostGroup.position.set(spot.x + fp.w / 2 + (spot.off?.x ?? 0), liftY + higher, spot.z + fp.d / 2 + (spot.off?.z ?? 0)));
        ghostGroup.rotation.y = ghostPool ? 0 : (spot.rotation * Math.PI) / 2;
        const under = onTop && furnLookup(p.house.furniture).byId.get(onTop.id);
        if (under) {
          const ghost = { instanceId: '', catalogId: ghostId, gridX: 0, gridZ: 0, rotation: p.buildTool.rotation, color: '', on: onTop };
          const at = standsAt(p.house.furniture, ghost, getFurnitureCenterWorld(under));
          if (at) {
            liftPoint(ghostGroup.position.set(at.x, 0.045 + at.y, at.z));
            ghostGroup.rotation.y = at.rot;
          }
        }
        // Not left behind on the other floor
        ghostGroup.visible = isUp(spot.x) === up2;
      } else {
        ghostGroup.visible = false;
      }

      // 6b. Live 3D Wall / Door / Window Ghost Preview on hovered grid edge
      if (p.mode === 'build' && p.buildTool.kind === 'wall' && so.hoveredWallEdge) {
        const edge = so.hoveredWallEdge;
        const isH = edge.orientation === 'h';
        liftPoint(wallGhost.position.set(isH ? edge.x + 0.5 : edge.x, 1.18, isH ? edge.z : edge.z + 0.5));
        wallGhost.rotation.y = isH ? 0 : Math.PI / 2;
        const wMode = p.buildTool.wallOpeningMode ?? 'build';
        const wgMat = wallGhost.material as THREE.MeshBasicMaterial;
        if (wMode === 'move_opening') {
          if (p.buildTool.movingOpening) {
            const isValidTarget =
              p.buildTool.movingOpening.opening === 'door'
                ? canPlaceDoorOnWall(p.house, edge).ok
                : canPlaceWindowOnWall(p.house, edge).ok;
            wgMat.color.set(
              isValidTarget
                ? p.buildTool.movingOpening.openingColor ??
                    (p.buildTool.movingOpening.opening === 'door' ? '#10b981' : '#38bdf8')
                : '#f43f5e'
            );
            wgMat.opacity = isValidTarget ? 0.58 : 0.48;
            wallGhost.visible = true;
          } else {
            const hoverId = `${edge.orientation}_${edge.x}_${edge.z}`;
            const hoveredSeg = p.house.walls.find((w) => w.id === hoverId);
            if (hoveredSeg && (hoveredSeg.opening === 'door' || hoveredSeg.opening === 'window' || isStarterWindow(hoveredSeg))) {
              wgMat.color.set('#38bdf8');
              wgMat.opacity = 0.5;
              wallGhost.visible = true;
            } else {
              wallGhost.visible = false;
            }
          }
        } else {
          if (wMode === 'erase') {
            wgMat.color.set('#f43f5e');
            wgMat.opacity = 0.44;
          } else if (wMode === 'window') {
            const check = canPlaceWindowOnWall(p.house, edge);
            wgMat.color.set(check.ok ? '#10b981' : '#f43f5e');
            wgMat.opacity = check.ok ? 0.56 : 0.48;
          } else if (wMode === 'door') {
            const check = canPlaceDoorOnWall(p.house, edge);
            wgMat.color.set(check.ok ? '#10b981' : '#f43f5e');
            wgMat.opacity = check.ok ? 0.56 : 0.5;
          } else {
            wgMat.color.set('#f59e0b');
            wgMat.opacity = 0.42;
          }
          wallGhost.visible = true;
        }
      } else {
        wallGhost.visible = false;
      }

      // 6c. 1x1 Floor Tile Swipe Brush Cursor Preview
      if (p.mode === 'build' && p.buildTool.kind === 'roof' && so.hoveredCell) {
        liftPoint(floorBrushCursor.position.set(so.hoveredCell.x + 0.5, ROOF_GRID_Y + 0.052, so.hoveredCell.z + 0.5));
        (floorBrushCursor.material as THREE.MeshBasicMaterial).color.set(
          p.buildTool.roofToolMode === 'erase' ? '#f43f5e' : '#38bdf8'
        );
        floorBrushCursor.visible = true;
      } else if (p.mode === 'build' && p.buildTool.kind === 'pool' && so.hoveredCell) {
        liftPoint(floorBrushCursor.position.set(so.hoveredCell.x + 0.5, 0.07, so.hoveredCell.z + 0.5));
        (floorBrushCursor.material as THREE.MeshBasicMaterial).color.set(p.buildTool.poolMode === 'erase' ? '#f43f5e' : '#22d3ee');
        floorBrushCursor.visible = true;
      } else if (p.mode === 'build' && p.buildTool.kind === 'floor' && so.hoveredCell) {
        liftPoint(floorBrushCursor.position.set(so.hoveredCell.x + 0.5, 0.052, so.hoveredCell.z + 0.5));
        const fMat = floorBrushCursor.material as THREE.MeshBasicMaterial;
        if (p.buildTool.floorStyleId === '__erase__') {
          fMat.color.set('#f43f5e');
        } else if (p.buildTool.floorColor) {
          fMat.color.set(p.buildTool.floorColor);
        } else {
          const fl = FLOOR_STYLES.find((f) => f.id === p.buildTool.floorStyleId);
          fMat.color.set(fl?.color ?? '#f59e0b');
        }
        floorBrushCursor.visible = true;
      } else {
        floorBrushCursor.visible = false;
      }

      // 7. Sync & Animate Sculpted Sim Characters (60fps smooth walking, under-blanket sleeping, sofa TV watching!)
      const simIds = new Set(p.sims.map((s) => s.id));
      for (const [id, entry] of so.simMap.entries()) {
        if (!simIds.has(id)) {
          entry.rig.root.removeFromParent();
          disposeObject3D(entry.rig.root);
          if (entry.mattress) {
            simGroup.remove(entry.mattress);
            disposeObject3D(entry.mattress);
          }
          so.simMap.delete(id);
        }
      }

      const sleepingBedIds = new Set<string>();
      const activeTvIds = new Set<string>();
      const activeDeskIds = new Set<string>();
      const rockingCribIds = new Set<string>();
      const busyFurniture = new Map<string, Kind>();
      const warmedAt = new Set<string>();
      const swumIn = new Set<string>();
      const riddenIds = new Set<string>();
      const easelTurn = new Map<string, number>();
      // Who is being talked to, hugged…: they answer with their own movement
      const reactions = new Map<string, { kind: Kind; from: string; manner?: string }>();
      for (const s of p.sims) {
        const act = s.currentAction;
        const to = act?.socialPayload?.targetSimId;
        if (!act || !to || (s.path?.length ?? 0) > 0) continue;
        const k = kindOf({ id: act.id, animation: act.animation, hobbyKind: act.hobbyKind, socialId: act.socialPayload?.defId ?? act.id }, undefined);
        const back: Kind = /^(hug|kiss|slowdance|dance)$/.test(k) ? k : k === 'argue' ? 'defend' : k === 'backrub' ? 'relaxing' : 'listen';
        reactions.set(to, { kind: back, from: s.id, manner: mannerOf(act.socialPayload?.defId ?? act.id, true) });
      }
      const activeBabyCareByBabyId = new Map<
        string,
        {
          kind: NonNullable<SimCharacter['currentAction']>['babyCareKind'];
          caregiverX: number;
          caregiverY: number;
          caregiverZ: number;
          caregiverRotY: number;
          caregiverBodyY: number;
          caregiverSwayZ: number;
          caregiverScale: number;
          cribId?: string;
        }
      >();
      const simHoursNow = (p.day ?? 1) * 24 + p.timeOfDay;
      const safeDt = Math.max(0.001, Math.min(dt, 0.06));
      const limbDamp = 1 - Math.exp(-safeDt * 13);
      splashes.update(safeDt);
      {
        const e = camera.matrixWorld.elements;
        const { x, z } = controls.target;
        sceneSound.begin({
          x, z, far: camera.position.distanceTo(controls.target), rx: e[0], rz: e[2],
          paused: p.speed === 0, fast: p.speed, build: p.mode === 'build',
          indoors: Boolean(so.indoor?.has(`${Math.floor(x) + (up2 ? UP_DX : 0)},${Math.floor(z)}`)),
          hour: p.timeOfDay, weather, season: seasonOf(p.day ?? 1),
        });
        for (const pet of p.pets ?? [])
          if (!pet.away) sceneSound.pet({ id: pet.id, kind: pet.kind, x: pet.x, z: pet.z, act: pet.act?.id, hungry: pet.needs.food < 25, loved: pet.needs.love > 70 });
      }

      // Process older Sims (caregivers) first so newborns/infants can ride seamlessly in their arms on the same frame
      const orderedSims = p.sims
        .map((sim, origIdx) => ({ sim, origIdx }))
        .sort((a, b) => {
          const ab =
            a.sim.appearance.ageGroup === 'newborn' || a.sim.appearance.ageGroup === 'infant' ? 1 : 0;
          const bb =
            b.sim.appearance.ageGroup === 'newborn' || b.sim.appearance.ageGroup === 'infant' ? 1 : 0;
          return ab - bb;
        });

      for (let orderIdx = 0; orderIdx < orderedSims.length; orderIdx++) {
        const { sim, origIdx: simIdx } = orderedSims[orderIdx];
        const pregProg = getPregnancyProgress(sim, simHoursNow);
        const pregTrimester: 0 | 1 | 2 | 3 = pregProg ? pregProg.trimester : 0;
        let entry = so.simMap.get(sim.id);
        // Clothes for the occasion; nobody changes for a moment in the doorway
        const wants = wornSlot(sim, {
          day: p.day ?? 1, hour: p.timeOfDay, weather,
          outdoors: Boolean(so.indoor) && !so.indoor!.has(`${Math.floor(sim.x)},${Math.floor(sim.z)}`),
        });
        const clothes = entry ? changeClothes(entry.clothes, wants, dt) : { on: wants, next: wants, wait: 0 };
        const dress = dressed(sim.appearance, clothes.on);
        const worn = sim.ill ? { ...dress, details: [...(dress.details ?? []), 'sick' as const] } : dress;
        // Built anew once the realistic people have arrived
        const sig = `${appearanceSig(worn)}|preg:${pregTrimester}|${isRealistic(worn)}`;
        if (!entry || entry.sig !== sig) {
          const prevEntry = entry;
          if (entry) {
            entry.rig.root.removeFromParent();
            disposeObject3D(entry.rig.root);
          }
          const rig = buildSimCharacterModel(worn, so.maxAniso, pregTrimester);
          rig.root.userData.simId = sim.id;
          simGroup.add(rig.root);
          entry = {
            sig,
            clothes,
            rig,
            vx: prevEntry ? prevEntry.vx : sim.x,
            vy: prevEntry ? prevEntry.vy : 0.032,
            vz: prevEntry ? prevEntry.vz : sim.z,
            vRotY: prevEntry ? prevEntry.vRotY : sim.rotationY,
            vPitch: prevEntry ? prevEntry.vPitch : 0,
            walkPhase: prevEntry ? prevEntry.walkPhase : simIdx * 1.3,
            walkBlend: prevEntry ? prevEntry.walkBlend : 0,
            pace: prevEntry ? prevEntry.pace : 0,
            stage: prevEntry ? prevEntry.stage : '',
            since: prevEntry ? prevEntry.since : 0,
            slot: prevEntry?.slot,
            slotFor: prevEntry?.slotFor,
            bedSide: prevEntry?.bedSide,
            trip: prevEntry?.trip,
            tripT: prevEntry ? prevEntry.tripT : 0,
            wet: prevEntry?.wet,
            leftAt: prevEntry?.leftAt,
            mattress: prevEntry?.mattress,
            inited: Boolean(prevEntry?.inited),
          };
          so.simMap.set(sim.id, entry);
        }

        const { rig } = entry;
        // Away off-lot: Sim has left through the gate for work, school, or teen part-time shift
        const awayOffLot = awayPlace(sim) !== null;
        rig.root.visible = !awayOffLot;
        const hasPath = (sim.path?.length ?? 0) > 0;
        const isMoving = hasPath || Math.hypot(sim.targetX - sim.x, sim.targetZ - sim.z) > 0.14;
        const anim = isMoving ? 'walk' : sim.currentAction?.animation ?? 'idle';
        const usedFurn = !isMoving && sim.currentAction?.furnitureId
          ? furnLookup(p.house.furniture).byId.get(sim.currentAction?.furnitureId ?? '')
          : undefined;
        // At a computer on a desk one sits at the desk
        const activeFurn = usedFurn && isComputer(usedFurn.catalogId) ? carrierOf(p.house.furniture, usedFurn) ?? usedFurn : usedFurn;
        const lookAtFurn = !isMoving && sim.currentAction?.lookAtFurnitureId
          ? furnLookup(p.house.furniture).byId.get(sim.currentAction?.lookAtFurnitureId ?? '')
          : undefined;

        if (lookAtFurn && isTv(lookAtFurn.catalogId)) {
          activeTvIds.add(lookAtFurn.instanceId);
        } else if (activeFurn && isTv(activeFurn.catalogId)) {
          activeTvIds.add(activeFurn.instanceId);
        }
        if (usedFurn && isComputer(usedFurn.catalogId)) {
          activeDeskIds.add(usedFurn.instanceId);
        }

        // Compute realistic furniture-mounted position & orientation when interacting!
        let posX = sim.x;
        let posY = 0.032 + (isMoving ? climbedTo(p.house, sim.x, sim.z) : 0);
        let posZ = sim.z;
        let rotY = sim.rotationY;
        let liePitch = 0;
        let curlLegsInCrib = false;
        let headYawTarget = 0;
        const reaction = !isMoving && !sim.currentAction ? reactions.get(sim.id) : undefined;
        const together = /^party_(vow|ring|kiss|waltz)_/.test(sim.currentAction?.id ?? '');
        const partnerId = reaction?.from ?? sim.currentAction?.socialPayload?.targetSimId ?? (together ? sim.currentAction?.targetSimId : undefined);
        let kind: Kind = isMoving
          ? 'walk'
          : reaction
          ? reaction.kind
          : kindOf(
              !sim.currentAction ? undefined : {
                id: sim.currentAction.id,
                animation: sim.currentAction.animation,
                hobbyKind: sim.currentAction.hobbyKind,
                socialId: sim.currentAction.socialPayload ? sim.currentAction.socialPayload.defId ?? sim.currentAction.id : undefined,
              },
              usedFurn?.catalogId
            );
        // How long this has been going on (somebody we have just met has been at it for ages)
        const stage = `${kind}|${usedFurn?.instanceId ?? ''}`;
        if (entry.stage !== stage) {
          entry.since = entry.inited ? 0 : 99;
          entry.stage = stage;
        } else entry.since += safeDt;
        const since = entry.since;
        if (!activeFurn) {
          entry.slot = undefined;
          entry.bedSide = undefined;
        } else if (entry.slot && entry.slotFor !== activeFurn.instanceId) {
          entry.slot = undefined;
          entry.bedSide = undefined;
        }
        entry.slotFor = activeFurn?.instanceId;
        const cidOnBelt = activeFurn?.catalogId === 'treadmill_pro';
        let seat: Seat | null = null as Seat | null;
        let workAhead = { y: 0.95, z: 0.45 };
        let panAhead: { x: number; y: number; z: number } | null = null;
        let canvasY = 1.2;
        let pushDown = 0;

        const mountLocal = (lx: number, ly: number, lz: number, rotOffset: number) => {
          if (!activeFurn) return;
          const fp = getFurnitureFootprint(
            activeFurn.catalogId,
            activeFurn.gridX,
            activeFurn.gridZ,
            activeFurn.rotation
          );
          const cx = activeFurn.gridX + fp.w / 2 + (activeFurn.off?.x ?? 0);
          const cz = activeFurn.gridZ + fp.d / 2 + (activeFurn.off?.z ?? 0);
          const fRot = (activeFurn.rotation * Math.PI) / 2;
          const cosR = Math.cos(fRot);
          const sinR = Math.sin(fRot);
          posX = cx + lx * cosR + lz * sinR;
          posZ = cz - lx * sinR + lz * cosR;
          posY = 0.032 + ly;
          rotY = fRot + rotOffset;
        };

        const simAge = sim.appearance.ageGroup ?? 'young_adult';
        const isNewborn = simAge === 'newborn';
        const isInfant = simAge === 'infant';
        const isBabyStage = isNewborn || isInfant;
        const canInfantCrawl = isInfant && (sim.infantMilestones ?? []).includes('crawl');
        // Not steady on the feet yet: crawls, and sits on the floor instead of standing about
        const little = simAge === 'toddler';
        const crawling = little && isMoving && crawlsNow(sim, elapsed + simIdx * 3);
        const gait = little ? gaitOf(sim.currentAction) : null;
        if (little && !isMoving && !activeFurn) {
          const steady = sim.toddlerSkills?.walking?.level ?? 1;
          if (gait ? !gait.dir && !gait.far && steady <= 2 : steady === 1 && /^(idle|listen|walk)$/.test(kind)) kind = 'floor';
          else if (gait) kind = gait.far ? 'jump' : 'idle';
        }
        const activeBabyCare = isBabyStage ? activeBabyCareByBabyId.get(sim.id) : undefined;
        let isHeldInArms = false;
        let isLyingInCrib = false;

        const mountToFurnLocal = (
          furn: (typeof p.house.furniture)[number],
          lx: number,
          ly: number,
          lz: number,
          rotOffset: number
        ) => {
          const fp = getFurnitureFootprint(furn.catalogId, furn.gridX, furn.gridZ, furn.rotation);
          const tuck = tuckOf(p.house.furniture, furn);
          const cx = furn.gridX + fp.w / 2 + (tuck?.x ?? 0);
          const cz = furn.gridZ + fp.d / 2 + (tuck?.z ?? 0);
          const fRot = (furn.rotation * Math.PI) / 2 + (tuck?.rot ?? 0);
          const cosR = Math.cos(fRot);
          const sinR = Math.sin(fRot);
          posX = cx + lx * cosR + lz * sinR;
          posZ = cz - lx * sinR + lz * cosR;
          posY = 0.032 + ly;
          rotY = fRot + rotOffset;
        };

        const simHeightScale = (AGE_SCALE[simAge] ?? 1) * tallness(sim.appearance);
        const simHeadScale =
          simAge === 'newborn'
            ? 1.24
            : simAge === 'infant'
            ? 1.2
            : simAge === 'toddler'
            ? 1.14
            : simAge === 'child'
            ? 1.07
            : simAge === 'teen'
            ? 1.02
            : 1.0;
        const headLocalY = isBabyStage ? 1.43 : 1.46;
        const baseHeadZ = simAge === 'elder' ? 0.015 : 0;
        const headRadiusWorld = 0.145 * simHeightScale * simHeadScale;
        let sleepHeadLiftZ = 0;
        let isSleepingOnPillow = false;

        // Exact inverse-kinematics bed mount: lands Sim's head center at (pillowX, pillowTopY + 0.86*R, pillowZ)
        // regardless of life stage (toddler, child, teen, adult, elder) so head rests ON TOP of pillow!
        const mountSleepingOnBed = (
          pillowX: number,
          pillowTopY: number,
          pillowZ: number,
          reclineAlpha = 0.13,
          headLift = 0.035
        ) => {
          const sinA = Math.sin(reclineAlpha);
          const cosA = Math.cos(reclineAlpha);
          const zShift = simAge === 'toddler' ? 0.07 : simAge === 'child' ? 0.04 : 0;
          const targetHeadY = pillowTopY + headRadiusWorld * 0.86;
          const targetHeadZ = pillowZ + zShift;
          const headZLocal = baseHeadZ + headLift;
          const ly = targetHeadY - (headLocalY * sinA + headZLocal * cosA) * simHeightScale;
          const lz = targetHeadZ - (-headLocalY * cosA + headZLocal * sinA) * simHeightScale;
          mountLocal(pillowX, ly, lz, 0);
          liePitch = -Math.PI / 2 + reclineAlpha;
          sleepHeadLiftZ = headLift;
          isSleepingOnPillow = true;
        };

        if (crawling) {
          // The body lies ahead of the feet: keep its middle where the Sim is
          posX -= Math.sin(rotY) * 0.4;
          posZ -= Math.cos(rotY) * 0.4;
          posY += 0.155;
          liePitch = Math.PI / 2 - 0.05;
        }
        if (isBabyStage) {
          const homeCrib = cotOf(p.house.furniture, p.sims, sim);

          if (
            activeBabyCare &&
            (activeBabyCare.kind === 'feed' ||
              activeBabyCare.kind === 'first_food' ||
              activeBabyCare.kind === 'rock')
          ) {
            // Cradled cozily in the teenager/adult caregiver's bent arms!
            isHeldInArms = true;
            const cgCos = Math.cos(activeBabyCare.caregiverRotY);
            const cgSin = Math.sin(activeBabyCare.caregiverRotY);
            const fwd = 0.285 * activeBabyCare.caregiverScale;
            const lat = (isNewborn ? 0.19 : 0.225) - Math.sin(activeBabyCare.caregiverSwayZ) * 0.45;
            posX = activeBabyCare.caregiverX + lat * cgCos + fwd * cgSin;
            posZ = activeBabyCare.caregiverZ - lat * cgSin + fwd * cgCos;
            posY =
              activeBabyCare.caregiverY +
              activeBabyCare.caregiverBodyY +
              0.92 * activeBabyCare.caregiverScale;
            rotY = activeBabyCare.caregiverRotY + Math.PI / 2;
            liePitch = -Math.PI / 2 + (activeBabyCare.kind === 'rock' ? 0.2 : 0.34);
          } else if (activeBabyCare && activeBabyCare.kind === 'tummy_time') {
            // Belly-down on the floor facing the kneeling caregiver
            posX = activeBabyCare.caregiverX + Math.sin(activeBabyCare.caregiverRotY) * 0.6;
            posZ = activeBabyCare.caregiverZ + Math.cos(activeBabyCare.caregiverRotY) * 0.6;
            posY = 0.078;
            rotY = activeBabyCare.caregiverRotY + Math.PI;
            liePitch = Math.PI / 2 - 0.1;
          } else if (
            isNewborn ||
            !canInfantCrawl ||
            anim === 'sleep' ||
            activeBabyCare?.kind === 'diaper' ||
            activeBabyCare?.kind === 'crib_rock' ||
            activeBabyCare?.kind === 'smile' ||
            activeBabyCare?.kind === 'coo' ||
            sim.needs.energy < 42 ||
            // A crawler that stops right by its crib climbs back in; one that stops elsewhere
            // stays on the floor (it used to snap across the room into the crib)
            (!isMoving &&
              !!homeCrib &&
              (() => {
                const cfp = getFurnitureFootprint(homeCrib.catalogId, homeCrib.gridX, homeCrib.gridZ, homeCrib.rotation);
                return Math.hypot(homeCrib.gridX + cfp.w / 2 - sim.x, homeCrib.gridZ + cfp.d / 2 - sim.z) < 1.4;
              })())
          ) {
            // Newborns and pre-crawling infants (or resting infants) lie cozily in their crib/bassinet
            // with their head resting cleanly ON TOP of the crib pillow!
            if (homeCrib) {
              isLyingInCrib = true;
              const isBassinet = homeCrib.catalogId === 'baby_bassinet';
              const cribAlpha = 0.08;
              const sinA = Math.sin(cribAlpha);
              const cosA = Math.cos(cribAlpha);
              const cribHeadLift = 0.024;
              const pillowTopY = isBassinet ? 0.5625 : 0.46;
              const pillowX = isBassinet ? -0.24 : -0.26;
              const targetHeadY = pillowTopY + headRadiusWorld * 0.86;
              const ly = targetHeadY - (headLocalY * sinA + cribHeadLift * cosA) * simHeightScale;
              const lx = pillowX - (-headLocalY * cosA + cribHeadLift * sinA) * simHeightScale;
              const lz = isBassinet ? 0 : 0.055;
              mountToFurnLocal(homeCrib, lx, ly, lz, Math.PI / 2);
              liePitch = -Math.PI / 2 + cribAlpha;
              sleepHeadLiftZ = cribHeadLift;
              isSleepingOnPillow = true;
            } else {
              // Fallback cozy lie-down if no crib is placed yet (never standing upright as a mini-adult!)
              posY = 0.078;
              liePitch = -Math.PI / 2;
            }
          } else {
            // Crawling infant moving across the floor!
            posY = 0.15;
            liePitch = Math.PI / 2 - 0.05;
          }
        } else if (activeFurn) {
          const cid = activeFurn.catalogId;
          const fp = getFurnitureFootprint(cid, activeFurn.gridX, activeFurn.gridZ, activeFurn.rotation);
          const fRot = (activeFurn.rotation * Math.PI) / 2;
          const cosR = Math.cos(fRot);
          const sinR = Math.sin(fRot);
          const offX = sim.x - (activeFurn.gridX + fp.w / 2 + (activeFurn.off?.x ?? 0));
          const offZ = sim.z - (activeFurn.gridZ + fp.d / 2 + (activeFurn.off?.z ?? 0));
          // Where the Sim came from, seen from the furniture (+z = its front)
          const ax = offX * cosR - offZ * sinR;
          const az = offX * sinR + offZ * cosR;
          const turned = activeFurn.rotation % 2 === 1;
          const hw = (turned ? fp.d : fp.w) / 2;
          const hd = (turned ? fp.w : fp.d) / 2;
          const isBedLike = cid.startsWith('bed_');
          busyFurniture.set(activeFurn.instanceId, kind);
          if (/^(warm_|roast_|fry_|comfort_)/.test(sim.currentAction?.id ?? '')) warmedAt.add(activeFurn.instanceId);
          if ((isWater(cid) || isPoolThing(cid)) && !sim.currentAction?.id.startsWith('craft_')) {
            const pool = poolOf(p.house, activeFurn);
            if (pool) swumIn.add(pool.instanceId);
          }

          // The first place nobody else has taken
          const takeSlot = (id: string, count: number) => {
            if (entry.slot?.id === id) return entry.slot.n;
            const taken = new Set<number>();
            for (const o of so.simMap.values()) if (o !== entry && o.slot?.id === id) taken.add(o.slot.n);
            let n = 0;
            while (n < count && taken.has(n)) n++;
            entry.slot = { id, n };
            return n;
          };
          const sitAt = (furn: typeof activeFurn, st: Seat) => {
            // Shorter legs: sit closer to the edge, so the knees still bend over it
            const fwd = st.wide ? 0 : 0.35 * (1 - simHeightScale) * (st.table ? 0.5 : 1);
            mountToFurnLocal(furn, st.x + Math.sin(st.rot) * fwd, 0, st.z + Math.cos(st.rot) * fwd, st.rot);
            seat = st;
          };
          const bedEdge = (): Seat => {
            const top = cid === 'bed_child' ? 0.45 : cid === 'bed_single' ? 0.54 : 0.59;
            const side = Math.sign(ax) || 1;
            return Math.abs(ax) > hw - 0.05
              ? { x: side * (hw - 0.18), z: 0.2, top, rot: (side * Math.PI) / 2 }
              : { x: Math.max(-hw + 0.45, Math.min(hw - 0.45, ax)), z: hd - 0.2, top, rot: 0 };
          };

          if (anim === 'sleep' && isBedLike && since < 0.9) {
            // First sits down on the edge, then lies down
            sitAt(activeFurn, bedEdge());
            kind = 'sit';
          } else if (anim === 'sleep' && (cid === 'bed_double' || cid === 'bed_queen')) {
            // Tucked cozily INSIDE bed on mattress sheet, head cleanly ON TOP of pillow, body under duvet!
            if (since > 1.7) sleepingBedIds.add(activeFurn.instanceId);
            const half = takeSlot(activeFurn.instanceId, 2) === 0 ? 1 : -1;
            // Alone: the nearer half. Two: one each
            if (entry.bedSide === undefined) entry.bedSide = Math.abs(ax) > hw - 0.05 ? Math.sign(ax) : half;
            for (const o of so.simMap.values()) {
              if (o !== entry && o.slot?.id === activeFurn.instanceId && o.bedSide === entry.bedSide && entry.slot!.n > o.slot.n) entry.bedSide = -entry.bedSide;
            }
            mountSleepingOnBed(entry.bedSide * 0.44, 0.645, -0.58);
          } else if (anim === 'sleep' && cid === 'bed_single') {
            if (since > 1.7) sleepingBedIds.add(activeFurn.instanceId);
            mountSleepingOnBed(0, 0.61, -0.6);
          } else if (anim === 'sleep' && cid === 'bed_child') {
            if (since > 1.7) sleepingBedIds.add(activeFurn.instanceId);
            mountSleepingOnBed(0, 0.515, -0.58);
          } else if (anim === 'sleep' && (cid === 'baby_crib' || cid === 'baby_bassinet')) {
            // A toddler napping in the crib: lie along the crib with the head on its pillow
            // (same geometry as the infant crib pose above)
            const cribAlpha = 0.08;
            const sinA = Math.sin(cribAlpha);
            const cosA = Math.cos(cribAlpha);
            const isBassinet = cid === 'baby_bassinet';
            const cribHeadLift = 0.024;
            const targetHeadY = (isBassinet ? 0.5625 : 0.46) + headRadiusWorld * 0.86;
            const ly = targetHeadY - (headLocalY * sinA + cribHeadLift * cosA) * simHeightScale;
            // head close to the headboard: a toddler is almost as long as the crib
            const lx =
              (isBassinet ? -0.27 : -0.31) - (-headLocalY * cosA + cribHeadLift * sinA) * simHeightScale;
            mountLocal(lx, ly, isBassinet ? 0 : 0.055, Math.PI / 2);
            liePitch = -Math.PI / 2 + cribAlpha;
            sleepHeadLiftZ = cribHeadLift;
            isSleepingOnPillow = true;
            curlLegsInCrib = true;
          } else if (anim === 'sleep' && cid === 'beach_towel') {
            mountLocal(0, 0.115 * simHeightScale, -0.7 + headLocalY * simHeightScale, 0);
            liePitch = -Math.PI / 2 + 0.03;
          } else if (anim === 'sleep' && cid === 'sun_lounger') {
            const louAlpha = 0.24;
            const sinA = Math.sin(louAlpha);
            const cosA = Math.cos(louAlpha);
            const targetHeadY = 0.61 + headRadiusWorld * 0.82;
            const ly = targetHeadY - (headLocalY * sinA + baseHeadZ * cosA) * simHeightScale;
            const lz = -0.54 - (-headLocalY * cosA + baseHeadZ * sinA) * simHeightScale;
            mountLocal(0, ly, lz, 0);
            liePitch = -Math.PI / 2 + louAlpha;
          } else if (anim === 'sleep' && (cid === 'sofa_modern' || cid === 'sofa_lshape')) {
            const sofaAlpha = 0.08;
            const sinA = Math.sin(sofaAlpha);
            const cosA = Math.cos(sofaAlpha);
            const targetHeadY = 0.48 + headRadiusWorld * 0.85;
            const ly = targetHeadY - (headLocalY * sinA + baseHeadZ * cosA) * simHeightScale;
            // With rotOffset = -Math.PI/2, head points toward +X (couch pillow side)
            const lx = 0.66 - (headLocalY * cosA - baseHeadZ * sinA) * simHeightScale;
            mountLocal(lx, ly, cid === 'sofa_lshape' ? -0.46 : 0.06, -Math.PI / 2);
            liePitch = -Math.PI / 2 + sofaAlpha;
          } else if (kind === 'bath') {
            // Small ones sit higher, so the head stays out of the water
            const tub: Seat = { x: -0.2, z: 0, top: 0.14 + 0.34 * (1 - simHeightScale), rot: Math.PI / 2 };
            sitAt(activeFurn, tub);
            mountLocal(tub.x, 0, 0, tub.rot);
          } else if (kind === 'shower' && cid === 'shower_cabin') {
            mountLocal(0, 0.1, -0.02, 0);
          } else if (isWater(cid) || isPoolThing(cid)) {
            // See below: the way into the water
          } else if (cid === 'treadmill_pro') {
            mountLocal(0, 0.135, 0.02, Math.PI);
          } else if (CATALOG_MAP[cid]?.isWalkable && !isTv(cid)) {
            // Two yoga mats side by side: everybody on the one they walked to
            const turn = (activeFurn.rotation * Math.PI) / 2;
            const side = (sim.x - activeFurn.gridX - fp.w / 2) * Math.cos(turn) - (sim.z - activeFurn.gridZ - fp.d / 2) * Math.sin(turn);
            const matX = cid === 'rug_woven' ? (side < 0 ? -0.47 : 0.47) : 0;
            if (kind !== 'pushups') mountLocal(matX, 0.03, 0, 0);
            else {
              pushDown = 0.5 - 0.5 * Math.cos(elapsed * 2.6);
              mountLocal(matX, 0.08 * simHeightScale, -0.62 * simHeightScale, 0);
              liePitch = Math.PI / 2 - (0.34 - 0.22 * pushDown);
            }
          } else {
            const work = workSpot(cid);
            const own = SEATS[cid];
            if (sitsDown(kind, cid)) {
              const n = own ? takeSlot(activeFurn.instanceId, own.length) : 0;
              if (own?.[n]) sitAt(activeFurn, seatsUnder(p.house.furniture, activeFurn, own)[n]);
              else if (isBedLike) sitAt(activeFurn, bedEdge());
              else if (cid.includes('table') || cid === 'kitchen_counter' || isOpenDesk(cid)) {
                // A table without a seat of its own: a chair that stands next to it
                let best: { furn: typeof activeFurn; d: number } | null = null;
                const atDesk = isOpenDesk(cid) ? chairsAt(p.house.furniture, activeFurn.instanceId) : null;
                // The chair before the computer that is used
                const screenX = atDesk && usedFurn !== activeFurn ? usedFurn?.on?.x : undefined;
                for (const c of p.house.furniture) {
                  if (atDesk && !atDesk.includes(c.instanceId)) continue;
                  if (!LOOSE_CHAIRS.has(c.catalogId)) continue;
                  const dx = c.gridX + 0.5 - (activeFurn.gridX + fp.w / 2 + (activeFurn.off?.x ?? 0));
                  const dz = c.gridZ + 0.5 - (activeFurn.gridZ + fp.d / 2 + (activeFurn.off?.z ?? 0));
                  if (Math.abs(dx) > fp.w / 2 + 0.6 || Math.abs(dz) > fp.d / 2 + 0.6) continue;
                  let used = false;
                  for (const o of so.simMap.values()) if (o !== entry && o.slot?.id === c.instanceId) used = true;
                  const d = screenX !== undefined ? Math.abs(seatX(p.house.furniture, activeFurn, c.instanceId) - screenX) : Math.hypot(c.gridX + 0.5 - sim.x, c.gridZ + 0.5 - sim.z);
                  if (!used && (!best || d < best.d)) best = { furn: c, d };
                }
                if (best) {
                  entry.slot = { id: best.furn.instanceId, n: 0 };
                  const st = SEATS[best.furn.catalogId][0];
                  sitAt(best.furn, st);
                  const toTable = Math.atan2(activeFurn.gridX + fp.w / 2 + (activeFurn.off?.x ?? 0) - posX, activeFurn.gridZ + fp.d / 2 + (activeFurn.off?.z ?? 0) - posZ) - rotY;
                  if (Math.cos(toTable) > 0.35) seat = { ...st, table: work.y };
                }
              }
            }
            if (!seat) {
              let atFront = false;
              // Standing (or down on the floor) in front of it, close enough to reach
              const near = Math.max(Math.abs(ax) - hw, Math.abs(az) - hd) < 1.1;
              const stands = near && !keepsPlace(kind) && !isTv(cid);
              const place = stands ? workPlace(p.house, activeFurn, fp, sim, work.gap + (kind === 'blocks' ? 0.12 : 0)) : null;
              atFront = place ? !place.side && place.lz > 0 : az > 0;
              if (stands && CATALOG_MAP[cid]?.gaps && ax > 0 && az > 0) mountLocal(0.24, 0, 0.24, (-3 * Math.PI) / 4);
              else if (place) mountLocal(place.lx, 0, place.lz, place.face);
              else rotY = Math.atan2(-offX, -offZ);
              if (stands) workAhead = { y: work.y / simHeightScale, z: work.reach / simHeightScale };
              if (cid === 'easel_art') {
                easelTurn.set(activeFurn.instanceId, rotY + Math.PI);
                const size = activeFurn.easelState?.size;
                canvasY = 0.8 + 0.41 * (size === 'large' ? 1.36 : size === 'small' ? 0.62 : 1);
              }
              if (cid === 'kitchen_stove' && atFront) {
                panAhead = { x: 0.22 / simHeightScale, y: 1.0 / simHeightScale, z: (hd + work.gap - 0.18) / simHeightScale };
              }
            }
          }

          // When sitting on a sofa/armchair watching the TV, gently turn head toward the TV!
          if (lookAtFurn) {
            const tvFp = getFurnitureFootprint(
              lookAtFurn.catalogId,
              lookAtFurn.gridX,
              lookAtFurn.gridZ,
              lookAtFurn.rotation
            );
            const tvX = lookAtFurn.gridX + tvFp.w / 2 + (lookAtFurn.off?.x ?? 0);
            const tvZ = lookAtFurn.gridZ + tvFp.d / 2 + (lookAtFurn.off?.z ?? 0);
            const desiredAngle = Math.atan2(tvX - posX, tvZ - posZ);
            let relYaw = desiredAngle - rotY;
            while (relYaw > Math.PI) relYaw -= Math.PI * 2;
            while (relYaw < -Math.PI) relYaw += Math.PI * 2;
            headYawTarget = Math.max(-0.85, Math.min(0.85, relYaw));
          }
        } else if (!isMoving && sim.currentAction?.hobbyKind === 'baby_care' && sim.currentAction.targetSimId) {
          const targetBaby = p.sims.find((s) => s.id === sim.currentAction?.targetSimId);
          if (targetBaby) {
            rotY = Math.atan2(targetBaby.x - sim.x, targetBaby.z - sim.z);
          }
        }

        // Whoever looks after somebody ill faces them, and the patient the doctor
        const nurse = !isMoving && /^(ill_give_|ill_exam|doctor_exam)/.test(sim.currentAction?.id ?? '') ? p.sims.find((o) => o.id === sim.currentAction!.targetSimId) : undefined;
        if (nurse && !seat) {
          const dx = nurse.x - sim.x;
          const dz = nurse.z - sim.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.05) rotY = Math.atan2(dx, dz);
          // Within reach, but not on top of each other
          if (d > 0.05 && d < 2 && !/^ill_exam/.test(sim.currentAction!.id)) {
            posX += (dx / d) * (d - 0.72);
            posZ += (dz / d) * (d - 0.72);
          }
        }

        // How this conversation goes, or how it is taken
        const feels = !isBabyStage && sim.appearance.ageGroup !== 'toddler';
        const talk = sim.currentAction?.socialPayload;
        const manner = !feels || isMoving ? undefined : reaction ? reaction.manner : talk ? mannerOf(talk.defId ?? sim.currentAction!.id, false) : undefined;
        // Friends come close for a hug or a kiss
        if (!isMoving && (kind === 'snowball' || kind === 'waterball')) {
          const mate = p.sims.find((o) => o.id === sim.currentAction?.targetSimId);
          if (mate) rotY = Math.atan2(mate.x - sim.x, mate.z - sim.z);
        }
        const snow = !isMoving && sim.currentAction?.snow;
        if (snow && kind !== 'snowangel') rotY = Math.atan2(snow.x - sim.x, snow.z - sim.z);
        const partner = !isMoving && (/^(hug|kiss|backrub|slowdance|vows)$/.test(kind) || ((kind === 'talk' || kind === 'listen') && (manner === 'unload' || manner === 'console'))) ? p.sims.find((o) => o.id === partnerId) : undefined;
        if (partner) {
          const dx = partner.x - sim.x;
          const dz = partner.z - sim.z;
          const d = Math.hypot(dx, dz);
          if (d > 0.05 && d < 2) {
            const small = partner.appearance.ageGroup === 'toddler' || partner.appearance.ageGroup === 'child';
            const want = kind === 'hug' ? (manner && !(since > 6 && /^(sorry|forgive)$/.test(manner)) ? (/^(feelbelly|tender)$/.test(manner) ? 0.68 : 0.8) : small ? 0.36 : 0.3) : kind === 'talk' ? 0.62 : kind === 'vows' ? 0.66 : 0.38;
            // The one who does it walks up; two of them share the way
            const step = Math.max(0, d - want) * (reaction ? 0 : together ? 0.5 : 1);
            posX += (dx / d) * step;
            posZ += (dz / d) * step;
            rotY = Math.atan2(dx, dz);
            if (together && kind === 'slowdance') {
              // Round and round each other
              const turn = elapsed * 0.55 + (sim.id < partner.id ? 0 : Math.PI);
              posX = (sim.x + partner.x) / 2 + Math.sin(turn) * want * 0.5;
              posZ = (sim.z + partner.z) / 2 + Math.cos(turn) * want * 0.5;
              rotY = turn + Math.PI;
            }
          }
        }

        // Turns the back for a massage
        if (kind === 'relaxing') rotY += Math.PI;

        // At the pool: in with a hop, whatever goes on in the water, and out over the rim again
        let water: PoolPlace | undefined;
        let poolT = 0;
        let onSlide = false;
        {
          const pool = activeFurn && POOL_KINDS.test(kind) ? poolOf(p.house, activeFurn) : undefined;
          const pace = WATER_PACE[p.speed] || 1;
          const key = pool ? `${sim.currentAction?.id}|${pool.gridX},${pool.gridZ},${Object.keys(shapeOf(pool)).length}` : '';
          if (entry.trip && entry.trip.key !== key) {
            // Somewhere else to go: first out of the water
            entry.leftAt ??= { t: 0, x: entry.vx, z: entry.vz };
            const l = entry.leftAt;
            const { gate } = entry.trip;
            const far = Math.hypot(gate.x - l.x, gate.z - l.z);
            const swim = far > 1.1 ? Math.min(BACK_TO_EDGE, far / 1.2) : 0;
            l.t += safeDt * pace;
            const u = (l.t - swim) / CLIMB;
            if (!entry.wet || u >= 1 || awayOffLot) {
              entry.trip = undefined;
              entry.leftAt = undefined;
              entry.wet = false;
            } else if (u < 0) {
              const k = 1 + (u * CLIMB) / swim;
              const rot = Math.atan2(gate.x - l.x, gate.z - l.z);
              water = { x: l.x + (gate.x - l.x) * k, y: WATER_Y - 0.247, z: l.z + (gate.z - l.z) * k, rot, pitch: Math.PI / 2 - 0.2, pose: 'swim', phase: 0, exact: false };
            } else water = climbOut(entry.trip, u, simHeightScale);
          }
          if (pool && !entry.trip) {
            const mates: Trip[] = [];
            for (const o of so.simMap.values()) if (o !== entry && o.trip) mates.push(o.trip);
            entry.trip = startTrip(kind, key, pool, activeFurn!, sim, mates);
            // Somebody who was at it before the game was opened is in the water already
            entry.tripT = since > 50 ? 60 : 0;
            entry.leftAt = undefined;
          }
          if (pool && entry.trip?.key === key) {
            entry.tripT += safeDt * pace;
            poolT = entry.tripT;
            let look: { x: number; z: number } | undefined;
            for (const o of so.simMap.values())
              if (o !== entry && o.wet && o.trip?.pool === pool.instanceId && Math.hypot(o.vx - entry.vx, o.vz - entry.vz) < 3.5) look = { x: o.vx, z: o.vz };
            water = poolPlace(entry.trip, poolT, simHeightScale, simIdx * 1.37, look);
          }
          if (water) {
            posX = water.x;
            posY = water.y;
            posZ = water.z;
            rotY = water.rot;
            liePitch = water.pitch;
            kind = water.pose;
            entry.wet = !/^(poolready|poolsit|climbstep|walk|idle|skate)$/.test(kind) && !(kind === 'climbout' && water.phase > 0.8);
            const s = water.splash;
            if (s && s.no !== entry.trip?.splashed && entry.trip) {
              entry.trip.splashed = s.no;
              splashes.splash(s.x, s.z, s.power * (0.55 + 0.45 * simHeightScale), s.dir);
            }
            // Rings run over the water from whoever moves in it
            const beat = Math.floor((elapsed + simIdx * 0.4) / 0.9);
            if (entry.wet && beat !== entry.rippled && /^(tread|swim|ringfloat|climbout)$/.test(kind)) {
              entry.rippled = beat;
              const ahead = kind === 'swim' ? 1.2 * simHeightScale : 0;
              splashes.ripple(entry.vx + Math.sin(rotY) * ahead, entry.vz + Math.cos(rotY) * ahead, 0.55 + 0.25 * simHeightScale);
            }
          }
          if (water?.mattress && !entry.mattress) {
            entry.mattress = buildMattress(simIdx % 2 ? '#f472b6' : '#fbbf24');
            simGroup.add(entry.mattress);
          }
          if (entry.mattress) {
            entry.mattress.visible = Boolean(water?.mattress);
            if (water?.mattress) {
              entry.mattress.position.set(water.mattress.x, WATER_Y + 0.05 + Math.sin(elapsed * 1.2 + simIdx * 1.37) * 0.012, water.mattress.z);
              entry.mattress.rotation.y = water.mattress.rot;
            }
          }
        }

        // Playground slide: up the ladder, down, and round to the ladder again
        if (kind === 'kidslide' && activeFurn && !isMoving) {
          const at = kidSlidePlace(elapsed + simIdx * 2.3);
          mountToFurnLocal(activeFurn, at.x, at.y, at.z, at.rot);
          water = { x: posX, y: posY, z: posZ, rot: rotY, pitch: at.pitch, pose: at.pose, phase: at.phase, exact: at.exact };
          liePitch = at.pitch;
          kind = at.pose;
          onSlide = true;
        }

        // Asleep with no bed under them: flat on the floor
        if (!isMoving && !activeFurn && !isBabyStage && anim === 'sleep') {
          liePitch = -Math.PI / 2;
          posY = 0.19 * simHeightScale;
        }

        // In the snow on the back, the middle of the body on the middle of the picture
        if (!isMoving && kind === 'snowangel' && sim.currentAction?.snow) {
          const { x, z, rot = 0 } = sim.currentAction.snow;
          rotY = rot;
          posX = x + Math.sin(rot) * 0.78 * simHeightScale;
          posZ = z + Math.cos(rot) * 0.78 * simHeightScale;
          posY = 0.13 * simHeightScale;
          liePitch = -Math.PI / 2;
        }

        // Over the head of the stairs: the same place, now counted on the other floor
        if (entry.inited && isUp(posX) !== isUp(entry.vx) && Math.abs(flat(posX) - flat(entry.vx)) < 2.4) {
          const by = isUp(posX) ? 1 : -1;
          entry.vx += by * UP_DX;
          entry.vy -= by * UP_Y;
        }

        // Room for everybody: those who hold each other are the only ones this close
        {
          const alone = isBabyStage || isHeldInArms || isLyingInCrib || awayOffLot;
          const onFloor = !seat && !activeFurn && Math.abs(liePitch) > 1;
          const body: Body | undefined = alone
            ? undefined
            : {
                id: sim.id, x: posX, z: posZ, r: (onFloor ? 0.4 : 0.29) * (simHeightScale < 0.8 ? 0.85 : 1),
                fixed: Boolean(seat || water || kind === 'snowangel' || partner || (activeFurn && !isMoving && Math.abs(liePitch) > 0.5) || (cidOnBelt && !isMoving) || posY > 0.2),
                walks: isMoving, busy: Boolean(activeFurn) && !isMoving,
              };
          if (body && !body.fixed) {
            const near: Body[] = [];
            for (const o of so.simMap.values()) {
              const b = o.body;
              if (o === entry || !b || o.hugs === sim.id || (b.fixed && b.busy && isMoving && Math.hypot(b.x - posX, b.z - posZ) > 0.45)) continue;
              if (Math.abs(b.x - posX) < 1 && Math.abs(b.z - posZ) < 1) near.push(b);
            }
            if (near.length) {
              const at = elbowRoom(body, isMoving ? rotY : entry.vRotY, near, (a, b) => {
                if (navFor?.house !== p.house) navFor = { house: p.house, nav: buildNavGrid(p.house) };
                const [ax, az, bx, bz] = [Math.floor(a.x), Math.floor(a.z), Math.floor(b.x), Math.floor(b.z)];
                if (ax === bx && az === bz) return true;
                if (!isCellWalkable(navFor.nav, bx, bz)) return false;
                if (Math.abs(ax - bx) + Math.abs(az - bz) === 1 ? !canCrossOrthogonal(navFor.nav, ax, az, bx, bz) : true) return false;
                return openBetween(p.house, a, b);
              });
              posX = at.x;
              posZ = at.z;
            }
          }
          entry.body = body;
          entry.hugs = partner?.id;
        }

        // Smooth 60fps position, rotation & posture interpolation (eliminates 10Hz stepping!)
        const prevVx = entry.vx;
        const prevVz = entry.vz;
        const jumpDist = Math.hypot(posX - entry.vx, posZ - entry.vz);
        if (!entry.inited || (jumpDist > 2.4 && !water)) {
          entry.vx = posX;
          entry.vy = posY;
          entry.vz = posZ;
          entry.vRotY = rotY;
          entry.vPitch = liePitch;
          entry.inited = true;
        } else {
          // Settling down and getting up take a moment
          const posRate = isHeldInArms ? 28 : water ? (water.exact ? 24 : 7) : isMoving ? (4.5 + 7 * Math.min(1, since / 0.5)) * Math.max(1, p.speed) : 5.5;
          const posAlpha = 1 - Math.exp(-safeDt * posRate);
          entry.vx += (posX - entry.vx) * posAlpha;
          entry.vy += (posY - entry.vy) * posAlpha;
          entry.vz += (posZ - entry.vz) * posAlpha;

          let rDiff = rotY - entry.vRotY;
          while (rDiff > Math.PI) rDiff -= Math.PI * 2;
          while (rDiff < -Math.PI) rDiff += Math.PI * 2;
          entry.vRotY += rDiff * (1 - Math.exp(-safeDt * (isHeldInArms ? 26 : isMoving || water ? 9 : 7)));
          entry.vPitch += (liePitch - entry.vPitch) * (1 - Math.exp(-safeDt * (isHeldInArms ? 22 : kind === 'pushups' ? 16 : water?.exact ? 20 : 6)));
        }

        const horizSpeed = Math.hypot(entry.vx - prevVx, entry.vz - prevVz) / Math.max(0.001, dt);
        const stepping = !isHeldInArms && !isLyingInCrib && !seat && Math.abs(liePitch) < 0.5;
        const visualWalking = water ? kind === 'walk' : isMoving || (stepping && horizSpeed > 0.25);
        const beltSpeed = cidOnBelt ? (kind === 'belt_run' ? 3.9 : kind === 'belt_walk' ? 1.5 : 0) : 0;
        entry.pace += ((beltSpeed || horizSpeed / simHeightScale) - entry.pace) * (1 - Math.exp(-safeDt * 7));
        const targetWalkBlend = beltSpeed ? 1 : visualWalking ? Math.min(1, entry.pace / 1.1) : 0;
        entry.walkBlend += (targetWalkBlend - entry.walkBlend) * (1 - Math.exp(-safeDt * 9));
        if (entry.walkBlend > 0.02) {
          // One cycle of steps for every stride of ground covered: the feet do not slide
          const covered = beltSpeed ? beltSpeed * safeDt : (horizSpeed / simHeightScale) * dt;
          entry.walkPhase = (entry.walkPhase + covered / strideOf(entry.pace)) % 1000;
        }

        // Swing and rocking horse carry their rider along
        const rideAngle =
          seat && activeFurn && (kind === 'swing' || kind === 'ride')
            ? ((so.furnitureMap.get(activeFurn.instanceId)?.group.userData.rideAngle as number | undefined) ?? 0)
            : 0;
        let rideY = 0;
        let rideAhead = 0;
        if (rideAngle && kind === 'swing') {
          const y0 = entry.vy - 0.032 - SWING_PIVOT_Y;
          const z0 = seat!.z;
          rideY = y0 * Math.cos(rideAngle) - z0 * Math.sin(rideAngle) - y0;
          rideAhead = y0 * Math.sin(rideAngle) + z0 * Math.cos(rideAngle) - z0;
        }
        if (since > 0.5 && seat && activeFurn && (kind === 'swing' || kind === 'ride')) riddenIds.add(activeFurn.instanceId);

        rig.root.position.set(entry.vx + Math.sin(entry.vRotY) * rideAhead, entry.vy + rideY, entry.vz + Math.cos(entry.vRotY) * rideAhead);
        const storey = isUp(entry.vx) ? simUp : simGroup;
        if (rig.root.parent !== storey) storey.add(rig.root);
        rig.root.rotation.y = entry.vRotY;
        rig.bodyGroup.rotation.x = entry.vPitch + (kind === 'ride' ? -rideAngle : rideAngle);

        // Show/hide hand-held food, ingredient & baby bottle props
        const carryProp = sim.carryingProp ?? sim.currentAction?.carryProp ?? 'none';
        const carryColor = sim.carryingColor ?? sim.currentAction?.carryColor ?? '#f59e0b';
        const isDoingBabyCare =
          !isMoving && sim.currentAction?.hobbyKind === 'baby_care' && Boolean(sim.currentAction.targetSimId);
        const careKind = isDoingBabyCare ? sim.currentAction?.babyCareKind ?? 'coo' : null;
        const isBottleFeeding = careKind === 'feed' || careKind === 'first_food';
        rig.babyBottle.visible = isBottleFeeding;
        if (carryProp === 'plate') {
          (rig.heldPlateFood.material as THREE.MeshStandardMaterial).color.set(carryColor);
        }

        // Peaceful deep sleep cycle: rests calmly on one side for ~30-44s, then smoothly turns (~3.6s) to the other side
        const isSimSleeping = isBabyStage
          ? (isLyingInCrib || liePitch < -0.5) &&
            (anim === 'sleep' || sim.needs.energy < 32) &&
            !activeBabyCare
          : anim === 'sleep';
        const halfCycleDur = 30 + (simIdx % 3) * 7;
        const turnDur = 3.6;
        const cycleT = (elapsed + simIdx * 13.7) % (halfCycleDur * 2);
        let sleepSide = -1;
        let sleepTurnVel = 0;
        if (isSimSleeping) {
          if (cycleT < turnDur) {
            const u = cycleT / turnDur;
            sleepSide = -1 + 2 * (u * u * (3 - 2 * u));
            sleepTurnVel = Math.sin(u * Math.PI);
          } else if (cycleT < halfCycleDur) {
            sleepSide = 1;
          } else if (cycleT < halfCycleDur + turnDur) {
            const u = (cycleT - halfCycleDur) / turnDur;
            sleepSide = 1 - 2 * (u * u * (3 - 2 * u));
            sleepTurnVel = Math.sin(u * Math.PI);
          } else {
            sleepSide = -1;
          }
        }
        const sleepTurn = isSimSleeping ? sleepSide : 0;
        const sleepBreath = Math.sin(elapsed * 1.25 + simIdx * 1.1);

        if (isBabyStage) {
          kind = isHeldInArms
            ? 'baby_arms'
            : activeBabyCare?.kind === 'tummy_time'
            ? 'baby_tummy'
            : isLyingInCrib || liePitch < -0.5
            ? isSimSleeping
              ? 'baby_asleep'
              : 'baby_awake'
            : 'baby_crawl';
        } else if (crawling) {
          kind = 'baby_crawl';
        } else if (careKind && p.sims.find((o) => o.id === sim.currentAction?.targetSimId)?.appearance.ageGroup === 'toddler') {
          kind = 'helplittle';
        } else if (careKind) {
          kind =
            careKind === 'feed' || careKind === 'first_food'
              ? 'care_feed'
              : careKind === 'rock'
              ? 'care_rock'
              : careKind === 'diaper'
              ? 'care_crib'
              : careKind === 'crib_rock'
              ? 'care_cribrock'
              : careKind === 'tummy_time'
              ? 'care_tummy'
              : 'care_coo';
          if (careKind === 'crib_rock') {
            if (activeFurn) {
              rockingCribIds.add(activeFurn.instanceId);
            } else {
              const targetBabyObj = p.sims.find((o) => o.id === sim.currentAction?.targetSimId);
              const fallbackCrib = targetBabyObj && cotOf(p.house.furniture, p.sims, targetBabyObj);
              if (fallbackCrib) rockingCribIds.add(fallbackCrib.instanceId);
            }
          }
        } else if (!water && entry.walkBlend > 0.12 && !seat && Math.abs(liePitch) < 0.5) {
          kind = cidOnBelt ? kind : 'walk';
        }
        // Somebody who is ill coughs, sneezes or holds their belly now and then
        const ailing = sim.ill && !isSimSleeping ? ((elapsed + simIdx * 3.7) % 10) / 1.5 : 2;
        const outside = Boolean(so.indoor) && !so.indoor!.has(`${Math.floor(entry.vx)},${Math.floor(entry.vz)}`) && !awayOffLot;
        const umbrella = outside && weather === 'rain' && !little && !isBabyStage && !crawling && /^(walk|idle|talk|listen)$/.test(kind) && hasUmbrella(sim);
        const chilly = !isBabyStage && /^(walk|idle)$/.test(kind) && !sim.ill && !umbrella ? (sim.warm ?? 0) : 0;
        const suffers = (elapsed + simIdx * 2.9) % 7 < 2.2 ? Math.sin((((elapsed + simIdx * 2.9) % 7) / 2.2) * Math.PI) : 0;
        const throwPhase = kind === 'snowball' || kind === 'waterball' ? (elapsed / THROW.every + (sim.id < (sim.currentAction?.targetSimId ?? '') ? 0 : 0.5)) % 1 : undefined;
        if (outside && rig.root.visible) {
          const head = 1.5 * simHeightScale;
          const look = [Math.sin(entry.vRotY), Math.cos(entry.vRotY)];
          if (isFrosty(sky) && /^(walk|idle|talk|listen)$/.test(kind)) {
            const breath = ((elapsed + simIdx * 1.3) % 3.4) / 1.5;
            if (breath < 1) fxFrame.breaths.push({ x: entry.vx + look[0] * (0.16 + 0.22 * breath), y: head, z: entry.vz + look[1] * (0.16 + 0.22 * breath), u: breath });
          }
          const mate = throwPhase !== undefined ? p.sims.find((o) => o.id === sim.currentAction?.targetSimId) : undefined;
          // Nobody throws at an empty place
          if (mate && /^(snow|water)ball_/.test(mate.currentAction?.id ?? '') && !mate.path?.length)
            fxFrame.throws.push({
              from: { x: entry.vx + look[0] * 0.3, y: 1.35 * simHeightScale, z: entry.vz + look[1] * 0.3 },
              to: { x: mate.x, y: 1.0 * (AGE_SCALE[mate.appearance.ageGroup ?? ''] ?? 1), z: mate.z },
              u: (throwPhase! - THROW.leaves) / THROW.flies,
              water: kind === 'waterball',
            });
          if (kind === 'jump' && sim.currentAction?.id.startsWith('puddle_')) fxFrame.splashes.push({ x: entry.vx, z: entry.vz, since: (((elapsed * 1.35 + 0.16) % 1) / 1.35) });
        }
        const ail = Math.abs(chilly) >= 50 && suffers > 0 ? { kind: chilly < 0 ? ('shiver' as const) : ('hot' as const), u: suffers } : ailing < 1 ? { kind: sim.ill!.id === 'tummy' ? ('belly' as const) : ('cough' as const), u: Math.sin(ailing * Math.PI) } : undefined;
        if (rig.root.visible && !awayOffLot) {
          const cell = `${Math.floor(entry.vx)},${Math.floor(entry.vz)}`;
          const style = p.house.floorTiles[cell];
          const speaksTo = sim.currentAction?.socialPayload;
          sceneSound.sim({
            id: sim.id, x: entry.vx, z: entry.vz, kind, since,
            age: sim.appearance.ageGroup, gender: sim.appearance.gender,
            emotion: getSimEmotion(sim, simHoursNow).id,
            walk: entry.walkPhase, walking: entry.walkBlend > 0.3,
            floor: style ? floorSound(style) : weather === 'snow' || seasonOf(p.day ?? 1) === 'winter' ? 'snow' : 'grass',
            wet: Boolean(entry.wet), furnitureId: activeFurn?.instanceId, catalogId: activeFurn?.catalogId,
            ail: !ail || ail.kind === 'shiver' || ail.kind === 'hot' ? undefined : (ail.kind === 'belly' ? 'belly' : sim.ill!.id === 'cold' ? 'sneeze' : 'cough'),
            partner: speaksTo?.targetSimId, tone: speaksTo?.tone, skill: sim.skills.music?.level ?? 1,
            asleep: isSimSleeping, selected: sim.id === p.selectedSimId, visitor: sim.isVisitor,
            speech: little ? (sim.toddlerSkills?.talking?.level ?? 1) : undefined,
            unhappy: (isBabyStage || little) && !activeBabyCare && sim.currentAction?.hobbyKind !== 'toddler_lesson' && Math.min(sim.needs.hunger, sim.needs.hygiene, sim.needs.energy, sim.needs.social) < 35,
          });
        }
        const emo = getSimEmotion(sim, simHoursNow);
        // A new skill level or a sudden change of mood shows at once
        const levels = Object.values(sim.skills).reduce((n, k) => n + (k?.level ?? 1), 0);
        const was = entry.felt;
        if (was && feels && !isSimSleeping && rig.root.visible) {
          if (levels > was.levels) entry.burst = { kind: 'win', since: 0 };
          else if (emo.id !== was.mood && !entry.burst && elapsed - was.at > 6) entry.burst = { kind: emo.id, since: 0 };
        }
        if (!was || was.levels !== levels || was.mood !== emo.id) entry.felt = { levels, mood: emo.id, at: elapsed };
        if (entry.burst) {
          // Waits a little for free hands
          if (kind === 'idle' || entry.burst.since >= 0.001) entry.burst.since += safeDt;
          else entry.burst.waited = (entry.burst.waited ?? 0) + safeDt;
          if (entry.burst.since > BURST_S || (entry.burst.waited ?? 0) > 12 || !feels) entry.burst = undefined;
        }
        const pose = poseFor(kind, {
          manner,
          feel: feels ? emo.id : undefined,
          urge: !feels || sim.isVisitor ? undefined : sim.needs.bladder < 18 ? 'toilet' : sim.needs.energy < 25 ? 'tired' : sim.needs.hunger < 25 ? 'hungry' : undefined,
          burst: entry.burst && entry.burst.since > 0 ? { kind: entry.burst.kind, u: entry.burst.since / BURST_S } : undefined,
          ail,
          t: water && poolT ? poolT : elapsed,
          phase: throwPhase ?? water?.phase ?? (sim.currentAction?.snow ? Math.min(1, sim.currentAction.elapsedSec / sim.currentAction.durationSec) : undefined),
          umbrella,
          seed: simIdx * 1.37,
          scale: simHeightScale,
          since,
          seat,
          pan: panAhead,
          work: workAhead,
          walk: { phase: entry.walkPhase, speed: entry.pace, blend: entry.walkBlend },
          age: simAge,
          gendered: CLOTHES[worn.outfitStyle]?.leg === 0,
          watching: Boolean(lookAtFurn) || Boolean(activeBabyCare),
          carry: carryProp,
          sleep: { side: sleepTurn, turning: kind === 'pushups' ? pushDown : sleepTurnVel, breath: sleepBreath, curled: curlLegsInCrib },
          canvas: canvasY,
          other: partner ? (AGE_SCALE[partner.appearance.ageGroup ?? ''] ?? 1) / simHeightScale : 1,
          toddlerWalk: sim.toddlerSkills?.walking?.level ?? 1,
          mood: isBabyStage || sim.appearance.ageGroup === 'toddler' ? undefined : bearingOf(emo.id, sim.traits, sim.needs.energy),
        });
        applyPose(rig, pose, safeDt, { scale: simHeightScale, slowTurn: isSimSleeping });
        holdProp(rig, pose.prop, UMBRELLAS[simIdx % UMBRELLAS.length]);
        // Nobody goes to bed or into the bath with shoes on
        rig.footwear(
          activeFurn && sleepingBedIds.has(activeFurn.instanceId) && kind === 'sleep'
            ? 'hidden'
            : /^(bath|shower)$/.test(kind) || Boolean(water && !onSlide && kind !== 'skate') || (kind === 'sleep' && isSleepingOnPillow)
            ? 'bare'
            : 'shoes'
        );
        rig.swimwear(/^(bath|shower)$/.test(kind) || (Boolean(water) && !onSlide && kind !== 'skate'));
        layItem(rig, pose.item, pose.itemAt, carryColor);
        rig.held?.parts[0].getObjectByName('stream')?.scale.setScalar(pose.stream ? 0.9 + 0.1 * Math.sin(elapsed * 21) : 0.001);
        // What was carried here is put to use now
        const handsFree = !pose.prop && !pose.item;
        rig.heldIngredients.visible = carryProp === 'ingredients' && handsFree;
        rig.heldPlate.visible = carryProp === 'plate' && handsFree;

        // Publish active caregiver world state so held babies match arms & sway on this exact frame!
        if (isDoingBabyCare && careKind && sim.currentAction?.targetSimId && !isBabyStage) {
          activeBabyCareByBabyId.set(sim.currentAction.targetSimId, {
            kind: careKind,
            caregiverX: entry.vx,
            caregiverY: entry.vy,
            caregiverZ: entry.vz,
            caregiverRotY: entry.vRotY,
            caregiverBodyY: rig.bodyGroup.position.y,
            caregiverSwayZ: rig.bodyGroup.rotation.z,
            caregiverScale: simHeightScale,
            cribId: activeFurn?.instanceId,
          });
        }

        // Expressive real-time facial animations driven by Sim's current emotion & sleep state
        const isAwakeBlink = ((elapsed + simIdx * 1.73) % 4.3) < 0.13;
        const eyesClosed = isSimSleeping || pose.closeEyes || isAwakeBlink;
        rig.openEyes.visible = !eyesClosed;
        rig.closedEyes.visible = eyesClosed;

        const desiredHeadYaw = isSimSleeping
          ? sleepTurn * (isLyingInCrib ? 0.26 : 0.28)
          : (lookAtFurn ? headYawTarget : 0) + pose.headYaw;
        const desiredHeadPitch =
          isSleepingOnPillow || isSimSleeping
            ? (isSleepingOnPillow ? (isLyingInCrib ? 0.06 : 0.1) : 0.04) +
              (isSimSleeping ? sleepBreath * 0.01 + sleepTurnVel * 0.018 : 0)
            : pose.headPitch;
        const desiredHeadRoll = isSimSleeping ? -sleepTurn * (isLyingInCrib ? 0.06 : 0.09) : pose.headRoll;
        const desiredHeadZ = baseHeadZ + sleepHeadLiftZ;
        const headSleepDamp = isSimSleeping ? 1 - Math.exp(-safeDt * 2.4) : limbDamp;
        rig.headGroup.rotation.y += (desiredHeadYaw - rig.headGroup.rotation.y) * headSleepDamp;
        rig.headGroup.rotation.x += (desiredHeadPitch - rig.headGroup.rotation.x) * headSleepDamp;
        rig.headGroup.rotation.z += (desiredHeadRoll - rig.headGroup.rotation.z) * headSleepDamp;
        rig.headGroup.position.z += (desiredHeadZ - rig.headGroup.position.z) * limbDamp;
        const smiles = careKind === 'smile' || careKind === 'coo' || (isBabyStage && Boolean(activeBabyCare));
        entry.face = applyFace(rig, entry.face, {
          mood: smiles ? 'happy' : emo.id,
          asleep: isSimSleeping,
          kind,
          tired: sim.needs.energy < 20,
          speaking: sceneSound.mouth(sim.id),
          breath: sleepBreath,
          dt: safeDt,
          face: pose.face,
          partner: Boolean(partnerId),
        });

        const isSelected = sim.id === p.selectedSimId;
        // While a skill grows its bar takes the place of the little house
        const learning = p.practising?.some((x) => x.simId === sim.id) ?? false;
        rig.marker.visible = isSelected && !learning;
        if (isSelected || learning) {
          const mood = getSimMood(sim);
          const pMat = rig.marker.material as THREE.MeshPhysicalMaterial;
          pMat.color.set(mood.color);
          pMat.emissive.set(mood.color);
          rig.marker.rotation.y = elapsed * 1.9;
          const ag = sim.appearance.ageGroup ?? 'young_adult';
          const standingMarkerY =
            ag === 'newborn'
              ? 0.78
              : ag === 'infant'
              ? 0.88
              : ag === 'toddler'
              ? 1.24
              : ag === 'child'
              ? 1.62
              : ag === 'teen'
              ? 1.98
              : 2.16;
          // A swimmer's head is far ahead of the feet
          const swims = Boolean(water) && Math.abs(liePitch) > 0.5;
          rig.marker.position.z = swims ? Math.sign(liePitch) * 1.3 : 0;
          const baseMarkerY = swims
            ? 1.05 / simHeightScale
            : isHeldInArms
            ? 0.98
            : isLyingInCrib || Math.abs(liePitch) > 0.5
            ? 0.72
            : anim === 'sleep'
            ? 1.15
            : standingMarkerY + Math.min(0, rig.bodyGroup.position.y);
          rig.marker.position.y = baseMarkerY + Math.sin(elapsed * 3.2) * 0.075;
        }
      }

      // 7b. Toggle bed sleeping blankets, animate active TVs, lamp bulbs, cribs & real fixture-driven light pools!
      fixtureLightScratch.length = 0;
      const camTx = controls.target.x;
      const camTz = controls.target.z;
      const pushFixtureLight = (
        x: number,
        y: number,
        z: number,
        color: number,
        intensity: number,
        distance: number,
        decay: number,
        priority: number
      ) => {
        if (intensity <= 0.02) return;
        const lampUp = isUp(x);
        // Only the floor on view needs its lamps: the pool of lights is small
        if (lampUp ? !upper.visible : up2 && so.indoor?.has(`${Math.floor(x)},${Math.floor(z)}`)) return;
        if (lampUp) {
          x -= UP_DX;
          y += UP_Y;
        }
        const dx = x - camTx;
        const dz = z - camTz;
        fixtureLightScratch.push({
          x,
          y,
          z,
          color,
          intensity,
          distance,
          decay,
          priority,
          distSq: dx * dx + dz * dz,
        });
      };

      // Rooms with someone awake in them: automatic lamps there switch on after dark
      roomLightMask.update(p.house.walls, p.house.floorTiles);
      const awakeRooms = new Set<number>();
      for (const sim of p.sims) {
        const age = sim.appearance.ageGroup;
        if (age === 'newborn' || age === 'infant') continue;
        if (sim.currentAction?.animation === 'sleep') continue;
        const sEntry = so.simMap.get(sim.id);
        if (sEntry && !sEntry.rig.root.visible) continue; // away at work or school
        const sx = sEntry?.inited ? sEntry.vx : sim.x;
        const sz = sEntry?.inited ? sEntry.vz : sim.z;
        awakeRooms.add(roomLightMask.roomAt(sx, sz));
      }
      const lightFade = 1 - Math.exp(-Math.max(0, dt) * 5);

      for (const [fid, fEntry] of so.furnitureMap.entries()) {
        const ud = fEntry.group.userData;
        const furnObj = furnLookup(p.house.furniture).byId.get(fid ?? '');
        // How bright this fixture is: the night's lamp power, times its switch (auto, on or off)
        let lp = lampPower;
        if (furnObj && (SWITCHABLE_LIGHT_IDS.has(furnObj.catalogId) || POOL_LIGHT_IDS.has(furnObj.catalogId))) {
          const mode = furnObj.lightMode ?? 'auto';
          const target =
            mode === 'off'
              ? 0
              : mode === 'on' ||
                ALWAYS_ON_AT_NIGHT_IDS.has(furnObj.catalogId) ||
                (POOL_LIGHT_IDS.has(furnObj.catalogId)
                  ? swumIn.has(fid)
                  : awakeRooms.has(roomLightMask.roomAt(fEntry.group.position.x, fEntry.group.position.z)))
              ? 1
              : 0;
          const cur = (ud.lightOn as number | undefined) ?? target;
          const next = Math.abs(target - cur) < 0.002 ? target : cur + (target - cur) * lightFade;
          ud.lightOn = next;
          lp = next * (mode === 'on' ? Math.max(lampPower, 0.35) : lampPower);
        }
        if (furnObj && (furnObj.catalogId === 'baby_bassinet' || furnObj.catalogId === 'baby_crib')) {
          const isRocking = rockingCribIds.has(fid);
          const targetRockZ = isRocking ? Math.sin(elapsed * 3.8) * 0.048 : 0;
          fEntry.group.rotation.z += (targetRockZ - fEntry.group.rotation.z) * limbDamp;
        }
        const busy = busyFurniture.get(fid);
        // A fire burns when the player lit it, or while somebody warms up or roasts something at it
        let burning = 0;
        if (furnObj && FIRE_IDS.has(furnObj.catalogId)) {
          // At the lake somebody lights it every evening
          const target = furnObj.lightMode === 'on' || warmedAt.has(fid) || (poolCorners.beach && lampPower > 0.2) ? 1 : 0;
          const cur = (ud.burning as number | undefined) ?? target;
          burning = Math.abs(target - cur) < 0.01 ? target : cur + (target - cur) * lightFade * 0.5;
          ud.burning = burning;
          const fire = ud.fire as THREE.Group;
          fire.visible = burning > 0.02;
          if (furnObj.catalogId === 'camp_fire') fire.scale.setScalar(Math.max(0.02, burning));
          if (fire.visible)
            fire.children.forEach((m, i) => {
              if (m.userData.flame) m.scale.set(burning, burning * (1 + 0.16 * Math.sin(elapsed * (7 + i * 2.3) + i * 2)), burning);
            });
        }
        if (furnObj) {
          const { x, z } = fEntry.group.position;
          const c = furnObj.catalogId;
          if (c === 'garden_fountain') sceneSound.loop(`thing ${fid}`, 'fountain', 0.6, { x, z });
          else if (burning > 0.3) sceneSound.loop(`thing ${fid}`, 'fire', 0.7, { x, z });
          else if (c === 'bbq_grill' && busy) sceneSound.loop(`thing ${fid}`, 'fire', 0.5, { x, z });
          else if (activeTvIds.has(fid)) sceneSound.tv(fid, { x, z });
          if (p.fire?.furnitureId === fid) sceneSound.fire({ x, z }, p.house.furniture.some((f) => f.catalogId === 'smoke_detector'));
        }
        if (ud.foam) (ud.foam as THREE.Group).visible = busy === 'bath';
        if (ud.guitar) (ud.guitar as THREE.Group).visible = busy !== 'guitar';
        if (ud.rod) (ud.rod as THREE.Group).visible = busy !== 'fishing';
        if (ud.lake) tickLake(ud.lake, elapsed, 1 - Math.min(1, lampPower));
        if (ud.spray) {
          const spray = ud.spray as THREE.Group;
          spray.visible = busy === 'shower';
          if (spray.visible) spray.children.forEach((d, i) => (d.position.y = 1.76 - ((elapsed * 2.4 + i * 0.317) % 1) * 1.55));
        }
        // The bear itself is in somebody's arms
        if (furnObj?.catalogId === 'teddy_bear') fEntry.group.scale.setScalar(busy === 'teddy' ? 0.001 : 1);
        if (ud.pool) {
          tickPool(ud.pool, elapsed, 1 - Math.min(1, lampPower), Math.min(1, lp));
          // Lamps under water light up whoever swims at night
          const { x, z } = fEntry.group.position;
          if (lp > 0.01) pushFixtureLight(x, -0.75, z, 0x9fe8ff, lp * 7, 7, 1.3, 1);
        }
        if (ud.floats) {
          // Bobs and turns a little, unless somebody lies on it
          const k = ud.floats as number;
          fEntry.group.position.y = WATER_Y + Math.sin(elapsed * 1.4 + fEntry.group.position.x) * 0.014 * k;
          fEntry.group.rotation.z = Math.sin(elapsed * 1.1 + fEntry.group.position.z) * 0.03 * k;
          fEntry.group.rotation.y = ((furnObj?.rotation ?? 0) * Math.PI) / 2 + (busy ? 0 : Math.sin(elapsed * 0.23 + fEntry.group.position.x) * 0.22);
        }
        if (ud.tick) (ud.tick as (t: number) => void)(elapsed);
        if (ud.swing || furnObj?.catalogId === 'rocking_horse') {
          const amp = (ud.rideAmp as number | undefined) ?? 0;
          const wanted = riddenIds.has(fid) ? (ud.swing ? 0.2 : 0.11) : 0;
          ud.rideAmp = Math.abs(wanted - amp) < 0.0005 ? wanted : amp + (wanted - amp) * (1 - Math.exp(-safeDt * 1.1));
          ud.rideAngle = (ud.rideAmp as number) * Math.sin(elapsed * (ud.swing ? 2.1 : 4.2));
          if (ud.swing) (ud.swing as THREE.Group).rotation.x = ud.rideAngle as number;
          else fEntry.group.rotation.z = ud.rideAngle as number;
        }
        if (furnObj?.catalogId === 'easel_art') {
          // The easel is turned towards whoever paints
          const rest = (furnObj.rotation * Math.PI) / 2;
          let d = (easelTurn.get(fid) ?? rest) - fEntry.group.rotation.y;
          d = Math.atan2(Math.sin(d), Math.cos(d));
          if (Math.abs(d) > 0.001) fEntry.group.rotation.y += d * (1 - Math.exp(-safeDt * 4));
        }
        if (ud.duvetResting && ud.duvetSleeping) {
          const isOccupied = sleepingBedIds.has(fid);
          (ud.duvetResting as THREE.Group).visible = !isOccupied;
          const sleepingBlanket = ud.duvetSleeping as THREE.Group;
          sleepingBlanket.visible = isOccupied;
          if (isOccupied) {
            sleepingBlanket.scale.y = 1 + Math.sin(elapsed * 1.25) * 0.018;
            sleepingBlanket.rotation.z = 0;
          } else {
            sleepingBlanket.rotation.z = 0;
          }
        }
        if (ud.lampGlowMat) {
          const gMat = ud.lampGlowMat as THREE.MeshStandardMaterial;
          const nightTarget = (ud.lampGlowNight as number) ?? 1.45;
          gMat.emissiveIntensity = 0.06 + lp * nightTarget;
        }
        if (ud.tvScreenMat) {
          const tvMat = ud.tvScreenMat as THREE.MeshStandardMaterial;
          if (activeTvIds.has(fid)) {
            tvMat.emissive.setHSL((elapsed * 0.12) % 1, 0.52, 0.44);
            tvMat.emissiveIntensity = 0.85 + Math.sin(elapsed * 5.2) * 0.12;
          } else {
            tvMat.emissive.set('#000000');
            tvMat.emissiveIntensity = 0;
          }
        }

        if (ud.isCeiling || (furnObj && isWallThing(furnObj.catalogId))) {
          // Like walls, ceiling lights get out of the way when the walls are lowered (the light stays on),
          // and what hangs on a wall goes with that wall
          const show = p.mode === 'build' || (ud.isCeiling ? p.wallMode === 'full' || p.wallMode === 'roof' : tallWalls.has(wallBehind(furnObj!)));
          if (ud.ceilingShown !== show) {
            ud.ceilingShown = show;
            for (const child of fEntry.group.children) child.visible = show;
          }
        }

        if (!furnObj || !fEntry.group.visible) continue;
        const fx = fEntry.group.position.x;
        const fz = fEntry.group.position.z;
        const cid = furnObj.catalogId;
        // A lamp on a table shines from up there
        const up = furnObj.on || cid === 'tv_wall' ? fEntry.group.position.y - 0.032 : 0;
        const fRot = (furnObj.rotation * Math.PI) / 2;
        const sinR = Math.sin(fRot);
        const cosR = Math.cos(fRot);

        if (cid === 'floor_lamp') {
          pushFixtureLight(fx, 1.62, fz, 0xffd599, 4.2 * lp, 6.4, 1.75, 10);
        } else if (cid === 'nightstand_lamp') {
          pushFixtureLight(fx, 0.94, fz, 0xffd18c, 2.8 * lp, 4.8, 1.85, 9);
        } else if (cid === 'table_lamp') {
          pushFixtureLight(fx, 0.62 + up, fz, 0xffdc9e, 2.6 * lp, 4.6, 1.85, 9);
        } else if (FIREPLACE_IDS.has(cid)) {
          if (burning < 0.02) continue;
          const flicker = Math.sin(elapsed * 7.3 + fx) * 0.28 + Math.sin(elapsed * 13.7 + fz) * 0.14;
          pushFixtureLight(
            fx + sinR * 0.36,
            0.58,
            fz + cosR * 0.36,
            0xff9436,
            (3.1 + flicker) * (0.25 + lampPower * 0.88) * burning,
            5.8,
            1.8,
            10
          );
        } else if (isTv(cid) && activeTvIds.has(fid)) {
          _tvLightCol.setHSL((elapsed * 0.12) % 1, 0.48, 0.62);
          const tvFlicker = Math.sin(elapsed * 5.2) * 0.25;
          pushFixtureLight(
            fx + sinR * (cid === 'tv_wall' ? 0.2 : 0.62),
            (cid === 'tv_wall' ? 1.4 : 1.08) + up,
            fz + cosR * (cid === 'tv_wall' ? 0.2 : 0.62),
            _tvLightCol.getHex(),
            (2.5 + tvFlicker) * (0.2 + lampPower * 0.92),
            5.2,
            1.8,
            11
          );
        } else if (isComputer(cid)) {
          // Only a working screen gives light: a soft cool glow just in front of it, not a lamp
          if (activeDeskIds.has(fid)) {
            const turn = fEntry.group.rotation.y;
            const side = furnObj.on ? 0 : -0.1;
            pushFixtureLight(
              fx + Math.cos(turn) * side + Math.sin(turn) * 0.05,
              furnObj.on ? up + 0.3 : 1.1,
              fz - Math.sin(turn) * side + Math.cos(turn) * 0.05,
              0xcfe0ff,
              0.55 * (0.35 + lampPower * 0.65),
              2.2,
              2,
              6
            );
          }
        } else if (cid === 'camp_fire') {
          if (burning < 0.02) continue;
          pushFixtureLight(fx, 0.7, fz, 0xff9a3d, burning * (0.5 + lampPower * 3.4) * (1 + 0.12 * Math.sin(elapsed * 11) + 0.08 * Math.sin(elapsed * 23)), 6, 1.6, 9);
        } else if (cid === 'venue_flags') {
          // A whole rope of little lights: wide and soft
          pushFixtureLight(fx, 2.5, fz, 0xffcf8a, 7 * lp, 8.5, 1.3, 12);
        } else if (cid === 'festive_tree') {
          pushFixtureLight(fx, 1.15, fz, 0xfde68a, 1.9 * lampPower, 4.2, 1.85, 7);
        } else if (cid === 'sconce_brass') {
          // Hangs on the wall behind its cell
          pushFixtureLight(fx - sinR * 0.2, 1.72, fz - cosR * 0.2, 0xffd9a0, 2.6 * lp, 4.8, 1.7, 9);
        } else if (cid === 'ceiling_pendant') {
          pushFixtureLight(fx, CEILING_LIGHT_Y, fz, 0xffd9a0, 4.2 * lp, 8, 1, 10);
        } else if (cid === 'ceiling_chandelier') {
          pushFixtureLight(fx, CEILING_LIGHT_Y, fz, 0xffd08a, 5.4 * lp, 9, 1, 11);
        } else if (cid === 'ceiling_flush') {
          pushFixtureLight(fx, CEILING_LIGHT_Y, fz, 0xfff0d8, 4.6 * lp, 8.5, 1, 10);
        } else if (cid === 'ceiling_globes') {
          pushFixtureLight(fx, CEILING_LIGHT_Y, fz, 0xffdca8, 4.2 * lp, 8, 1, 10);
        } else if (cid === 'floor_lamp_arc') {
          pushFixtureLight(fx + sinR * 0.45, 1.42, fz + cosR * 0.45, 0xffd599, 3.8 * lp, 5.5, 1.8, 9);
        } else if (cid === 'floor_lamp_tripod') {
          pushFixtureLight(fx, 1.3, fz, 0xffd599, 3.8 * lp, 6, 1.8, 9);
        } else if (cid === 'lamp_globe') {
          pushFixtureLight(fx, 0.4, fz, 0xffe2b0, 2.8 * lp, 4.8, 1.85, 8);
        } else if (cid === 'lamp_mushroom') {
          pushFixtureLight(fx, 0.3 + up, fz, 0xffc9a8, 1.6 * lp, 3.2, 1.9, 7);
        } else if (/^decor_(candles|candle_clay|triitsia|easter)$/.test(cid)) {
          pushFixtureLight(fx, 0.3 + up, fz, 0xffb45e, lp * (1 + 0.1 * Math.sin(elapsed * 9.5 + fx)), 2.4, 2, 5);
        } else if (cid === 'garden_lamp') {
          // Tight warm outdoor lantern pool — illuminates only the immediate yard area around the lantern!
          pushFixtureLight(fx, 1.44, fz, 0xffc870, 3.3 * lp, 4.4, 2.0, 8);
        }

        if (furnObj.servedMeal?.candlesLit) {
          const cFlicker = Math.sin(elapsed * 9.5 + fx) * 0.12;
          pushFixtureLight(
            fx,
            0.98,
            fz,
            0xffb347,
            (1.1 + cFlicker) * (0.3 + lampPower * 0.8),
            2.6,
            2.0,
            6
          );
        }
      }

      if (fixtureLightScratch.length > MAX_FIXTURE_LIGHTS) {
        fixtureLightScratch.sort((a, b) => b.priority - a.priority || a.distSq - b.distSq);
      }
      for (let i = 0; i < MAX_FIXTURE_LIGHTS; i++) {
        const pl = fixtureLights[i];
        if (i < fixtureLightScratch.length) {
          const c = fixtureLightScratch[i];
          pl.position.set(c.x, c.y, c.z);
          pl.color.setHex(c.color);
          pl.intensity = c.intensity;
          pl.distance = c.distance;
          pl.decay = c.decay;
        } else {
          pl.intensity = 0;
        }
      }

      // 7c. Smoothly open hinged doors ahead of Sims passing between rooms & close behind them
      const doorSafeDt = Math.min(0.05, Math.max(0.004, dt));
      // People and pets; the faster time goes, the earlier the door has to move
      const walkers: Array<{ sx: number; sz: number; way: Array<{ x: number; z: number }> }> = [];
      for (const s of p.sims) {
        if (awayPlace(s) !== null) continue;
        const e = so.simMap.get(s.id);
        const way = s.path?.length ? s.path : Math.hypot(s.targetX - s.x, s.targetZ - s.z) > 0.12 ? [{ x: s.targetX, z: s.targetZ }] : [];
        walkers.push({ sx: e?.inited ? e.vx : s.x, sz: e?.inited ? e.vz : s.z, way });
      }
      for (const pet of p.pets ?? []) if (!pet.away) walkers.push({ sx: pet.x, sz: pet.z, way: pet.path });
      const pace = Math.max(1, p.speed);
      const doorSight = 0.7 + 0.5 * pace;
      for (const door of so.doors) {
        let triggered = false;
        let openSign = 1;

        for (const sim of walkers) {
          const { sx, sz } = sim;
          const perp = door.isH ? sz - door.wz : sx - door.wx;
          const along = door.isH ? Math.abs(sx - door.wx) : Math.abs(sz - door.wz);
          if (Math.abs(perp) > doorSight + 0.5 || along > doorSight + 1) continue;
          // In the doorway, or the way ahead leads through it
          let through = along < 0.56 && Math.abs(perp) < 0.36;
          let [ax, az, left] = [sx, sz, doorSight];
          for (const pt of sim.way) {
            if (through || left <= 0) break;
            const a = door.isH ? az - door.wz : ax - door.wx;
            const b = door.isH ? pt.z - door.wz : pt.x - door.wx;
            const len = Math.hypot(pt.x - ax, pt.z - az);
            if (a * b <= 0 && Math.abs(b - a) > 0.02) {
              const k = a / (a - b);
              const side = door.isH ? ax + (pt.x - ax) * k - door.wx : az + (pt.z - az) * k - door.wz;
              through = Math.abs(side) < 0.6 && len * k <= left;
            }
            left -= len;
            [ax, az] = [pt.x, pt.z];
          }
          if (through) {
            triggered = true;
            // Swing leaf away from the approaching Sim
            openSign = door.isH ? (perp >= 0 ? 1 : -1) : perp >= 0 ? -1 : 1;
            break;
          }
        }

        if (triggered) {
          if (!door.isOpen) {
            door.targetAngle = openSign * 1.48;
            door.isOpen = true;
            if (p.mode === 'live') soundEngine.playDoorOpen();
          }
          door.holdTimer = 0.45;
        } else if (door.holdTimer > 0) {
          door.holdTimer = Math.max(0, door.holdTimer - doorSafeDt);
        } else if (door.isOpen) {
          door.isOpen = false;
          door.targetAngle = 0;
          if (p.mode === 'live') soundEngine.playDoorClose();
        }

        const swingRate = Math.abs(door.targetAngle) > 0.01 ? 7.5 + 4 * pace : 6.2;
        door.angle += (door.targetAngle - door.angle) * (1 - Math.exp(-doorSafeDt * swingRate));
        if (door.targetAngle === 0 && Math.abs(door.angle) < 0.004) {
          door.angle = 0;
        }
        door.pivot.rotation.y = door.angle;
      }

      // 8. Walk Ripple
      if (walkRipple.visible) {
        so.walkRippleAge += dt;
        const t = so.walkRippleAge / 0.55;
        if (t >= 1) {
          walkRipple.visible = false;
        } else {
          const sc = 0.4 + t * 1.6;
          walkRipple.scale.set(sc, sc, 1);
          (walkRipple.material as THREE.MeshBasicMaterial).opacity = (1 - t) * 0.85;
        }
      }

      // 9. Damped camera preset transitions
      if (so.camTargetPos && so.camTargetLook) {
        camera.position.x = THREE.MathUtils.damp(camera.position.x, so.camTargetPos.x, 6, dt);
        camera.position.y = THREE.MathUtils.damp(camera.position.y, so.camTargetPos.y, 6, dt);
        camera.position.z = THREE.MathUtils.damp(camera.position.z, so.camTargetPos.z, 6, dt);
        controls.target.x = THREE.MathUtils.damp(controls.target.x, so.camTargetLook.x, 6, dt);
        controls.target.y = THREE.MathUtils.damp(controls.target.y, so.camTargetLook.y, 6, dt);
        controls.target.z = THREE.MathUtils.damp(controls.target.z, so.camTargetLook.z, 6, dt);
        if (
          camera.position.distanceTo(so.camTargetPos) < 0.08 &&
          controls.target.distanceTo(so.camTargetLook) < 0.08
        ) {
          so.camTargetPos = null;
          so.camTargetLook = null;
        }
      }
    };

    // World matrices are brought up to date once a frame, not once for every pass
    scene.matrixWorldAutoUpdate = false;
    const batcher = new StaticBatcher(scene, roomLightMask.patch, roomLightMask.compile, roomLightMask.hasOwnShader, (mesh) => {
      // Shaders differ between the screen and the picture that is worked on further
      const was = renderer.getRenderTarget();
      renderer.setRenderTarget(composer ? composer.readBuffer : null);
      const done = renderer.compileAsync(mesh, camera, scene);
      renderer.setRenderTarget(was);
      return done;
    });
    let frameNo = 0;
    const startMs = performance.now();
    let prevMs = startMs;
    let frameId = 0;
    let disposed = false;

    function afterDraw(cb: () => void) {
      const gl = renderer.getContext() as WebGL2RenderingContext;
      const sync = gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0);
      gl.flush();
      const poll = () => {
        if (disposed) {
          if (sync) gl.deleteSync(sync);
          return;
        }
        const st = sync && gl.getSyncParameter(sync, gl.SYNC_STATUS);
        if (st === gl.UNSIGNALED) {
          frameId = window.setTimeout(poll, 5);
        } else {
          if (sync) gl.deleteSync(sync);
          frameId = window.setTimeout(cb, 80);
        }
      };
      frameId = window.setTimeout(poll, 5);
    }

    function updatePins() {
      const pins = propsRef.current.pins;
      if (!pins?.length) return;
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      for (const pin of pins) {
        const el = pinElsRef.current.get(pin.id);
        if (!el) continue;
        liftPoint(_projVec.set(pin.x, pin.y, pin.z)).project(camera);
        const seen = pin.sticky || _projVec.z <= 1 && Math.abs(_projVec.x) < 1.02 && Math.abs(_projVec.y) < 1.02;
        el.style.visibility = seen ? 'visible' : 'hidden';
        let sx = (_projVec.x * 0.5 + 0.5) * w;
        let sy = (-_projVec.y * 0.5 + 0.5) * h;
        if (pin.sticky) {
          // Out of view it waits at the edge of the picture, clear of the controls
          sx = Math.max(30, Math.min(w - 30, sx));
          sy = Math.max(150, Math.min(h - (w < 680 ? 250 : 170), sy));
        }
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
      }
    }

    /** The buttons stay over the thing they belong to, and within the picture */
    const _box = new THREE.Box3();
    const _corner = new THREE.Vector3();
    function updateBar() {
      const bar = barRef.current;
      if (!bar) return;
      const p = propsRef.current;
      const so = sceneObjectsRef.current;
      const placing = p.buildTool.kind === 'furniture';
      const thing = placing ? ghostGroup : so.furnitureMap.get(p.selectedFurnitureId ?? '')?.group;
      const show = thing?.visible && !dragMove && (placing || isUp(furnLookup(p.house.furniture).byId.get(p.selectedFurnitureId ?? '')?.gridX ?? 0) === viewUp());
      bar.style.visibility = show ? 'visible' : 'hidden';
      if (!show || !thing) return;
      bar.dataset.bad = placing && !(so.ghostAim?.valid || so.hoveredOn) ? '1' : '';
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      const [bw, bh] = [bar.offsetWidth / 2 + 8, bar.offsetHeight];
      // The rectangle it takes on the screen
      _box.setFromObject(thing);
      let [x0, x1, y0, y1] = [Infinity, -Infinity, Infinity, -Infinity];
      for (let i = 0; i < 8; i++) {
        _corner.set(i & 1 ? _box.max.x : _box.min.x, i & 2 ? _box.max.y : _box.min.y, i & 4 ? _box.max.z : _box.min.z).project(camera);
        const [sx, sy] = [(_corner.x * 0.5 + 0.5) * w, (-_corner.y * 0.5 + 0.5) * h];
        [x0, x1, y0, y1] = [Math.min(x0, sx), Math.max(x1, sx), Math.min(y0, sy), Math.max(y1, sy)];
      }
      const [top, bottom] = [w < 680 ? (placing ? 132 : 64) : 64, catalogTop() - 52];
      // With a mouse the thing in hand follows the pointer, so the buttons wait at the top
      const docked = placing && so.byMouse;
      let y = y0 - bh - 10;
      if (y < top && y1 + bh + 10 < bottom) y = y1 + 10;
      const sx = docked ? w / 2 : Math.max(bw, Math.min(w - bw, (x0 + x1) / 2));
      const sy = docked ? top : Math.max(top, Math.min(bottom - bh, y));
      bar.style.transform = `translate3d(${Math.round(sx)}px, ${Math.round(sy)}px, 0) translate(-50%, 0)`;
    }

    function updateSkillBars() {
      const list = propsRef.current.practising;
      if (!list?.length) return;
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      for (const item of list) {
        const el = skillElsRef.current.get(item.simId);
        const rig = sceneObjectsRef.current.simMap.get(item.simId)?.rig;
        if (!el || !rig) continue;
        rig.marker.getWorldPosition(_projVec).project(camera);
        const seen = rig.root.visible && (upper.visible || rig.root.parent !== simUp) && _projVec.z <= 1;
        el.style.visibility = seen ? 'visible' : 'hidden';
        if (!seen) continue;
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -60%)`;
      }
    }

    function updateFloatingFeedbacks() {
      const fbs = propsRef.current.floatingFeedbacks;
      if (fbs.length === 0) return;
      const now = performance.now();
      const w = container?.clientWidth || window.innerWidth;
      const h = container?.clientHeight || window.innerHeight;
      for (const fb of fbs) {
        const el = feedbackElsRef.current.get(fb.id);
        if (!el) continue;
        const ageSec = Math.max(0, (now - fb.createdAt) / 1000);
        const alpha = ageSec < 1.6 ? 1 : Math.max(0, 1 - (ageSec - 1.6) / 0.85);
        liftPoint(_projVec.set(fb.worldX, fb.worldY + ageSec * 0.42, fb.worldZ));
        _projVec.project(camera);
        if (_projVec.z > 1 || alpha <= 0.01) {
          el.style.opacity = '0';
          continue;
        }
        const sx = (_projVec.x * 0.5 + 0.5) * w;
        const sy = (-_projVec.y * 0.5 + 0.5) * h;
        el.style.transform = `translate3d(${sx.toFixed(1)}px, ${sy.toFixed(1)}px, 0) translate(-50%, -100%)`;
        el.style.opacity = alpha.toFixed(2);
      }
    }

    function tick() {
      if (disposed) return;
      const nowMs = performance.now();
      const dt = Math.min(Math.max((nowMs - prevMs) / 1000, 0), 0.12);
      if (!isSoftwareGl && keeper.frame(nowMs - prevMs, nowMs)) applyQuality();
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      if (twoTouchMoved) moveCameraByTwo();
      slideAtEdge(dt);
      syncSceneFromProps(elapsed, dt);
      if (touchPoints.size === 0) {
        controls.update();
        if (!sceneObjectsRef.current.camTargetPos) {
          clampCameraTarget();
        }
      }
      roomLightMask.update(propsRef.current.house.walls, propsRef.current.house.floorTiles);
      scene.updateMatrixWorld();
      batcher.update(nowMs, frameNo++ < 3);
      camera.updateMatrixWorld();
      roomLightMask.setCamera(camera);
      const wantEnhanced = getUiPrefs().enhancedGraphics;
      if (wantEnhanced !== enhanced) applyGraphicsMode(wantEnhanced);
      if (composer) composer.render();
      else renderer.render(scene, camera);
      sceneSound.end();
      updatePins();
      updateBar();
      updateSkillBars();
      updateFloatingFeedbacks();
      if (isSoftwareGl) {
        afterDraw(tick);
      } else {
        frameId = requestAnimationFrame(tick);
      }
    }
    tick();

    return () => {
      disposed = true;
      batcher.dispose();
      cancelAnimationFrame(frameId);
      sceneSound.silence();
      gateVehicles.disposeAll();
      street.dispose();
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      window.removeEventListener('touchend', onTouchesLeft);
      window.removeEventListener('touchcancel', onTouchesLeft);
      window.removeEventListener('blur', onAway);
      document.removeEventListener('visibilitychange', onAway);
      controls.dispose();
      envTex.dispose();
      disposeComposer();
      roomLightMask.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      // Going to the town and back builds a new context every time, and Safari allows only a few
      renderer.forceContextLoss();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#15222b]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {!!props.pins?.length && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {props.pins.map((pin) => (
            <button
              key={pin.id}
              type="button"
              ref={(node) => {
                if (node) pinElsRef.current.set(pin.id, node);
                else pinElsRef.current.delete(pin.id);
              }}
              onClick={(e) => pin.onTap(e.clientX, e.clientY)}
              aria-label={pin.label}
              title={pin.label}
              style={{ visibility: 'hidden' }}
              className={`pointer-events-auto absolute top-0 left-0 w-11 h-11 rounded-full border-2 border-white text-lg leading-none flex items-center justify-center shadow-lg cursor-pointer ${
                pin.urgent ? 'bg-rose-600' : 'bg-[#12211f]'
              }`}
            >
              <span aria-hidden>{pin.icon}</span>
            </button>
          ))}
        </div>
      )}

      {props.mode === 'build' && (inHand || picked) && (
        <ObjectBar
          ref={barRef}
          price={inHand?.price}
          paletteOn={Boolean(props.paletteOn)}
          canCopy={Boolean(picked && itemOf(picked)?.price && !itemOf(picked)?.eventRewardId && picked.catalogId !== POOL_ID)}
          onTurn={(delta) => props.onTurn?.(delta, inHand && sceneObjectsRef.current.ghostAim?.spot.rotation)}
          onPut={() => putRef.current()}
          onPalette={() => props.onPalette?.()}
          onCopy={() => props.onDuplicateSelected?.()}
          onSell={() => props.onSellSelected?.()}
          onLetGo={() => props.onLetGo?.()}
        />
      )}

      {!!props.practising?.length && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {props.practising.map((s) => (
            <div
              key={s.simId}
              ref={(node) => {
                if (node) skillElsRef.current.set(s.simId, node);
                else skillElsRef.current.delete(s.simId);
              }}
              role="progressbar"
              aria-label={`${s.label}: рівень ${s.level + 1}`}
              aria-valuenow={Math.floor(s.pct)}
              style={{ visibility: 'hidden' }}
              className="absolute top-0 left-0 px-2.5 py-1 rounded-xl bg-[#101b1a]/92 border border-white/25 shadow-lg text-[12px] leading-none font-extrabold text-white tabular-nums will-change-transform"
            >
              <div className="mb-1 text-center text-[11px] font-bold whitespace-nowrap">{s.label}</div>
              <div className="flex items-center justify-center gap-1.5">
              <span>{s.level}</span>
              {/* A new key per level: the bar starts again from the left instead of running back */}
              <span key={`${s.label}${s.level}`} className="block w-16 h-2.5 rounded-full bg-white/20 overflow-hidden">
                <span
                  className="block h-full rounded-full transition-[width] duration-500 ease-linear"
                  style={{ width: `${s.pct}%`, backgroundColor: s.color }}
                />
              </span>
              <span className="text-white/65">{s.level + 1}</span>
              </div>
            </div>
          ))}
        </div>
      )}

      {/* 3D-Projected Floating Feedback Badges (Relationship changes, § rewards, Skill-ups) */}
      {props.floatingFeedbacks.length > 0 && (
        <div className="pointer-events-none absolute inset-0 z-10 overflow-hidden">
          {props.floatingFeedbacks.map((fb) => (
            <div
              key={fb.id}
              ref={(node) => {
                if (node) feedbackElsRef.current.set(fb.id, node);
                else feedbackElsRef.current.delete(fb.id);
              }}
              style={{
                opacity: 0,
                borderColor: `${fb.color}88`,
                color: fb.color,
              }}
              className="absolute top-0 left-0 px-2.5 py-1 rounded-xl bg-[#0c1615]/94 border text-xs font-extrabold whitespace-nowrap shadow-xl will-change-transform"
            >
              {fb.text}
            </div>
          ))}
        </div>
      )}

      {drawing && (
        <div className="pointer-events-none absolute inset-x-0 top-[68px] z-20 flex justify-center px-3">
          {armed ? (
            <button
              type="button"
              onClick={() => arm(null)}
              className="hud-press pointer-events-auto h-10 px-4 rounded-full bg-[#0c1615]/92 border border-white/15 text-white text-[13px] font-bold flex items-center gap-2 cursor-pointer shadow-xl"
            >
              <Hand className="w-4 h-4 text-emerald-300" />
              Рухати камеру
            </button>
          ) : (
            <div className="px-4 py-2 rounded-full bg-[#0c1615]/85 border border-white/10 text-slate-100 text-[12px] leading-snug font-semibold text-center shadow-xl">
              Посуньте камеру, а тоді торкніться місця, звідки почати
            </div>
          )}
        </div>
      )}

      {contextLost && (
        <div className="absolute inset-0 z-30 flex flex-col items-center justify-center bg-[#0e1514] text-slate-200 p-6 text-center">
          <p className="text-lg font-semibold">Відновлення 3D графіки...</p>
          <p className="mt-2 text-sm text-slate-400">
            Ваш прогрес збережено локально. Зачекайте мить або оновіть сторінку.
          </p>
        </div>
      )}
    </div>
  );
};
