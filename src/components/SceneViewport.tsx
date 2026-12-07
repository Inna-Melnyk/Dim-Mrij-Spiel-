import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { soundEngine } from '../audio/soundEngine';
import { FLOOR_STYLES, WALL_STYLES } from '../data/catalog';
import {
  canPlaceFurniture,
  getFurnitureFootprint,
  getSimEmotion,
  getSimMood,
  parseFloorTileValue,
} from '../engine/gameLogic';
import { getRoomCells } from '../engine/pathfinding';
import { LOT, LOT_GATE_CELL, hasMailWaiting, isCellInLot } from '../engine/lot';
import {
  buildFurnitureModel,
  buildSimCharacterModel,
  buildStylizedTree,
  getGardenStage,
  getPaintingStage,
  SimRig,
} from '../three/models';
import {
  getFloorTextureSet,
  getGrassTextureSet,
  getWallTextureSet,
} from '../three/textures';
import {
  CameraPreset,
  FloatingFeedback,
  GameMode,
  HouseLayout,
  SimCharacter,
  WallDisplayMode,
  WeatherType,
} from '../types/game';

export interface BuildToolState {
  kind: 'select' | 'move' | 'furniture' | 'floor' | 'wall';
  catalogId?: string;
  color?: string;
  rotation: 0 | 1 | 2 | 3;
  floorStyleId?: string;
  floorColor?: string;
  movingInstanceId?: string;
  wallOpeningMode?: 'build' | 'erase' | 'window' | 'door' | 'move_opening' | 'toggle';
  openingColor?: string;
  movingOpening?: {
    sourceWallId: string;
    opening: 'door' | 'window';
    openingColor?: string;
  };
}

interface SceneViewportProps {
  house: HouseLayout;
  sims: SimCharacter[];
  selectedSimId: string;
  day?: number;
  timeOfDay: number;
  weather?: WeatherType;
  mode: GameMode;
  wallMode: WallDisplayMode;
  cameraPreset: CameraPreset;
  cameraTrigger: number;
  buildTool: BuildToolState;
  selectedFurnitureId: string | null;
  floatingFeedbacks: FloatingFeedback[];
  onFloorClick: (gridX: number, gridZ: number, worldX: number, worldZ: number) => void;
  onFloorPaintCells: (cells: Array<{ x: number; z: number }>, isStrokeStart: boolean) => void;
  /** Finger/mouse drag with the wall tool: every wall edge along the straight line (build or erase). */
  onWallStroke?: (edges: Array<{ x: number; z: number; orientation: 'h' | 'v' }>, mode: 'build' | 'erase') => void;
  /** Finger/mouse drag with a fence piece: cells along the line, rotation chosen from the drag direction. */
  onFenceStroke?: (cells: Array<{ x: number; z: number }>, rotation: 0 | 1 | 2 | 3) => void;
  onFurnitureClick: (instanceId: string, screenX: number, screenY: number) => void;
  onSimClick: (simId: string, screenX: number, screenY: number) => void;
  onWallEdgeClick: (x: number, z: number, orientation: 'h' | 'v') => void;
  onPickWallOpening: (wallId: string) => void;
}

/** Build-mode grid lines covering every cell of the lot. */
/**
 * Build-mode grid over the whole lot: a light tint, clearly visible cell lines (thin quads, so they
 * stay visible on tablets where WebGL lines are 1px) and a brighter lot border.
 */
