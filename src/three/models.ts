import * as THREE from 'three';
import { followSeason } from './season';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  ComputerProjectState,
  EaselPaintingState,
  GardenPlantState,
  MaterialFinishId,
  ServedMealState,
  SimAppearance,
} from '../types/game';
import { buildExtraFurniture } from './modelsExtra';
import {
  getDynamicComputerScreenTexture,
  getDynamicPaintingTexture,
  getFabricBumpTexture,
  getGalleryArtTexture,
  getSoftShadowTexture,
  getWoodGrainBumpTexture,
} from './textures';

export interface FurnitureDynamicState {
  easelState?: EaselPaintingState;
  gardenState?: GardenPlantState;
  computerState?: ComputerProjectState;
  servedMeal?: ServedMealState;
  isOpen?: boolean;
  activeCookingColor?: string;
  hasMail?: boolean;
}

export function makeFabricMat(color: string | number, maxAniso: number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.86,
    metalness: 0.0,
    sheen: 0.65,
    sheenRoughness: 0.7,
    sheenColor: new THREE.Color('#ffffff'),
    bumpMap: getFabricBumpTexture(maxAniso),
    bumpScale: 0.012,
  });
}

export function makeWoodMat(color: string | number, maxAniso: number, gloss = 0.3): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.52 - gloss * 0.2,
    metalness: 0.03,
    clearcoat: gloss,
    clearcoatRoughness: 0.28,
    bumpMap: getWoodGrainBumpTexture(maxAniso),
    bumpScale: 0.015,
  });
}

export function makeCeramicMat(color: string | number): THREE.MeshPhysicalMaterial {
  return new THREE.MeshPhysicalMaterial({
    color,
    // Satin glaze: a mirror-like coat flashed the sky and the moon as white blotches
    roughness: 0.34,
    metalness: 0.02,
    clearcoat: 0.3,
    clearcoatRoughness: 0.42,
  });
}

/**
 * Brushed metal. Very low roughness (< 0.1) is kept for real mirrors; anything else is brushed,
 * because polished appliance fronts mirrored the sky and the moon as bright blotches.
 */
export function makeMetalMat(color: string | number, roughness = 0.2): THREE.MeshPhysicalMaterial {
  const mirror = roughness < 0.1;
  return new THREE.MeshPhysicalMaterial({
    color,
    roughness: mirror ? roughness : Math.max(0.46, roughness),
    metalness: mirror ? 0.92 : 0.6,
    clearcoat: 0,
  });
}

export function makeStandard(
  color: string | number,
  roughness = 0.7,
  metalness = 0.04,
  extra?: Partial<THREE.MeshStandardMaterialParameters>
): THREE.MeshStandardMaterial {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    ...extra,
  });
}

export function addPart(
  parent: THREE.Group,
  geo: THREE.BufferGeometry,
  mat: THREE.Material,
  x: number,
  y: number,
  z: number,
  castShadow = true
): THREE.Mesh {
  const m = new THREE.Mesh(geo, mat);
  m.position.set(x, y, z);
  m.castShadow = castShadow;
  m.receiveShadow = true;
  parent.add(m);
  return m;
}

export function addContactShadow(parent: THREE.Group, w: number, d: number) {
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(w, d),
    new THREE.MeshBasicMaterial({
      map: getSoftShadowTexture(),
      transparent: true,
      depthWrite: false,
      opacity: 0.72,
    })
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.y = 0.008;
  parent.add(shadow);
}

function addHitBox(parent: THREE.Group, w: number, h: number, d: number, baseY = 0) {
  const hit = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, d),
    new THREE.MeshBasicMaterial({
      transparent: true,
      opacity: 0,
      depthWrite: false,
    })
  );
  hit.position.set(0, baseY + h / 2, 0);
  hit.userData.isHitBox = true;
  parent.add(hit);
}

export function getPaintingStage(progress: number): 1 | 2 | 3 | 4 | 5 {
  if (progress >= 100) return 5;
  if (progress >= 75) return 4;
  if (progress >= 50) return 3;
  if (progress >= 25) return 2;
  return 1;
}

export function getGardenStage(progress: number): 1 | 2 | 3 | 4 {
  if (progress >= 100) return 4;
  if (progress >= 55) return 3;
  if (progress >= 25) return 2;
  return 1;
}

/**
 * Adds a realistic 3D served meal platter & individual plates onto a dining table or counter.
 */
function addServedMealDisplay(
  g: THREE.Group,
  meal: ServedMealState,
  y: number,
  x = 0,
  z = 0
) {
  if (meal.servingsLeft <= 0) return;
  const plateMat = makeCeramicMat('#ffffff');

  if (meal.isBirthdayCake) {
    const frostingMat = makeStandard(meal.color || '#fda4af', 0.5, 0.02);
    const creamMat = makeStandard('#fffbeb', 0.48, 0.02);
    const berryMat = makeStandard('#e11d48', 0.42, 0.05);

    // Ceramic cake stand resting on the table/counter
    addPart(g, new THREE.CylinderGeometry(0.11, 0.135, 0.018, 20), plateMat, x, y + 0.009, z);
    addPart(g, new THREE.CylinderGeometry(0.036, 0.048, 0.055, 14), plateMat, x, y + 0.045, z);
    addPart(g, new THREE.CylinderGeometry(0.2, 0.185, 0.022, 24), plateMat, x, y + 0.082, z);

    // Cake shrinks slightly only when down to last slices so it looks eaten progressively
    const cakeScale = meal.servingsLeft >= 4 ? 1 : meal.servingsLeft >= 2 ? 0.86 : 0.68;
    const baseY = y + 0.093;
    const r1 = 0.165 * cakeScale;
    const h1 = 0.115 * cakeScale;
    addPart(g, new THREE.CylinderGeometry(r1, r1, h1, 24), frostingMat, x, baseY + h1 / 2, z);
    addPart(g, new THREE.TorusGeometry(r1 * 0.98, 0.014 * cakeScale, 8, 22), creamMat, x, baseY + h1, z).rotation.x =
      Math.PI / 2;

    const r2 = 0.112 * cakeScale;
    const h2 = 0.085 * cakeScale;
    const tier2Y = baseY + h1;
    addPart(g, new THREE.CylinderGeometry(r2, r2, h2, 22), creamMat, x, tier2Y + h2 / 2, z);
    addPart(g, new THREE.TorusGeometry(r2 * 0.96, 0.011 * cakeScale, 8, 20), frostingMat, x, tier2Y + h2, z).rotation.x =
      Math.PI / 2;

    // Decorative berries along lower rim
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2;
      addPart(
        g,
        new THREE.SphereGeometry(0.013 * cakeScale, 8, 8),
        berryMat,
        x + Math.cos(a) * (r1 * 0.84),
        tier2Y + 0.012 * cakeScale,
        z + Math.sin(a) * (r1 * 0.84),
        false
      );
    }

    // 5 colorful birthday candles on top tier; flames glow only while candlesLit is true
    const topY = tier2Y + h2;
    const candleCols = ['#f472b6', '#38bdf8', '#fbbf24', '#34d399', '#a78bfa'];
    const flameOuterMat = new THREE.MeshStandardMaterial({
      color: '#fde047',
      emissive: '#f59e0b',
      emissiveIntensity: 1.5,
      roughness: 0.2,
    });
    const wickMat = makeStandard('#334155', 0.9, 0);
    if (meal.candlesLit || meal.servingsLeft >= 4) {
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const rad = i === 0 ? 0 : r2 * 0.54;
        const cx = x + Math.cos(a) * rad;
        const cz = z + Math.sin(a) * rad;
        addPart(g, new THREE.CylinderGeometry(0.007, 0.007, 0.075, 8), makeStandard(candleCols[i], 0.45), cx, topY + 0.037, cz, false);
        if (meal.candlesLit) {
          addPart(g, new THREE.ConeGeometry(0.012, 0.032, 8), flameOuterMat, cx, topY + 0.09, cz, false);
        } else {
          addPart(g, new THREE.CylinderGeometry(0.002, 0.002, 0.012, 6), wickMat, cx, topY + 0.079, cz, false);
        }
      }
    }
    return;
  }

  const rimMat = makeCeramicMat('#e2e8f0');
  const foodMat = makeStandard(meal.color, 0.52, 0.04);
  const herbMat = makeStandard('#4d7c0f', 0.65, 0.02);

  // Main serving platter
  addPart(g, new THREE.CylinderGeometry(0.19, 0.14, 0.028, 22), plateMat, x, y + 0.014, z);
  addPart(g, new THREE.TorusGeometry(0.185, 0.01, 8, 22), rimMat, x, y + 0.028, z).rotation.x = Math.PI / 2;

  // Portions arranged on platter (scales with servingsLeft)
  const portions = Math.min(4, Math.max(1, meal.servingsLeft));
  for (let i = 0; i < portions; i++) {
    const ang = (i / Math.max(1, portions)) * Math.PI * 2 + 0.4;
    const rad = portions === 1 ? 0 : 0.068;
    const fx = x + Math.cos(ang) * rad;
    const fz = z + Math.sin(ang) * rad;
    const mound = addPart(
      g,
      new THREE.SphereGeometry(portions === 1 ? 0.088 : 0.062, 12, 10),
      foodMat,
      fx,
      y + 0.048,
      fz
    );
    mound.scale.set(1.15, 0.55, 1.05);
  }
  // Fresh green herb garnish on top
  addPart(g, new THREE.DodecahedronGeometry(0.026, 0), herbMat, x, y + 0.085, z, false);
  // Two side dining plates in front of chairs when servings > 1
  if (meal.servingsLeft >= 2) {
    [-0.44, 0.44].forEach((px) => {
      addPart(g, new THREE.CylinderGeometry(0.125, 0.095, 0.02, 18), plateMat, x + px, y + 0.01, z + 0.2);
      const bite = addPart(g, new THREE.SphereGeometry(0.055, 10, 8), foodMat, x + px, y + 0.035, z + 0.2);
      bite.scale.set(1.1, 0.45, 1.0);
    });
  }
}

/**
 * Adds progressive 3D crop plants onto a garden bed or planter pot.
 * Empty when gardenState is undefined!
 */
function addGardenPlants(
  g: THREE.Group,
  gardenState: GardenPlantState,
  spots: Array<[number, number]>,
  baseY: number,
  leafDark: THREE.Material,
  leafLight: THREE.Material
) {
  const stage = getGardenStage(gardenState.progress);
  const sproutMat = makeStandard('#65a30d', 0.65, 0.02);
  const soilMoundMat = makeStandard('#311f13', 0.96, 0);

  const cropColorMap: Record<GardenPlantState['crop'], string> = {
    strawberries: '#ef4444',
    sunflowers: '#facc15',
    tomatoes: '#dc2626',
    lavender: '#a855f7',
    golden_roses: '#fbbf24',
  };
  const bloomColor = cropColorMap[gardenState.crop];
  const bloomMat =
    gardenState.crop === 'golden_roses'
      ? makeMetalMat('#fbbf24', 0.18)
      : makeStandard(bloomColor, 0.45, 0.04);

  spots.forEach(([px, pz], idx) => {
    // Soil mound
    addPart(g, new THREE.SphereGeometry(0.11, 10, 8), soilMoundMat, px, baseY, pz).scale.set(1.2, 0.4, 1.2);

    if (stage === 1) {
      // Tiny newly sprouted seedlings
      const s1 = addPart(g, new THREE.CylinderGeometry(0.012, 0.015, 0.1, 6), sproutMat, px, baseY + 0.05, pz);
      s1.rotation.z = 0.15;
      addPart(g, new THREE.SphereGeometry(0.036, 8, 6), sproutMat, px - 0.03, baseY + 0.1, pz).scale.set(1.3, 0.45, 0.8);
      addPart(g, new THREE.SphereGeometry(0.036, 8, 6), sproutMat, px + 0.03, baseY + 0.1, pz).scale.set(1.3, 0.45, 0.8);
    } else if (stage === 2) {
      // Young leafy growing plants
      addPart(g, new THREE.CylinderGeometry(0.016, 0.022, 0.22, 8), leafDark, px, baseY + 0.11, pz);
      addPart(g, new THREE.DodecahedronGeometry(0.11, 1), idx % 2 === 0 ? leafDark : leafLight, px, baseY + 0.2, pz);
      addPart(g, new THREE.DodecahedronGeometry(0.08, 1), leafLight, px + 0.06, baseY + 0.17, pz + 0.04);
    } else if (stage === 3) {
      // Tall lush bushes with small buds
      const stemH = gardenState.crop === 'sunflowers' ? 0.46 : 0.3;
      addPart(g, new THREE.CylinderGeometry(0.02, 0.028, stemH, 8), leafDark, px, baseY + stemH / 2, pz);
      addPart(g, new THREE.DodecahedronGeometry(0.15, 1), leafDark, px, baseY + 0.24, pz);
      addPart(g, new THREE.DodecahedronGeometry(0.12, 1), leafLight, px - 0.06, baseY + 0.3, pz + 0.05);
      // Unripe green/tinted buds
      addPart(g, new THREE.SphereGeometry(0.042, 8, 8), makeStandard('#84cc16', 0.6, 0.02), px, baseY + stemH + 0.04, pz);
    } else {
      // Stage 4: Full ripe blooming / fruiting harvest!
      if (gardenState.crop === 'sunflowers') {
        addPart(g, new THREE.CylinderGeometry(0.022, 0.03, 0.62, 8), leafDark, px, baseY + 0.31, pz);
        addPart(g, new THREE.DodecahedronGeometry(0.14, 1), leafLight, px, baseY + 0.24, pz);
        const head = addPart(g, new THREE.CylinderGeometry(0.14, 0.14, 0.04, 16), bloomMat, px, baseY + 0.64, pz + 0.03);
        head.rotation.x = Math.PI / 2 - 0.25;
        const center = addPart(g, new THREE.CylinderGeometry(0.075, 0.075, 0.055, 14), makeStandard('#451a03', 0.85, 0), px, baseY + 0.64, pz + 0.04);
        center.rotation.x = Math.PI / 2 - 0.25;
      } else if (gardenState.crop === 'lavender') {
        addPart(g, new THREE.DodecahedronGeometry(0.15, 1), leafDark, px, baseY + 0.18, pz);
        for (let sp = -1; sp <= 1; sp++) {
          const spike = addPart(g, new THREE.CapsuleGeometry(0.032, 0.22, 4, 8), bloomMat, px + sp * 0.07, baseY + 0.38 + Math.abs(sp) * -0.04, pz + (sp === 0 ? 0.03 : -0.02));
          spike.rotation.z = sp * -0.18;
        }
      } else if (gardenState.crop === 'golden_roses') {
        addPart(g, new THREE.DodecahedronGeometry(0.17, 1), leafDark, px, baseY + 0.22, pz);
        addPart(g, new THREE.DodecahedronGeometry(0.13, 1), leafLight, px + 0.05, baseY + 0.32, pz);
        addPart(g, new THREE.DodecahedronGeometry(0.085, 1), bloomMat, px, baseY + 0.44, pz + 0.04);
        addPart(g, new THREE.DodecahedronGeometry(0.068, 1), bloomMat, px - 0.09, baseY + 0.36, pz - 0.04);
        addPart(g, new THREE.DodecahedronGeometry(0.068, 1), bloomMat, px + 0.09, baseY + 0.35, pz + 0.05);
      } else {
        // Strawberries & Tomatoes
        addPart(g, new THREE.DodecahedronGeometry(0.18, 1), leafDark, px, baseY + 0.22, pz);
        addPart(g, new THREE.DodecahedronGeometry(0.14, 1), leafLight, px + 0.04, baseY + 0.32, pz - 0.03);
        const rFruit = gardenState.crop === 'tomatoes' ? 0.062 : 0.052;
        addPart(g, new THREE.SphereGeometry(rFruit, 10, 10), bloomMat, px - 0.08, baseY + 0.32, pz + 0.1);
        addPart(g, new THREE.SphereGeometry(rFruit, 10, 10), bloomMat, px + 0.09, baseY + 0.28, pz + 0.09);
        addPart(g, new THREE.SphereGeometry(rFruit, 10, 10), bloomMat, px, baseY + 0.41, pz + 0.04);
      }
    }
  });
}

function applyMaterialFinish(
  color: string | number,
  defaultKind: 'fabric' | 'wood' | 'ceramic' | 'metal',
  finish: MaterialFinishId | undefined,
  maxAniso: number
): THREE.MeshPhysicalMaterial {
  if (!finish || finish === 'default') {
    if (defaultKind === 'wood') return makeWoodMat(color, maxAniso, 0.35);
    if (defaultKind === 'ceramic') return makeCeramicMat(color);
    if (defaultKind === 'metal') return makeMetalMat(color, 0.22);
    return makeFabricMat(color, maxAniso);
  }
  switch (finish) {
    case 'matte':
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.9,
        metalness: 0.0,
        clearcoat: 0.0,
      });
    case 'wood':
      return makeWoodMat(color, maxAniso, 0.38);
    case 'velvet':
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.82,
        metalness: 0.0,
        sheen: 0.95,
        sheenRoughness: 0.55,
        sheenColor: new THREE.Color('#ffffff'),
        bumpMap: getFabricBumpTexture(maxAniso),
        bumpScale: 0.015,
      });
    case 'leather':
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.35,
        metalness: 0.04,
        clearcoat: 0.36,
        clearcoatRoughness: 0.28,
      });
    case 'glossy':
      return new THREE.MeshPhysicalMaterial({
        color,
        roughness: 0.28,
        metalness: 0.04,
        clearcoat: 0.45,
        clearcoatRoughness: 0.32,
      });
    case 'metal':
      return makeMetalMat(color, 0.22);
    default:
      return makeFabricMat(color, maxAniso);
  }
}

/**
 * Builds high-realism beveled PBR 3-12 part procedural 3D furniture models grounded at y = 0.
 */
export function buildFurnitureModel(
  catalogId: string,
  primaryColor: string,
  maxAniso: number,
  dynamicState?: FurnitureDynamicState,
  materialFinish?: MaterialFinishId
): THREE.Group {
  const g = new THREE.Group();
  const fabricMain = applyMaterialFinish(primaryColor, 'fabric', materialFinish, maxAniso);
  const woodMain = applyMaterialFinish(primaryColor, 'wood', materialFinish, maxAniso);
  const woodDark = makeWoodMat('#4a311e', maxAniso, 0.3);
  const woodWarm = makeWoodMat('#9f7247', maxAniso, 0.35);
  const chromeMat = makeMetalMat('#e2e8f0', 0.16);
  const brassMat = makeMetalMat('#d4a94e', 0.24);
  const whiteCeramic = makeCeramicMat('#f8fafc');
  const darkScreen = new THREE.MeshPhysicalMaterial({
    color: '#0b1322',
    roughness: 0.08,
    metalness: 0.2,
    clearcoat: 1.0,
    emissive: '#1e3a5f',
    emissiveIntensity: 0.4,
  });
  const leafDark = makeStandard('#25693d', 0.55, 0.02);
  const leafLight = makeStandard('#439657', 0.58, 0.02);

  let hitW = 0.92;
  let hitH = 1.0;
  let hitD = 0.92;

  switch (catalogId) {
    case 'sofa_modern': {
      hitW = 1.9;
      hitH = 0.95;
      hitD = 0.9;
      addContactShadow(g, 2.05, 1.08);
      addPart(g, new RoundedBoxGeometry(1.78, 0.12, 0.7, 3, 0.03), woodDark, 0, 0.2, -0.05);
      [[-0.78, -0.3], [0.78, -0.3], [-0.78, 0.24], [0.78, 0.24]].forEach(([lx, lz]) => {
        const leg = addPart(g, new THREE.CylinderGeometry(0.036, 0.022, 0.17, 10), woodDark, lx, 0.085, lz);
        leg.rotation.z = lx > 0 ? 0.08 : -0.08;
      });
      addPart(g, new RoundedBoxGeometry(0.79, 0.22, 0.64, 4, 0.06), fabricMain, -0.41, 0.36, -0.01);
      addPart(g, new RoundedBoxGeometry(0.79, 0.22, 0.64, 4, 0.06), fabricMain, 0.41, 0.36, -0.01);
      addPart(g, new RoundedBoxGeometry(1.82, 0.52, 0.18, 4, 0.05), fabricMain, 0, 0.62, -0.31);
      addPart(g, new RoundedBoxGeometry(0.76, 0.36, 0.16, 4, 0.06), fabricMain, -0.4, 0.64, -0.18);
      addPart(g, new RoundedBoxGeometry(0.76, 0.36, 0.16, 4, 0.06), fabricMain, 0.4, 0.64, -0.18);
      addPart(g, new RoundedBoxGeometry(0.18, 0.4, 0.76, 4, 0.06), fabricMain, -0.84, 0.48, -0.03);
      addPart(g, new RoundedBoxGeometry(0.18, 0.4, 0.76, 4, 0.06), fabricMain, 0.84, 0.48, -0.03);
      const pillowMat = makeFabricMat('#f3ead8', maxAniso);
      const p1 = addPart(g, new RoundedBoxGeometry(0.32, 0.3, 0.13, 4, 0.05), pillowMat, -0.58, 0.6, -0.08);
      p1.rotation.set(-0.15, 0.22, 0.18);
      const p2 = addPart(g, new RoundedBoxGeometry(0.32, 0.3, 0.13, 4, 0.05), makeFabricMat('#d4a373', maxAniso), 0.58, 0.6, -0.08);
      p2.rotation.set(-0.15, -0.22, -0.18);
      break;
    }

    case 'sofa_lshape': {
      hitW = 1.92;
      hitH = 0.95;
      hitD = 1.92;
      addContactShadow(g, 2.05, 2.05);
      // Main back section along Z = -0.5
      addPart(g, new RoundedBoxGeometry(1.82, 0.14, 0.82, 3, 0.03), woodDark, 0, 0.16, -0.48);
      addPart(g, new RoundedBoxGeometry(1.8, 0.24, 0.74, 4, 0.06), fabricMain, 0, 0.35, -0.5);
      addPart(g, new RoundedBoxGeometry(1.84, 0.52, 0.18, 4, 0.05), fabricMain, 0, 0.62, -0.8);
      // Chaise lounge wing along X = -0.48
      addPart(g, new RoundedBoxGeometry(0.84, 0.14, 1.05, 3, 0.03), woodDark, -0.48, 0.16, 0.35);
      addPart(g, new RoundedBoxGeometry(0.82, 0.24, 1.06, 4, 0.06), fabricMain, -0.48, 0.35, 0.35);
      addPart(g, new RoundedBoxGeometry(0.18, 0.44, 1.82, 4, 0.05), fabricMain, -0.84, 0.52, 0);
      addPart(g, new RoundedBoxGeometry(0.18, 0.42, 0.84, 4, 0.05), fabricMain, 0.84, 0.48, -0.48);
      // Throw blanket + cushions
      const blanket = makeFabricMat('#f3ead8', maxAniso);
      addPart(g, new RoundedBoxGeometry(0.84, 0.06, 0.46, 3, 0.025), blanket, -0.48, 0.49, 0.56);
      const cp = addPart(g, new RoundedBoxGeometry(0.36, 0.32, 0.14, 4, 0.05), makeFabricMat('#d4a373', maxAniso), 0.52, 0.62, -0.6);
      cp.rotation.y = -0.3;
      addPart(g, new RoundedBoxGeometry(0.36, 0.32, 0.14, 4, 0.05), blanket, -0.5, 0.62, -0.6).rotation.y = 0.4;
      break;
    }

    case 'rug_woven': {
      hitW = 1.92;
      hitH = 0.25;
      hitD = 1.92;
      addPart(g, new RoundedBoxGeometry(1.86, 0.03, 1.86, 2, 0.01), fabricMain, 0, 0.018, 0, false);
      addPart(g, new RoundedBoxGeometry(1.52, 0.034, 1.52, 2, 0.01), makeFabricMat('#f3ead8', maxAniso), 0, 0.021, 0, false);
      addPart(g, new RoundedBoxGeometry(1.06, 0.036, 1.06, 2, 0.01), fabricMain, 0, 0.023, 0, false);
      break;
    }

    case 'coffee_bar': {
      hitW = 0.92;
      hitH = 1.45;
      hitD = 0.72;
      addContactShadow(g, 0.96, 0.72);
      addPart(g, new RoundedBoxGeometry(0.86, 0.82, 0.56, 3, 0.025), woodMain, 0, 0.41, 0);
      addPart(g, new RoundedBoxGeometry(0.9, 0.055, 0.6, 2, 0.015), whiteCeramic, 0, 0.85, 0);
      // Espresso machine + milk pitcher + cups
      addPart(g, new RoundedBoxGeometry(0.3, 0.34, 0.26, 3, 0.025), makeMetalMat('#1e293b', 0.22), -0.18, 1.04, -0.06);
      addPart(g, new THREE.CylinderGeometry(0.048, 0.042, 0.09, 14), whiteCeramic, -0.18, 0.93, 0.12);
      addPart(g, new THREE.CylinderGeometry(0.052, 0.045, 0.11, 14), chromeMat, 0.16, 0.94, 0.02);
      // Upper floating shelf with jars
      addPart(g, new RoundedBoxGeometry(0.84, 0.045, 0.22, 2, 0.01), woodDark, 0, 1.38, -0.18);
      addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), makeCeramicMat('#d4a373'), -0.22, 1.47, -0.18);
      addPart(g, new THREE.CylinderGeometry(0.06, 0.06, 0.14, 14), makeCeramicMat('#3b7a6c'), 0, 1.47, -0.18);
      addPart(g, new THREE.CylinderGeometry(0.055, 0.055, 0.12, 14), whiteCeramic, 0.22, 1.46, -0.18);
      break;
    }

    case 'art_stand': {
      hitW = 0.84;
      hitH = 1.6;
      hitD = 0.45;
      addContactShadow(g, 0.85, 0.48);
      addPart(g, new RoundedBoxGeometry(0.76, 0.1, 0.34, 2, 0.02), woodDark, 0, 0.05, 0);
      addPart(g, new RoundedBoxGeometry(0.76, 1.12, 0.07, 3, 0.02), makeMetalMat(primaryColor, 0.26), 0, 0.92, -0.02);
      const galleryMat = new THREE.MeshStandardMaterial({
        map: getGalleryArtTexture(primaryColor, maxAniso),
        roughness: 0.65,
        metalness: 0.03,
      });
      addPart(g, new THREE.BoxGeometry(0.66, 1.0, 0.03), galleryMat, 0, 0.92, 0.025);
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), woodDark, -0.24, 0.22, -0.02);
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 0.36, 8), woodDark, 0.24, 0.22, -0.02);
      break;
    }

    case 'armchair_fjord': {
      hitW = 0.9;
      hitH = 0.98;
      hitD = 0.9;
      addContactShadow(g, 1.05, 1.05);
      [[-0.31, -0.28], [0.31, -0.28], [-0.31, 0.28], [0.31, 0.28]].forEach(([lx, lz]) => {
        const leg = addPart(g, new THREE.CylinderGeometry(0.032, 0.02, 0.25, 10), woodWarm, lx, 0.125, lz);
        leg.rotation.z = lx > 0 ? 0.1 : -0.1;
      });
      addPart(g, new RoundedBoxGeometry(0.76, 0.22, 0.64, 4, 0.06), fabricMain, 0, 0.34, -0.02);
      const back = addPart(g, new RoundedBoxGeometry(0.74, 0.56, 0.17, 4, 0.06), fabricMain, 0, 0.68, -0.27);
      back.rotation.x = -0.12;
      addPart(g, new RoundedBoxGeometry(0.13, 0.32, 0.64, 4, 0.05), fabricMain, -0.35, 0.48, -0.02);
      addPart(g, new RoundedBoxGeometry(0.13, 0.32, 0.64, 4, 0.05), fabricMain, 0.35, 0.48, -0.02);
      break;
    }

    case 'tv_console': {
      hitW = 1.9;
      hitH = 1.45;
      hitD = 0.7;
      addContactShadow(g, 1.95, 0.72);
      addPart(g, new RoundedBoxGeometry(1.78, 0.44, 0.5, 3, 0.025), woodMain, 0, 0.32, 0);
      [[-0.78, -0.18], [0.78, -0.18], [-0.78, 0.18], [0.78, 0.18]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.026, 0.02, 0.12, 10), brassMat, lx, 0.06, lz);
      });
      addPart(g, new RoundedBoxGeometry(0.54, 0.32, 0.04, 2, 0.01), woodDark, -0.56, 0.32, 0.24);
      addPart(g, new RoundedBoxGeometry(0.54, 0.32, 0.04, 2, 0.01), woodDark, 0.56, 0.32, 0.24);
      addPart(g, new THREE.BoxGeometry(0.12, 0.02, 0.03), brassMat, -0.36, 0.34, 0.27);
      addPart(g, new THREE.BoxGeometry(0.12, 0.02, 0.03), brassMat, 0.36, 0.34, 0.27);
      addPart(g, new RoundedBoxGeometry(0.46, 0.035, 0.22, 2, 0.01), chromeMat, 0, 0.555, -0.02);
      addPart(g, new THREE.BoxGeometry(0.08, 0.14, 0.05), chromeMat, 0, 0.64, -0.04);
      addPart(g, new RoundedBoxGeometry(1.38, 0.78, 0.05, 2, 0.015), makeMetalMat('#1e293b', 0.3), 0, 1.04, -0.04);
      const tvScreenMat = new THREE.MeshStandardMaterial({
        color: '#111827',
        roughness: 0.14,
        metalness: 0.14,
        emissive: new THREE.Color('#000000'),
        emissiveIntensity: 0,
      });
      const tvScreen = addPart(g, new THREE.BoxGeometry(1.32, 0.72, 0.02), tvScreenMat, 0, 1.04, -0.01, false);
      tvScreen.userData.isTvScreen = true;
      g.userData.tvScreenMat = tvScreenMat;
      break;
    }

    case 'coffee_table': {
      hitW = 0.88;
      hitH = 0.6;
      hitD = 0.76;
      addContactShadow(g, 0.96, 0.82);
      addPart(g, new RoundedBoxGeometry(0.82, 0.065, 0.66, 3, 0.02), woodMain, 0, 0.38, 0);
      addPart(g, new RoundedBoxGeometry(0.68, 0.035, 0.5, 2, 0.01), woodDark, 0, 0.16, 0);
      [[-0.34, -0.25], [0.34, -0.25], [-0.34, 0.25], [0.34, 0.25]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.024, 0.018, 0.37, 10), woodDark, lx, 0.185, lz);
      });
      addPart(g, new THREE.CylinderGeometry(0.14, 0.13, 0.025, 20), woodWarm, -0.14, 0.425, 0.05);
      addPart(g, new THREE.CylinderGeometry(0.048, 0.042, 0.095, 16), whiteCeramic, -0.12, 0.48, 0.05);
      addPart(g, new RoundedBoxGeometry(0.24, 0.035, 0.18, 2, 0.008), makeStandard('#0f766e', 0.55, 0.05), 0.18, 0.43, -0.06);
      break;
    }

    case 'floor_lamp': {
      hitW = 0.65;
      hitH = 1.75;
      hitD = 0.65;
      addContactShadow(g, 0.62, 0.62);
      addPart(g, new THREE.CylinderGeometry(0.18, 0.21, 0.04, 24), makeCeramicMat('#e2e8f0'), 0, 0.02, 0);
      addPart(g, new THREE.CylinderGeometry(0.022, 0.026, 1.48, 12), brassMat, 0, 0.76, 0);
      const shadeMat = new THREE.MeshPhysicalMaterial({
        color: primaryColor,
        roughness: 0.75,
        metalness: 0.0,
        sheen: 0.5,
        emissive: primaryColor,
        emissiveIntensity: 0.12,
      });
      addPart(g, new THREE.CylinderGeometry(0.17, 0.28, 0.36, 24), shadeMat, 0, 1.56, 0);
      g.userData.lampGlowMat = shadeMat;
      g.userData.lampGlowNight = 1.45;
      break;
    }

    case 'fireplace_hygge': {
      hitW = 1.85;
      hitH = 1.45;
      hitD = 0.75;
      addContactShadow(g, 1.95, 0.82);
      addPart(g, new RoundedBoxGeometry(1.78, 0.12, 0.66, 3, 0.02), makeStandard(primaryColor, 0.85, 0.03), 0, 0.06, 0);
      addPart(g, new RoundedBoxGeometry(1.6, 1.16, 0.54, 3, 0.03), makeStandard(primaryColor, 0.82, 0.03), 0, 0.68, -0.03);
      addPart(g, new RoundedBoxGeometry(1.78, 0.1, 0.64, 3, 0.02), woodWarm, 0, 1.31, 0);
      addPart(g, new THREE.BoxGeometry(0.96, 0.68, 0.42), makeStandard('#181615', 0.92, 0.08), 0, 0.46, 0.09);
      const log1 = addPart(g, new THREE.CylinderGeometry(0.055, 0.06, 0.56, 10), woodDark, 0, 0.2, 0.14);
      log1.rotation.z = Math.PI / 2;
      const flame1 = makeStandard('#f97316', 0.2, 0, { emissive: '#fb923c', emissiveIntensity: 1.4 });
      addPart(g, new THREE.ConeGeometry(0.13, 0.34, 10), flame1, -0.1, 0.36, 0.12, false);
      addPart(g, new THREE.ConeGeometry(0.1, 0.28, 10), makeStandard('#facc15', 0.2, 0, { emissive: '#fde047', emissiveIntensity: 1.5 }), 0.08, 0.34, 0.14, false);
      break;
    }

    case 'festive_tree': {
      hitW = 0.95;
      hitH = 1.8;
      hitD = 0.95;
      addContactShadow(g, 1.1, 1.1);
      addPart(g, new THREE.CylinderGeometry(0.18, 0.2, 0.18, 16), makeFabricMat('#991b1b', maxAniso), 0, 0.09, 0);
      addPart(g, new THREE.CylinderGeometry(0.06, 0.08, 0.3, 10), woodDark, 0, 0.24, 0);
      const pineMat = makeStandard(primaryColor, 0.72, 0.02);
      addPart(g, new THREE.ConeGeometry(0.48, 0.68, 14), pineMat, 0, 0.68, 0);
      addPart(g, new THREE.ConeGeometry(0.37, 0.6, 14), pineMat, 0, 1.08, 0);
      addPart(g, new THREE.ConeGeometry(0.25, 0.5, 14), pineMat, 0, 1.42, 0);
      addPart(g, new THREE.OctahedronGeometry(0.1, 0), makeMetalMat('#fbbf24', 0.14), 0, 1.72, 0, false);
      const orbColors = ['#ef4444', '#fbbf24', '#38bdf8', '#f8fafc'];
      for (let i = 0; i < 8; i++) {
        const ang = (i / 8) * Math.PI * 2;
        const r = i % 2 === 0 ? 0.35 : 0.23;
        const y = i % 2 === 0 ? 0.62 : 1.06;
        addPart(
          g,
          new THREE.SphereGeometry(0.045, 12, 12),
          makeMetalMat(orbColors[i % orbColors.length], 0.15),
          Math.cos(ang) * r,
          y,
          Math.sin(ang) * r,
          false
        );
      }
      break;
    }

    case 'bed_double': {
      hitW = 1.92;
      hitH = 1.05;
      hitD = 1.94;
      addContactShadow(g, 2.08, 2.1);
      addPart(g, new RoundedBoxGeometry(1.84, 0.24, 1.88, 3, 0.03), woodWarm, 0, 0.22, 0);
      [[-0.84, -0.84], [0.84, -0.84], [-0.84, 0.84], [0.84, 0.84]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.04, 0.032, 0.14, 10), woodDark, lx, 0.07, lz);
      });
      addPart(g, new RoundedBoxGeometry(1.86, 0.96, 0.12, 4, 0.04), woodWarm, 0, 0.58, -0.88);
      addPart(g, new RoundedBoxGeometry(1.72, 0.66, 0.08, 4, 0.035), makeFabricMat('#e9e2d6', maxAniso), 0, 0.7, -0.82);
      // Fitted crisp white mattress sheet
      addPart(g, new RoundedBoxGeometry(1.72, 0.22, 1.74, 4, 0.05), makeFabricMat('#f8fafc', maxAniso), 0, 0.42, 0.02);
      const cuffMat = makeFabricMat('#f5efe3', maxAniso);
      // Daytime neatly made duvet
      const duvetResting = new THREE.Group();
      addPart(duvetResting, new RoundedBoxGeometry(1.78, 0.16, 1.24, 4, 0.06), fabricMain, 0, 0.49, 0.28);
      addPart(duvetResting, new RoundedBoxGeometry(1.8, 0.06, 0.34, 4, 0.025), cuffMat, 0, 0.56, 0.66);
      g.add(duvetResting);

      // Cozy raised blanket when Sim sleeps INSIDE bed UNDER the duvet!
      const duvetSleeping = new THREE.Group();
      duvetSleeping.visible = false;
      // Soft puffed blanket covering torso & legs (z: -0.20 .. +0.88), leaving head on pillow visible
      addPart(duvetSleeping, new RoundedBoxGeometry(1.8, 0.30, 1.12, 5, 0.12), fabricMain, 0, 0.695, 0.34);
      // Extra cozy center mound over tucked-in body
      addPart(duvetSleeping, new RoundedBoxGeometry(1.62, 0.15, 0.96, 5, 0.07), fabricMain, 0, 0.80, 0.32);
      // Side blanket drapes hugging down along mattress sides
      addPart(duvetSleeping, new RoundedBoxGeometry(0.14, 0.26, 1.08, 3, 0.05), fabricMain, -0.86, 0.56, 0.34);
      addPart(duvetSleeping, new RoundedBoxGeometry(0.14, 0.26, 1.08, 3, 0.05), fabricMain, 0.86, 0.56, 0.34);
      // Folded soft sheet cuff at chest/collarbone height
      addPart(duvetSleeping, new RoundedBoxGeometry(1.82, 0.13, 0.18, 4, 0.055), cuffMat, 0, 0.785, -0.22);
      g.add(duvetSleeping);
      g.userData.duvetResting = duvetResting;
      g.userData.duvetSleeping = duvetSleeping;

      const pillowMat = makeFabricMat('#ffffff', maxAniso);
      addPart(g, new RoundedBoxGeometry(0.66, 0.15, 0.38, 4, 0.07), pillowMat, -0.44, 0.57, -0.58);
      addPart(g, new RoundedBoxGeometry(0.66, 0.15, 0.38, 4, 0.07), pillowMat, 0.44, 0.57, -0.58);
      break;
    }

    case 'bed_single': {
      hitW = 0.94;
      hitH = 0.95;
      hitD = 1.9;
      addContactShadow(g, 1.05, 2.02);
      addPart(g, new RoundedBoxGeometry(0.88, 0.22, 1.84, 3, 0.03), woodWarm, 0, 0.2, 0);
      addPart(g, new RoundedBoxGeometry(0.9, 0.86, 0.1, 3, 0.03), woodWarm, 0, 0.52, -0.86);
      addPart(g, new RoundedBoxGeometry(0.8, 0.2, 1.72, 4, 0.05), makeFabricMat('#f8fafc', maxAniso), 0, 0.4, 0.02);
      const cuffMat = makeFabricMat('#f5efe3', maxAniso);

      const duvetResting = new THREE.Group();
      addPart(duvetResting, new RoundedBoxGeometry(0.84, 0.14, 1.2, 4, 0.05), fabricMain, 0, 0.47, 0.26);
      g.add(duvetResting);

      const duvetSleeping = new THREE.Group();
      duvetSleeping.visible = false;
      addPart(duvetSleeping, new RoundedBoxGeometry(0.88, 0.29, 1.12, 5, 0.12), fabricMain, 0, 0.675, 0.32);
      addPart(duvetSleeping, new RoundedBoxGeometry(0.72, 0.14, 0.94, 5, 0.065), fabricMain, 0, 0.775, 0.3);
      addPart(duvetSleeping, new RoundedBoxGeometry(0.9, 0.12, 0.17, 4, 0.05), cuffMat, 0, 0.76, -0.22);
      g.add(duvetSleeping);
      g.userData.duvetResting = duvetResting;
      g.userData.duvetSleeping = duvetSleeping;

      addPart(g, new RoundedBoxGeometry(0.58, 0.14, 0.34, 4, 0.06), makeFabricMat('#ffffff', maxAniso), 0, 0.54, -0.6);
      break;
    }

    case 'nightstand_lamp': {
      hitW = 0.68;
      hitH = 1.05;
      hitD = 0.68;
      addContactShadow(g, 0.68, 0.68);
      addPart(g, new RoundedBoxGeometry(0.54, 0.52, 0.48, 3, 0.025), woodMain, 0, 0.3, 0);
      addPart(g, new THREE.BoxGeometry(0.16, 0.02, 0.03), brassMat, 0, 0.42, 0.25);
      addPart(g, new THREE.BoxGeometry(0.16, 0.02, 0.03), brassMat, 0, 0.2, 0.25);
      // Warm bedside lamp
      addPart(g, new THREE.CylinderGeometry(0.08, 0.1, 0.16, 16), whiteCeramic, 0, 0.64, -0.02);
      const bedsideShadeMat = makeStandard('#fef3c7', 0.6, 0, {
        emissive: '#fde68a',
        emissiveIntensity: 0.12,
      });
      addPart(g, new THREE.CylinderGeometry(0.12, 0.18, 0.22, 20), bedsideShadeMat, 0, 0.84, -0.02);
      g.userData.lampGlowMat = bedsideShadeMat;
      g.userData.lampGlowNight = 1.45;
      break;
    }

    case 'dresser_vanity': {
      hitW = 1.68;
      hitH = 1.55;
      hitD = 0.95;
      addContactShadow(g, 1.72, 0.95);
      addPart(g, new RoundedBoxGeometry(1.5, 0.07, 0.56, 3, 0.02), woodMain, 0, 0.74, -0.1);
      addPart(g, new RoundedBoxGeometry(0.42, 0.72, 0.52, 3, 0.02), woodMain, -0.52, 0.36, -0.1);
      addPart(g, new RoundedBoxGeometry(0.42, 0.72, 0.52, 3, 0.02), woodMain, 0.52, 0.36, -0.1);
      // Round brass mirror
      const mirror = addPart(g, new THREE.CylinderGeometry(0.34, 0.34, 0.035, 28), makeMetalMat('#dceefa', 0.05), 0, 1.24, -0.32);
      mirror.rotation.x = Math.PI / 2;
      const mRing = addPart(g, new THREE.TorusGeometry(0.35, 0.022, 10, 28), brassMat, 0, 1.24, -0.32);
      mRing.rotation.z = 0;
      // Velvet pouf stool
      addPart(g, new THREE.CylinderGeometry(0.23, 0.21, 0.44, 20), makeFabricMat('#e2b4b4', maxAniso), 0, 0.22, 0.32);
      break;
    }

    case 'wardrobe_oak': {
      hitW = 1.85;
      hitH = 2.0;
      hitD = 0.76;
      addContactShadow(g, 1.95, 0.85);
      addPart(g, new RoundedBoxGeometry(1.76, 1.9, 0.66, 3, 0.025), woodMain, 0, 0.99, 0);
      addPart(g, new RoundedBoxGeometry(1.82, 0.08, 0.7, 2, 0.02), woodDark, 0, 0.04, 0);
      addPart(g, new RoundedBoxGeometry(1.82, 0.08, 0.7, 2, 0.02), woodDark, 0, 1.96, 0);
      addPart(g, new THREE.BoxGeometry(0.68, 1.6, 0.03), makeMetalMat('#dceefa', 0.05), -0.42, 1.0, 0.33);
      addPart(g, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), brassMat, 0.08, 1.0, 0.36);
      addPart(g, new THREE.CylinderGeometry(0.015, 0.015, 0.32, 8), brassMat, -0.02, 1.0, 0.36);
      break;
    }

    case 'kitchen_stove': {
      hitW = 0.94;
      hitH = 1.15;
      hitD = 0.92;
      addContactShadow(g, 1.0, 0.96);
      addPart(g, new RoundedBoxGeometry(0.88, 0.86, 0.84, 3, 0.02), makeMetalMat(primaryColor, 0.28), 0, 0.43, 0);
      addPart(g, new RoundedBoxGeometry(0.9, 0.05, 0.86, 2, 0.01), makeCeramicMat('#1e293b'), 0, 0.88, 0);
      [[-0.22, -0.18], [0.22, -0.18], [-0.22, 0.18], [0.22, 0.18]].forEach(([bx, bz], idx) => {
        const isLit = Boolean(dynamicState?.activeCookingColor) && idx === 3;
        addPart(
          g,
          new THREE.CylinderGeometry(0.11, 0.12, 0.025, 20),
          isLit
            ? makeStandard('#ea580c', 0.25, 0.1, { emissive: '#fb923c', emissiveIntensity: 1.55 })
            : makeMetalMat('#0f172a', 0.35),
          bx,
          0.915,
          bz
        );
      });
      addPart(g, new THREE.CylinderGeometry(0.11, 0.1, 0.13, 18), chromeMat, -0.22, 0.985, -0.18);
      addPart(g, new THREE.BoxGeometry(0.16, 0.02, 0.03), woodDark, -0.36, 1.01, -0.18);
      // Active sizzling frying pan with real colored meal + steam when Sim is cooking!
      if (dynamicState?.activeCookingColor) {
        addPart(g, new THREE.CylinderGeometry(0.145, 0.12, 0.05, 20), makeMetalMat('#1f2937', 0.32), 0.22, 0.955, 0.18);
        addPart(g, new THREE.BoxGeometry(0.18, 0.022, 0.028), woodDark, 0.22, 0.975, 0.38);
        const sizzleFood = addPart(
          g,
          new THREE.CylinderGeometry(0.115, 0.11, 0.032, 16),
          makeStandard(dynamicState.activeCookingColor, 0.45, 0.05),
          0.22,
          0.975,
          0.18
        );
        sizzleFood.scale.set(1, 0.85, 1);
        const steamMat = new THREE.MeshStandardMaterial({
          color: '#ffffff',
          transparent: true,
          opacity: 0.48,
          roughness: 1,
          depthWrite: false,
        });
        addPart(g, new THREE.SphereGeometry(0.055, 10, 8), steamMat, 0.2, 1.12, 0.18, false);
        addPart(g, new THREE.SphereGeometry(0.07, 10, 8), steamMat, 0.25, 1.24, 0.15, false);
      }
      addPart(g, new RoundedBoxGeometry(0.68, 0.44, 0.04, 2, 0.01), makeCeramicMat('#0f172a'), 0, 0.39, 0.42);
      addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.56, 10), chromeMat, 0, 0.68, 0.46).rotation.z = Math.PI / 2;
      for (let k = -1.5; k <= 1.5; k += 1) {
        addPart(g, new THREE.CylinderGeometry(0.026, 0.026, 0.03, 12), chromeMat, k * 0.16, 0.8, 0.44).rotation.x = Math.PI / 2;
      }
      addPart(g, new RoundedBoxGeometry(0.88, 0.2, 0.08, 2, 0.015), makeMetalMat(primaryColor, 0.26), 0, 1.0, -0.38);
      break;
    }

    case 'fridge_smart': {
      hitW = 0.94;
      hitH = 1.9;
      hitD = 0.9;
      addContactShadow(g, 1.02, 0.98);
      const bodyMat = makeMetalMat(primaryColor, 0.22);
      if (dynamicState?.isOpen) {
        // Fridge cabinet body with lit cool-white interior shelves & fresh groceries!
        addPart(g, new RoundedBoxGeometry(0.86, 0.72, 0.82, 4, 0.03), bodyMat, 0, 0.36, 0);
        addPart(g, new RoundedBoxGeometry(0.86, 1.12, 0.74, 3, 0.03), bodyMat, 0, 1.28, -0.04);
        const litInterior = makeStandard('#e0f2fe', 0.3, 0.02, { emissive: '#bae6fd', emissiveIntensity: 0.75 });
        addPart(g, new THREE.BoxGeometry(0.72, 0.98, 0.08), litInterior, 0, 1.28, 0.31, false);
        // Shelves with fresh ingredients
        [0.98, 1.26, 1.54].forEach((sy) => {
          addPart(g, new THREE.BoxGeometry(0.7, 0.025, 0.26), whiteCeramic, 0, sy, 0.24);
        });
        addPart(g, new THREE.BoxGeometry(0.11, 0.2, 0.1), whiteCeramic, -0.2, 1.38, 0.25); // milk carton
        addPart(g, new THREE.SphereGeometry(0.07, 10, 8), makeStandard('#ef4444', 0.45, 0), 0.12, 1.06, 0.26); // tomatoes
        addPart(g, new THREE.SphereGeometry(0.08, 10, 8), makeStandard('#22c55e', 0.55, 0), -0.08, 1.07, 0.26); // greens
        addPart(g, new THREE.BoxGeometry(0.16, 0.14, 0.14), makeStandard('#fbbf24', 0.5, 0), 0.16, 1.35, 0.25); // cheese/eggs
        // Swung-open upper fridge door (pivoted at right hinge x = +0.41, z = +0.38)
        const doorPivot = new THREE.Group();
        doorPivot.position.set(0.41, 1.28, 0.38);
        doorPivot.rotation.y = 1.22;
        addPart(doorPivot, new RoundedBoxGeometry(0.84, 1.08, 0.08, 3, 0.02), bodyMat, -0.42, 0, 0.02);
        addPart(doorPivot, new THREE.CylinderGeometry(0.018, 0.018, 0.56, 10), chromeMat, -0.74, -0.04, 0.07);
        addPart(doorPivot, new RoundedBoxGeometry(0.24, 0.34, 0.02, 2, 0.008), darkScreen, -0.28, 0.04, 0.065);
        g.add(doorPivot);
        addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.36, 10), chromeMat, -0.32, 0.44, 0.44);
      } else {
        addPart(g, new RoundedBoxGeometry(0.86, 1.84, 0.82, 4, 0.04), bodyMat, 0, 0.92, 0);
        addPart(g, new THREE.BoxGeometry(0.84, 0.025, 0.04), makeStandard('#334155', 0.4, 0.6), 0, 0.72, 0.41);
        addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.58, 10), chromeMat, -0.32, 1.24, 0.44);
        addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.36, 10), chromeMat, -0.32, 0.44, 0.44);
        addPart(g, new RoundedBoxGeometry(0.25, 0.36, 0.02, 2, 0.008), darkScreen, 0.14, 1.32, 0.415);
      }
      break;
    }

    case 'kitchen_counter': {
      hitW = 0.96;
      hitH = 1.2;
      hitD = 0.92;
      addContactShadow(g, 1.02, 0.96);
      addPart(g, new RoundedBoxGeometry(0.92, 0.84, 0.84, 2, 0.02), woodMain, 0, 0.42, 0);
      addPart(g, new RoundedBoxGeometry(0.96, 0.075, 0.88, 3, 0.02), whiteCeramic, 0, 0.875, 0);
      addPart(g, new RoundedBoxGeometry(0.24, 0.3, 0.24, 3, 0.02), makeMetalMat('#1e293b', 0.25), -0.24, 1.06, -0.18);
      addPart(g, new THREE.CylinderGeometry(0.05, 0.045, 0.09, 14), whiteCeramic, -0.24, 0.96, -0.02);
      addPart(g, new THREE.CylinderGeometry(0.015, 0.015, 0.24, 8), brassMat, 0, 0.72, 0.44).rotation.z = Math.PI / 2;
      // Wooden cutting board ready for food prep
      addPart(g, new RoundedBoxGeometry(0.32, 0.024, 0.24, 2, 0.008), woodWarm, 0.18, 0.925, 0.08);
      if (dynamicState?.servedMeal) {
        addServedMealDisplay(g, dynamicState.servedMeal, 0.915, 0.14, 0.1);
      }
      break;
    }

    case 'kitchen_island': {
      hitW = 1.88;
      hitH = 1.1;
      hitD = 1.05;
      addContactShadow(g, 1.95, 1.15);
      addPart(g, new RoundedBoxGeometry(1.76, 0.86, 0.66, 3, 0.025), woodMain, 0, 0.43, -0.12);
      addPart(g, new RoundedBoxGeometry(1.86, 0.075, 0.84, 3, 0.02), whiteCeramic, 0, 0.89, -0.05);
      // Fruit bowl or served meal on island
      if (dynamicState?.servedMeal) {
        addServedMealDisplay(g, dynamicState.servedMeal, 0.93, 0, -0.04);
      } else {
        addPart(g, new THREE.CylinderGeometry(0.16, 0.1, 0.08, 16), woodWarm, 0, 0.96, -0.05);
        addPart(g, new THREE.SphereGeometry(0.05, 10, 10), makeStandard('#ef4444', 0.45, 0), -0.04, 1.02, -0.05);
        addPart(g, new THREE.SphereGeometry(0.05, 10, 10), makeStandard('#84cc16', 0.45, 0), 0.05, 1.02, -0.02);
      }
      // 2 Bar stools
      [-0.45, 0.45].forEach((sx) => {
        addPart(g, new THREE.CylinderGeometry(0.17, 0.16, 0.06, 18), makeFabricMat('#e9e2d6', maxAniso), sx, 0.62, 0.55);
        addPart(g, new THREE.CylinderGeometry(0.025, 0.025, 0.6, 10), chromeMat, sx, 0.3, 0.55);
        addPart(g, new THREE.CylinderGeometry(0.14, 0.16, 0.03, 16), chromeMat, sx, 0.02, 0.55);
      });
      break;
    }

    case 'kitchen_sink': {
      hitW = 0.94;
      hitH = 1.25;
      hitD = 0.9;
      addContactShadow(g, 1.0, 0.94);
      addPart(g, new RoundedBoxGeometry(0.92, 0.84, 0.84, 2, 0.02), woodMain, 0, 0.42, 0);
      addPart(g, new RoundedBoxGeometry(0.96, 0.07, 0.88, 3, 0.02), whiteCeramic, 0, 0.87, 0);
      addPart(g, new RoundedBoxGeometry(0.56, 0.05, 0.44, 2, 0.01), makeMetalMat('#94a3b8', 0.2), 0, 0.895, 0.02);
      addPart(g, new THREE.CylinderGeometry(0.018, 0.02, 0.28, 10), chromeMat, 0, 1.04, -0.24);
      addPart(g, new RoundedBoxGeometry(0.04, 0.04, 0.16, 2, 0.01), chromeMat, 0, 1.18, -0.16);
      break;
    }

    case 'dining_table': {
      hitW = 1.75;
      hitH = 1.0;
      hitD = 1.15;
      addContactShadow(g, 1.85, 1.35);
      addPart(g, new RoundedBoxGeometry(1.6, 0.08, 0.7, 3, 0.025), woodMain, 0, 0.74, -0.12);
      [[-0.7, -0.38], [0.7, -0.38], [-0.7, 0.14], [0.7, 0.14]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.036, 0.026, 0.72, 12), woodDark, lx, 0.36, lz);
      });
      if (dynamicState?.servedMeal && dynamicState.servedMeal.servingsLeft > 0) {
        addServedMealDisplay(g, dynamicState.servedMeal, 0.785, 0, -0.22);
      } else {
        addPart(g, new THREE.CylinderGeometry(0.06, 0.085, 0.18, 16), whiteCeramic, 0, 0.87, -0.2);
        addPart(g, new THREE.DodecahedronGeometry(0.11, 1), leafLight, 0, 1.0, -0.2);
      }
      [-0.46, 0.46].forEach((cx) => {
        addPart(g, new RoundedBoxGeometry(0.44, 0.07, 0.42, 3, 0.025), makeFabricMat('#e9e2d6', maxAniso), cx, 0.44, 0.48);
        addPart(g, new RoundedBoxGeometry(0.42, 0.44, 0.07, 3, 0.025), woodWarm, cx, 0.68, 0.66);
        addPart(g, new THREE.CylinderGeometry(0.022, 0.018, 0.44, 8), woodDark, cx - 0.17, 0.22, 0.62);
        addPart(g, new THREE.CylinderGeometry(0.022, 0.018, 0.44, 8), woodDark, cx + 0.17, 0.22, 0.62);
        addPart(g, new THREE.CylinderGeometry(0.022, 0.018, 0.44, 8), woodDark, cx - 0.17, 0.22, 0.32);
        addPart(g, new THREE.CylinderGeometry(0.022, 0.018, 0.44, 8), woodDark, cx + 0.17, 0.22, 0.32);
      });
      break;
    }

    case 'bathtub_spa': {
      hitW = 1.88;
      hitH = 0.85;
      hitD = 0.96;
      addContactShadow(g, 1.98, 1.05);
      const tubMat = makeCeramicMat(primaryColor);
      addPart(g, new RoundedBoxGeometry(1.74, 0.12, 0.82, 3, 0.05), tubMat, 0, 0.07, 0);
      [-0.38, 0.38].forEach((tz) => addPart(g, new RoundedBoxGeometry(1.78, 0.56, 0.1, 4, 0.045), tubMat, 0, 0.29, tz));
      [-0.83, 0.83].forEach((tx) => addPart(g, new RoundedBoxGeometry(0.12, 0.56, 0.84, 4, 0.05), tubMat, tx, 0.29, 0));
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: '#8fdcf5',
        roughness: 0.08,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.62,
        depthWrite: false,
      });
      addPart(g, new THREE.BoxGeometry(1.56, 0.3, 0.68), waterMat, 0, 0.3, 0, false);
      // Foam that is only there while somebody bathes
      const foam = new THREE.Group();
      const foamMat = makeStandard('#ffffff', 0.95, 0);
      for (let i = 0; i < 46; i++) {
        const u = (Math.abs(Math.sin(i * 12.99) * 437.5) % 1) * 2 - 1;
        const v = (Math.abs(Math.sin(i * 78.23) * 437.5) % 1) * 2 - 1;
        const size = 0.05 + ((i * 7) % 5) * 0.011;
        addPart(foam, new THREE.SphereGeometry(size, 8, 6), foamMat, 0.12 + u * 0.6, 0.45, v * 0.27, false).scale.y = 0.62;
      }
      foam.visible = false;
      g.add(foam);
      g.userData.foam = foam;
      addPart(g, new THREE.CylinderGeometry(0.026, 0.026, 0.3, 12), chromeMat, 0.78, 0.68, 0);
      addPart(g, new RoundedBoxGeometry(0.2, 0.04, 0.06, 2, 0.015), chromeMat, 0.7, 0.78, 0);
      addPart(g, new RoundedBoxGeometry(0.86, 0.025, 0.38, 2, 0.01), makeFabricMat('#5eead4', maxAniso), 0, 0.018, 0.56);
      break;
    }

    case 'shower_cabin': {
      hitW = 0.94;
      hitH = 2.0;
      hitD = 0.94;
      addContactShadow(g, 0.98, 0.98);
      addPart(g, new RoundedBoxGeometry(0.9, 0.12, 0.9, 3, 0.03), whiteCeramic, 0, 0.06, 0);
      const glassMat = new THREE.MeshPhysicalMaterial({
        color: '#d8f3ff',
        roughness: 0.06,
        metalness: 0.1,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.36,
        depthWrite: false,
      });
      addPart(g, new THREE.BoxGeometry(0.86, 1.88, 0.04), makeCeramicMat(primaryColor), 0, 1.04, -0.43);
      addPart(g, new THREE.BoxGeometry(0.04, 1.88, 0.86), glassMat, -0.43, 1.04, 0, false);
      addPart(g, new THREE.BoxGeometry(0.04, 1.88, 0.86), glassMat, 0.43, 1.04, 0, false);
      // Chrome frame uprights + rain shower head
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 8), chromeMat, -0.43, 1.05, 0.43);
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 1.9, 8), chromeMat, 0.43, 1.05, 0.43);
      addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 1.45, 10), chromeMat, 0, 1.15, -0.37);
      addPart(g, new THREE.CylinderGeometry(0.14, 0.12, 0.035, 18), chromeMat, 0, 1.86, -0.12);
      const spray = new THREE.Group();
      const sprayMat = new THREE.MeshBasicMaterial({ color: '#bfe9fb', transparent: true, opacity: 0.55, depthWrite: false });
      for (let i = 0; i < 26; i++) {
        const a = i * 2.4;
        const rr = 0.02 + ((i * 0.37) % 1) * 0.15;
        addPart(spray, new THREE.CylinderGeometry(0.0035, 0.0035, 0.22, 4), sprayMat, Math.cos(a) * rr, 0, Math.sin(a) * rr - 0.04, false);
      }
      spray.visible = false;
      g.add(spray);
      g.userData.spray = spray;
      break;
    }

    case 'vanity_sink': {
      hitW = 0.9;
      hitH = 1.85;
      hitD = 0.75;
      addContactShadow(g, 0.95, 0.7);
      addPart(g, new RoundedBoxGeometry(0.84, 0.76, 0.54, 3, 0.025), woodMain, 0, 0.38, -0.08);
      addPart(g, new RoundedBoxGeometry(0.88, 0.05, 0.58, 2, 0.015), whiteCeramic, 0, 0.78, -0.08);
      addPart(g, new THREE.CylinderGeometry(0.24, 0.18, 0.14, 24), whiteCeramic, 0, 0.86, -0.05);
      addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.18, 10), chromeMat, 0, 0.94, -0.24);
      addPart(g, new RoundedBoxGeometry(0.66, 0.78, 0.035, 4, 0.08), makeMetalMat('#dceefa', 0.05), 0, 1.48, -0.32);
      addPart(g, new RoundedBoxGeometry(0.72, 0.84, 0.025, 4, 0.09), brassMat, 0, 1.48, -0.34);
      break;
    }

    case 'toilet_modern': {
      hitW = 0.62;
      hitH = 0.9;
      hitD = 0.76;
      addContactShadow(g, 0.62, 0.78);
      const cer = makeCeramicMat(primaryColor);
      addPart(g, new THREE.CylinderGeometry(0.2, 0.16, 0.38, 18), cer, 0, 0.19, 0.06);
      addPart(g, new RoundedBoxGeometry(0.42, 0.12, 0.5, 4, 0.05), cer, 0, 0.42, 0.08);
      addPart(g, new RoundedBoxGeometry(0.42, 0.46, 0.2, 3, 0.04), cer, 0, 0.64, -0.22);
      addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.025, 12), chromeMat, 0, 0.88, -0.22);
      break;
    }

    case 'easel_art': {
      hitW = 0.88;
      hitH = 1.65;
      hitD = 0.88;
      addContactShadow(g, 0.85, 0.85);
      // Wooden A-frame easel (EMPTY by default — no canvas until painting starts!)
      const leg1 = addPart(g, new THREE.BoxGeometry(0.05, 1.58, 0.05), woodMain, -0.24, 0.76, 0.1);
      leg1.rotation.z = -0.14;
      const leg2 = addPart(g, new THREE.BoxGeometry(0.05, 1.58, 0.05), woodMain, 0.24, 0.76, 0.1);
      leg2.rotation.z = 0.14;
      const leg3 = addPart(g, new THREE.BoxGeometry(0.05, 1.52, 0.05), woodMain, 0, 0.72, -0.26);
      leg3.rotation.x = 0.28;
      // Central mast + top clamp + ledge tray
      const mast = addPart(g, new THREE.BoxGeometry(0.045, 1.38, 0.04), woodDark, 0, 0.88, 0.08);
      mast.rotation.x = -0.12;
      addPart(g, new RoundedBoxGeometry(0.74, 0.055, 0.12, 2, 0.01), woodDark, 0, 0.78, 0.18);

      // Only render the canvas & painting when a painting is active or finished!
      const pState = dynamicState?.easelState;
      if (pState && pState.progress > 0) {
        const stage = getPaintingStage(pState.progress);
        const artTex = getDynamicPaintingTexture(pState, stage, maxAniso);
        const big = pState.size === 'large' ? 1.36 : pState.size === 'small' ? 0.62 : 1;
        const artY = 0.8 + 0.41 * big;
        const artMat = new THREE.MeshStandardMaterial({
          map: artTex,
          roughness: stage === 5 ? 0.48 : 0.82,
          metalness: 0.02,
        });
        const sideMat = makeStandard('#ebe3d2', 0.85, 0);
        const canvasMesh = addPart(
          g,
          new THREE.BoxGeometry(0.66 * big, 0.82 * big, 0.036),
          [sideMat, sideMat, sideMat, sideMat, artMat, sideMat] as unknown as THREE.Material,
          0,
          artY,
          0.14
        );
        canvasMesh.rotation.x = -0.12;

        // Good work gets a wooden frame, a masterpiece a golden one
        if (stage === 5 && (pState.quality === 'great' || pState.quality === 'masterpiece')) {
          const best = pState.quality === 'masterpiece';
          const rim = best ? 0.1 : 0.05;
          const frameBack = addPart(
            g,
            new RoundedBoxGeometry(0.66 * big + rim, 0.82 * big + rim, 0.028, 2, 0.01),
            best ? brassMat : woodDark,
            0,
            artY,
            0.125
          );
          frameBack.rotation.x = -0.12;
        }
      }
      break;
    }

    case 'guitar_stand': {
      hitW = 0.65;
      hitH = 1.25;
      hitD = 0.65;
      addContactShadow(g, 0.65, 0.65);
      // Metal stand
      addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.65, 8), makeMetalMat('#1e293b', 0.3), 0, 0.34, -0.08);
      addPart(g, new THREE.BoxGeometry(0.32, 0.025, 0.28), makeMetalMat('#1e293b', 0.3), 0, 0.02, 0);
      // Acoustic guitar body + neck (gone from the stand while somebody plays it)
      const guitar = new THREE.Group();
      g.add(guitar);
      g.userData.guitar = guitar;
      const bodyLower = addPart(guitar, new THREE.CylinderGeometry(0.2, 0.2, 0.1, 20), woodMain, 0, 0.34, 0.04);
      bodyLower.rotation.x = Math.PI / 2 - 0.14;
      const bodyUpper = addPart(guitar, new THREE.CylinderGeometry(0.145, 0.145, 0.1, 18), woodMain, 0, 0.54, 0.01);
      bodyUpper.rotation.x = Math.PI / 2 - 0.14;
      const hole = addPart(guitar, new THREE.CylinderGeometry(0.055, 0.055, 0.02, 16), makeStandard('#1c1917', 0.9, 0), 0, 0.45, 0.085);
      hole.rotation.x = Math.PI / 2 - 0.14;
      const neck = addPart(guitar, new THREE.BoxGeometry(0.06, 0.56, 0.03), woodDark, 0, 0.88, -0.04);
      neck.rotation.x = -0.14;
      break;
    }

    case 'chess_table': {
      hitW = 0.86;
      hitH = 0.92;
      hitD = 0.86;
      addContactShadow(g, 0.92, 0.92);
      addPart(g, new RoundedBoxGeometry(0.6, 0.065, 0.56, 3, 0.02), woodMain, 0, 0.74, 0);
      addPart(g, new THREE.CylinderGeometry(0.045, 0.06, 0.72, 14), woodDark, 0, 0.36, 0);
      addPart(g, new THREE.CylinderGeometry(0.17, 0.2, 0.05, 18), woodDark, 0, 0.025, 0);
      [-0.48, 0.48].forEach((sz) => {
        addPart(g, new THREE.CylinderGeometry(0.16, 0.16, 0.06, 20), makeFabricMat('#e9e2d6', maxAniso), 0, 0.44, sz);
        addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), woodDark, 0, 0.21, sz);
        addPart(g, new THREE.CylinderGeometry(0.13, 0.15, 0.03, 18), woodDark, 0, 0.015, sz);
      });
      // Chessboard grid tiles
      const lightSq = whiteCeramic;
      const darkSq = makeStandard('#1e293b', 0.35, 0.08);
      for (let r = 0; r < 4; r++) {
        for (let c = 0; c < 4; c++) {
          addPart(
            g,
            new THREE.BoxGeometry(0.13, 0.012, 0.13),
            (r + c) % 2 === 0 ? lightSq : darkSq,
            -0.195 + r * 0.13,
            0.78,
            -0.195 + c * 0.13,
            false
          );
        }
      }
      // Chess pieces
      [-0.18, 0, 0.18].forEach((px) => {
        addPart(g, new THREE.CylinderGeometry(0.02, 0.03, 0.1, 10), lightSq, px, 0.83, -0.2);
        addPart(g, new THREE.CylinderGeometry(0.02, 0.03, 0.1, 10), darkSq, px, 0.83, 0.2);
      });
      break;
    }

    case 'yoga_mat': {
      hitW = 0.82;
      hitH = 0.3;
      hitD = 1.85;
      addPart(g, new RoundedBoxGeometry(0.72, 0.028, 1.78, 3, 0.012), fabricMain, 0, 0.016, 0, false);
      const roll = addPart(g, new THREE.CylinderGeometry(0.065, 0.065, 0.72, 16), fabricMain, 0, 0.068, -0.82);
      roll.rotation.z = Math.PI / 2;
      addPart(g, new THREE.CylinderGeometry(0.045, 0.045, 0.18, 12), chromeMat, 0.26, 0.1, -0.64);
      break;
    }

    case 'desk_computer': {
      hitW = 1.78;
      hitH = 1.38;
      hitD = 1.05;
      addContactShadow(g, 1.85, 1.15);
      addPart(g, new RoundedBoxGeometry(1.68, 0.07, 0.76, 3, 0.02), woodMain, 0, 0.74, -0.05);
      addPart(g, new RoundedBoxGeometry(0.44, 0.72, 0.68, 3, 0.02), woodMain, 0.58, 0.36, -0.05);
      addPart(g, new RoundedBoxGeometry(0.07, 0.72, 0.68, 2, 0.015), woodDark, -0.78, 0.36, -0.05);
      addPart(g, new RoundedBoxGeometry(0.76, 0.45, 0.035, 2, 0.01), makeMetalMat('#1e293b', 0.25), -0.1, 1.11, -0.24);
      const pcState = dynamicState?.computerState;
      const pcScreenTex = getDynamicComputerScreenTexture(
        pcState?.projectType,
        pcState?.progress ?? 0,
        pcState?.skillLevel ?? 1,
        maxAniso
      );
      const pcScreenMat = new THREE.MeshStandardMaterial({
        map: pcScreenTex,
        emissive: '#ffffff',
        emissiveMap: pcScreenTex,
        emissiveIntensity: pcState ? 0.62 : 0.32,
        roughness: 0.18,
        metalness: 0.1,
      });
      const pcFrameMat = makeStandard('#0b1322', 0.3, 0.2);
      addPart(
        g,
        new THREE.BoxGeometry(0.71, 0.4, 0.02),
        [pcFrameMat, pcFrameMat, pcFrameMat, pcFrameMat, pcScreenMat, pcFrameMat] as unknown as THREE.Material,
        -0.1,
        1.11,
        -0.21
      );
      addPart(g, new THREE.CylinderGeometry(0.03, 0.04, 0.16, 10), chromeMat, -0.1, 0.84, -0.24);
      addPart(g, new RoundedBoxGeometry(0.42, 0.022, 0.15, 2, 0.006), makeStandard('#2b3442', 0.62, 0.05), -0.1, 0.79, 0.05);
      const chairMat = makeFabricMat('#0f766e', maxAniso);
      addPart(g, new RoundedBoxGeometry(0.48, 0.09, 0.46, 4, 0.035), chairMat, -0.1, 0.46, 0.5);
      addPart(g, new RoundedBoxGeometry(0.46, 0.5, 0.09, 4, 0.035), chairMat, -0.1, 0.74, 0.71);
      addPart(g, new THREE.CylinderGeometry(0.03, 0.03, 0.42, 10), chromeMat, -0.1, 0.22, 0.5);
      break;
    }

    case 'bookshelf_tall': {
      hitW = 0.94;
      hitH = 1.85;
      hitD = 0.55;
      addContactShadow(g, 1.0, 0.62);
      addPart(g, new RoundedBoxGeometry(0.88, 1.78, 0.42, 3, 0.02), woodMain, 0, 0.89, 0);
      const bookColors = ['#be123c', '#1d4ed8', '#047857', '#d97706', '#6d28d9', '#0f766e'];
      [0.42, 0.86, 1.3].forEach((sy, row) => {
        addPart(g, new THREE.BoxGeometry(0.78, 0.04, 0.36), woodDark, 0, sy - 0.16, 0.03);
        for (let b = 0; b < 5; b++) {
          addPart(
            g,
            new RoundedBoxGeometry(0.115, 0.24 + (b % 2) * 0.05, 0.25, 2, 0.01),
            makeStandard(bookColors[(row * 5 + b) % bookColors.length], 0.65, 0.04),
            -0.28 + b * 0.14,
            sy,
            0.06
          );
        }
      });
      break;
    }

    case 'treadmill_pro': {
      hitW = 0.9;
      hitH = 1.38;
      hitD = 1.85;
      addContactShadow(g, 1.02, 1.9);
      addPart(g, new RoundedBoxGeometry(0.8, 0.14, 1.74, 3, 0.03), makeMetalMat(primaryColor, 0.35), 0, 0.07, 0);
      addPart(g, new THREE.BoxGeometry(0.58, 0.03, 1.48), makeStandard('#0f172a', 0.9, 0.05), 0, 0.15, 0.05);
      addPart(g, new THREE.CylinderGeometry(0.034, 0.034, 1.16, 12), chromeMat, -0.34, 0.66, -0.68);
      addPart(g, new THREE.CylinderGeometry(0.034, 0.034, 1.16, 12), chromeMat, 0.34, 0.66, -0.68);
      const consolePanel = addPart(g, new RoundedBoxGeometry(0.76, 0.28, 0.16, 3, 0.03), makeMetalMat(primaryColor, 0.32), 0, 1.24, -0.68);
      consolePanel.rotation.x = -0.35;
      addPart(g, new THREE.BoxGeometry(0.44, 0.15, 0.025), darkScreen, 0, 1.26, -0.59);
      break;
    }

    case 'piano_grand': {
      hitW = 1.8;
      hitH = 1.35;
      hitD = 1.0;
      addContactShadow(g, 1.85, 1.25);
      const pianoMat = new THREE.MeshPhysicalMaterial({
        color: primaryColor,
        roughness: 0.12,
        metalness: 0.08,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
      });
      addPart(g, new RoundedBoxGeometry(1.68, 0.56, 0.76, 4, 0.04), pianoMat, 0, 0.96, -0.06);
      addPart(g, new RoundedBoxGeometry(1.64, 0.12, 0.32, 3, 0.025), pianoMat, 0, 0.74, 0.32);
      addPart(g, new THREE.BoxGeometry(1.48, 0.04, 0.2), whiteCeramic, 0, 0.82, 0.34);
      for (let k = -5; k <= 5; k++) {
        if (k === 0 || k === 3) continue;
        addPart(g, new THREE.BoxGeometry(0.06, 0.04, 0.12), makeCeramicMat('#0f172a'), k * 0.12, 0.85, 0.3);
      }
      [[-0.72, -0.3], [0.72, -0.3], [-0.72, 0.25], [0.72, 0.25]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.04, 0.028, 0.7, 12), pianoMat, lx, 0.35, lz);
      });
      addPart(g, new RoundedBoxGeometry(0.76, 0.09, 0.34, 3, 0.03), makeFabricMat('#334155', maxAniso), 0, 0.48, 0.76);
      break;
    }

    case 'plant_monstera': {
      hitW = 0.75;
      hitH = 1.1;
      hitD = 0.75;
      addContactShadow(g, 0.72, 0.72);
      addPart(g, new THREE.CylinderGeometry(0.25, 0.18, 0.4, 20), makeCeramicMat(primaryColor), 0, 0.2, 0);
      addPart(g, new THREE.CylinderGeometry(0.22, 0.22, 0.04, 20), makeStandard('#3d291a', 0.96, 0), 0, 0.39, 0);
      for (let i = 0; i < 7; i++) {
        const ang = (i / 7) * Math.PI * 2;
        const stem = addPart(
          g,
          new THREE.CylinderGeometry(0.014, 0.02, 0.48 + (i % 2) * 0.18, 8),
          leafDark,
          Math.cos(ang) * 0.08,
          0.58,
          Math.sin(ang) * 0.08
        );
        stem.rotation.z = -Math.cos(ang) * 0.35;
        stem.rotation.x = Math.sin(ang) * 0.35;
        const leaf = addPart(
          g,
          new THREE.SphereGeometry(0.2, 12, 8),
          i % 2 === 0 ? leafDark : leafLight,
          Math.cos(ang) * 0.25,
          0.82 + (i % 2) * 0.14,
          Math.sin(ang) * 0.25
        );
        leaf.scale.set(1.05, 0.24, 1.3);
        leaf.rotation.y = -ang;
      }
      break;
    }

    case 'garden_planter': {
      hitW = 1.85;
      hitH = 0.9;
      hitD = 0.9;
      addContactShadow(g, 1.95, 0.98);
      addPart(g, new RoundedBoxGeometry(1.76, 0.38, 0.8, 3, 0.03), woodMain, 0, 0.19, 0);
      const soilColor = dynamicState?.gardenState?.watered ? '#291a10' : '#4a3220';
      addPart(g, new THREE.BoxGeometry(1.6, 0.06, 0.64), makeStandard(soilColor, 0.96, 0), 0, 0.36, 0);
      // Bare soil by default! Plants appear and grow through stages only when planted!
      if (dynamicState?.gardenState && dynamicState.gardenState.progress > 0) {
        addGardenPlants(
          g,
          dynamicState.gardenState,
          [[-0.56, 0.02], [-0.18, -0.02], [0.2, 0.03], [0.56, -0.02]],
          0.4,
          leafDark,
          leafLight
        );
      }
      break;
    }

    case 'garden_pot_herb': {
      hitW = 0.78;
      hitH = 0.9;
      hitD = 0.78;
      addContactShadow(g, 0.76, 0.76);
      addPart(g, new THREE.CylinderGeometry(0.32, 0.23, 0.38, 22), makeCeramicMat(primaryColor), 0, 0.19, 0);
      const soilColor = dynamicState?.gardenState?.watered ? '#291a10' : '#4a3220';
      addPart(g, new THREE.CylinderGeometry(0.28, 0.28, 0.05, 20), makeStandard(soilColor, 0.96, 0), 0, 0.36, 0);
      if (dynamicState?.gardenState && dynamicState.gardenState.progress > 0) {
        addGardenPlants(g, dynamicState.gardenState, [[0, 0]], 0.39, leafDark, leafLight);
      }
      break;
    }

    case 'outdoor_bench': {
      hitW = 1.75;
      hitH = 0.95;
      hitD = 0.72;
      addContactShadow(g, 1.85, 0.75);
      addPart(g, new RoundedBoxGeometry(1.66, 0.07, 0.48, 3, 0.02), woodMain, 0, 0.44, 0.06);
      addPart(g, new RoundedBoxGeometry(1.66, 0.34, 0.06, 3, 0.02), woodMain, 0, 0.74, -0.2);
      const ironMat = makeMetalMat('#1f2937', 0.35);
      [-0.72, 0.72].forEach((lx) => {
        addPart(g, new RoundedBoxGeometry(0.06, 0.44, 0.48, 2, 0.01), ironMat, lx, 0.22, 0.04);
        addPart(g, new RoundedBoxGeometry(0.05, 0.52, 0.06, 2, 0.01), ironMat, lx, 0.62, -0.2);
      });
      break;
    }

    case 'sun_lounger': {
      hitW = 0.86;
      hitH = 0.75;
      hitD = 1.86;
      addContactShadow(g, 0.92, 1.92);
      addPart(g, new RoundedBoxGeometry(0.76, 0.08, 1.78, 3, 0.02), woodWarm, 0, 0.26, 0);
      addPart(g, new RoundedBoxGeometry(0.7, 0.09, 1.15, 4, 0.03), fabricMain, 0, 0.34, 0.26);
      const back = addPart(g, new RoundedBoxGeometry(0.7, 0.09, 0.62, 4, 0.03), fabricMain, 0, 0.54, -0.54);
      back.rotation.x = 0.55;
      [[-0.32, -0.76], [0.32, -0.76], [-0.32, 0.76], [0.32, 0.76]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.025, 0.02, 0.24, 8), woodDark, lx, 0.12, lz);
      });
      break;
    }

    case 'garden_arch': {
      hitW = 1.9;
      hitH = 2.15;
      hitD = 0.72;
      addContactShadow(g, 1.95, 0.72);
      const archMat = makeWoodMat(primaryColor, maxAniso, 0.2);
      [-0.82, 0.82].forEach((ax) => {
        addPart(g, new RoundedBoxGeometry(0.09, 1.68, 0.44, 2, 0.015), archMat, ax, 0.84, 0);
        addPart(g, new THREE.DodecahedronGeometry(0.22, 1), leafDark, ax, 1.15, 0.1);
        addPart(g, new THREE.DodecahedronGeometry(0.2, 1), leafLight, ax, 1.52, -0.05);
      });
      const topArch = addPart(g, new THREE.TorusGeometry(0.82, 0.06, 10, 24, Math.PI), archMat, 0, 1.66, 0);
      topArch.position.y = 1.66;
      const bloomCols = ['#fb7185', '#f472b6', '#fef08a', '#fb7185', '#f472b6'];
      for (let i = 0; i < 5; i++) {
        const ang = (i / 4) * Math.PI;
        const fx = Math.cos(ang) * 0.84;
        const fy = 1.68 + Math.sin(ang) * 0.84;
        addPart(g, new THREE.DodecahedronGeometry(0.16, 1), i % 2 === 0 ? leafDark : leafLight, fx, fy, 0.06);
        addPart(g, new THREE.SphereGeometry(0.075, 10, 10), makeStandard(bloomCols[i], 0.5, 0.02), fx, fy + 0.06, 0.16);
      }
      break;
    }

    case 'bbq_grill': {
      hitW = 0.95;
      hitH = 1.25;
      hitD = 0.85;
      addContactShadow(g, 0.95, 0.85);
      const grillMat = makeMetalMat(primaryColor, 0.25);
      addPart(g, new THREE.CylinderGeometry(0.32, 0.3, 0.22, 24), grillMat, 0, 0.78, 0);
      addPart(g, new THREE.SphereGeometry(0.32, 24, 14, 0, Math.PI * 2, 0, Math.PI / 2), grillMat, 0, 0.88, 0);
      addPart(g, new THREE.CylinderGeometry(0.018, 0.018, 0.26, 8), chromeMat, 0, 1.05, 0.3).rotation.z = Math.PI / 2;
      [[-0.22, -0.22], [0.22, -0.22], [0, 0.26]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.024, 0.024, 0.7, 10), chromeMat, lx, 0.35, lz);
      });
      addPart(g, new RoundedBoxGeometry(0.36, 0.04, 0.36, 2, 0.01), woodWarm, 0.44, 0.78, 0);
      break;
    }

    case 'garden_fountain': {
      hitW = 1.9;
      hitH = 1.35;
      hitD = 1.9;
      addContactShadow(g, 2.05, 2.05);
      const stoneMat = makeStandard(primaryColor, 0.84, 0.04);
      const waterMat = new THREE.MeshPhysicalMaterial({
        color: '#38bdf8',
        roughness: 0.06,
        metalness: 0.05,
        clearcoat: 1.0,
        transparent: true,
        opacity: 0.8,
      });
      addPart(g, new THREE.CylinderGeometry(0.86, 0.92, 0.34, 24), stoneMat, 0, 0.17, 0);
      addPart(g, new THREE.CylinderGeometry(0.76, 0.76, 0.08, 24), waterMat, 0, 0.31, 0);
      addPart(g, new THREE.CylinderGeometry(0.16, 0.24, 0.68, 16), stoneMat, 0, 0.62, 0);
      addPart(g, new THREE.CylinderGeometry(0.48, 0.24, 0.18, 24), stoneMat, 0, 0.96, 0);
      addPart(g, new THREE.CylinderGeometry(0.4, 0.4, 0.06, 20), waterMat, 0, 1.04, 0);
      addPart(g, new THREE.SphereGeometry(0.12, 12, 12), waterMat, 0, 1.18, 0, false);
      break;
    }

    case 'golden_trophy': {
      hitW = 0.65;
      hitH = 1.35;
      hitD = 0.65;
      addContactShadow(g, 0.68, 0.68);
      addPart(g, new RoundedBoxGeometry(0.46, 0.78, 0.46, 3, 0.025), woodDark, 0, 0.39, 0);
      const goldMat = makeMetalMat(primaryColor, 0.14);
      addPart(g, new THREE.CylinderGeometry(0.14, 0.18, 0.08, 20), goldMat, 0, 0.82, 0);
      addPart(g, new THREE.CylinderGeometry(0.05, 0.08, 0.16, 16), goldMat, 0, 0.94, 0);
      addPart(g, new THREE.CylinderGeometry(0.18, 0.09, 0.28, 20), goldMat, 0, 1.16, 0);
      break;
    }

    case 'living_fireplace': {
      hitW = 1.88;
      hitH = 1.5;
      hitD = 0.78;
      addContactShadow(g, 1.98, 0.86);
      const surroundMat = applyMaterialFinish(primaryColor, 'ceramic', materialFinish, maxAniso);
      addPart(g, new RoundedBoxGeometry(1.82, 0.14, 0.7, 3, 0.025), surroundMat, 0, 0.07, 0);
      addPart(g, new RoundedBoxGeometry(1.66, 1.18, 0.56, 3, 0.03), surroundMat, 0, 0.7, -0.04);
      addPart(g, new RoundedBoxGeometry(1.84, 0.1, 0.66, 3, 0.02), woodWarm, 0, 1.34, 0);
      addPart(g, new THREE.BoxGeometry(1.04, 0.68, 0.44), makeStandard('#161413', 0.92, 0.08), 0, 0.48, 0.08);
      // Grate & logs
      const logA = addPart(g, new THREE.CylinderGeometry(0.055, 0.06, 0.62, 10), woodDark, 0, 0.21, 0.14);
      logA.rotation.z = Math.PI / 2;
      const logB = addPart(g, new THREE.CylinderGeometry(0.048, 0.052, 0.48, 10), woodDark, 0.04, 0.27, 0.12);
      logB.rotation.set(0.18, 0.3, Math.PI / 2);
      // Warm glowing embers + layered flames
      addPart(
        g,
        new THREE.BoxGeometry(0.7, 0.04, 0.24),
        makeStandard('#ea580c', 0.3, 0, { emissive: '#f97316', emissiveIntensity: 1.5 }),
        0,
        0.16,
        0.13,
        false
      );
      addPart(
        g,
        new THREE.ConeGeometry(0.14, 0.38, 10),
        makeStandard('#f97316', 0.2, 0, { emissive: '#fb923c', emissiveIntensity: 1.55 }),
        -0.12,
        0.4,
        0.13,
        false
      );
      addPart(
        g,
        new THREE.ConeGeometry(0.11, 0.32, 10),
        makeStandard('#facc15', 0.2, 0, { emissive: '#fde047', emissiveIntensity: 1.65 }),
        0.09,
        0.37,
        0.15,
        false
      );
      // Mantlepiece decor (vase + framed art)
      addPart(g, new THREE.CylinderGeometry(0.06, 0.085, 0.22, 16), whiteCeramic, -0.58, 1.5, 0.02);
      addPart(g, new THREE.CylinderGeometry(0.035, 0.035, 0.14, 12), brassMat, 0.56, 1.46, 0.06);
      break;
    }

    case 'music_speaker': {
      hitW = 0.65;
      hitH = 1.32;
      hitD = 0.65;
      addContactShadow(g, 0.64, 0.64);
      const bodyMat = applyMaterialFinish(primaryColor, 'metal', materialFinish, maxAniso);
      addPart(g, new RoundedBoxGeometry(0.42, 1.18, 0.38, 3, 0.035), bodyMat, 0, 0.62, 0);
      addPart(g, new RoundedBoxGeometry(0.46, 0.06, 0.42, 2, 0.015), makeMetalMat('#0f172a', 0.3), 0, 0.03, 0);
      addPart(g, new THREE.BoxGeometry(0.32, 1.0, 0.02), makeStandard('#111827', 0.85, 0.1), 0, 0.62, 0.19);
      // Dual woofer + tweeter cones
      [0.36, 0.68].forEach((wy) => {
        const ring = addPart(g, new THREE.TorusGeometry(0.11, 0.014, 10, 22), chromeMat, 0, wy, 0.205);
        ring.rotation.z = 0;
        const cone = addPart(g, new THREE.CylinderGeometry(0.095, 0.04, 0.03, 20), makeStandard('#1e293b', 0.45, 0.2), 0, wy, 0.195);
        cone.rotation.x = Math.PI / 2;
      });
      const tweeter = addPart(g, new THREE.CylinderGeometry(0.048, 0.048, 0.025, 16), brassMat, 0, 0.96, 0.2);
      tweeter.rotation.x = Math.PI / 2;
      // Glowing cyan LED accent strip
      addPart(
        g,
        new THREE.BoxGeometry(0.24, 0.02, 0.02),
        makeStandard('#38bdf8', 0.2, 0, { emissive: '#38bdf8', emissiveIntensity: 1.4 }),
        0,
        1.14,
        0.195,
        false
      );
      break;
    }

    case 'bed_kids': {
      hitW = 0.96;
      hitH = 1.68;
      hitD = 1.9;
      addContactShadow(g, 1.04, 2.0);
      // Base frame + mattress + colorful quilt
      addPart(g, new RoundedBoxGeometry(0.9, 0.2, 1.84, 3, 0.03), woodWarm, 0, 0.14, 0);
      addPart(g, new RoundedBoxGeometry(0.82, 0.18, 1.72, 4, 0.05), makeFabricMat('#f8fafc', maxAniso), 0, 0.31, 0.02);
      const kidsCuffMat = makeFabricMat('#fef9c3', maxAniso);

      const kidsDuvetResting = new THREE.Group();
      addPart(kidsDuvetResting, new RoundedBoxGeometry(0.84, 0.14, 1.18, 4, 0.05), fabricMain, 0, 0.38, 0.26);
      g.add(kidsDuvetResting);

      const kidsDuvetSleeping = new THREE.Group();
      kidsDuvetSleeping.visible = false;
      addPart(kidsDuvetSleeping, new RoundedBoxGeometry(0.88, 0.28, 1.1, 5, 0.11), fabricMain, 0, 0.565, 0.32);
      addPart(kidsDuvetSleeping, new RoundedBoxGeometry(0.7, 0.13, 0.92, 5, 0.06), fabricMain, 0, 0.66, 0.3);
      addPart(kidsDuvetSleeping, new RoundedBoxGeometry(0.9, 0.12, 0.16, 4, 0.05), kidsCuffMat, 0, 0.645, -0.22);
      g.add(kidsDuvetSleeping);
      g.userData.duvetResting = kidsDuvetResting;
      g.userData.duvetSleeping = kidsDuvetSleeping;

      addPart(g, new RoundedBoxGeometry(0.56, 0.13, 0.32, 4, 0.06), makeFabricMat('#fef08a', maxAniso), 0, 0.45, -0.58);
      // Scandinavian house-frame corner posts & pitched roof rafters
      [[-0.42, -0.88], [0.42, -0.88], [-0.42, 0.88], [0.42, 0.88]].forEach(([px, pz]) => {
        addPart(g, new THREE.BoxGeometry(0.055, 1.24, 0.055), woodWarm, px, 0.64, pz);
      });
      [-0.88, 0.88].forEach((pz) => {
        const rafterL = addPart(g, new THREE.BoxGeometry(0.05, 0.6, 0.05), woodWarm, -0.22, 1.44, pz);
        rafterL.rotation.z = -0.78;
        const rafterR = addPart(g, new THREE.BoxGeometry(0.05, 0.6, 0.05), woodWarm, 0.22, 1.44, pz);
        rafterR.rotation.z = 0.78;
      });
      addPart(g, new THREE.BoxGeometry(0.055, 0.055, 1.82), woodWarm, 0, 1.64, 0);
      break;
    }

    case 'kids_play_table': {
      hitW = 0.96;
      hitH = 0.72;
      hitD = 0.96;
      addContactShadow(g, 1.0, 1.0);
      const topMat = applyMaterialFinish(primaryColor, 'wood', materialFinish, maxAniso);
      addPart(g, new RoundedBoxGeometry(0.86, 0.06, 0.62, 4, 0.025), topMat, 0, 0.5, -0.12);
      [[-0.36, -0.36], [0.36, -0.36], [-0.36, 0.12], [0.36, 0.12]].forEach(([lx, lz]) => {
        addPart(g, new THREE.CylinderGeometry(0.026, 0.022, 0.48, 10), woodWarm, lx, 0.24, lz);
      });
      // Toy blocks + sketchpad
      addPart(g, new THREE.BoxGeometry(0.11, 0.11, 0.11), makeStandard('#ef4444', 0.45, 0.04), -0.18, 0.585, -0.12);
      addPart(g, new THREE.BoxGeometry(0.1, 0.1, 0.1), makeStandard('#3b82f6', 0.45, 0.04), -0.05, 0.58, -0.18);
      addPart(g, new THREE.ConeGeometry(0.065, 0.12, 8), makeStandard('#facc15', 0.45, 0.04), -0.12, 0.69, -0.14);
      addPart(g, new RoundedBoxGeometry(0.28, 0.015, 0.22, 2, 0.005), whiteCeramic, 0.18, 0.54, 0);
      // Two kid stools
      [-0.22, 0.22].forEach((sx) => {
        addPart(g, new THREE.CylinderGeometry(0.14, 0.14, 0.045, 16), topMat, sx, 0.3, 0.44);
        addPart(g, new THREE.CylinderGeometry(0.02, 0.02, 0.28, 8), woodWarm, sx, 0.14, 0.44);
      });
      break;
    }

    case 'kitchen_dishwasher': {
      hitW = 0.94;
      hitH = 0.95;
      hitD = 0.9;
      addContactShadow(g, 0.98, 0.94);
      const bodyMat = applyMaterialFinish(primaryColor, 'metal', materialFinish, maxAniso);
      addPart(g, new RoundedBoxGeometry(0.88, 0.84, 0.82, 3, 0.02), bodyMat, 0, 0.42, 0);
      addPart(g, new RoundedBoxGeometry(0.92, 0.06, 0.86, 2, 0.015), whiteCeramic, 0, 0.87, 0);
      // Recessed door panel & digital control strip
      addPart(g, new RoundedBoxGeometry(0.8, 0.62, 0.03, 2, 0.01), bodyMat, 0, 0.38, 0.41);
      addPart(g, new THREE.BoxGeometry(0.8, 0.11, 0.035), makeStandard('#1e293b', 0.3, 0.2), 0, 0.76, 0.41);
      addPart(g, new THREE.CylinderGeometry(0.016, 0.016, 0.54, 10), chromeMat, 0, 0.66, 0.44).rotation.z = Math.PI / 2;
      addPart(
        g,
        new THREE.BoxGeometry(0.12, 0.035, 0.015),
        makeStandard('#34d399', 0.2, 0, { emissive: '#10b981', emissiveIntensity: 1.2 }),
        0.22,
        0.76,
        0.43,
        false
      );
      break;
    }

    case 'bath_mirror': {
      hitW = 0.88;
      hitH = 1.92;
      hitD = 0.45;
      addContactShadow(g, 0.82, 0.45);
      const frameMat = applyMaterialFinish(primaryColor, 'wood', materialFinish, maxAniso);
      addPart(g, new RoundedBoxGeometry(0.76, 1.06, 0.16, 3, 0.02), frameMat, 0, 1.38, -0.14);
      addPart(g, new RoundedBoxGeometry(0.68, 0.96, 0.03, 2, 0.01), makeMetalMat('#e0f2fe', 0.04), 0, 1.38, -0.05);
      // Glowing warm side LED bars
      const ledMat = makeStandard('#fef9c3', 0.2, 0, { emissive: '#fde68a', emissiveIntensity: 1.35 });
      addPart(g, new THREE.BoxGeometry(0.024, 0.92, 0.025), ledMat, -0.36, 1.38, -0.04, false);
      addPart(g, new THREE.BoxGeometry(0.024, 0.92, 0.025), ledMat, 0.36, 1.38, -0.04, false);
      // Chrome lower shelf + soap bottle
      addPart(g, new RoundedBoxGeometry(0.72, 0.035, 0.22, 2, 0.01), chromeMat, 0, 0.82, -0.06);
      addPart(g, new THREE.CylinderGeometry(0.042, 0.045, 0.14, 14), whiteCeramic, -0.18, 0.91, -0.04);
      addPart(g, new THREE.CylinderGeometry(0.038, 0.038, 0.11, 14), makeCeramicMat('#38bdf8'), 0.18, 0.895, -0.04);
      break;
    }

    case 'office_shelf': {
      hitW = 0.94;
      hitH = 1.9;
      hitD = 0.56;
      addContactShadow(g, 0.96, 0.56);
      const frameMat = applyMaterialFinish(primaryColor, 'metal', materialFinish, maxAniso);
      [[-0.42, -0.2], [0.42, -0.2], [-0.42, 0.2], [0.42, 0.2]].forEach(([px, pz]) => {
        addPart(g, new THREE.BoxGeometry(0.035, 1.84, 0.035), frameMat, px, 0.92, pz);
      });
      [0.36, 0.82, 1.28, 1.74].forEach((sy) => {
        addPart(g, new RoundedBoxGeometry(0.86, 0.038, 0.42, 2, 0.008), woodWarm, 0, sy, 0);
      });
      // Storage boxes & archive binders
      addPart(g, new RoundedBoxGeometry(0.32, 0.22, 0.32, 2, 0.02), makeFabricMat('#cbd5e1', maxAniso), -0.2, 0.49, 0);
      addPart(g, new RoundedBoxGeometry(0.32, 0.22, 0.32, 2, 0.02), makeFabricMat('#94a3b8', maxAniso), 0.2, 0.49, 0);
      const binderCols = ['#0f766e', '#2563eb', '#d97706', '#dc2626'];
      binderCols.forEach((bc, i) => {
        addPart(g, new RoundedBoxGeometry(0.075, 0.28, 0.24, 2, 0.01), makeStandard(bc, 0.55, 0.05), -0.28 + i * 0.1, 0.98, 0);
      });
      // Potted desk succulent on upper shelf
      addPart(g, new THREE.CylinderGeometry(0.08, 0.06, 0.12, 14), whiteCeramic, 0.22, 1.36, 0);
      addPart(g, new THREE.DodecahedronGeometry(0.09, 1), leafLight, 0.22, 1.46, 0);
      break;
    }

    case 'outdoor_pool': {
      hitW = 2.94;
      hitH = 0.55;
      hitD = 1.94;
      addContactShadow(g, 3.04, 2.04);
      const copingMat = applyMaterialFinish('#e2e8f0', 'ceramic', materialFinish, maxAniso);
      // Coping border walls
      addPart(g, new RoundedBoxGeometry(2.9, 0.4, 0.22, 2, 0.03), copingMat, 0, 0.2, -0.84);
      addPart(g, new RoundedBoxGeometry(2.9, 0.4, 0.22, 2, 0.03), copingMat, 0, 0.2, 0.84);
      addPart(g, new RoundedBoxGeometry(0.22, 0.4, 1.5, 2, 0.03), copingMat, -1.34, 0.2, 0);
      addPart(g, new RoundedBoxGeometry(0.22, 0.4, 1.5, 2, 0.03), copingMat, 1.34, 0.2, 0);
      // Turquoise basin floor
      addPart(g, new THREE.BoxGeometry(2.5, 0.05, 1.5), makeCeramicMat(primaryColor), 0, 0.04, 0);
      // Glossy translucent water plane
      const poolWaterMat = new THREE.MeshPhysicalMaterial({
        color: primaryColor,
        roughness: 0.05,
        metalness: 0.06,
        clearcoat: 1.0,
        clearcoatRoughness: 0.04,
        transparent: true,
        opacity: 0.6,
        depthWrite: false,
      });
      addPart(g, new THREE.BoxGeometry(2.48, 0.27, 1.48), poolWaterMat, 0, 0.2, 0, false);
      // Chrome pool ladder
      [-0.22, 0.22].forEach((lz) => {
        addPart(g, new THREE.CylinderGeometry(0.022, 0.022, 0.52, 10), chromeMat, 1.24, 0.42, lz);
        addPart(g, new THREE.TorusGeometry(0.12, 0.02, 8, 16, Math.PI), chromeMat, 1.34, 0.68, lz);
      });
      // Bright floating pool ring
      const ring = addPart(
        g,
        new THREE.TorusGeometry(0.24, 0.075, 12, 22),
        makeCeramicMat('#fb7185'),
        -1.02,
        0.36,
        0.5
      );
      ring.rotation.x = Math.PI / 2;
      ring.scale.setScalar(0.8);
      g.userData.floating = ring;
      // Air mattresses, one for each half of the pool; only there while somebody lies on them
      g.userData.mattresses = ['#fbbf24', '#f472b6'].map((color) => {
        const bed = new THREE.Group();
        const vinyl = makeCeramicMat(color);
        const white = makeCeramicMat('#fffdf8');
        for (let i = 0; i < 5; i++) addPart(bed, new THREE.CapsuleGeometry(0.058, 1.42, 6, 12), i % 2 ? white : vinyl, 0.06, 0, (i - 2) * 0.108).rotation.z = Math.PI / 2;
        addPart(bed, new THREE.CapsuleGeometry(0.075, 0.42, 6, 12), vinyl, -0.7, 0.05, 0).rotation.x = Math.PI / 2;
        bed.visible = false;
        g.add(bed);
        return bed;
      });
      break;
    }

    case 'patio_table': {
      hitW = 1.92;
      hitH = 2.2;
      hitD = 1.92;
      addContactShadow(g, 2.02, 2.02);
      const canopyMat = applyMaterialFinish(primaryColor, 'fabric', materialFinish, maxAniso);
      // Round outdoor table
      addPart(g, new THREE.CylinderGeometry(0.56, 0.56, 0.06, 24), woodWarm, 0, 0.74, 0);
      addPart(g, new THREE.CylinderGeometry(0.04, 0.04, 0.74, 12), makeMetalMat('#334155', 0.3), 0, 0.37, 0);
      addPart(g, new THREE.CylinderGeometry(0.26, 0.3, 0.05, 18), makeMetalMat('#334155', 0.35), 0, 0.025, 0);
      if (dynamicState?.servedMeal && dynamicState.servedMeal.servingsLeft > 0) {
        addServedMealDisplay(g, dynamicState.servedMeal, 0.775, 0.18, 0.12);
      }
      // Tall umbrella pole & octagonal sun canopy
      addPart(g, new THREE.CylinderGeometry(0.026, 0.028, 2.08, 12), woodDark, 0, 1.06, 0);
      addPart(g, new THREE.ConeGeometry(1.06, 0.34, 8), canopyMat, 0, 2.08, 0);
      // 4 Patio chairs around the table
      [0, Math.PI / 2, Math.PI, (3 * Math.PI) / 2].forEach((ang) => {
        const cx = Math.cos(ang) * 0.74;
        const cz = Math.sin(ang) * 0.74;
        const chairGrp = new THREE.Group();
        chairGrp.position.set(cx, 0, cz);
        chairGrp.rotation.y = -ang - Math.PI / 2; // backrest outside, the sitter looks at the table
        addPart(chairGrp, new RoundedBoxGeometry(0.38, 0.06, 0.38, 3, 0.02), makeFabricMat('#f3ead8', maxAniso), 0, 0.44, 0);
        addPart(chairGrp, new RoundedBoxGeometry(0.38, 0.38, 0.05, 3, 0.02), woodWarm, 0, 0.64, -0.17);
        [[-0.14, -0.14], [0.14, -0.14], [-0.14, 0.14], [0.14, 0.14]].forEach(([lx, lz]) => {
          addPart(chairGrp, new THREE.CylinderGeometry(0.018, 0.016, 0.43, 8), woodDark, lx, 0.215, lz);
        });
        g.add(chairGrp);
      });
      break;
    }

    // Columns reach exactly up to the roof (eaves at 2.42), so a pavilion roof rests on them
    case 'column_wood': {
      hitW = 0.4;
      hitH = 2.44;
      hitD = 0.4;
      addContactShadow(g, 0.6, 0.6);
      const beam = makeWoodMat(primaryColor, maxAniso, 0.12);
      const foot = makeStandard('#9aa0a6', 0.85, 0.02);
      addPart(g, new RoundedBoxGeometry(0.32, 0.12, 0.32, 2, 0.02), foot, 0, 0.06, 0);
      addPart(g, new RoundedBoxGeometry(0.19, 2.3, 0.19, 2, 0.02), beam, 0, 1.27, 0);
      addPart(g, new THREE.BoxGeometry(0.62, 0.12, 0.17), beam, 0, 2.38, 0);
      addPart(g, new THREE.BoxGeometry(0.17, 0.12, 0.62), beam, 0, 2.38, 0);
      for (const s of [-1, 1]) {
        addPart(g, new THREE.BoxGeometry(0.07, 0.4, 0.07), beam, s * 0.17, 2.19, 0).rotation.z = -s * 0.78;
        addPart(g, new THREE.BoxGeometry(0.07, 0.4, 0.07), beam, 0, 2.19, s * 0.17).rotation.x = s * 0.78;
      }
      break;
    }
    case 'column_brick': {
      hitW = 0.5;
      hitH = 2.44;
      hitD = 0.5;
      addContactShadow(g, 0.75, 0.75);
      const brick = makeStandard(primaryColor, 0.88, 0.02);
      const mortar = makeStandard('#d6cfc4', 0.92, 0.01);
      const cap = makeStandard('#cfc8bc', 0.8, 0.02);
      addPart(g, new RoundedBoxGeometry(0.52, 0.14, 0.52, 2, 0.02), cap, 0, 0.07, 0);
      addPart(g, new THREE.BoxGeometry(0.38, 2.14, 0.38), mortar, 0, 1.21, 0);
      // Courses of bricks standing slightly proud of the mortar
      for (let i = 0; i < 12; i++) {
        addPart(g, new THREE.BoxGeometry(0.4, 0.155, 0.4), brick, 0, 0.23 + i * 0.177, 0);
      }
      addPart(g, new RoundedBoxGeometry(0.52, 0.16, 0.52, 2, 0.02), cap, 0, 2.36, 0);
      break;
    }
    case 'column_classic': {
      hitW = 0.5;
      hitH = 2.44;
      hitD = 0.5;
      addContactShadow(g, 0.72, 0.72);
      const stone = makeStandard(primaryColor, 0.72, 0.01);
      addPart(g, new RoundedBoxGeometry(0.48, 0.12, 0.48, 2, 0.015), stone, 0, 0.06, 0);
      addPart(g, new THREE.CylinderGeometry(0.19, 0.22, 0.1, 28), stone, 0, 0.17, 0);
      addPart(g, new THREE.CylinderGeometry(0.135, 0.165, 1.98, 28), stone, 0, 1.21, 0);
      // Shallow flutes around the shaft
      for (let i = 0; i < 12; i++) {
        const a = (i / 12) * Math.PI * 2;
        addPart(g, new THREE.CylinderGeometry(0.016, 0.02, 1.9, 6), stone, Math.cos(a) * 0.148, 1.2, Math.sin(a) * 0.148, false);
      }
      addPart(g, new THREE.CylinderGeometry(0.21, 0.145, 0.12, 28), stone, 0, 2.25, 0);
      addPart(g, new RoundedBoxGeometry(0.48, 0.13, 0.48, 2, 0.015), stone, 0, 2.375, 0);
      break;
    }

    case 'fence_wood':
    case 'fence_corner': {
      // Fence runs along the back edge (local -z); the corner adds the left edge (local -x).
      hitW = 1.0;
      hitH = 1.1;
      hitD = 0.3;
      const plank = makeWoodMat(primaryColor, maxAniso, 0.12);
      const postMat = makeWoodMat(new THREE.Color(primaryColor).offsetHSL(0, -0.05, -0.14).getHex(), maxAniso, 0.12);
      const addRun = (alongX: boolean) => {
        const run = new THREE.Group();
        if (!alongX) run.rotation.y = Math.PI / 2;
        addPart(run, new THREE.BoxGeometry(1.0, 0.86, 0.07), plank, 0, 0.47, -0.45);
        addPart(run, new THREE.BoxGeometry(1.02, 0.1, 0.11), postMat, 0, 0.95, -0.45);
        [-0.5, 0.5].forEach((px) => addPart(run, new THREE.BoxGeometry(0.13, 1.08, 0.13), postMat, px, 0.54, -0.45));
        for (let i = 0; i < 4; i++) {
          addPart(run, new THREE.BoxGeometry(0.012, 0.8, 0.075), postMat, -0.375 + i * 0.25, 0.47, -0.445, false);
        }
        g.add(run);
      };
      addRun(true);
      if (catalogId === 'fence_corner') addRun(false);
      break;
    }

    case 'fence_gate': {
      hitW = 1.0;
      hitH = 1.2;
      hitD = 0.3;
      const postMat = makeWoodMat(new THREE.Color(primaryColor).offsetHSL(0, -0.05, -0.1).getHex(), maxAniso, 0.12);
      const leafMat = makeWoodMat(primaryColor, maxAniso, 0.12);
      [-0.5, 0.5].forEach((px) => addPart(g, new THREE.BoxGeometry(0.15, 1.2, 0.15), postMat, px, 0.6, -0.45));
      addPart(g, new THREE.BoxGeometry(1.15, 0.1, 0.12), postMat, 0, 1.22, -0.45);
      // Gate leaf swung open towards the yard, hinged on the left post
      const leaf = new THREE.Group();
      leaf.position.set(-0.44, 0, -0.45);
      leaf.rotation.y = -1.25;
      addPart(leaf, new THREE.BoxGeometry(0.84, 0.08, 0.05), leafMat, 0.44, 0.25, 0);
      addPart(leaf, new THREE.BoxGeometry(0.84, 0.08, 0.05), leafMat, 0.44, 0.78, 0);
      for (let i = 0; i < 5; i++) {
        addPart(leaf, new THREE.BoxGeometry(0.1, 0.78, 0.04), leafMat, 0.08 + i * 0.18, 0.5, 0.01);
      }
      g.add(leaf);
      break;
    }

    case 'mailbox': {
      hitW = 0.55;
      hitH = 1.3;
      hitD = 0.55;
      addContactShadow(g, 0.55, 0.55);
      const boxMat = makeMetalMat(primaryColor, 0.4);
      addPart(g, new THREE.BoxGeometry(0.1, 0.95, 0.1), woodDark, 0, 0.475, 0);
      addPart(g, new RoundedBoxGeometry(0.34, 0.3, 0.5, 3, 0.06), boxMat, 0, 1.05, 0);
      addPart(g, new THREE.CylinderGeometry(0.17, 0.17, 0.5, 16, 1, false, 0, Math.PI), boxMat, 0, 1.2, 0).rotation.x = Math.PI / 2;
      // Door facing the front (+z) with a small handle
      addPart(g, new THREE.BoxGeometry(0.3, 0.26, 0.02), makeMetalMat('#e2e8f0', 0.3), 0, 1.04, 0.255);
      // Red flag: raised when mail is waiting
      const flag = new THREE.Group();
      flag.position.set(0.19, 1.05, -0.08);
      flag.rotation.x = dynamicState?.hasMail ? 0 : Math.PI / 2;
      addPart(flag, new THREE.BoxGeometry(0.02, 0.28, 0.03), makeMetalMat('#dc2626', 0.4), 0, 0.14, 0);
      addPart(flag, new THREE.BoxGeometry(0.02, 0.1, 0.14), makeMetalMat('#dc2626', 0.4), 0, 0.24, 0.07);
      g.add(flag);
      if (dynamicState?.hasMail) {
        addPart(g, new THREE.BoxGeometry(0.22, 0.015, 0.14), makeStandard('#f8fafc', 0.8, 0), 0, 1.22, 0.24, false).rotation.x = -0.5;
      }
      break;
    }

    case 'trash_container': {
      hitW = 1.8;
      hitH = 1.3;
      hitD = 0.9;
      addContactShadow(g, 1.9, 1.0);
      const binMat = makeStandard(primaryColor, 0.6, 0.15);
      const lidMat = makeStandard(new THREE.Color(primaryColor).offsetHSL(0, 0, -0.12).getHex(), 0.55, 0.15);
      addPart(g, new RoundedBoxGeometry(1.6, 1.0, 0.78, 3, 0.05), binMat, 0, 0.62, 0);
      addPart(g, new RoundedBoxGeometry(1.68, 0.09, 0.86, 3, 0.03), lidMat, 0, 1.16, -0.02);
      addPart(g, new THREE.BoxGeometry(1.2, 0.05, 0.05), makeMetalMat('#94a3b8', 0.3), 0, 0.98, 0.41);
      [[-0.66, -0.3], [0.66, -0.3], [-0.66, 0.3], [0.66, 0.3]].forEach(([wx, wz]) => {
        const wheel = addPart(g, new THREE.CylinderGeometry(0.1, 0.1, 0.07, 12), makeStandard('#111827', 0.7, 0), wx, 0.1, wz);
        wheel.rotation.z = Math.PI / 2;
      });
      break;
    }

    case 'garden_tree': {
      hitW = 0.9;
      hitH = 2.6;
      hitD = 0.9;
      const tree = buildStylizedTree(0.95, primaryColor, maxAniso, true);
      g.add(tree);
      break;
    }

    case 'garden_lamp': {
      hitW = 0.4;
      hitH = 1.6;
      hitD = 0.4;
      addContactShadow(g, 0.4, 0.4);
      const lampObj = buildGardenLamp();
      g.add(lampObj);
      if (lampObj.userData.lampGlowMat) {
        g.userData.lampGlowMat = lampObj.userData.lampGlowMat;
        g.userData.lampGlowNight = 2.1;
      }
      break;
    }

    case 'bed_queen': {
      // Double bed frame with a tall upholstered, buttoned headboard
      const base = buildFurnitureModel('bed_double', primaryColor, maxAniso, dynamicState, materialFinish);
      const head = makeFabricMat(new THREE.Color(primaryColor).offsetHSL(0, -0.05, -0.08).getHex(), maxAniso);
      addPart(base, new RoundedBoxGeometry(2.0, 1.36, 0.16, 4, 0.07), head, 0, 0.78, -0.92);
      for (let i = 0; i < 4; i++)
        for (let j = 0; j < 2; j++)
          addPart(base, new THREE.SphereGeometry(0.022, 8, 6), brassMat, -0.6 + i * 0.4, 1.0 + j * 0.25, -0.835);
      return base;
    }

    default: {
      const extra = buildExtraFurniture(g, catalogId, primaryColor, maxAniso);
      if (extra) {
        [hitW, hitH, hitD] = extra;
        break;
      }
      addContactShadow(g, 0.9, 0.9);
      addPart(g, new RoundedBoxGeometry(0.76, 0.5, 0.76, 3, 0.04), fabricMain, 0, 0.25, 0);
      break;
    }
  }

  addHitBox(g, hitW, hitH, hitD, (g.userData.hitBaseY as number | undefined) ?? 0);
  return g;
}