function buildLotGrid(): THREE.Group {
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

const _vec3A = new THREE.Vector3();
const _skyDayTop = new THREE.Color('#4a90d9');
const _skyDayBot = new THREE.Color('#d7ecfa');
const _skySunsetTop = new THREE.Color('#3b4278');
const _skySunsetBot = new THREE.Color('#f2a679');
const _skyNightTop = new THREE.Color('#0c1526');
const _skyNightBot = new THREE.Color('#1f2f4d');
const _skyCloudyTop = new THREE.Color('#64748b');
const _skyCloudyBot = new THREE.Color('#cbd5e1');
const _skyRainTop = new THREE.Color('#334155');
const _skyRainBot = new THREE.Color('#94a3b8');
const _curTop = new THREE.Color();
const _curBot = new THREE.Color();

const _sunDay = new THREE.Color('#fff6e5');
const _sunSunset = new THREE.Color('#ffb170');
const _sunNight = new THREE.Color('#80a8db');
const _sunCur = new THREE.Color();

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

export const SceneViewport: React.FC<SceneViewportProps> = (props) => {
  const mountRef = useRef<HTMLDivElement>(null);
  const feedbackElsRef = useRef<Map<string, HTMLDivElement>>(new Map());
  const [contextLost, setContextLost] = useState(false);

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
    furnitureMap: Map<string, { sig: string; group: THREE.Group }>;
    simMap: Map<
      string,
      {
        sig: string;
        rig: SimRig;
        vx: number;
        vy: number;
        vz: number;
        vRotY: number;
        vPitch: number;
        walkPhase: number;
        walkBlend: number;
        inited: boolean;
      }
    >;
    windowBeamMats: THREE.MeshBasicMaterial[];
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
    wallSig: string;
    ghostSig: string;
    camSignX: 1 | -1;
    camSignZ: 1 | -1;
    camTargetPos: THREE.Vector3 | null;
    camTargetLook: THREE.Vector3 | null;
    hoveredCell: { x: number; z: number } | null;
    hoveredWallEdge: { x: number; z: number; orientation: 'h' | 'v' } | null;
  }>({
    maxAniso: 4,
    walkRippleAge: 99,
    furnitureMap: new Map(),
    simMap: new Map(),
    windowBeamMats: [],
    doors: [],
    floorSig: '',
    wallSig: '',
    ghostSig: '',
    camSignX: 1,
    camSignZ: 1,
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
    renderer.setPixelRatio(isSoftwareGl ? 1 : Math.min(window.devicePixelRatio, 2));
    renderer.setSize(width, height);
    renderer.shadowMap.enabled = !isSoftwareGl;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    container.appendChild(renderer.domElement);

    const maxAniso = renderer.capabilities.getMaxAnisotropy();
    sceneObjectsRef.current.maxAniso = maxAniso;

    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#c8e4f8');
    scene.fog = new THREE.FogExp2('#d7ecfa', 0.0145);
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

    // Studio PBR Environment Reflection (RoomEnvironment)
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
    controls.panSpeed = 1.0;
    controls.rotateSpeed = 0.78;
    controls.update();

    controls.addEventListener('start', () => {
      sceneObjectsRef.current.camTargetPos = null;
      sceneObjectsRef.current.camTargetLook = null;
    });

    // Balanced warm architectural daylight (rich wall & floor textures, zero white wash-out)
    const hemiLight = new THREE.HemisphereLight('#d9eeff', '#6ca338', 0.66);
    scene.add(hemiLight);

    const sunLight = new THREE.DirectionalLight('#fff4de', 1.42);
    sunLight.position.set(14, 20, 12);
    sunLight.target.position.set(6, 0, 6);
    scene.add(sunLight.target);
    sunLight.castShadow = !isSoftwareGl;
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

    const interiorWarmLight = new THREE.PointLight('#ffe0b5', 0.38, 18, 1.5);
    interiorWarmLight.position.set(5.5, 3.0, 5.5);
    scene.add(interiorWarmLight);

    const patioLanternLight = new THREE.PointLight('#ffcc80', 0.18, 9, 1.6);
    patioLanternLight.position.set(4.5, 1.8, 10.6);
    scene.add(patioLanternLight);

    // Rich sunlit spring meadow lawn with bump depth
    const grassSet = getGrassTextureSet(maxAniso);
    const grassMat = new THREE.MeshStandardMaterial({
      map: grassSet.map,
      bumpMap: grassSet.bumpMap,
      bumpScale: 0.036,
      roughness: 0.9,
      metalness: 0.0,
    });
    const groundMesh = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), grassMat);
    groundMesh.rotation.x = -Math.PI / 2;
    groundMesh.position.set(6, -0.025, 6);
    groundMesh.receiveShadow = true;
    scene.add(groundMesh);

    // Exterior-only terracotta foundation trim strips framing the outside of the house walls (never covers interior floor!)
    const foundationTrimMat = new THREE.MeshStandardMaterial({
      color: '#a84d28',
      roughness: 0.8,
      metalness: 0.02,
    });
    const trimBars: Array<[number, number, number, number]> = [
      [5.5, 0.88, 9.28, 0.14], // back edge outside z=1
      [5.5, 9.12, 9.28, 0.14], // front edge outside z=9
      [0.88, 5.0, 0.14, 8.28], // left edge outside x=1
      [10.12, 5.0, 0.14, 8.28], // right edge outside x=10
    ];
    trimBars.forEach(([bx, bz, bw, bd]) => {
      const bar = new THREE.Mesh(new THREE.BoxGeometry(bw, 0.09, bd), foundationTrimMat);
      bar.position.set(bx, 0.02, bz);
      bar.receiveShadow = true;
      scene.add(bar);
    });

    // Welcome doormat right outside the wooden front door (x=4.5, z=9.22)
    const doormat = new THREE.Mesh(
      new THREE.BoxGeometry(0.76, 0.028, 0.44),
      new THREE.MeshStandardMaterial({ color: '#c48f4f', roughness: 0.94, metalness: 0 })
    );
    doormat.position.set(4.5, 0.015, 9.28);
    doormat.receiveShadow = true;
    scene.add(doormat);

    // Pale cream stepping-stone walkway leading cleanly from the front door across the lawn
    const stoneMat = new THREE.MeshStandardMaterial({ color: '#ebe7de', roughness: 0.84, metalness: 0.02 });
    for (let s = 0; s < 9; s++) {
      const slab = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.034, 0.56), stoneMat);
      slab.position.set(LOT_GATE_CELL.x + 0.5, 0.005, 9.95 + s * 0.98);
      slab.receiveShadow = true;
      scene.add(slab);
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

    // The lot fence, gate, mailbox, trash container, trees and lamps are placeable furniture now
    // (see buildLotYard in data/content.ts), so the player can rebuild the yard freely.
    const fenceGroup = new THREE.Group();

    // Vibrant sunlit front flowerbed beside the porch (pink, sky-blue, yellow blossoms + potted shrub)
    const leafFlowerMat = new THREE.MeshStandardMaterial({ color: '#4d8f34', roughness: 0.8 });
    const flowerPalette = ['#f43f8e', '#60a5fa', '#fde047', '#fb7185', '#93c5fd'];
    const flowerSpots: Array<[number, number]> = [
      [1.4, 9.6], [1.9, 9.95], [2.4, 9.55], [2.9, 9.9], [3.35, 9.55],
      [1.6, 10.4], [2.2, 10.55], [2.75, 10.35], [3.2, 10.45],
      [7.8, 9.65], [8.5, 9.85], [9.2, 9.6],
    ];
    flowerSpots.forEach(([fx, fz], i) => {
      const tuft = new THREE.Mesh(new THREE.DodecahedronGeometry(0.19, 1), leafFlowerMat);
      tuft.scale.set(1.25, 0.45, 1.15);
      tuft.position.set(fx, 0.08, fz);
      fenceGroup.add(tuft);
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
        fenceGroup.add(bl);
      }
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
    const furnitureGroup = new THREE.Group();
    const simGroup = new THREE.Group();
    const ghostGroup = new THREE.Group();
    scene.add(floorGroup, wallGroup, furnitureGroup, simGroup, ghostGroup);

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
    const raycaster = new THREE.Raycaster();
    const pointer = new THREE.Vector2();
    let downX = 0;
    let downY = 0;
    let lastHoverTime = 0;

    // Multi-touch aware swipe-to-paint state for single-room floor covering
    const activePointers = new Set<number>();
    const touchPoints = new Map<number, { x: number; y: number }>();
    let touchGestureMoved = false;
    let touchWasMulti = false;
    let prevSingleTouch: { id: number; x: number; y: number } | null = null;
    let prevTwoTouch: { dist: number; angle: number; midY: number } | null = null;
    const _camOffset = new THREE.Vector3();
    const _camSpherical = new THREE.Spherical();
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

    const clampCameraTarget = () => {
      const minB = -1.5;
      const maxB = 13.5;
      const clampedX = Math.max(minB, Math.min(maxB, controls.target.x));
      const clampedZ = Math.max(minB, Math.min(maxB, controls.target.z));
      const dx = clampedX - controls.target.x;
      const dz = clampedZ - controls.target.z;
      if (dx !== 0 || dz !== 0) {
        controls.target.x = clampedX;
        controls.target.z = clampedZ;
        camera.position.x += dx;
        camera.position.z += dz;
      }
      controls.target.y = 0.4;
    };

    let floorStroke: {
      pointerId: number;
      roomCells: Set<string>;
      painted: Set<string>;
      lastX: number;
      lastZ: number;
    } | null = null;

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

    const strokePreview = new THREE.Group();
    const strokePreviewGeo = new THREE.BoxGeometry(1, 1, 1);
    const strokeMatBuild = new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.6, depthWrite: false });
    const strokeMatErase = new THREE.MeshBasicMaterial({ color: '#f43f5e', transparent: true, opacity: 0.6, depthWrite: false });
    const strokeMatFence = new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.65, depthWrite: false });
    scene.add(strokePreview);

    const wallEdgesForStroke = (st: NonNullable<typeof lineStroke>) => {
      const edges: Array<{ x: number; z: number; orientation: 'h' | 'v' }> = [];
      const dxv = st.endX - st.startX;
      const dzv = st.endZ - st.startZ;
      if (dxv === 0 && dzv === 0) return edges;
      if (Math.abs(dxv) >= Math.abs(dzv)) {
        const z = st.startZ;
        if (z < LOT.minZ + 1 || z > LOT.maxZ - 1) return edges;
        for (let x = Math.min(st.startX, st.endX); x < Math.max(st.startX, st.endX); x++) {
          if (x >= LOT.minX && x <= LOT.maxX - 1) edges.push({ x, z, orientation: 'h' });
        }
      } else {
        const x = st.startX;
        if (x < LOT.minX + 1 || x > LOT.maxX - 1) return edges;
        for (let z = Math.min(st.startZ, st.endZ); z < Math.max(st.startZ, st.endZ); z++) {
          if (z >= LOT.minZ && z <= LOT.maxZ - 1) edges.push({ x, z, orientation: 'v' });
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
        const mat = st.wallMode === 'erase' ? strokeMatErase : strokeMatBuild;
        for (const e of wallEdgesForStroke(st)) {
          const m = new THREE.Mesh(strokePreviewGeo, mat);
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
      if (!raycaster.ray.intersectPlane(groundPlane, _vec3A)) return;
      const nx = st.kind === 'wall' ? Math.round(_vec3A.x) : Math.floor(_vec3A.x);
      const nz = st.kind === 'wall' ? Math.round(_vec3A.z) : Math.floor(_vec3A.z);
      const cx = Math.max(LOT.minX, Math.min(st.kind === 'wall' ? LOT.maxX : LOT.maxX - 1, nx));
      const cz = Math.max(LOT.minZ, Math.min(st.kind === 'wall' ? LOT.maxZ : LOT.maxZ - 1, nz));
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
      if (wx < LOT.minX - 0.3 || wx > LOT.maxX + 0.3 || wz < LOT.minZ - 0.3 || wz > LOT.maxZ + 0.3) return null;
      const dxEdge = Math.abs(wx - Math.round(wx));
      const dzEdge = Math.abs(wz - Math.round(wz));
      if (dxEdge < dzEdge) {
        const ex = Math.max(LOT.minX + 1, Math.min(LOT.maxX - 1, Math.round(wx)));
        const ez = Math.max(LOT.minZ, Math.min(LOT.maxZ - 1, Math.floor(wz)));
        return { x: ex, z: ez, orientation: 'v' };
      }
      const ex = Math.max(LOT.minX, Math.min(LOT.maxX - 1, Math.floor(wx)));
      const ez = Math.max(LOT.minZ + 1, Math.min(LOT.maxZ - 1, Math.round(wz)));
      return { x: ex, z: ez, orientation: 'h' };
    };

    const onPointerDown = (ev: PointerEvent) => {
      activePointers.add(ev.pointerId);
      downX = ev.clientX;
      downY = ev.clientY;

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
          if (floorStroke) {
            floorStroke = null;
          }
          if (lineStroke) {
            lineStroke = null;
            strokePreview.clear();
          }
          const pair = readSortedTwoTouches();
          if (pair) {
            const [p1, p2] = pair;
            prevTwoTouch = {
              dist: Math.hypot(p2.x - p1.x, p2.y - p1.y),
              angle: Math.atan2(p2.y - p1.y, p2.x - p1.x),
              midY: (p1.y + p2.y) * 0.5,
            };
          }
          return;
        }
      } else if (activePointers.size > 1) {
        if (floorStroke) {
          floorStroke = null;
          controls.enabled = true;
        }
        return;
      }

      const p = propsRef.current;
      // Immediately update hoveredCell & hoveredWallEdge on touch start so tablet Build/Move ghost appears cleanly
      if (p.mode === 'build') {
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz };

            // Single-finger / left-mouse swipe floor painting strictly within one room!
            if (p.buildTool.kind === 'floor' && ev.button === 0) {
              const roomCells = getRoomCells(p.house, gx, gz);
              controls.enabled = false;
              floorStroke = {
                pointerId: ev.pointerId,
                roomCells,
                painted: new Set([`${gx},${gz}`]),
                lastX: gx,
                lastZ: gz,
              };
              p.onFloorPaintCells([{ x: gx, z: gz }], true);
            }

            // Drag a straight fence line: one piece per cell, turned to follow the drag
            if (
              p.buildTool.kind === 'furniture' &&
              p.buildTool.catalogId === 'fence_wood' &&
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
            ev.button === 0 &&
            p.onWallStroke
          ) {
            const vx = Math.max(LOT.minX, Math.min(LOT.maxX, Math.round(_vec3A.x)));
            const vz = Math.max(LOT.minZ, Math.min(LOT.maxZ, Math.round(_vec3A.z)));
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
          sceneObjectsRef.current.hoveredWallEdge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
        }
      }
    };

    const onPointerMove = (ev: PointerEvent) => {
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
        updatePointer(ev);
        raycaster.setFromCamera(pointer, camera);
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            sceneObjectsRef.current.hoveredCell = { x: gx, z: gz };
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
          const pair = readSortedTwoTouches();
          if (pair) {
            const [p1, p2] = pair;
            const curDist = Math.hypot(p2.x - p1.x, p2.y - p1.y);
            const curAngle = Math.atan2(p2.y - p1.y, p2.x - p1.x);
            const curMidY = (p1.y + p2.y) * 0.5;

            if (prevTwoTouch) {
              _camOffset.copy(camera.position).sub(controls.target);
              _camSpherical.setFromVector3(_camOffset);

              // 1. Pinch / Spread Zoom
              let scale = 1;
              if (prevTwoTouch.dist > 14 && curDist > 14) {
                scale = prevTwoTouch.dist / curDist;
                scale = Math.max(0.84, Math.min(1.18, scale));
                _camSpherical.radius = Math.max(
                  controls.minDistance,
                  Math.min(controls.maxDistance, _camSpherical.radius * scale)
                );
              }

              // 2. Two-finger Twist / Pivot Rotate around the house
              let dAngle = curAngle - prevTwoTouch.angle;
              while (dAngle > Math.PI) dAngle -= Math.PI * 2;
              while (dAngle < -Math.PI) dAngle += Math.PI * 2;
              if (Math.abs(dAngle) < 0.45) {
                _camSpherical.theta += dAngle * 1.32;
              }

              // 3. Gentle two-finger vertical tilt when not heavily pinching
              const dMidY = curMidY - prevTwoTouch.midY;
              if (Math.abs(scale - 1) < 0.035 && Math.abs(dAngle) < 0.06) {
                _camSpherical.phi = Math.max(
                  controls.minPolarAngle,
                  Math.min(controls.maxPolarAngle, _camSpherical.phi - dMidY * 0.0042)
                );
              }

              _camOffset.setFromSpherical(_camSpherical);
              camera.position.copy(controls.target).add(_camOffset);
              camera.lookAt(controls.target);
            }

            prevTwoTouch = { dist: curDist, angle: curAngle, midY: curMidY };
          }
          return;
        }

        if (touchPoints.size === 1 && prevSingleTouch && prevSingleTouch.id === ev.pointerId) {
          const dx = ev.clientX - prevSingleTouch.x;
          const dy = ev.clientY - prevSingleTouch.y;
          const totalDist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
          if (totalDist > 7) {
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

            const moveX = (-dx * _camRight.x - dy * downXDir * 1.15) * worldPerPx;
            const moveZ = (-dx * _camRight.z - dy * downZDir * 1.15) * worldPerPx;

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
      if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
        const gx = Math.floor(_vec3A.x);
        const gz = Math.floor(_vec3A.z);
        if (isCellInLot(gx, gz)) {
          sceneObjectsRef.current.hoveredCell = { x: gx, z: gz };
        } else {
          sceneObjectsRef.current.hoveredCell = null;
        }
        sceneObjectsRef.current.hoveredWallEdge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
      }
    };

    const findFurnitureHit = (): string | null => {
      const hits = raycaster.intersectObjects(furnitureGroup.children, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.furnitureId) cur = cur.parent;
        if (cur?.userData.furnitureId) {
          return cur.userData.furnitureId as string;
        }
      }
      return null;
    };

    const findWallOpeningHit = (): string | null => {
      const hits = raycaster.intersectObjects(wallGroup.children, true);
      for (const hit of hits) {
        let cur: THREE.Object3D | null = hit.object;
        while (cur && !cur.userData.openingWallId) cur = cur.parent;
        if (cur?.userData.openingWallId) {
          return cur.userData.openingWallId as string;
        }
      }
      return null;
    };

    const releaseTouchPointer = (ev: PointerEvent) => {
      if (ev.pointerType !== 'touch') return;
      touchPoints.delete(ev.pointerId);
      if (touchPoints.size === 0) {
        prevSingleTouch = null;
        prevTwoTouch = null;
        controls.enabled = true;
      } else if (touchPoints.size === 1) {
        // Transition smoothly back to remaining finger without any camera jump
        const [[remId, remPt]] = Array.from(touchPoints.entries());
        prevSingleTouch = { id: remId, x: remPt.x, y: remPt.y };
        prevTwoTouch = null;
      } else {
        const pair = readSortedTwoTouches();
        if (pair) {
          const [p1, p2] = pair;
          prevTwoTouch = {
            dist: Math.hypot(p2.x - p1.x, p2.y - p1.y),
            angle: Math.atan2(p2.y - p1.y, p2.x - p1.x),
            midY: (p1.y + p2.y) * 0.5,
          };
        }
      }
    };

    const onPointerCancel = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);
      releaseTouchPointer(ev);
      if (lineStroke && ev.pointerId === lineStroke.pointerId) endLineStroke();
      if (floorStroke && ev.pointerId === floorStroke.pointerId) {
        floorStroke = null;
        if (touchPoints.size === 0) controls.enabled = true;
      }
    };

    const onPointerUp = (ev: PointerEvent) => {
      activePointers.delete(ev.pointerId);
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
      const wasTouchDragOrMulti =
        ev.pointerType === 'touch' && (touchWasMulti || touchGestureMoved);
      releaseTouchPointer(ev);

      if (floorStroke && ev.pointerId === floorStroke.pointerId) {
        floorStroke = null;
        if (touchPoints.size === 0) controls.enabled = true;
        return;
      }

      if (wasTouchDragOrMulti) return;

      const dist = Math.hypot(ev.clientX - downX, ev.clientY - downY);
      if (dist > 10) return; // Ignore camera orbit/pan drags

      updatePointer(ev);
      raycaster.setFromCamera(pointer, camera);
      const p = propsRef.current;

      // 1. Build Mode: Wall / Door / Window / Move Opening tool
      if (p.mode === 'build' && p.buildTool.kind === 'wall') {
        if (p.buildTool.wallOpeningMode === 'move_opening' && !p.buildTool.movingOpening) {
          const hitWallId = findWallOpeningHit();
          if (hitWallId) {
            p.onPickWallOpening(hitWallId);
            return;
          }
          if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
            const edge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
            if (edge) {
              p.onPickWallOpening(`${edge.orientation}_${edge.x}_${edge.z}`);
            }
          }
          return;
        }
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const edge = computeWallEdgeFromPoint(_vec3A.x, _vec3A.z);
          if (edge) {
            p.onWallEdgeClick(edge.x, edge.z, edge.orientation);
          }
        }
        return;
      }

      // 2. Build Mode: Floor painting tool (fallback single tap)
      if (p.mode === 'build' && p.buildTool.kind === 'floor') {
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            p.onFloorPaintCells([{ x: gx, z: gz }], true);
          }
        }
        return;
      }

      // 3. Build Mode: Moving a selected furniture item -> drop onto tapped grid cell
      if (p.mode === 'build' && p.buildTool.kind === 'move') {
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z);
          }
        }
        return;
      }

      // 4. Build Mode: Placing new catalog furniture (if tapping directly on an existing piece while blocked, select it instead!)
      if (p.mode === 'build' && p.buildTool.kind === 'furniture') {
        const hitId = findFurnitureHit();
        if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
          const gx = Math.floor(_vec3A.x);
          const gz = Math.floor(_vec3A.z);
          if (isCellInLot(gx, gz)) {
            const validHere =
              p.buildTool.catalogId &&
              canPlaceFurniture(p.house, p.buildTool.catalogId, gx, gz, p.buildTool.rotation);
            if (!validHere && hitId) {
              // User tapped an already-placed piece of furniture — select it directly!
              p.onFurnitureClick(hitId, ev.clientX, ev.clientY);
              return;
            }
            p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z);
          }
        }
        return;
      }

      // 5. Live Mode: Sim clicks
      if (p.mode === 'live') {
        const simHits = raycaster.intersectObjects(simGroup.children, true);
        if (simHits.length > 0) {
          let cur: THREE.Object3D | null = simHits[0].object;
          while (cur && !cur.userData.simId) cur = cur.parent;
          if (cur?.userData.simId) {
            p.onSimClick(cur.userData.simId as string, ev.clientX, ev.clientY);
            return;
          }
        }
      }

      // 6. Live Mode OR Build Mode Select tool: check furniture hits first
      const hitFurnitureId = findFurnitureHit();
      if (hitFurnitureId) {
        p.onFurnitureClick(hitFurnitureId, ev.clientX, ev.clientY);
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

      // 7. Ground click (walk in Live Mode, or deselect in Build Mode)
      if (raycaster.ray.intersectPlane(groundPlane, _vec3A)) {
        const gx = Math.floor(_vec3A.x);
        const gz = Math.floor(_vec3A.z);
        if (isCellInLot(gx, gz)) {
          if (p.mode === 'live') {
            walkRipple.position.set(_vec3A.x, 0.055, _vec3A.z);
            walkRipple.scale.set(0.3, 0.3, 0.3);
            walkRipple.visible = true;
            sceneObjectsRef.current.walkRippleAge = 0;
          }
          p.onFloorClick(gx, gz, _vec3A.x, _vec3A.z);
        }
      }
    };

    renderer.domElement.addEventListener('pointerdown', onPointerDown);
    renderer.domElement.addEventListener('pointermove', onPointerMove);
    renderer.domElement.addEventListener('pointerup', onPointerUp);
    renderer.domElement.addEventListener('pointercancel', onPointerCancel);

    const onContextLost = (e: Event) => {
      e.preventDefault();
      setContextLost(true);
    };
    const onContextRestored = () => setContextLost(false);
    renderer.domElement.addEventListener('webglcontextlost', onContextLost);
    renderer.domElement.addEventListener('webglcontextrestored', onContextRestored);

    const onResize = () => {
      const w = container.clientWidth || window.innerWidth;
      const h = container.clientHeight || window.innerHeight;
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      renderer.setSize(w, h);
    };
    window.addEventListener('resize', onResize);

    const syncSceneFromProps = (elapsed: number, dt: number) => {
      const p = propsRef.current;
      const so = sceneObjectsRef.current;

      // 1. Atmospheric Day / Sunset / Night Cycle
      const h = p.timeOfDay;
      let dayFactor = 0;
      let sunsetFactor = 0;
      if (h >= 7 && h <= 17.5) {
        dayFactor = 1;
      } else if (h > 5 && h < 7) {
        sunsetFactor = (h - 5) / 2;
        dayFactor = sunsetFactor * 0.6;
      } else if (h > 17.5 && h < 20.5) {
        const t = (h - 17.5) / 3;
        sunsetFactor = Math.sin(t * Math.PI);
        dayFactor = 1 - t;
      }

      const weather = p.weather ?? 'sunny';
      _curTop.copy(_skyNightTop).lerp(_skyDayTop, dayFactor).lerp(_skySunsetTop, sunsetFactor * 0.65);
      _curBot.copy(_skyNightBot).lerp(_skyDayBot, dayFactor).lerp(_skySunsetBot, sunsetFactor * 0.7);
      if (weather === 'cloudy') {
        _curTop.lerp(_skyCloudyTop, 0.48 * dayFactor + 0.15);
        _curBot.lerp(_skyCloudyBot, 0.45 * dayFactor + 0.12);
      } else if (weather === 'rain') {
        _curTop.lerp(_skyRainTop, 0.72 * dayFactor + 0.25);
        _curBot.lerp(_skyRainBot, 0.68 * dayFactor + 0.22);
      }
      skyUniforms.uTopColor.value.copy(_curTop);
      skyUniforms.uBottomColor.value.copy(_curBot);
      (scene.background as THREE.Color).copy(_curBot);
      const fog = scene.fog as THREE.FogExp2;
      fog.color.copy(_curBot);
      fog.density = weather === 'rain' ? 0.021 : weather === 'cloudy' ? 0.017 : 0.0145;

      _sunCur.copy(_sunNight).lerp(_sunDay, dayFactor).lerp(_sunSunset, sunsetFactor * 0.72);
      sunLight.color.copy(_sunCur);
      const weatherSunMult = weather === 'rain' ? 0.46 : weather === 'cloudy' ? 0.72 : 1.0;
      sunLight.intensity = (0.42 + dayFactor * 0.98 + sunsetFactor * 0.3) * weatherSunMult;
      hemiLight.intensity = (0.36 + dayFactor * 0.3) * (weather === 'rain' ? 0.78 : 1.0);
      interiorWarmLight.intensity = 0.28 + (1 - dayFactor) * 1.25 + (weather === 'rain' ? 0.3 : 0);
      patioLanternLight.intensity = 0.1 + (1 - dayFactor) * 1.15;

      // Dynamically illuminate indoor window sunbeams & sunlit floor pools during daylight
      const beamStrength = Math.max(0, dayFactor * (weather === 'rain' ? 0.0 : weather === 'cloudy' ? 0.25 : 1.0));
      for (const bm of so.windowBeamMats) {
        const baseOp = (bm.userData.baseOpacity as number) ?? 0.14;
        bm.opacity = baseOp * beamStrength;
        bm.visible = beamStrength > 0.03;
      }

      // Animate falling 3D raindrops when weather === 'rain'
      rainLines.visible = weather === 'rain';
      if (weather === 'rain') {
        const dropSpeed = dt * 15.5;
        for (let i = 0; i < RAIN_COUNT; i++) {
          const idx = i * 6;
          rainPositions[idx + 1] -= dropSpeed;
          rainPositions[idx + 4] -= dropSpeed;
          if (rainPositions[idx + 1] < 0.25) {
            const resetY = 12.8 + (i % 5) * 0.45;
            rainPositions[idx + 1] = resetY;
            rainPositions[idx + 4] = resetY - 0.55;
          }
        }
        rainPosAttr.needsUpdate = true;
      }

      const sunAngle = ((h - 6) / 12) * Math.PI;
      const clampedAngle = Math.max(0.28, Math.min(Math.PI - 0.28, sunAngle));
      sunLight.position.set(
        6 + Math.cos(clampedAngle) * 15,
        7 + Math.sin(clampedAngle) * 16,
        13
      );

      // 2. Grid visibility
      gridHelper.visible = p.mode === 'build';

      // 3. Sync PBR Floors with custom color support, bump & sheen
      const floorSig = JSON.stringify(p.house.floorTiles);
      if (floorSig !== so.floorSig) {
        so.floorSig = floorSig;
        disposeObject3D(floorGroup);
        floorGroup.clear();
        const tileGeo = new THREE.BoxGeometry(1.002, 0.042, 1.002);
        const matByKey = new Map<string, THREE.MeshPhysicalMaterial>();
        for (const [key, tileVal] of Object.entries(p.house.floorTiles)) {
          const [xs, zs] = key.split(',');
          const x = Number(xs);
          const z = Number(zs);
          let mat = matByKey.get(tileVal);
          if (!mat) {
            const parsed = parseFloorTileValue(tileVal);
            const st = FLOOR_STYLES.find((f) => f.id === parsed.styleId) ?? FLOOR_STYLES[0];
            const texSet = getFloorTextureSet(st, so.maxAniso, parsed.colorOverride);
            const isGlossyTile = st.pattern === 'tile' || st.pattern === 'checker';
            const isWood = st.pattern === 'wood' || st.pattern === 'herringbone';
            const isCarpet = st.pattern === 'carpet';
            mat = new THREE.MeshPhysicalMaterial({
              map: texSet.map,
              bumpMap: texSet.bumpMap,
              bumpScale: isCarpet ? 0.028 : isGlossyTile ? 0.015 : 0.02,
              roughness: isGlossyTile ? 0.22 : isWood ? 0.42 : isCarpet ? 0.93 : 0.72,
              metalness: isGlossyTile ? 0.06 : 0.02,
              clearcoat: isGlossyTile ? 0.68 : isWood ? 0.34 : 0,
              clearcoatRoughness: 0.24,
            });
            matByKey.set(tileVal, mat);
          }
          const tile = new THREE.Mesh(tileGeo, mat);
          tile.position.set(x + 0.5, 0.01, z + 0.5);
          tile.receiveShadow = true;
          floorGroup.add(tile);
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
          if (w.orientation === 'h') {
            if (w.x < houseMinX) houseMinX = w.x;
            if (w.x + 1 > houseMaxX) houseMaxX = w.x + 1;
            if (w.z < houseMinZ) houseMinZ = w.z;
            if (w.z > houseMaxZ) houseMaxZ = w.z;
          } else {
            if (w.x < houseMinX) houseMinX = w.x;
            if (w.x > houseMaxX) houseMaxX = w.x;
            if (w.z < houseMinZ) houseMinZ = w.z;
            if (w.z + 1 > houseMaxZ) houseMaxZ = w.z + 1;
          }
        }
      }
      const houseCx = (houseMinX + houseMaxX) / 2;
      const houseCz = (houseMinZ + houseMaxZ) / 2;

      if (p.wallMode === 'cutaway') {
        const camDx = camera.position.x - houseCx;
        const camDz = camera.position.z - houseCz;
        const hysteresis = 1.15;
        if (camDx > hysteresis && so.camSignX !== 1) so.camSignX = 1;
        else if (camDx < -hysteresis && so.camSignX !== -1) so.camSignX = -1;
        if (camDz > hysteresis && so.camSignZ !== 1) so.camSignZ = 1;
        else if (camDz < -hysteresis && so.camSignZ !== -1) so.camSignZ = -1;
      }

      const cutawayQuadKey = p.wallMode === 'cutaway' ? `${so.camSignX},${so.camSignZ}` : 'fixed';
      const wallSig = `${p.house.wallStyleId}|${p.house.wallColor ?? ''}|${p.house.doorColor ?? ''}|${p.house.windowColor ?? ''}|${p.wallMode}|${cutawayQuadKey}|${Object.keys(p.house.floorTiles).length}|${p.house.walls
        .map((w) => `${w.id}:${w.opening ?? ''}:${w.openingColor ?? ''}`)
        .join(',')}`;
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
        so.windowBeamMats = [];
        so.doors = [];
        const style = WALL_STYLES.find((w) => w.id === p.house.wallStyleId) ?? WALL_STYLES[0];
        const wallTexSet = getWallTextureSet(style, so.maxAniso, p.house.wallColor);
        const wallMat = new THREE.MeshStandardMaterial({
          color: '#f0ece4',
          map: wallTexSet.map,
          bumpMap: wallTexSet.bumpMap,
          bumpScale:
            style.pattern === 'brick' || style.pattern === 'stonewall'
              ? 0.032
              : style.pattern === 'subway'
              ? 0.02
              : 0.015,
          roughness: style.pattern === 'subway' ? 0.38 : 0.86,
          metalness: style.pattern === 'subway' ? 0.04 : 0.01,
          envMapIntensity: 0.42,
        });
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

        for (const seg of p.house.walls) {
          const isH = seg.orientation === 'h';
          // Determine outward exterior normal (nx, nz) from floor footprint & perimeter bounds
          let outNx = 0;
          let outNz = 0;
          if (isH) {
            const hasNorth = Boolean(p.house.floorTiles[`${seg.x},${seg.z - 1}`]);
            const hasSouth = Boolean(p.house.floorTiles[`${seg.x},${seg.z}`]);
            if (seg.z <= houseMinZ || (!hasNorth && hasSouth)) {
              outNz = -1;
            } else if (seg.z >= houseMaxZ || (hasNorth && !hasSouth)) {
              outNz = 1;
            } else if (!hasNorth && !hasSouth) {
              outNz = seg.z < houseCz ? -1 : 1;
            }
          } else {
            const hasWest = Boolean(p.house.floorTiles[`${seg.x - 1},${seg.z}`]);
            const hasEast = Boolean(p.house.floorTiles[`${seg.x},${seg.z}`]);
            if (seg.x <= houseMinX || (!hasWest && hasEast)) {
              outNx = -1;
            } else if (seg.x >= houseMaxX || (hasWest && !hasEast)) {
              outNx = 1;
            } else if (!hasWest && !hasEast) {
              outNx = seg.x < houseCx ? -1 : 1;
            }
          }

          // Back wall = exterior wall whose outward normal points AWAY from the camera quadrant
          const isBackWall =
            (outNx !== 0 || outNz !== 0) && outNx * so.camSignX + outNz * so.camSignZ < 0;

          const height =
            p.wallMode === 'low'
              ? 0.48
              : p.wallMode === 'full' || p.wallMode === 'roof'
              ? 2.4
              : isBackWall
              ? 2.4
              : 0.48;

          const length = 1.06;
          const thick = 0.15;
          const wx = isH ? seg.x + 0.5 : seg.x;
          const wz = isH ? seg.z : seg.z + 0.5;

          // Architectural Door Opening (customizable leaf + frame color!)
          if (seg.opening === 'door') {
            const doorHex = seg.openingColor ?? p.house.doorColor ?? '#b8844c';
            const doorLeafMat = getOpeningMat(doorHex, 1.0, 0.52);
            const doorTrimMat = getOpeningMat(doorHex, 0.78, 0.58);
            const doorPanelMat = getOpeningMat(doorHex, 0.88, 0.56);

            if (height > 2) {
              const headerH = 0.46;
              const header = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? length : thick, headerH, isH ? thick : length),
                [wallMat, wallMat, topCapMat, wallMat, wallMat, wallMat]
              );
              header.position.set(wx, height - headerH / 2, wz);
              header.castShadow = true;
              header.receiveShadow = true;
              wallGroup.add(header);
            }

            [-0.44, 0.44].forEach((offset) => {
              const pierH = height > 2 ? height - 0.46 : height;
              const pier = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 0.18 : thick, pierH, isH ? thick : 0.18),
                [wallMat, wallMat, topCapMat, wallMat, wallMat, wallMat]
              );
              pier.position.set(isH ? wx + offset : wx, pierH / 2, isH ? wz : wz + offset);
              pier.castShadow = true;
              wallGroup.add(pier);
            });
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
          const isDefaultStarterWin =
            seg.opening === undefined &&
            ((seg.orientation === 'h' && seg.z === 1 && (seg.x === 3 || seg.x === 7)) ||
              (seg.orientation === 'v' && seg.x === 1 && (seg.z === 5 || seg.z === 6)));
          const wantsWindow = seg.opening === 'window' || isDefaultStarterWin;
          const hasWindow = height > 2 && wantsWindow;

          if (hasWindow) {
            const winHex = seg.openingColor ?? p.house.windowColor ?? '#8f6034';
            const winFrameMat = getOpeningMat(winHex, 1.0, 0.52);
            const winMullionMat = getOpeningMat(winHex, 1.24, 0.46);

            // TRUE HOLLOW ARCHITECTURAL WINDOW CUTOUT (4 wall pieces surrounding open glass!)
            const winBottom = 0.86;
            const winTop = 1.94;
            const winH = winTop - winBottom; // 1.08
            const winY = (winBottom + winTop) / 2; // 1.40
            const headerH = height - winTop; // 0.46

            // 1. Lower wall under window sill
            const botWall = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? length : thick, winBottom, isH ? thick : length),
              [wallMat, wallMat, wallMat, wallMat, wallMat, wallMat]
            );
            botWall.position.set(wx, winBottom / 2, wz);
            botWall.castShadow = true;
            botWall.receiveShadow = true;
            wallGroup.add(botWall);

            // 2. Top header wall above window lintel (with dark cutaway cap on top)
            const topWall = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? length : thick, headerH, isH ? thick : length),
              [wallMat, wallMat, topCapMat, wallMat, wallMat, wallMat]
            );
            topWall.position.set(wx, winTop + headerH / 2, wz);
            topWall.castShadow = true;
            topWall.receiveShadow = true;
            wallGroup.add(topWall);

            // 3. Left & right side wall piers flanking the open glass aperture
            [-0.45, 0.45].forEach((offset) => {
              const pier = new THREE.Mesh(
                new THREE.BoxGeometry(isH ? 0.16 : thick, winH, isH ? thick : 0.16),
                wallMat
              );
              pier.position.set(isH ? wx + offset : wx, winY, isH ? wz : wz + offset);
              pier.castShadow = true;
              pier.receiveShadow = true;
              wallGroup.add(pier);
            });

            // 4. Crisp recessed colored window frame (sill, lintel, side jambs)
            const sill = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.84 : 0.24, 0.06, isH ? 0.24 : 0.84),
              winFrameMat
            );
            sill.position.set(wx, winBottom + 0.02, wz);
            sill.userData.openingWallId = seg.id;
            wallGroup.add(sill);

            const lintel = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.84 : 0.22, 0.055, isH ? 0.22 : 0.84),
              winFrameMat
            );
            lintel.position.set(wx, winTop - 0.02, wz);
            lintel.userData.openingWallId = seg.id;
            wallGroup.add(lintel);

            [-0.37, 0.37].forEach((offset) => {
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
            wallGroup.add(mullionV);

            const mullionH = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.72 : 0.05, 0.028, isH ? 0.05 : 0.72),
              winMullionMat
            );
            mullionH.position.set(wx, winY, wz);
            mullionH.userData.openingWallId = seg.id;
            wallGroup.add(mullionH);

            // 6. Crystal-clear thin glass pane (you see grass, flowers & golden trees right through!)
            const pane = new THREE.Mesh(
              new THREE.BoxGeometry(isH ? 0.72 : 0.018, winH - 0.08, isH ? 0.018 : 0.72),
              glassMat
            );
            pane.position.set(wx, winY, wz);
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
              : seg.x <= houseCx
              ? 1
              : -1;
            const shaftMat = new THREE.MeshBasicMaterial({
              color: '#fff3c4',
              transparent: true,
              opacity: 0.13,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
            });
            shaftMat.userData.baseOpacity = 0.13;
            so.windowBeamMats.push(shaftMat);

            const shaft = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 1.85), shaftMat);
            if (isH) {
              shaft.position.set(wx, 0.88, wz + indoorSign * 0.62);
              shaft.rotation.x = indoorSign * -0.68;
            } else {
              shaft.position.set(wx + indoorSign * 0.62, 0.88, wz);
              shaft.rotation.y = Math.PI / 2;
              shaft.rotation.x = indoorSign * -0.68;
            }
            shaft.renderOrder = 3;
            wallGroup.add(shaft);

            const poolMat = new THREE.MeshBasicMaterial({
              color: '#fff5cc',
              transparent: true,
              opacity: 0.2,
              side: THREE.DoubleSide,
              depthWrite: false,
              blending: THREE.AdditiveBlending,
              polygonOffset: true,
              polygonOffsetFactor: -2,
              polygonOffsetUnits: -2,
            });
            poolMat.userData.baseOpacity = 0.2;
            so.windowBeamMats.push(poolMat);

            const floorPool = new THREE.Mesh(new THREE.PlaneGeometry(0.74, 1.05), poolMat);
            floorPool.rotation.x = -Math.PI / 2;
            if (isH) {
              floorPool.position.set(wx, 0.044, wz + indoorSign * 0.95);
            } else {
              floorPool.rotation.z = Math.PI / 2;
              floorPool.position.set(wx + indoorSign * 0.95, 0.044, wz);
            }
            floorPool.renderOrder = 1;
            wallGroup.add(floorPool);
            continue;
          }

          // Standard Solid Wall Segment (with low cutaway window sill marker if window is on a low wall!)
          const mesh = new THREE.Mesh(
            new THREE.BoxGeometry(isH ? length : thick, height, isH ? thick : length),
            [wallMat, wallMat, topCapMat, wallMat, wallMat, wallMat]
          );
          mesh.position.set(wx, height / 2, wz);
          mesh.castShadow = true;
          mesh.receiveShadow = true;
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

        // Architectural Pitched Gable Roof when wallMode === 'roof'
        if (p.wallMode === 'roof') {
          const roofMat = new THREE.MeshStandardMaterial({
            color: '#475569',
            roughness: 0.76,
            metalness: 0.08,
          });
          const ridgeMat = new THREE.MeshStandardMaterial({
            color: '#334155',
            roughness: 0.68,
            metalness: 0.1,
          });
          const roofW = 9.7;
          const roofD = 8.7;
          const cx = 5.5;
          const cz = 5.0;
          const eaveY = 2.42;
          const peakH = 1.65;
          const halfD = roofD / 2;
          const slopeLen = Math.hypot(halfD, peakH);
          const slopeAngle = Math.atan2(peakH, halfD);

          const slopeFront = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.14, slopeLen), roofMat);
          slopeFront.position.set(cx, eaveY + peakH / 2, cz + halfD / 2);
          slopeFront.rotation.x = slopeAngle;
          slopeFront.castShadow = true;
          slopeFront.receiveShadow = true;
          wallGroup.add(slopeFront);

          const slopeBack = new THREE.Mesh(new THREE.BoxGeometry(roofW, 0.14, slopeLen), roofMat);
          slopeBack.position.set(cx, eaveY + peakH / 2, cz - halfD / 2);
          slopeBack.rotation.x = -slopeAngle;
          slopeBack.castShadow = true;
          slopeBack.receiveShadow = true;
          wallGroup.add(slopeBack);

          // Ridge beam cap
          const ridge = new THREE.Mesh(new THREE.BoxGeometry(roofW + 0.12, 0.16, 0.28), ridgeMat);
          ridge.position.set(cx, eaveY + peakH + 0.04, cz);
          ridge.castShadow = true;
          wallGroup.add(ridge);

          // Left & right triangular gable infill walls
          const gableShape = new THREE.Shape();
          gableShape.moveTo(-halfD + 0.25, 0);
          gableShape.lineTo(halfD - 0.25, 0);
          gableShape.lineTo(0, peakH);
          gableShape.closePath();
          const gableGeo = new THREE.ExtrudeGeometry(gableShape, { depth: 0.16, bevelEnabled: false });
          gableGeo.rotateY(Math.PI / 2);
          [-4.58, 4.42].forEach((gxOff) => {
            const gable = new THREE.Mesh(gableGeo, topCapMat);
            gable.position.set(cx + gxOff, eaveY - 0.02, cz);
            gable.castShadow = true;
            wallGroup.add(gable);
          });

          // Architectural brick chimney
          const chimney = new THREE.Mesh(
            new THREE.BoxGeometry(0.76, 1.55, 0.76),
            new THREE.MeshStandardMaterial({ color: '#9a5844', roughness: 0.85, metalness: 0.03 })
          );
          chimney.position.set(cx + 2.6, eaveY + 1.55, cz - 1.4);
          chimney.castShadow = true;
          wallGroup.add(chimney);
          const chimneyCap = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.1, 0.88), ridgeMat);
          chimneyCap.position.set(cx + 2.6, eaveY + 2.34, cz - 1.4);
          wallGroup.add(chimneyCap);
        }
      }

      // 5. Sync Placed Furniture (including progressive Easel & Garden visual stages!)
      const activeIds = new Set(p.house.furniture.map((f) => f.instanceId));
      for (const [id, entry] of so.furnitureMap.entries()) {
        if (!activeIds.has(id)) {
          furnitureGroup.remove(entry.group);
          disposeObject3D(entry.group);
          so.furnitureMap.delete(id);
        }
      }

      const movingId = p.mode === 'build' && p.buildTool.kind === 'move' ? p.buildTool.movingInstanceId : undefined;

      for (const pf of p.house.furniture) {
        const easelSig = pf.easelState
          ? `${pf.easelState.style}:${getPaintingStage(pf.easelState.progress)}:${Math.min(10, Math.floor(pf.easelState.skillLevel))}:${pf.easelState.seed}`
          : 'empty';
        const gardenSig = pf.gardenState
          ? `${pf.gardenState.crop}:${getGardenStage(pf.gardenState.progress)}:${pf.gardenState.watered ? 1 : 0}`
          : 'bare';
        const pcSig = pf.computerState
          ? `${pf.computerState.projectType}:${pf.computerState.progress >= 100 ? 100 : Math.floor(pf.computerState.progress / 10) * 10}`
          : 'idle';
        const mealSig = pf.servedMeal
          ? `${pf.servedMeal.recipeId}:${pf.servedMeal.servingsLeft}:${pf.servedMeal.color}`
          : 'none';
        const hasMail =
          pf.catalogId === 'mailbox' && hasMailWaiting(pf.lastMailDay, p.day ?? 1, p.timeOfDay);
        const sig = `${pf.catalogId}|${pf.color}|${pf.materialFinish ?? 'default'}|${pf.gridX}|${pf.gridZ}|${pf.rotation}|${easelSig}|${gardenSig}|${pcSig}|${mealSig}|${pf.isOpen ? 1 : 0}|${pf.activeCookingColor ?? ''}|${hasMail ? 'mail' : ''}`;
        let existing = so.furnitureMap.get(pf.instanceId);
        if (!existing || existing.sig !== sig) {
          if (existing) {
            furnitureGroup.remove(existing.group);
            disposeObject3D(existing.group);
          }
          const model = buildFurnitureModel(
            pf.catalogId,
            pf.color,
            so.maxAniso,
            {
              easelState: pf.easelState,
              gardenState: pf.gardenState,
              computerState: pf.computerState,
              servedMeal: pf.servedMeal,
              isOpen: pf.isOpen,
              activeCookingColor: pf.activeCookingColor,
              hasMail,
            },
            pf.materialFinish
          );
          const fp = getFurnitureFootprint(pf.catalogId, pf.gridX, pf.gridZ, pf.rotation);
          model.position.set(pf.gridX + fp.w / 2, 0.032, pf.gridZ + fp.d / 2);
          model.rotation.y = (pf.rotation * Math.PI) / 2;
          model.userData.furnitureId = pf.instanceId;
          furnitureGroup.add(model);
          existing = { sig, group: model };
          so.furnitureMap.set(pf.instanceId, existing);
        }
        // Keep furniture ALWAYS visible! When moving, only hide original if hovering over a DIFFERENT cell
        const movingOrig = movingId
          ? p.house.furniture.find((f) => f.instanceId === movingId)
          : undefined;
        const ghostCell =
          so.hoveredCell ?? (movingOrig ? { x: movingOrig.gridX, z: movingOrig.gridZ } : null);
        existing.group.visible = pf.instanceId !== movingId || !ghostCell;
      }

      // Crisp illuminated selection pad beneath selected furniture
      if (p.mode === 'build' && p.selectedFurnitureId) {
        const sel = p.house.furniture.find((f) => f.instanceId === p.selectedFurnitureId);
        if (sel) {
          const fp = getFurnitureFootprint(sel.catalogId, sel.gridX, sel.gridZ, sel.rotation);
          selectionBox.position.set(sel.gridX + fp.w / 2, 0.056, sel.gridZ + fp.d / 2);
          selectionBox.scale.set(fp.w + 0.08, 1, fp.d + 0.08);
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
        ? p.house.furniture.find((f) => f.instanceId === movingId)
        : undefined;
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
        const valid = canPlaceFurniture(
          p.house,
          p.buildTool.catalogId,
          effectiveGhostCell.x,
          effectiveGhostCell.z,
          p.buildTool.rotation,
          p.buildTool.movingInstanceId
        );
        const gSig = `${p.buildTool.catalogId}|${p.buildTool.rotation}|${valid}`;
        if (gSig !== so.ghostSig) {
          so.ghostSig = gSig;
          while (ghostGroup.children.length > 0) {
            const c = ghostGroup.children.pop()!;
            disposeObject3D(c);
          }
          const preview = buildFurnitureModel(
            p.buildTool.catalogId,
            valid ? (p.buildTool.color ?? '#34d399') : '#ef4444',
            so.maxAniso
          );
          preview.traverse((ch) => {
            const m = ch as THREE.Mesh;
            if (m.isMesh && m.material && !m.userData.isHitBox) {
              const mat = (m.material as THREE.MeshStandardMaterial).clone();
              mat.transparent = true;
              mat.opacity = 0.78;
              if ('emissive' in mat) {
                mat.emissive = new THREE.Color(valid ? '#10b981' : '#dc2626');
                mat.emissiveIntensity = valid ? 0.28 : 0.52;
              }
              m.material = mat;
              m.castShadow = false;
            }
          });
          ghostGroup.add(preview);
        }
        const fp = getFurnitureFootprint(
          p.buildTool.catalogId,
          effectiveGhostCell.x,
          effectiveGhostCell.z,
          p.buildTool.rotation
        );
        ghostGroup.position.set(effectiveGhostCell.x + fp.w / 2, 0.045, effectiveGhostCell.z + fp.d / 2);
        ghostGroup.rotation.y = (p.buildTool.rotation * Math.PI) / 2;
        ghostGroup.visible = true;
      } else {
        ghostGroup.visible = false;
      }

      // 6b. Live 3D Wall / Door / Window Ghost Preview on hovered grid edge
      if (p.mode === 'build' && p.buildTool.kind === 'wall' && so.hoveredWallEdge) {
        const edge = so.hoveredWallEdge;
        const isH = edge.orientation === 'h';
        wallGhost.position.set(isH ? edge.x + 0.5 : edge.x, 1.18, isH ? edge.z : edge.z + 0.5);
        wallGhost.rotation.y = isH ? 0 : Math.PI / 2;
        const wMode = p.buildTool.wallOpeningMode ?? 'build';
        const wgMat = wallGhost.material as THREE.MeshBasicMaterial;
        if (wMode === 'move_opening') {
          if (p.buildTool.movingOpening) {
            wgMat.color.set(
              p.buildTool.movingOpening.openingColor ??
                (p.buildTool.movingOpening.opening === 'door' ? '#10b981' : '#38bdf8')
            );
            wgMat.opacity = 0.58;
            wallGhost.visible = true;
          } else {
            const hoverId = `${edge.orientation}_${edge.x}_${edge.z}`;
            const hoveredSeg = p.house.walls.find((w) => w.id === hoverId);
            const isDefaultWin =
              hoveredSeg &&
              hoveredSeg.opening === undefined &&
              ((hoveredSeg.orientation === 'h' &&
                hoveredSeg.z === 1 &&
                (hoveredSeg.x === 3 || hoveredSeg.x === 7)) ||
                (hoveredSeg.orientation === 'v' &&
                  hoveredSeg.x === 1 &&
                  (hoveredSeg.z === 5 || hoveredSeg.z === 6)));
            if (hoveredSeg && (hoveredSeg.opening === 'door' || hoveredSeg.opening === 'window' || isDefaultWin)) {
              wgMat.color.set('#38bdf8');
              wgMat.opacity = 0.5;
              wallGhost.visible = true;
            } else {
              wallGhost.visible = false;
            }
          }
        } else {
          wgMat.opacity = 0.42;
          if (wMode === 'erase') {
            wgMat.color.set('#f43f5e');
          } else if (wMode === 'window') {
            wgMat.color.set(p.buildTool.openingColor ?? '#38bdf8');
          } else if (wMode === 'door') {
            wgMat.color.set(p.buildTool.openingColor ?? '#10b981');
          } else {
            wgMat.color.set('#f59e0b');
          }
          wallGhost.visible = true;
        }
      } else {
        wallGhost.visible = false;
      }

      // 6c. 1x1 Floor Tile Swipe Brush Cursor Preview
      if (p.mode === 'build' && p.buildTool.kind === 'floor' && so.hoveredCell) {
        floorBrushCursor.position.set(so.hoveredCell.x + 0.5, 0.052, so.hoveredCell.z + 0.5);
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
          simGroup.remove(entry.rig.root);
          disposeObject3D(entry.rig.root);
          so.simMap.delete(id);
        }
      }

      const sleepingBedIds = new Set<string>();
      const activeTvIds = new Set<string>();
      const simHoursNow = (p.day ?? 1) * 24 + p.timeOfDay;
      const safeDt = Math.max(0.001, Math.min(dt, 0.06));
      const limbDamp = 1 - Math.exp(-safeDt * 13);

      for (let simIdx = 0; simIdx < p.sims.length; simIdx++) {
        const sim = p.sims[simIdx];
        const sig = JSON.stringify(sim.appearance);
        let entry = so.simMap.get(sim.id);
        if (!entry || entry.sig !== sig) {
          const prevEntry = entry;
          if (entry) {
            simGroup.remove(entry.rig.root);
            disposeObject3D(entry.rig.root);
          }
          const rig = buildSimCharacterModel(sim.appearance, so.maxAniso);
          rig.root.userData.simId = sim.id;
          simGroup.add(rig.root);
          entry = {
            sig,
            rig,
            vx: prevEntry ? prevEntry.vx : sim.x,
            vy: prevEntry ? prevEntry.vy : 0.032,
            vz: prevEntry ? prevEntry.vz : sim.z,
            vRotY: prevEntry ? prevEntry.vRotY : sim.rotationY,
            vPitch: prevEntry ? prevEntry.vPitch : 0,
            walkPhase: prevEntry ? prevEntry.walkPhase : simIdx * 1.3,
            walkBlend: prevEntry ? prevEntry.walkBlend : 0,
            inited: Boolean(prevEntry?.inited),
          };
          so.simMap.set(sim.id, entry);
        }

        const { rig } = entry;
        // Away at work: the Sim has left through the gate and is not on the lot for the shift
        const awayAtWork = sim.currentAction?.hobbyKind === 'work_shift' && sim.currentAction.elapsedSec > 0;
        rig.root.visible = !awayAtWork;
        const hasPath = (sim.path?.length ?? 0) > 0;
        const isMoving = hasPath || Math.hypot(sim.targetX - sim.x, sim.targetZ - sim.z) > 0.14;
        const anim = isMoving ? 'walk' : sim.currentAction?.animation ?? 'idle';
        const activeFurn = !isMoving && sim.currentAction?.furnitureId
          ? p.house.furniture.find((f) => f.instanceId === sim.currentAction?.furnitureId)
          : undefined;
        const lookAtFurn = !isMoving && sim.currentAction?.lookAtFurnitureId
          ? p.house.furniture.find((f) => f.instanceId === sim.currentAction?.lookAtFurnitureId)
          : undefined;

        if (lookAtFurn?.catalogId === 'tv_console') {
          activeTvIds.add(lookAtFurn.instanceId);
        } else if (activeFurn?.catalogId === 'tv_console') {
          activeTvIds.add(activeFurn.instanceId);
        }

        // Compute realistic furniture-mounted position & orientation when interacting!
        let posX = sim.x;
        let posY = 0.032;
        let posZ = sim.z;
        let rotY = sim.rotationY;
        let liePitch = 0;
        let sitBodyY = 0;
        let headYawTarget = 0;

        const mountLocal = (lx: number, ly: number, lz: number, rotOffset: number) => {
          if (!activeFurn) return;
          const fp = getFurnitureFootprint(
            activeFurn.catalogId,
            activeFurn.gridX,
            activeFurn.gridZ,
            activeFurn.rotation
          );
          const cx = activeFurn.gridX + fp.w / 2;
          const cz = activeFurn.gridZ + fp.d / 2;
          const fRot = (activeFurn.rotation * Math.PI) / 2;
          const cosR = Math.cos(fRot);
          const sinR = Math.sin(fRot);
          posX = cx + lx * cosR + lz * sinR;
          posZ = cz - lx * sinR + lz * cosR;
          posY = 0.032 + ly;
          rotY = fRot + rotOffset;
        };

        const slotSign = simIdx % 2 === 0 ? -1 : 1;

        if (activeFurn) {
          const cid = activeFurn.catalogId;
          if (anim === 'sleep' && (cid === 'bed_double' || cid === 'bed_queen')) {
            // Tucked cozily INSIDE bed on mattress sheet, head on pillow, body under duvet!
            sleepingBedIds.add(activeFurn.instanceId);
            mountLocal(slotSign * 0.42, 0.55, 0.88, 0);
            liePitch = -Math.PI / 2;
          } else if (anim === 'sleep' && (cid === 'bed_single' || cid === 'bed_kids')) {
            sleepingBedIds.add(activeFurn.instanceId);
            mountLocal(0, cid === 'bed_kids' ? 0.43 : 0.52, cid === 'bed_kids' ? 0.86 : 0.88, 0);
            liePitch = -Math.PI / 2;
          } else if (anim === 'sleep' && cid === 'sun_lounger') {
            mountLocal(0, 0.44, 0.78, 0);
            liePitch = -Math.PI / 2 + 0.24;
          } else if (anim === 'sleep' && (cid === 'sofa_modern' || cid === 'sofa_lshape')) {
            mountLocal(-0.76, 0.53, cid === 'sofa_lshape' ? -0.46 : 0.06, -Math.PI / 2);
            liePitch = -Math.PI / 2;
          } else if (anim === 'sit' && cid === 'sofa_modern') {
            mountLocal(slotSign * 0.4, 0, 0.06, 0);
            sitBodyY = -0.22;
          } else if (anim === 'sit' && cid === 'sofa_lshape') {
            mountLocal(simIdx % 2 === 0 ? 0.36 : -0.48, 0, simIdx % 2 === 0 ? -0.44 : 0.16, 0);
            sitBodyY = -0.22;
          } else if (anim === 'sit' && cid === 'armchair_fjord') {
            mountLocal(0, 0, 0.06, 0);
            sitBodyY = -0.22;
          } else if (anim === 'sit' && (cid === 'armchair_classic' || cid === 'pouf_round' || cid === 'dining_chair' || cid === 'bar_stool')) {
            mountLocal(0, 0, cid === 'armchair_classic' ? 0.06 : 0, 0);
            sitBodyY = cid === 'pouf_round' ? -0.28 : -0.22;
          } else if (anim === 'sit' && (cid === 'loveseat' || cid === 'garden_swing')) {
            mountLocal(slotSign * 0.37, 0, 0.06, 0);
            sitBodyY = -0.22;
          } else if (anim === 'sit' && cid === 'picnic_table') {
            mountLocal(slotSign * 0.4, 0, 0.45, Math.PI);
            sitBodyY = -0.24;
          } else if (anim === 'sit' && cid === 'toilet_classic') {
            mountLocal(0, 0, 0.08, 0);
            sitBodyY = -0.25;
          } else if (anim === 'type' && cid === 'desk_simple') {
            mountLocal(0, 0, 0.28, Math.PI);
            sitBodyY = -0.22;
          } else if (anim === 'sit' && cid === 'outdoor_bench') {
            mountLocal(slotSign * 0.4, 0, 0.06, 0);
            sitBodyY = -0.24;
          } else if ((anim === 'sit' || anim === 'eat') && cid === 'dining_table') {
            mountLocal(slotSign * 0.46, 0, 0.46, Math.PI);
            sitBodyY = -0.24;
          } else if ((anim === 'sit' || anim === 'eat') && cid === 'patio_table') {
            if (simIdx % 2 === 0) mountLocal(0, 0, 0.72, Math.PI);
            else mountLocal(0.72, 0, 0, -Math.PI / 2);
            sitBodyY = -0.24;
          } else if ((anim === 'sit' || anim === 'type' || anim === 'play') && cid === 'desk_computer') {
            mountLocal(-0.1, 0, 0.4, Math.PI);
            sitBodyY = -0.22;
          } else if ((anim === 'sit' || anim === 'play') && cid === 'piano_grand') {
            mountLocal(0, 0, 0.76, Math.PI);
            sitBodyY = -0.21;
          } else if (anim === 'sit' && cid === 'toilet_modern') {
            mountLocal(0, 0, 0.08, 0);
            sitBodyY = -0.25;
          } else if (anim === 'wash' && cid === 'bathtub_spa') {
            mountLocal(-0.24, 0.06, 0, Math.PI / 2);
            sitBodyY = -0.34;
          } else if (anim === 'wash' && cid === 'shower_cabin') {
            mountLocal(0, 0.1, 0, 0);
          } else if (anim === 'swim' && cid === 'outdoor_pool') {
            const swimAng = elapsed * 0.65 + simIdx * 2.1;
            mountLocal(Math.cos(swimAng) * 0.58, 0.22, Math.sin(swimAng) * 0.26, -swimAng);
            liePitch = Math.PI / 2 - 0.15;
          } else if (anim === 'workout' && cid === 'treadmill_pro') {
            mountLocal(0, 0.15, 0.06, Math.PI);
          } else if (cid === 'bed_double' || cid === 'bed_queen' || cid === 'bed_single' || cid === 'bed_kids') {
            // Sitting on edge of bed
            mountLocal(0, 0, 0.72, 0);
            sitBodyY = -0.2;
          } else {
            // Standing interaction: face straight toward the furniture center!
            const fp = getFurnitureFootprint(
              activeFurn.catalogId,
              activeFurn.gridX,
              activeFurn.gridZ,
              activeFurn.rotation
            );
            const fcx = activeFurn.gridX + fp.w / 2;
            const fcz = activeFurn.gridZ + fp.d / 2;
            rotY = Math.atan2(fcx - sim.x, fcz - sim.z);
          }

          // When sitting on a sofa/armchair watching the TV, gently turn head toward the TV!
          if (lookAtFurn) {
            const tvFp = getFurnitureFootprint(
              lookAtFurn.catalogId,
              lookAtFurn.gridX,
              lookAtFurn.gridZ,
              lookAtFurn.rotation
            );
            const tvX = lookAtFurn.gridX + tvFp.w / 2;
            const tvZ = lookAtFurn.gridZ + tvFp.d / 2;
            const desiredAngle = Math.atan2(tvX - posX, tvZ - posZ);
            let relYaw = desiredAngle - rotY;
            while (relYaw > Math.PI) relYaw -= Math.PI * 2;
            while (relYaw < -Math.PI) relYaw += Math.PI * 2;
            headYawTarget = Math.max(-0.85, Math.min(0.85, relYaw));
          }
        }

        // Smooth 60fps position, rotation & posture interpolation (eliminates 10Hz stepping!)
        const prevVx = entry.vx;
        const prevVz = entry.vz;
        const jumpDist = Math.hypot(posX - entry.vx, posZ - entry.vz);
        if (!entry.inited || jumpDist > 2.4) {
          entry.vx = posX;
          entry.vy = posY;
          entry.vz = posZ;
          entry.vRotY = rotY;
          entry.vPitch = liePitch;
          entry.inited = true;
        } else {
          const posAlpha = 1 - Math.exp(-safeDt * (isMoving ? 10.5 : 13.5));
          entry.vx += (posX - entry.vx) * posAlpha;
          entry.vy += (posY - entry.vy) * posAlpha;
          entry.vz += (posZ - entry.vz) * posAlpha;

          let rDiff = rotY - entry.vRotY;
          while (rDiff > Math.PI) rDiff -= Math.PI * 2;
          while (rDiff < -Math.PI) rDiff += Math.PI * 2;
          entry.vRotY += rDiff * (1 - Math.exp(-safeDt * 11.5));
          entry.vPitch += (liePitch - entry.vPitch) * (1 - Math.exp(-safeDt * 10.5));
        }

        const horizSpeed = Math.hypot(entry.vx - prevVx, entry.vz - prevVz) / safeDt;
        const visualWalking = isMoving || horizSpeed > 0.25;
        const targetWalkBlend = visualWalking ? Math.min(1, Math.max(0.32, horizSpeed / 2.4)) : 0;
        entry.walkBlend += (targetWalkBlend - entry.walkBlend) * (1 - Math.exp(-safeDt * 10.5));
        if (entry.walkBlend > 0.02) {
          entry.walkPhase += safeDt * (4.6 + Math.min(4.2, horizSpeed * 1.95));
        }

        rig.root.position.set(entry.vx, entry.vy, entry.vz);
        rig.root.rotation.y = entry.vRotY;
        rig.bodyGroup.rotation.x = entry.vPitch;
        rig.bodyGroup.position.x = 0;

        // Show/hide hand-held food & ingredient props
        const carryProp = sim.carryingProp ?? sim.currentAction?.carryProp ?? 'none';
        const carryColor = sim.carryingColor ?? sim.currentAction?.carryColor ?? '#f59e0b';
        rig.heldIngredients.visible = carryProp === 'ingredients';
        rig.heldPlate.visible = carryProp === 'plate';
        if (carryProp === 'plate') {
          (rig.heldPlateFood.material as THREE.MeshStandardMaterial).color.set(carryColor);
        }

        // Compute smooth target limb poses and damp smoothly every frame
        let tLeftLeg = 0;
        let tRightLeg = 0;
        let tLeftKnee = 0;
        let tRightKnee = 0;
        let tLeftArm = 0.04 * Math.sin(elapsed * 2);
        let tRightArm = -0.04 * Math.sin(elapsed * 2);
        let tBodyY = 0;
        let tBodySwayZ = 0;

        if (anim === 'walk' || (anim === 'idle' && entry.walkBlend > 0.08)) {
          const wb = Math.max(entry.walkBlend, anim === 'walk' ? 0.45 : 0);
          const ph = entry.walkPhase;
          const swing = Math.sin(ph) * 0.46 * wb;
          tLeftLeg = swing;
          tRightLeg = -swing;
          tLeftKnee = Math.max(0, -Math.sin(ph - 0.35)) * 0.72 * wb;
          tRightKnee = Math.max(0, Math.sin(ph - 0.35)) * 0.72 * wb;
          if (carryProp !== 'none') {
            tLeftArm = -0.82;
            tRightArm = -0.82;
          } else {
            tLeftArm = -swing * 0.62;
            tRightArm = swing * 0.62;
          }
          tBodyY = Math.abs(Math.sin(ph)) * 0.036 * wb;
          tBodySwayZ = Math.sin(ph) * 0.032 * wb;
        } else if (anim === 'workout') {
          const run = Math.sin(elapsed * 14) * 0.68;
          tLeftLeg = run;
          tRightLeg = -run;
          tLeftKnee = Math.max(0, -run) * 0.95;
          tRightKnee = Math.max(0, run) * 0.95;
          tLeftArm = -run * 0.8;
          tRightArm = run * 0.8;
          tBodyY = Math.abs(Math.sin(elapsed * 14)) * 0.075;
        } else if (anim === 'dance') {
          const beat = elapsed * 8.4;
          tLeftLeg = Math.sin(beat) * 0.28;
          tRightLeg = -Math.sin(beat) * 0.28;
          tLeftKnee = 0.15;
          tRightKnee = 0.15;
          tLeftArm = -1.15 + Math.sin(beat) * 0.45;
          tRightArm = -1.15 - Math.sin(beat) * 0.45;
          rig.bodyGroup.position.x = Math.sin(beat * 0.5) * 0.06;
          tBodyY = Math.abs(Math.sin(beat)) * 0.065;
        } else if (anim === 'swim') {
          const stroke = elapsed * 5.2;
          tLeftLeg = Math.sin(stroke * 2) * 0.32;
          tRightLeg = -Math.sin(stroke * 2) * 0.32;
          tLeftKnee = 0.18;
          tRightKnee = 0.18;
          tLeftArm = -2.4 + Math.sin(stroke) * 0.65;
          tRightArm = -2.4 + Math.cos(stroke) * 0.65;
          tBodyY = Math.sin(stroke) * 0.025;
        } else if (anim === 'sleep') {
          // Relaxed sleeping posture tucked neatly inside bed under the blanket
          tLeftLeg = 0.02;
          tRightLeg = -0.02;
          tLeftKnee = 0.05;
          tRightKnee = 0.05;
          tLeftArm = -0.08 + Math.sin(elapsed * 1.4) * 0.025;
          tRightArm = -0.08 - Math.sin(elapsed * 1.4) * 0.025;
          tBodyY = Math.sin(elapsed * 1.6) * 0.008;
        } else if (anim === 'eat') {
          tLeftLeg = -Math.PI / 2;
          tRightLeg = -Math.PI / 2;
          tLeftKnee = Math.PI / 2;
          tRightKnee = Math.PI / 2;
          tLeftArm = -0.58;
          const biteCycle = Math.sin(elapsed * 4.2);
          tRightArm = -0.75 - Math.max(0, biteCycle) * 0.72;
          tBodyY = sitBodyY || -0.22;
        } else if (anim === 'type') {
          tLeftLeg = -Math.PI / 2;
          tRightLeg = -Math.PI / 2;
          tLeftKnee = Math.PI / 2;
          tRightKnee = Math.PI / 2;
          tLeftArm = -0.82 + Math.sin(elapsed * 11) * 0.1;
          tRightArm = -0.82 + Math.cos(elapsed * 12) * 0.1;
          tBodyY = sitBodyY || -0.22;
        } else if (anim === 'sit') {
          tLeftLeg = -Math.PI / 2;
          tRightLeg = -Math.PI / 2;
          tLeftKnee = Math.PI / 2;
          tRightKnee = Math.PI / 2;
          tLeftArm = -0.35 + (lookAtFurn ? Math.sin(elapsed * 1.8) * 0.06 : 0);
          tRightArm = -0.35 - (lookAtFurn ? Math.sin(elapsed * 1.8) * 0.06 : 0);
          tBodyY = sitBodyY || -0.22;
        } else if (anim === 'wash' && activeFurn?.catalogId === 'bathtub_spa') {
          tLeftLeg = -1.38;
          tRightLeg = -1.38;
          tLeftKnee = 0.25;
          tRightKnee = 0.25;
          tLeftArm = -0.55 + Math.sin(elapsed * 3) * 0.15;
          tRightArm = -0.55 - Math.sin(elapsed * 3) * 0.15;
          tBodyY = sitBodyY;
        } else if (anim === 'play' && (activeFurn?.catalogId === 'piano_grand' || activeFurn?.catalogId === 'desk_computer')) {
          tLeftLeg = -Math.PI / 2;
          tRightLeg = -Math.PI / 2;
          tLeftKnee = Math.PI / 2;
          tRightKnee = Math.PI / 2;
          tLeftArm = -0.88 + Math.sin(elapsed * 9) * 0.15;
          tRightArm = -0.88 + Math.cos(elapsed * 10) * 0.15;
          tBodyY = sitBodyY || -0.22;
        } else if (anim === 'cook' || anim === 'paint' || anim === 'play' || anim === 'garden' || anim === 'wash') {
          tLeftKnee = anim === 'garden' ? 0.35 : 0;
          tRightKnee = anim === 'garden' ? 0.35 : 0;
          tLeftArm = -0.82 + Math.sin(elapsed * 6) * 0.18;
          tRightArm = -0.82 + Math.cos(elapsed * 7) * 0.25;
          tBodyY = anim === 'garden' ? -0.14 : 0;
        } else if (anim === 'talk') {
          tLeftArm = -0.38 + Math.sin(elapsed * 5) * 0.28;
          tRightArm = -0.38 - Math.sin(elapsed * 5.3) * 0.28;
        } else if (anim === 'hug') {
          tLeftArm = -1.05 + Math.sin(elapsed * 3.5) * 0.1;
          tRightArm = -1.05 + Math.sin(elapsed * 3.5) * 0.1;
          tBodyY = Math.sin(elapsed * 3.5) * 0.025;
        } else if (anim === 'flirt') {
          tLeftArm = -0.25 + Math.sin(elapsed * 4) * 0.15;
          tRightArm = -1.1 + Math.sin(elapsed * 6.5) * 0.35;
          tBodyY = Math.abs(Math.sin(elapsed * 4)) * 0.025;
        } else if (anim === 'argue') {
          tLeftArm = -0.7 + Math.sin(elapsed * 12) * 0.48;
          tRightArm = -0.7 - Math.sin(elapsed * 12) * 0.48;
          rig.bodyGroup.position.x = Math.sin(elapsed * 18) * 0.025;
          tBodyY = Math.abs(Math.sin(elapsed * 10)) * 0.03;
        } else if (anim === 'meditate') {
          tLeftLeg = -1.28;
          tRightLeg = -1.28;
          tLeftKnee = 1.68;
          tRightKnee = 1.68;
          tLeftArm = -0.46 + Math.sin(elapsed * 1.5) * 0.04;
          tRightArm = -0.46 + Math.sin(elapsed * 1.5) * 0.04;
          tBodyY = -0.34 + Math.sin(elapsed * 1.5) * 0.014;
        } else if (anim === 'stargaze') {
          tLeftArm = -0.14 + Math.sin(elapsed * 1.2) * 0.05;
          tRightArm = -0.52 + Math.sin(elapsed * 0.9) * 0.14;
          tBodySwayZ = Math.sin(elapsed * 0.85) * 0.018;
        }

        rig.leftLeg.rotation.x += (tLeftLeg - rig.leftLeg.rotation.x) * limbDamp;
        rig.rightLeg.rotation.x += (tRightLeg - rig.rightLeg.rotation.x) * limbDamp;
        rig.leftKnee.rotation.x += (tLeftKnee - rig.leftKnee.rotation.x) * limbDamp;
        rig.rightKnee.rotation.x += (tRightKnee - rig.rightKnee.rotation.x) * limbDamp;
        rig.leftArm.rotation.x += (tLeftArm - rig.leftArm.rotation.x) * limbDamp;
        rig.rightArm.rotation.x += (tRightArm - rig.rightArm.rotation.x) * limbDamp;
        rig.bodyGroup.position.y += (tBodyY - rig.bodyGroup.position.y) * limbDamp;
        rig.bodyGroup.rotation.z += (tBodySwayZ - rig.bodyGroup.rotation.z) * limbDamp;

        // Expressive real-time facial animations driven by Sim's current emotion
        const emo = getSimEmotion(sim, simHoursNow);
        const desiredHeadYaw =
          anim === 'sleep' || anim === 'meditate'
            ? 0
            : anim === 'stargaze'
            ? Math.sin(elapsed * 0.65) * 0.24
            : lookAtFurn
            ? headYawTarget + Math.sin(elapsed * 1.1) * 0.04
            : Math.sin(elapsed * 1.4 + sim.x) * 0.09;
        const desiredHeadPitch =
          anim === 'stargaze' ? -0.42 : anim === 'meditate' ? 0.08 : 0;
        rig.headGroup.rotation.y += (desiredHeadYaw - rig.headGroup.rotation.y) * limbDamp;
        rig.headGroup.rotation.x += (desiredHeadPitch - rig.headGroup.rotation.x) * limbDamp;
        if (emo.id === 'angry') {
          rig.leftBrow.rotation.z = -0.32;
          rig.rightBrow.rotation.z = 0.32;
          rig.mouth.scale.set(0.85, 0.8, 1);
        } else if (emo.id === 'sad' || emo.id === 'lonely' || emo.id === 'stressed') {
          rig.leftBrow.rotation.z = 0.24;
          rig.rightBrow.rotation.z = -0.24;
          rig.mouth.scale.set(0.78, 0.9, 1);
        } else if (emo.id === 'happy' || emo.id === 'excited' || emo.id === 'romantic' || emo.id === 'confident') {
          rig.leftBrow.rotation.z = 0.08;
          rig.rightBrow.rotation.z = -0.08;
          rig.mouth.scale.set(1.25, 1.05, 1);
        } else {
          rig.leftBrow.rotation.z = 0;
          rig.rightBrow.rotation.z = 0;
          rig.mouth.scale.set(1, 1, 1);
        }

        const isSelected = sim.id === p.selectedSimId;
        rig.plumbob.visible = isSelected;
        if (isSelected) {
          const mood = getSimMood(sim);
          const pMat = rig.plumbob.material as THREE.MeshPhysicalMaterial;
          pMat.color.set(mood.color);
          pMat.emissive.set(mood.color);
          rig.plumbob.rotation.y = elapsed * 1.9;
          const basePlumbobY =
            anim === 'sleep'
              ? 1.15
              : anim === 'meditate'
              ? 1.65
              : anim === 'sit' || anim === 'eat' || anim === 'type'
              ? 1.85
              : sim.appearance.ageGroup === 'child'
              ? 1.7
              : 2.16;
          rig.plumbob.position.y = basePlumbobY + Math.sin(elapsed * 3.2) * 0.075;
        }
      }

      // 7b. Toggle bed sleeping blankets & animate active TV screens live!
      for (const [fid, fEntry] of so.furnitureMap.entries()) {
        const ud = fEntry.group.userData;
        if (ud.duvetResting && ud.duvetSleeping) {
          const isOccupied = sleepingBedIds.has(fid);
          (ud.duvetResting as THREE.Group).visible = !isOccupied;
          const sleepingBlanket = ud.duvetSleeping as THREE.Group;
          sleepingBlanket.visible = isOccupied;
          if (isOccupied) {
            sleepingBlanket.scale.y = 1 + Math.sin(elapsed * 1.6) * 0.025;
          }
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
      }

      // 7c. Smoothly open hinged doors ahead of Sims passing between rooms & close behind them
      const doorSafeDt = Math.min(0.05, Math.max(0.004, dt));
      for (const door of so.doors) {
        let triggered = false;
        let openSign = 1;

        for (const sim of p.sims) {
          const sEntry = so.simMap.get(sim.id);
          const sx = sEntry?.inited ? sEntry.vx : sim.x;
          const sz = sEntry?.inited ? sEntry.vz : sim.z;
          const along = door.isH ? Math.abs(sx - door.wx) : Math.abs(sz - door.wz);
          const perp = door.isH ? sz - door.wz : sx - door.wx;
          const absPerp = Math.abs(perp);

          if (along < 0.68 && absPerp < 1.08) {
            const inThreshold = along < 0.56 && absPerp < 0.66;
            const nextPt =
              sim.path && sim.path.length > 0
                ? sim.path[0]
                : Math.hypot(sim.targetX - sim.x, sim.targetZ - sim.z) > 0.12
                ? { x: sim.targetX, z: sim.targetZ }
                : null;
            let approachingDoor = false;
            if (nextPt) {
              const nextPerp = door.isH ? nextPt.z - door.wz : nextPt.x - door.wx;
              const nextAlong = door.isH ? Math.abs(nextPt.x - door.wx) : Math.abs(nextPt.z - door.wz);
              const crossingPlane = perp * nextPerp <= 0.08 && nextAlong < 0.85;
              const movingCloser = Math.abs(nextPerp) < absPerp - 0.14 && nextAlong < 0.72;
              approachingDoor = crossingPlane || movingCloser;
            }

            if (inThreshold || approachingDoor) {
              triggered = true;
              // Swing leaf away from the approaching Sim
              openSign = door.isH ? (perp >= 0 ? 1 : -1) : perp >= 0 ? -1 : 1;
              break;
            }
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

        const swingRate = Math.abs(door.targetAngle) > 0.01 ? 10.5 : 6.2;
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

    if (!isSoftwareGl) {
      renderer.compile(scene, camera);
    }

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
        _projVec.set(fb.worldX, fb.worldY + ageSec * 0.42, fb.worldZ);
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
      prevMs = nowMs;
      const elapsed = (nowMs - startMs) / 1000;
      syncSceneFromProps(elapsed, dt);
      if (touchPoints.size === 0) {
        controls.update();
        if (!sceneObjectsRef.current.camTargetPos) {
          clampCameraTarget();
        }
      }
      renderer.render(scene, camera);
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
      cancelAnimationFrame(frameId);
      clearTimeout(frameId);
      window.removeEventListener('resize', onResize);
      renderer.domElement.removeEventListener('pointerdown', onPointerDown);
      renderer.domElement.removeEventListener('pointermove', onPointerMove);
      renderer.domElement.removeEventListener('pointerup', onPointerUp);
      renderer.domElement.removeEventListener('pointercancel', onPointerCancel);
      renderer.domElement.removeEventListener('webglcontextlost', onContextLost);
      renderer.domElement.removeEventListener('webglcontextrestored', onContextRestored);
      controls.dispose();
      envTex.dispose();
      disposeObject3D(scene);
      renderer.dispose();
      if (renderer.domElement.parentNode === container) {
        container.removeChild(renderer.domElement);
      }
    };
  }, []);

  return (
    <div className="relative w-full h-full overflow-hidden bg-[#15222b]">
      <div ref={mountRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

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