export interface SimRig {
  root: THREE.Group;
  bodyGroup: THREE.Group;
  /** Everything above the hips: bends, leans and turns around HIP_Y */
  spine: THREE.Group;
  /** Inside the spine, in the same coordinates as bodyGroup */
  upper: THREE.Group;
  skirt: THREE.Group | null;
  leftLeg: THREE.Group;
  rightLeg: THREE.Group;
  leftKnee: THREE.Group;
  rightKnee: THREE.Group;
  leftArm: THREE.Group;
  rightArm: THREE.Group;
  leftElbow: THREE.Group;
  rightElbow: THREE.Group;
  leftFoot: THREE.Group;
  rightFoot: THREE.Group;
  /** Shoes off in the bath or pool; feet that are under a blanket are not drawn at all */
  footwear: (kind: 'shoes' | 'bare' | 'hidden') => void;
  /** Shorts and short sleeves for the water */
  swimwear: (on: boolean) => void;
  /** What the Sim holds right now (see simProps.ts) */
  held: { name: string; parts: THREE.Group[] } | null;
  /** What lies on the table in front of the Sim */
  item: { name: string; group: THREE.Group } | null;
  headGroup: THREE.Group;
  openEyes: THREE.Group;
  closedEyes: THREE.Group;
  leftBrow: THREE.Mesh;
  rightBrow: THREE.Mesh;
  mouth: THREE.Mesh;
  marker: THREE.Mesh;
  heldIngredients: THREE.Group;
  heldPlate: THREE.Group;
  heldPlateFood: THREE.Mesh;
  babyBottle: THREE.Group;
}

export function buildSimCharacterModel(
  appearance: SimAppearance,
  maxAniso: number,
  pregnancyTrimester: 0 | 1 | 2 | 3 = 0
): SimRig {
  const root = new THREE.Group();
  const bodyGroup = new THREE.Group();
  root.add(bodyGroup);

  const gender = appearance.gender ?? 'female';
  const ageGroup = appearance.ageGroup ?? 'adult';
  const bodyBuild = appearance.bodyBuild ?? 'average';
  const faceShape = appearance.faceShape ?? 'oval';
  const eyeColor = appearance.eyeColor ?? '#3b82f6';
  const eyebrowStyle = appearance.eyebrowStyle ?? 'natural';
  const lipColor = appearance.lipColor ?? '#c0716b';
  const facialHair = appearance.facialHair ?? 'none';

  const isBabyStage = ageGroup === 'newborn' || ageGroup === 'infant';
  // Realistic symmetrical human scale & proportion multipliers across all 8 life stages
  const heightScale =
    ageGroup === 'newborn'
      ? 0.28
      : ageGroup === 'infant'
      ? 0.34
      : ageGroup === 'toddler'
      ? 0.50
      : ageGroup === 'child'
      ? 0.72
      : ageGroup === 'teen'
      ? 0.90
      : ageGroup === 'elder'
      ? 0.97
      : 1.0;
  const matureWidthMult = ageGroup === 'adult' ? 1.03 : ageGroup === 'elder' ? 1.02 : 1.0;
  const buildWidthMult =
    (isBabyStage
      ? 1.08
      : bodyBuild === 'slim'
      ? 0.88
      : bodyBuild === 'athletic'
      ? 1.07
      : bodyBuild === 'curvy'
      ? 1.12
      : 1.0) * matureWidthMult;
  const shoulderW = isBabyStage
    ? 0.34
    : (gender === 'male' ? 0.37 : gender === 'female' ? 0.31 : 0.34) *
      (bodyBuild === 'athletic' ? 1.1 : buildWidthMult);
  const waistW = isBabyStage ? 0.31 : (gender === 'female' ? 0.24 : 0.29) * buildWidthMult;
  const hipW = isBabyStage
    ? 0.32
    : (gender === 'female' ? 0.32 : 0.29) * (bodyBuild === 'curvy' ? 1.16 : buildWidthMult);

  bodyGroup.scale.set(heightScale, heightScale, heightScale);

  const skinMat = new THREE.MeshPhysicalMaterial({
    color: appearance.skinTone,
    roughness: 0.56,
    metalness: 0.0,
    sheen: 0.28,
    sheenColor: new THREE.Color('#ffd9c2'),
  });
  const hairMat = new THREE.MeshPhysicalMaterial({
    color: appearance.hairColor,
    roughness: 0.52,
    metalness: 0.08,
    sheen: 0.5,
    sheenRoughness: 0.45,
  });
  const topMat = makeFabricMat(appearance.topColor, maxAniso);
  const bottomMat = makeFabricMat(appearance.bottomColor, maxAniso);
  const shoeMat = makeStandard(appearance.shoeColor, 0.38, 0.08);
  const soleMat = makeStandard('#f8fafc', 0.65, 0.02);
  const eyeWhiteMat = makeCeramicMat('#ffffff');
  const irisMat = new THREE.MeshPhysicalMaterial({
    color: eyeColor,
    roughness: 0.14,
    metalness: 0.08,
    clearcoat: 0.95,
  });
  const pupilMat = makeStandard('#090d16', 0.08, 0.05);
  const lashMat = makeStandard('#1c1917', 0.7, 0.02);
  const lipMat = new THREE.MeshPhysicalMaterial({
    color: lipColor,
    roughness: 0.42,
    metalness: 0.02,
    clearcoat: 0.32,
  });

  const isDress = appearance.outfitStyle === 'dress';

  // Sculpted symmetrical articulated legs (soft rounded booties for babies; articulated calves + sneakers for older Sims)
  const legRadius = (isBabyStage ? 0.072 : 0.062) * Math.sqrt(buildWidthMult);
  // What comes off for a swim: sleeves and trouser legs show the skin, the belt is gone
  let inSwimwear = false;
  const covered: Array<{ mesh: THREE.Mesh; cloth: THREE.Material | THREE.Material[] }> = [];
  const dryOnly: THREE.Object3D[] = [];
  const footwear: Array<{ on: THREE.Mesh[]; off: THREE.Mesh }> = [];
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * (hipW * 0.32), 0.74, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(legRadius * 1.06, legRadius * 0.86, 0.36, 12),
      isBabyStage ? topMat : isDress ? skinMat : bottomMat
    );
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.35, 0);
    legGroup.add(kneeGroup);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(legRadius * 0.84, legRadius * 0.68, 0.34, 12),
      isBabyStage ? topMat : isDress ? skinMat : bottomMat
    );
    calf.position.set(0, -0.16, -0.006);
    calf.castShadow = true;
    kneeGroup.add(calf);

    // Round knee: no gap when the leg bends
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(legRadius * 0.85, 12, 8), thigh.material);
    kneeGroup.add(kneeCap);
    if (!isBabyStage) covered.push({ mesh: calf, cloth: calf.material }, { mesh: kneeCap, cloth: kneeCap.material });
    const footGroup = new THREE.Group();
    footGroup.position.y = -0.33;
    kneeGroup.add(footGroup);

    if (isBabyStage) {
      // Soft rounded cotton baby booties/socks (no adult sneakers or stiff soles!)
      const bootie = new THREE.Mesh(
        new THREE.SphereGeometry(0.062, 12, 10),
        makeFabricMat('#fffbeb', maxAniso)
      );
      bootie.scale.set(0.92, 0.82, 1.32);
      bootie.position.set(0, -0.335 + 0.33, 0.032);
      bootie.castShadow = true;
      footGroup.add(bootie);
    } else {
      const shoe = new THREE.Mesh(new RoundedBoxGeometry(0.118, 0.082, 0.225, 3, 0.032), shoeMat);
      shoe.position.set(0, -0.345 + 0.33, 0.042);
      shoe.castShadow = true;
      footGroup.add(shoe);

      const sole = new THREE.Mesh(new RoundedBoxGeometry(0.122, 0.022, 0.23, 2, 0.008), soleMat);
      sole.position.set(0, -0.38 + 0.33, 0.042);
      footGroup.add(sole);
      const bare = new THREE.Mesh(new THREE.SphereGeometry(0.052, 12, 8), skinMat);
      bare.scale.set(0.8, 0.55, 1.75);
      bare.position.set(0, -0.022, 0.038);
      bare.visible = false;
      footGroup.add(bare);
      footwear.push({ on: [shoe, sole], off: bare });
    }

    bodyGroup.add(legGroup);
    // Turn the leg outwards first, then lift it; the shin can also fold inwards (sitting cross-legged)
    legGroup.rotation.order = 'YXZ';
    kneeGroup.rotation.order = 'YXZ';
    return { legGroup, kneeGroup, footGroup };
  };
  const leftLegBuilt = makeLeg(-1);
  const rightLegBuilt = makeLeg(1);
  const leftLeg = leftLegBuilt.legGroup;
  const rightLeg = rightLegBuilt.legGroup;
  const leftKnee = leftLegBuilt.kneeGroup;
  const rightKnee = rightLegBuilt.kneeGroup;

  const spine = new THREE.Group();
  spine.position.y = 0.76;
  const upper = new THREE.Group();
  upper.position.y = -0.76;
  spine.add(upper);
  bodyGroup.add(spine);
  let skirt: THREE.Group | null = null;

  // Sculpted continuous human torso (natural spine/back curve + front-only chest shaping, zero back-bulge!)
  const isChildlikeStage =
    ageGroup === 'newborn' || ageGroup === 'infant' || ageGroup === 'toddler' || ageGroup === 'child';
  const isFemaleAdult = gender === 'female' && !isChildlikeStage;
  const isMaleAdult = gender === 'male' && !isChildlikeStage;
  const hipHalf = hipW * 0.5;
  const waistHalf = waistW * 0.5;
  const chestHalf = shoulderW * 0.45;
  const shoulderHalf = shoulderW * 0.5;

  const torsoProfile = [
    new THREE.Vector2(0.01, 0.71),
    new THREE.Vector2(hipHalf * 0.95, 0.73),
    new THREE.Vector2(hipHalf * 1.0, 0.79),
    new THREE.Vector2(waistHalf * 1.04, 0.87),
    new THREE.Vector2(waistHalf * 0.96, 0.94),
    new THREE.Vector2(chestHalf * 0.95, 1.04),
    new THREE.Vector2(chestHalf * 1.04, 1.12),
    new THREE.Vector2(shoulderHalf * 0.98, 1.19),
    new THREE.Vector2(shoulderHalf * 0.72, 1.24),
    new THREE.Vector2(0.056, 1.265),
  ];
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 24);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    const vx = tPos.getX(i);
    const vy = tPos.getY(i);
    let vz = tPos.getZ(i);
    // Natural human cross-section: narrower front-to-back than side-to-side
    vz *= 0.64;

    if (vz > 0) {
      // Front side (+Z): gentle ribcage & natural gender-appropriate chest contour strictly in front
      const bustBand = Math.exp(-Math.pow((vy - 1.095) / 0.068, 2));
      const chestSides = Math.exp(-Math.pow((Math.abs(vx) - 0.055) / 0.062, 2));
      if (isFemaleAdult) {
        const bustScale = bodyBuild === 'curvy' ? 1.22 : bodyBuild === 'slim' ? 0.84 : 1.0;
        vz += bustBand * (0.014 + chestSides * 0.032) * bustScale;
      } else if (isMaleAdult) {
        const pecScale = bodyBuild === 'athletic' ? 1.25 : 1.0;
        vz += bustBand * (0.014 + chestSides * 0.008) * pecScale;
      }
      // Natural pregnancy belly bump growing from 1st to 3rd trimester
      if (pregnancyTrimester >= 1 && !isChildlikeStage) {
        const bellyAmt = pregnancyTrimester === 1 ? 0.018 : pregnancyTrimester === 2 ? 0.056 : 0.095;
        const bellyBand = Math.exp(-Math.pow((vy - 0.885) / 0.095, 2));
        const bellyCenter = Math.exp(-Math.pow(vx / 0.135, 2));
        vz += bellyBand * bellyCenter * bellyAmt;
      }
    } else {
      // Back side (-Z): smooth natural spine, gentle lumbar inward curve, NO rear chest protrusion
      const lumbar = Math.exp(-Math.pow((vy - 0.92) / 0.08, 2));
      const glute = Math.exp(-Math.pow((vy - 0.77) / 0.065, 2));
      vz += lumbar * 0.014; // slight inward lower-back curve
      vz -= glute * (isFemaleAdult ? 0.018 : 0.01); // subtle natural hip/seat curve
    }
    tPos.setZ(i, vz);
  }
  torsoGeo.computeVertexNormals();

  const torsoMesh = new THREE.Mesh(torsoGeo, topMat);
  torsoMesh.castShadow = true;
  torsoMesh.receiveShadow = true;
  upper.add(torsoMesh);

  // Pelvis / Diaper / Pants hip join or flowing A-line dress skirt
  if (isBabyStage) {
    const diaperGeo = new THREE.SphereGeometry(hipHalf * 1.12, 18, 12);
    diaperGeo.scale(1.06, 0.74, 0.84);
    const diaperMesh = new THREE.Mesh(diaperGeo, makeFabricMat('#fffdf8', maxAniso));
    diaperMesh.position.set(0, 0.755, 0);
    diaperMesh.castShadow = true;
    bodyGroup.add(diaperMesh);
  } else if (isDress) {
    const skirtProfile = [
      new THREE.Vector2(waistHalf * 0.98, 0.91),
      new THREE.Vector2(hipHalf * 1.08, 0.79),
      new THREE.Vector2(hipHalf * 1.28, 0.56),
      new THREE.Vector2(hipHalf * 1.38, 0.43),
    ];
    // From the hem upwards, so that the cloth faces outwards
    skirtProfile.sort((p, q) => p.y - q.y);
    const skirtGeo = new THREE.LatheGeometry(skirtProfile, 22);
    skirtGeo.scale(1.0, 1.0, 0.74);
    skirtGeo.translate(0, -0.79, 0);
    // Shape for a long step: the hem gets deeper, the waist stays as it is
    const hem = skirtGeo.attributes.position;
    const wide = new Float32Array(hem.count * 3);
    for (let i = 0; i < hem.count; i++) {
      const down = THREE.MathUtils.clamp((-hem.getY(i) - 0.02) / 0.34, 0, 1);
      wide[i * 3] = hem.getX(i);
      wide[i * 3 + 1] = hem.getY(i);
      wide[i * 3 + 2] = hem.getZ(i) * (1 + down * 1.1);
    }
    skirtGeo.morphAttributes.position = [new THREE.BufferAttribute(wide, 3)];
    const cloth = new THREE.Mesh(skirtGeo, topMat);
    cloth.name = 'skirt';
    cloth.castShadow = true;
    skirt = new THREE.Group();
    skirt.position.y = 0.79;
    skirt.add(cloth);
    bodyGroup.add(skirt);
  } else {
    const pelvisGeo = new THREE.SphereGeometry(hipHalf * 1.03, 18, 12);
    pelvisGeo.scale(1.0, 0.62, 0.68);
    const hips = new THREE.Mesh(pelvisGeo, bottomMat);
    hips.position.set(0, 0.755, 0);
    hips.castShadow = true;
    bodyGroup.add(hips);
  }

  // Slim natural belt / waist band (omitted for babies and 2nd/3rd trimester pregnancy)
  if (pregnancyTrimester < 2 && !isBabyStage) {
    const beltGeo = new THREE.TorusGeometry(waistHalf * 0.96, 0.014, 8, 22);
    beltGeo.rotateX(Math.PI / 2);
    beltGeo.scale(1.0, 1.0, 0.66);
    const belt = new THREE.Mesh(beltGeo, makeStandard('#292524', 0.45, 0.16));
    belt.position.set(0, 0.86, 0);
    upper.add(belt);
    dryOnly.push(belt);
  }

  // Outfit-specific realistic detailing
  if (appearance.outfitStyle === 'formal') {
    const shirtV = new THREE.Mesh(new THREE.BoxGeometry(0.072, 0.19, 0.018), makeFabricMat('#f8fafc', maxAniso));
    shirtV.position.set(0, 1.13, 0.095);
    upper.add(shirtV);
    const tie = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.17, 0.022), makeFabricMat('#0f766e', maxAniso));
    tie.position.set(0, 1.11, 0.104);
    upper.add(tie);
  } else if (appearance.outfitStyle === 'sporty') {
    const stripeGeo = new THREE.TorusGeometry(chestHalf * 1.01, 0.012, 8, 22);
    stripeGeo.rotateX(Math.PI / 2);
    stripeGeo.scale(1.0, 1.0, 0.68);
    const stripe = new THREE.Mesh(stripeGeo, makeFabricMat('#f8fafc', maxAniso));
    stripe.position.set(0, 1.14, 0.006);
    upper.add(stripe);
  } else if (appearance.outfitStyle === 'streetwear') {
    const pocket = new THREE.Mesh(
      new RoundedBoxGeometry(waistW * 0.68, 0.095, 0.026, 2, 0.012),
      makeFabricMat(appearance.topColor, maxAniso)
    );
    pocket.position.set(0, 0.91, 0.088);
    upper.add(pocket);
    const hood = new THREE.Mesh(
      new RoundedBoxGeometry(0.2, 0.09, 0.1, 3, 0.036),
      topMat
    );
    hood.position.set(0, 1.23, -0.075);
    upper.add(hood);
    dryOnly.push(hood);
  } else if (appearance.outfitStyle === 'cozy') {
    const collar = new THREE.Mesh(
      new THREE.TorusGeometry(0.076, 0.026, 10, 18),
      makeFabricMat('#f3ead8', maxAniso)
    );
    collar.rotation.x = Math.PI / 2;
    collar.position.set(0, 1.245, 0);
    upper.add(collar);
  }

  // Sculpted natural arms (soft rounded shoulder + upper arm + tapered forearm + hand)
  const armR = (isBabyStage ? 0.05 : 0.043) * Math.sqrt(buildWidthMult);
  let babyBottleRef: THREE.Group | null = null;
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * (shoulderHalf + 0.026), 1.185, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry(armR * 1.08, 12, 10), topMat);
    shoulderCap.castShadow = true;
    armGroup.add(shoulderCap);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry(armR * 0.96, armR * 0.82, 0.24, 12),
      isBabyStage ? topMat : appearance.outfitStyle === 'dress' ? skinMat : topMat
    );
    upperArm.position.set(0, -0.125, 0);
    upperArm.castShadow = true;
    armGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.235;
    armGroup.add(elbowGroup);
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry(armR * 0.81, 12, 8), upperArm.material);
    elbowGroup.add(elbowCap);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry(armR * 0.8, armR * 0.62, 0.22, 12),
      isBabyStage || appearance.outfitStyle === 'cozy' || appearance.outfitStyle === 'formal'
        ? topMat
        : skinMat
    );
    forearm.position.set(0, -0.11, 0);
    forearm.castShadow = true;
    elbowGroup.add(forearm);
    if (!isBabyStage) for (const mesh of [upperArm, elbowCap, forearm]) covered.push({ mesh, cloth: mesh.material });

    const hand = new THREE.Mesh(new THREE.SphereGeometry(isBabyStage ? 0.041 : 0.037, 10, 10), skinMat);
    hand.scale.set(0.84, 1.15, 0.72);
    hand.position.set(0, -0.235, 0.003);
    elbowGroup.add(hand);

    // Baby bottle attached to right hand for realistic bottle-feeding animation!
    if (side === 1 && !isBabyStage) {
      const bottle = new THREE.Group();
      bottle.position.set(-0.02, -0.235, 0.045);
      bottle.rotation.set(Math.PI / 2 - 0.25, 0, 0.36);

      const bottleShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.026, 0.028, 0.11, 14),
        new THREE.MeshPhysicalMaterial({
          color: '#e0f2fe',
          roughness: 0.12,
          metalness: 0.0,
          transparent: true,
          opacity: 0.68,
          clearcoat: 1.0,
        })
      );
      bottle.add(bottleShell);

      const milkCore = new THREE.Mesh(
        new THREE.CylinderGeometry(0.021, 0.023, 0.078, 12),
        makeStandard('#fffbeb', 0.35, 0)
      );
      milkCore.position.set(0, -0.01, 0);
      bottle.add(milkCore);

      const collar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.028, 0.028, 0.022, 14),
        makeStandard('#38bdf8', 0.35, 0.04)
      );
      collar.position.set(0, 0.064, 0);
      bottle.add(collar);

      const nipple = new THREE.Mesh(
        new THREE.ConeGeometry(0.013, 0.032, 10),
        makeStandard('#fde68a', 0.32, 0)
      );
      nipple.position.set(0, 0.088, 0);
      bottle.add(nipple);

      bottle.visible = false;
      elbowGroup.add(bottle);
      babyBottleRef = bottle;
    }

    upper.add(armGroup);
    return { armGroup, elbowGroup };
  };
  const { armGroup: leftArm, elbowGroup: leftElbow } = makeArm(-1);
  const { armGroup: rightArm, elbowGroup: rightElbow } = makeArm(1);
  const babyBottle = babyBottleRef ?? new THREE.Group();

  // Slender sculpted neck (softer/shorter visually for babies)
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(isBabyStage ? 0.052 : 0.043, isBabyStage ? 0.06 : 0.052, 0.13, 14), skinMat);
  neck.position.set(0, 1.295, 0);
  upper.add(neck);

  // Head group (realistic adult 1:7.2 head-to-body ratio, progressively rounder/larger for younger life stages)
  const headGroup = new THREE.Group();
  headGroup.position.set(0, isBabyStage ? 1.43 : 1.46, ageGroup === 'elder' ? 0.015 : 0);
  const headScale =
    ageGroup === 'newborn'
      ? 1.24
      : ageGroup === 'infant'
      ? 1.20
      : ageGroup === 'toddler'
      ? 1.14
      : ageGroup === 'child'
      ? 1.07
      : ageGroup === 'teen'
      ? 1.02
      : 1.0;
  headGroup.scale.set(headScale, headScale, headScale);
  upper.add(headGroup);

  const headGeo = new THREE.SphereGeometry(0.145, 24, 20);
  const head = new THREE.Mesh(headGeo, skinMat);
  if (isBabyStage) head.scale.set(1.03, 0.97, 0.99);
  else if (faceShape === 'round') head.scale.set(1.02, 0.99, 0.98);
  else if (faceShape === 'angular') head.scale.set(0.92, 1.07, 0.96);
  else if (faceShape === 'heart') head.scale.set(0.97, 1.04, 0.95);
  else head.scale.set(0.92, 1.08, 0.96); // oval
  head.castShadow = true;
  headGroup.add(head);

  if (isBabyStage) {
    const cheekMat = makeStandard('#fda4af', 0.65, 0, { transparent: true, opacity: 0.42 });
    [-0.068, 0.068].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.025, 10, 8), cheekMat);
      cheek.scale.set(1.1, 0.85, 0.65);
      cheek.position.set(cx, -0.026, 0.122);
      headGroup.add(cheek);
    });
  }

  // Chin / jaw sculpting
  const jaw = new THREE.Mesh(
    new THREE.SphereGeometry(faceShape === 'angular' ? 0.084 : 0.074, 14, 12),
    skinMat
  );
  jaw.scale.set(faceShape === 'heart' ? 0.78 : faceShape === 'angular' ? 1.04 : 0.88, 0.84, 0.84);
  jaw.position.set(0, -0.075, 0.034);
  headGroup.add(jaw);

  // Ears
  [-0.135, 0.135].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), skinMat);
    ear.scale.set(0.55, 1.15, 0.8);
    ear.position.set(ex, -0.008, -0.01);
    headGroup.add(ear);
  });

  // Sculpted nose bridge & tip
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.044, 8), skinMat);
  noseBridge.position.set(0, -0.006, 0.134);
  noseBridge.rotation.x = -0.18;
  headGroup.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), skinMat);
  noseTip.position.set(0, -0.025, 0.144);
  headGroup.add(noseTip);

  // Multi-layer expressive eyes (open eyes + sculpted closed eyelids with peaceful curved sleeping lashes)
  const browThickness = eyebrowStyle === 'thick' ? 0.014 : 0.009;
  const browMeshes: THREE.Mesh[] = [];
  const openEyes = new THREE.Group();
  const closedEyes = new THREE.Group();
  closedEyes.visible = false;
  headGroup.add(openEyes);
  headGroup.add(closedEyes);

  const eyelidMat = new THREE.MeshPhysicalMaterial({
    color: new THREE.Color(appearance.skinTone).offsetHSL(0, 0.02, -0.045),
    roughness: 0.62,
    metalness: 0.0,
    sheen: 0.22,
    sheenColor: new THREE.Color('#ffd9c2'),
  });
  const creaseMat = makeStandard(
    new THREE.Color(appearance.skinTone).offsetHSL(0, 0.03, -0.14).getHex(),
    0.72,
    0.0
  );

  [-0.046, 0.046].forEach((ex, idx) => {
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), eyeWhiteMat);
    sclera.scale.set(1.12, 0.84, 0.74);
    sclera.position.set(ex, 0.018, 0.123);
    openEyes.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), irisMat);
    iris.scale.set(1.0, 1.0, 0.65);
    iris.position.set(ex, 0.018, 0.134);
    openEyes.add(iris);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 10, 8), pupilMat);
    pupil.position.set(ex, 0.018, 0.141);
    openEyes.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 6, 6), eyeWhiteMat);
    catchlight.position.set(ex + 0.004, 0.022, 0.143);
    openEyes.add(catchlight);

    const lash = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.0055, 0.008, 2, 0.002), lashMat);
    lash.position.set(ex, 0.032, 0.132);
    openEyes.add(lash);

    // Sculpted closed eyelid dome + downward-curving peaceful sleeping lash arc + soft lid crease
    const closedLid = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), eyelidMat);
    closedLid.scale.set(1.12, 0.84, 0.72);
    closedLid.position.set(ex, 0.018, 0.125);
    closedEyes.add(closedLid);

    const closedLashArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.021, 0.0038, 8, 16, Math.PI * 0.72),
      lashMat
    );
    closedLashArc.position.set(ex, 0.03, 0.138);
    closedLashArc.rotation.z = -Math.PI * 0.86;
    closedEyes.add(closedLashArc);

    const lidCrease = new THREE.Mesh(
      new THREE.TorusGeometry(0.02, 0.0018, 6, 12, Math.PI * 0.64),
      creaseMat
    );
    lidCrease.position.set(ex, 0.012, 0.136);
    lidCrease.rotation.z = Math.PI * 0.18;
    closedEyes.add(lidCrease);

    const brow = new THREE.Mesh(
      new RoundedBoxGeometry(0.046, browThickness, 0.01, 2, 0.003),
      hairMat
    );
    brow.position.set(ex, eyebrowStyle === 'arched' ? 0.052 : 0.048, 0.13);
    brow.rotation.z = eyebrowStyle === 'arched' ? (idx === 0 ? 0.16 : -0.16) : 0;
    headGroup.add(brow);
    browMeshes.push(brow);
  });

  const leftBrow = browMeshes[0];
  const rightBrow = browMeshes[1];

  // Expressive sculpted lips / mouth
  const mouth = new THREE.Mesh(new RoundedBoxGeometry(0.046, 0.013, 0.015, 3, 0.006), lipMat);
  mouth.position.set(0, -0.062, 0.132);
  headGroup.add(mouth);

  // Facial hair (stubble or sculpted beard)
  if (facialHair === 'stubble') {
    const stubbleMat = makeStandard(appearance.hairColor, 0.85, 0.02, {
      transparent: true,
      opacity: 0.35,
    });
    const stub = new THREE.Mesh(
      new THREE.SphereGeometry(0.092, 14, 12, 0, Math.PI * 2, Math.PI * 0.45, Math.PI * 0.55),
      stubbleMat
    );
    stub.position.set(0, -0.052, 0.045);
    headGroup.add(stub);
  } else if (facialHair === 'beard') {
    const beard = new THREE.Mesh(new RoundedBoxGeometry(0.155, 0.1, 0.115, 4, 0.045), hairMat);
    beard.position.set(0, -0.088, 0.066);
    headGroup.add(beard);
  }

  // Layered realistic hairstyles — hairline cleanly sits on upper forehead ABOVE eyebrows & eyes!
  const hairCap = new THREE.Mesh(
    new THREE.SphereGeometry(0.151, 24, 16, 0, Math.PI * 2, 0, Math.PI * 0.44),
    hairMat
  );
  hairCap.scale.set(0.95, 1.04, 0.98);
  hairCap.position.set(0, 0.042, -0.02);
  hairCap.rotation.x = -0.34; // tilts front hairline up onto upper forehead, covers crown & back cleanly
  hairCap.castShadow = true;
  headGroup.add(hairCap);

  // Rear skull hair coverage strictly behind the ears (-Z hemisphere) so the face & eyes stay 100% open
  const backSkullHair = new THREE.Mesh(
    new THREE.SphereGeometry(0.148, 20, 14, Math.PI * 0.6, Math.PI * 0.8, Math.PI * 0.22, Math.PI * 0.56),
    hairMat
  );
  backSkullHair.scale.set(0.95, 1.04, 0.98);
  backSkullHair.position.set(0, 0.008, -0.014);
  backSkullHair.castShadow = true;
  headGroup.add(backSkullHair);

  if (appearance.hairStyle === 'ponytail') {
    const tieBand = new THREE.Mesh(new THREE.TorusGeometry(0.034, 0.009, 8, 16), makeFabricMat('#f8fafc', maxAniso));
    tieBand.position.set(0, 0.055, -0.154);
    headGroup.add(tieBand);
    const tail = new THREE.Mesh(new THREE.CapsuleGeometry(0.046, 0.22, 6, 12), hairMat);
    tail.position.set(0, -0.04, -0.19);
    tail.rotation.x = 0.34;
    headGroup.add(tail);
  } else if (appearance.hairStyle === 'bob') {
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.285, 0.21, 0.16, 4, 0.068), hairMat);
    back.position.set(0, -0.03, -0.072);
    headGroup.add(back);
    [-0.128, 0.128].forEach((sx) => {
      const sideBob = new THREE.Mesh(new THREE.CapsuleGeometry(0.036, 0.12, 6, 10), hairMat);
      sideBob.position.set(sx, -0.015, -0.018);
      headGroup.add(sideBob);
    });
  } else if (appearance.hairStyle === 'long') {
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.275, 0.43, 0.125, 4, 0.058), hairMat);
    back.position.set(0, -0.155, -0.098);
    headGroup.add(back);
    [-0.128, 0.128].forEach((sx) => {
      const sideLock = new THREE.Mesh(new THREE.CapsuleGeometry(0.033, 0.25, 6, 10), hairMat);
      sideLock.position.set(sx, -0.08, -0.022);
      headGroup.add(sideLock);
    });
  } else if (appearance.hairStyle === 'wavy') {
    const waveBack = new THREE.Mesh(new RoundedBoxGeometry(0.295, 0.36, 0.14, 4, 0.068), hairMat);
    waveBack.position.set(0, -0.115, -0.09);
    headGroup.add(waveBack);
    [-0.132, 0.132].forEach((sx) => {
      for (let w = 0; w < 3; w++) {
        const curl = new THREE.Mesh(new THREE.SphereGeometry(0.048, 10, 10), hairMat);
        curl.position.set(sx, 0.015 - w * 0.088, -0.035 - (w % 2) * 0.018);
        headGroup.add(curl);
      }
    });
  } else if (appearance.hairStyle === 'bun') {
    const bun = new THREE.Mesh(new THREE.SphereGeometry(0.074, 14, 12), hairMat);
    bun.position.set(0, 0.155, -0.088);
    headGroup.add(bun);
  } else if (appearance.hairStyle === 'curly') {
    // Sculpted crown & back curls — stays cleanly above the forehead hairline!
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * Math.PI * 2;
      const isFrontArc = Math.sin(a) > 0.25;
      const puff = new THREE.Mesh(new THREE.SphereGeometry(0.064, 10, 10), hairMat);
      puff.position.set(
        Math.cos(a) * 0.108,
        isFrontArc ? 0.148 : 0.115 + (i % 2) * 0.024,
        Math.sin(a) * (isFrontArc ? 0.068 : 0.112) - 0.022
      );
      headGroup.add(puff);
    }
    const topPuff = new THREE.Mesh(new THREE.SphereGeometry(0.076, 12, 10), hairMat);
    topPuff.position.set(0, 0.172, -0.018);
    headGroup.add(topPuff);
  } else if (appearance.hairStyle === 'mohawk') {
    const crest = new THREE.Mesh(new RoundedBoxGeometry(0.064, 0.13, 0.24, 3, 0.03), hairMat);
    crest.position.set(0, 0.18, -0.025);
    headGroup.add(crest);
  }

  // Accessories
  if (appearance.accessory === 'glasses') {
    const frameMat = makeMetalMat('#1e293b', 0.2);
    const lensL = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 18), frameMat);
    lensL.position.set(-0.048, 0.022, 0.15);
    const lensR = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.007, 8, 18), frameMat);
    lensR.position.set(0.048, 0.022, 0.15);
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.008, 0.008), frameMat);
    bridge.position.set(0, 0.026, 0.15);
    headGroup.add(lensL, lensR, bridge);
  } else if (appearance.accessory === 'hat') {
    const hatMat = makeFabricMat('#0f766e', maxAniso);
    const brim = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.21, 0.025, 20), hatMat);
    brim.position.set(0, 0.145, 0.012);
    const crown = new THREE.Mesh(new THREE.CylinderGeometry(0.125, 0.15, 0.115, 20), hatMat);
    crown.position.set(0, 0.2, 0);
    headGroup.add(brim, crown);
  }

  const markerMat = new THREE.MeshPhysicalMaterial({
    color: '#10b981',
    emissive: '#059669',
    emissiveIntensity: 0.45,
    roughness: 0.12,
    metalness: 0.1,
    clearcoat: 1.0,
  });
  // The mark above the chosen one: a tiny house whose roof shows the mood
  const markerGeo = new THREE.ConeGeometry(0.15, 0.12, 4);
  markerGeo.rotateY(Math.PI / 4);
  markerGeo.translate(0, 0.075, 0);
  const marker = new THREE.Mesh(markerGeo, markerMat);
  const markerWall = new THREE.Mesh(
    new THREE.BoxGeometry(0.15, 0.12, 0.15),
    new THREE.MeshStandardMaterial({ color: '#fff7ed', emissive: '#fff7ed', emissiveIntensity: 0.35, roughness: 0.6 })
  );
  markerWall.position.y = -0.045;
  marker.add(markerWall);
  marker.position.set(0, 2.02 * heightScale + 0.16, 0);
  marker.visible = false;
  root.add(marker);

  // Hand-held cooking & dining props (toggled visible while carrying groceries or food plates!)
  const heldIngredients = new THREE.Group();
  heldIngredients.position.set(0, 0.94, 0.28);
  addPart(heldIngredients, new RoundedBoxGeometry(0.24, 0.16, 0.18, 2, 0.02), makeStandard('#b88958', 0.85, 0), 0, 0, 0);
  addPart(heldIngredients, new THREE.SphereGeometry(0.055, 8, 8), makeStandard('#22c55e', 0.6, 0), -0.05, 0.09, 0);
  addPart(heldIngredients, new THREE.SphereGeometry(0.05, 8, 8), makeStandard('#ef4444', 0.45, 0), 0.05, 0.09, 0.02);
  addPart(heldIngredients, new THREE.BoxGeometry(0.06, 0.12, 0.06), makeCeramicMat('#ffffff'), 0.02, 0.1, -0.04);
  heldIngredients.visible = false;
  upper.add(heldIngredients);

  const heldPlate = new THREE.Group();
  heldPlate.position.set(0, 0.95, 0.3);
  addPart(heldPlate, new THREE.CylinderGeometry(0.15, 0.11, 0.025, 18), makeCeramicMat('#ffffff'), 0, 0, 0);
  const heldPlateFood = addPart(
    heldPlate,
    new THREE.SphereGeometry(0.082, 12, 10),
    makeStandard('#f59e0b', 0.5, 0.04),
    0,
    0.036,
    0
  );
  heldPlateFood.scale.set(1.15, 0.5, 1.05);
  heldPlate.visible = false;
  upper.add(heldPlate);

  // Invisible tap hitbox on Sim for reliable tablet touch selection
  addHitBox(root, 0.72, 1.8 * heightScale, 0.72);
  addContactShadow(root, 0.68 * heightScale, 0.68 * heightScale);

  return {
    root,
    bodyGroup,
    spine,
    upper,
    skirt,
    leftLeg,
    rightLeg,
    leftKnee,
    rightKnee,
    leftArm,
    rightArm,
    leftElbow,
    rightElbow,
    leftFoot: leftLegBuilt.footGroup,
    rightFoot: rightLegBuilt.footGroup,
    footwear: (kind) => {
      for (const f of footwear) {
        f.off.visible = kind === 'bare';
        for (const m of f.on) m.visible = kind === 'shoes';
      }
    },
    swimwear: (on) => {
      if (on === inSwimwear) return;
      inSwimwear = on;
      for (const c of covered) c.mesh.material = on ? skinMat : c.cloth;
      for (const d of dryOnly) d.visible = !on;
      if (skirt) skirt.children[0].scale.y = on ? 0.5 : 1;
    },
    held: null,
    item: null,
    headGroup,
    openEyes,
    closedEyes,
    leftBrow,
    rightBrow,
    mouth,
    marker,
    heldIngredients,
    heldPlate,
    heldPlateFood,
    babyBottle,
  };
}

export function buildStylizedTree(
  scale = 1,
  tintHex = '#387d47',
  maxAniso = 4,
  withPlanterBox = false
): THREE.Group {
  const g = new THREE.Group();
  const trunkMat = makeWoodMat(withPlanterBox ? '#c4b6a6' : '#5b3e29', maxAniso, 0.08);
  const crownMat1 = makeStandard(tintHex, 0.76, 0.01);
  const crownMat2 = makeStandard(new THREE.Color(tintHex).offsetHSL(0.024, 0.08, 0.09).getHex(), 0.74, 0.01);
  const crownMat3 = makeStandard(new THREE.Color(tintHex).offsetHSL(-0.02, 0.05, -0.07).getHex(), 0.8, 0.01);

  for (const m of [crownMat1, crownMat2, crownMat3]) followSeason(m, 'leaves');
  addContactShadow(g, 2.5 * scale, 2.5 * scale);

  if (withPlanterBox) {
    // Crisp square wooden tree border box with mulch (inspired by reference yard trees!)
    const boxWood = makeWoodMat('#a86c3d', maxAniso, 0.18);
    const mulchMat = makeStandard('#8a684b', 0.95, 0);
    const bs = 0.86 * scale;
    addPart(g, new THREE.BoxGeometry(bs, 0.14, bs), boxWood, 0, 0.07, 0);
    addPart(g, new THREE.BoxGeometry(bs - 0.12, 0.155, bs - 0.12), mulchMat, 0, 0.075, 0);
  }

  addPart(g, new THREE.CylinderGeometry(0.11 * scale, 0.2 * scale, 1.48 * scale, 10), trunkMat, 0, 0.74 * scale, 0);
  const b1 = addPart(g, new THREE.CylinderGeometry(0.055 * scale, 0.09 * scale, 0.7 * scale, 8), trunkMat, 0.24 * scale, 1.24 * scale, 0.08 * scale);
  b1.rotation.z = -0.58;
  const b2 = addPart(g, new THREE.CylinderGeometry(0.055 * scale, 0.085 * scale, 0.66 * scale, 8), trunkMat, -0.24 * scale, 1.32 * scale, -0.1 * scale);
  b2.rotation.z = 0.54;

  // Layered airy multi-cluster foliage crown
  addPart(g, new THREE.DodecahedronGeometry(0.76 * scale, 2), crownMat1, 0, 2.02 * scale, 0);
  addPart(g, new THREE.DodecahedronGeometry(0.62 * scale, 2), crownMat2, 0.54 * scale, 1.78 * scale, 0.24 * scale);
  addPart(g, new THREE.DodecahedronGeometry(0.58 * scale, 2), crownMat2, -0.52 * scale, 2.12 * scale, -0.2 * scale);
  addPart(g, new THREE.DodecahedronGeometry(0.54 * scale, 2), crownMat3, 0.16 * scale, 1.66 * scale, -0.54 * scale);
  addPart(g, new THREE.DodecahedronGeometry(0.5 * scale, 2), crownMat2, -0.3 * scale, 1.72 * scale, 0.48 * scale);
  addPart(g, new THREE.DodecahedronGeometry(0.42 * scale, 2), crownMat2, 0.22 * scale, 2.45 * scale, 0.12 * scale);
  return g;
}

export function buildGardenLamp(): THREE.Group {
  const g = new THREE.Group();
  const metal = makeMetalMat('#1f2937', 0.35);
  const glow = makeStandard('#fef3c7', 0.22, 0, {
    emissive: '#fbbf24',
    emissiveIntensity: 0.1,
  });
  addPart(g, new THREE.CylinderGeometry(0.06, 0.09, 0.12, 10), metal, 0, 0.06, 0);
  addPart(g, new THREE.CylinderGeometry(0.025, 0.032, 1.25, 10), metal, 0, 0.68, 0);
  addPart(g, new THREE.CylinderGeometry(0.11, 0.08, 0.22, 8), glow, 0, 1.38, 0, false);
  addPart(g, new THREE.ConeGeometry(0.15, 0.1, 8), metal, 0, 1.53, 0);
  g.userData.lampGlowMat = glow;
  return g;
}
