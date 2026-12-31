import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import type { ShapeKey, SimAppearance } from '../types/game';
import { addContactShadow, addHitBox, addPart, makeCeramicMat, makeFabricMat, makeMetalMat, makeStandard } from './models';
import { addHat, addTrimmings, CLOTHES, girdle, patternTexture, Surface } from './simClothes';
import { mouthGeometry, type FaceState } from './simFace';
import { addHair, beardGeometry } from './simHair';
import { addHuman } from './human';
import { isRealistic } from './humanData';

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
  /** Iris, pupil and the light in it: they look about inside the eye */
  gaze: THREE.Group[];
  marker: THREE.Mesh;
  heldIngredients: THREE.Group;
  heldPlate: THREE.Group;
  heldPlateFood: THREE.Mesh;
  babyBottle: THREE.Group;
  /** The realistic body that follows these joints (see human.ts) */
  human?: THREE.Group;
  /** Which hands have a place to be at right now: 1 in the room, 2 at the own body */
  reach?: [0 | 1 | 2, 0 | 1 | 2];
  /** What the face shows right now */
  feels?: FaceState;
  /** Middle and size of the face, if it is not that of the older figure */
  portrait?: { y: number; size: number };
}

/** What the height slider does to the size */
export const tallness = (a: SimAppearance): number =>
  a.ageGroup === 'newborn' || a.ageGroup === 'infant' ? 1 : 1 + Math.max(-1, Math.min(1, a.shape?.height ?? 0)) * 0.06;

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
  /** A slider of the face or body, times how much it does at its end */
  const by = (key: ShapeKey, much: number) => (isBabyStage ? 0 : Math.max(-1, Math.min(1, appearance.shape?.[key] ?? 0)) * much);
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
    : (1 + by('shoulders', 0.14)) * (gender === 'male' ? 0.37 : gender === 'female' ? 0.31 : 0.34) *
      (bodyBuild === 'athletic' ? 1.1 : buildWidthMult);
  const waistW = isBabyStage ? 0.31 : (1 + by('waist', 0.2)) * (gender === 'female' ? 0.24 : 0.29) * buildWidthMult;
  const hipW = isBabyStage
    ? 0.32
    : (1 + by('hips', 0.16)) * (gender === 'female' ? 0.32 : 0.29) * (bodyBuild === 'curvy' ? 1.16 : buildWidthMult);

  const tall = heightScale * tallness(appearance);
  bodyGroup.scale.setScalar(tall);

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
  if (appearance.pattern && appearance.pattern !== 'none' && !isBabyStage) {
    topMat.map = patternTexture(appearance.pattern, appearance.topColor);
    topMat.color.set('#ffffff');
  }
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

  const cut = isBabyStage ? { sleeve: 2, leg: 2 } as const : CLOTHES[appearance.outfitStyle] ?? CLOTHES.casual;
  const wear: import('./simClothes').ClothesCut = cut;
  const bulk = 1 + (wear.bulk ?? 0);

  // Sculpted symmetrical articulated legs (soft rounded booties for babies; articulated calves + sneakers for older Sims)
  const legRadius = (isBabyStage ? 0.072 : 0.062) * Math.sqrt(buildWidthMult) * (1 + by('legs', 0.2));
  // What comes off for a swim: sleeves and trouser legs show the skin, the belt is gone
  let inSwimwear = false;
  const covered: Array<{ mesh: THREE.Mesh; cloth: THREE.Material | THREE.Material[] }> = [];
  const dryOnly: THREE.Object3D[] = [];
  const footwear: Array<{ on: THREE.Mesh[]; off: THREE.Mesh }> = [];
  const makeLeg = (side: -1 | 1) => {
    const legGroup = new THREE.Group();
    legGroup.position.set(side * (hipW * 0.32), 0.74, 0);

    const thigh = new THREE.Mesh(
      new THREE.CylinderGeometry(legRadius * 1.06, legRadius * (wear.leg === 1 ? 1.08 : 0.86), 0.36, 14),
      isBabyStage ? topMat : wear.leg === 0 ? skinMat : bottomMat
    );
    thigh.position.set(0, -0.18, 0);
    thigh.castShadow = true;
    legGroup.add(thigh);

    const kneeGroup = new THREE.Group();
    kneeGroup.position.set(0, -0.35, 0);
    legGroup.add(kneeGroup);

    const calf = new THREE.Mesh(
      new THREE.CylinderGeometry(legRadius * 0.84, legRadius * 0.68, 0.34, 14),
      isBabyStage ? topMat : wear.leg < 2 ? skinMat : bottomMat
    );
    calf.position.set(0, -0.16, -0.006);
    calf.castShadow = true;
    kneeGroup.add(calf);

    // Round knee: no gap when the leg bends
    const kneeCap = new THREE.Mesh(new THREE.SphereGeometry(legRadius * 0.85, 12, 8), calf.material);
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
      if (wear.boots) {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(legRadius * 0.98, legRadius * 0.86, 0.19, 14), shoeMat);
        shaft.position.set(0, -0.235, -0.004);
        shaft.castShadow = true;
        kneeGroup.add(shaft);
        dryOnly.push(shaft);
      }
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
  const chestHalf = shoulderW * 0.45 * (1 + by('chest', 0.05));
  const shoulderHalf = shoulderW * 0.5;

  // Smooth from the hips over waist and chest to the slope of the shoulders
  const outline = new THREE.CatmullRomCurve3(
    [
      [0.01, 0.71],
      [hipHalf * 0.95, 0.73],
      [hipHalf, 0.79],
      [waistHalf * 1.04, 0.87],
      [waistHalf * 0.96, 0.94],
      [chestHalf * 0.95, 1.04],
      [chestHalf * 1.04, 1.12],
      [shoulderHalf * 1.02, 1.18],
      [shoulderHalf * 0.9, 1.217],
      [shoulderHalf * 0.6, 1.243],
      [0.054, 1.27],
    ].map(([x, y]) => new THREE.Vector3(x, y, 0)),
    false,
    'centripetal'
  );
  /** Where the top ends and trousers or a skirt begin */
  const waistline = wear.waist ?? (wear.belt ? 0.855 : 0.79);
  const torsoProfile = [new THREE.Vector2(0.01, 0.71)];
  for (const q of outline.getPoints(30).slice(1)) {
    const last = torsoProfile[torsoProfile.length - 1];
    if (q.y <= last.y + 0.003) continue;
    if (last.y < waistline && q.y > waistline) {
      const k = (waistline - last.y) / (q.y - last.y);
      torsoProfile.push(new THREE.Vector2(last.x + (q.x - last.x) * k, waistline));
    }
    torsoProfile.push(new THREE.Vector2(q.x, q.y));
  }
  // Thick cloth
  for (const q of torsoProfile) if (q.y > 0.72 && q.y < 1.24) q.x *= bulk;
  /** Half width of the body at a height */
  const radius = (y: number) => {
    let k = 1;
    while (k < torsoProfile.length - 1 && torsoProfile[k].y < y) k++;
    const a = torsoProfile[k - 1];
    const b = torsoProfile[k];
    return a.x + (b.x - a.x) * THREE.MathUtils.clamp((y - a.y) / (b.y - a.y), 0, 1);
  };
  const bellyAmt =
    isChildlikeStage ? by('belly', 0.03)
    : pregnancyTrimester === 0 ? Math.max(-0.012, by('belly', 0.055))
    : pregnancyTrimester === 1 ? 0.018 : pregnancyTrimester === 2 ? 0.056 : 0.095;
  /** From a round trunk to a body: chest and belly in front, spine and seat behind */
  const shaped = (x: number, y: number, z: number, front: boolean) => {
    if (!front) {
      const lumbar = Math.exp(-Math.pow((y - 0.92) / 0.08, 2));
      const glute = Math.exp(-Math.pow((y - 0.77) / 0.065, 2));
      return z + lumbar * 0.014 - glute * (isFemaleAdult ? 0.018 : 0.01) * (1 + by('hips', 0.5));
    }
    const bustBand = Math.exp(-Math.pow((y - 1.095) / 0.068, 2));
    const chestSides = Math.exp(-Math.pow((Math.abs(x) - 0.055) / 0.062, 2));
    if (isFemaleAdult)
      z += bustBand * (0.014 + chestSides * 0.032) * (bodyBuild === 'curvy' ? 1.22 : bodyBuild === 'slim' ? 0.84 : 1) * (1 + by('chest', 0.45));
    else if (isMaleAdult) z += bustBand * (0.014 + chestSides * 0.008) * (bodyBuild === 'athletic' ? 1.25 : 1) * (1 + by('chest', 0.7));
    return z + Math.exp(-Math.pow((y - 0.885) / 0.095, 2)) * Math.exp(-Math.pow(x / 0.135, 2)) * bellyAmt;
  };
  const surface: Surface = (x, y, side) => {
    const w = radius(y);
    return shaped(x, y, side * 0.64 * Math.sqrt(Math.max(0, w * w - x * x)), side > 0);
  };
  const torsoGeo = new THREE.LatheGeometry(torsoProfile, 36);
  const tPos = torsoGeo.attributes.position;
  for (let i = 0; i < tPos.count; i++) {
    // Narrower front-to-back than side-to-side
    const z = tPos.getZ(i) * 0.64;
    tPos.setZ(i, shaped(tPos.getX(i), tPos.getY(i), z, z > 0));
    torsoGeo.attributes.uv.setY(i, (tPos.getY(i) - 0.71) / 0.555);
  }
  torsoGeo.computeVertexNormals();

  // Below the waistline it is already the trousers
  const lower: number[] = [];
  const higher: number[] = [];
  const faces = torsoGeo.index!;
  for (let i = 0; i < faces.count; i += 3) {
    const f = [faces.getX(i), faces.getX(i + 1), faces.getX(i + 2)];
    (Math.max(...f.map((v) => tPos.getY(v))) <= waistline + 0.0005 ? lower : higher).push(...f);
  }
  torsoGeo.setIndex([...higher, ...lower]);
  torsoGeo.addGroup(0, higher.length, 0);
  torsoGeo.addGroup(higher.length, lower.length, 1);
  const lowerMat = !isBabyStage && (wear.leg || wear.ownSkirt) ? bottomMat : topMat;
  const torsoMesh = new THREE.Mesh(torsoGeo, [topMat, lowerMat]);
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
  } else {
    const pelvisGeo = new THREE.SphereGeometry(hipHalf * 1.03, 18, 12);
    pelvisGeo.scale(0.96, 0.62, 0.62);
    const hips = new THREE.Mesh(pelvisGeo, wear.leg ? bottomMat : wear.ownSkirt ? bottomMat : topMat);
    hips.position.set(0, 0.755, 0);
    hips.castShadow = true;
    bodyGroup.add(hips);
  }
  if (wear.hem !== undefined) {
    const long = 0.79 - wear.hem;
    const flare = wear.flare ?? 1.3;
    const skirtProfile = [
      new THREE.Vector2(waistHalf * 0.98 * bulk, 0.91),
      new THREE.Vector2(hipHalf * 1.08 * bulk, 0.79),
      new THREE.Vector2(hipHalf * (1.08 + (flare - 1.08) * 0.66), 0.79 - long * 0.64),
      new THREE.Vector2(hipHalf * flare, wear.hem),
    ];
    // From the hem upwards, so that the cloth faces outwards
    skirtProfile.sort((p, q) => p.y - q.y);
    const skirtGeo = new THREE.LatheGeometry(skirtProfile, 28);
    skirtGeo.scale(1.0, 1.0, 0.74);
    skirtGeo.translate(0, -0.79, 0);
    // Shape for a long step: the hem gets deeper, the waist stays as it is
    const hem = skirtGeo.attributes.position;
    const wide = new Float32Array(hem.count * 3);
    for (let i = 0; i < hem.count; i++) {
      const down = THREE.MathUtils.clamp((-hem.getY(i) - 0.02) / Math.max(0.3, long), 0, 1);
      wide[i * 3] = hem.getX(i);
      wide[i * 3 + 1] = hem.getY(i);
      wide[i * 3 + 2] = hem.getZ(i) * (1 + down * (long > 0.5 ? 1.2 : 1.1));
    }
    skirtGeo.morphAttributes.position = [new THREE.BufferAttribute(wide, 3)];
    const skirtMat = (wear.ownSkirt ? bottomMat : topMat).clone();
    skirtMat.side = THREE.DoubleSide;
    const cloth = new THREE.Mesh(skirtGeo, skirtMat);
    cloth.name = 'skirt';
    cloth.castShadow = true;
    skirt = new THREE.Group();
    skirt.position.y = 0.79;
    // How much of the length lies over the knees when sitting
    skirt.userData.long = long;
    skirt.add(cloth);
    bodyGroup.add(skirt);
  }

  // Slim natural belt / waist band (omitted for babies and 2nd/3rd trimester pregnancy)
  if (pregnancyTrimester < 2 && wear.belt) {
    const beltGeo = girdle(surface, radius, wear.hem ? 0.912 : 0.856, 0.011, wear.hem ? 0.004 : 0);
    const belt = new THREE.Mesh(beltGeo, makeStandard('#292524', 0.45, 0.16));
    upper.add(belt);
    dryOnly.push(belt);
  }

  if (!isBabyStage)
    addTrimmings(appearance.outfitStyle, appearance.topColor, {
      upper,
      surface,
      radius,
      waist: waistHalf * bulk,
      chest: chestHalf * bulk,
      top: topMat,
      bottom: bottomMat,
      skin: skinMat,
      cloth: (color) => makeFabricMat(color, maxAniso),
      dryOnly,
    });

  // Sculpted natural arms (soft rounded shoulder + upper arm + tapered forearm + hand)
  const armR = (isBabyStage ? 0.05 : 0.043) * Math.sqrt(buildWidthMult) * (1 + by('arms', 0.22));
  const sleeveR = armR * (1 + (wear.bulk ?? 0) * 1.6);
  let babyBottleRef: THREE.Group | null = null;
  const makeArm = (side: -1 | 1) => {
    const armGroup = new THREE.Group();
    armGroup.position.set(side * (shoulderHalf + 0.026), 1.185, 0);

    const shoulderCap = new THREE.Mesh(new THREE.SphereGeometry((wear.sleeve ? sleeveR : armR) * 1.08, 14, 10), wear.sleeve ? topMat : skinMat);
    // Drawn into the trunk, so that arm and shoulder are one line
    shoulderCap.scale.set(1.3, 1.9, 1.06);
    shoulderCap.position.set(-side * 0.018, -0.044, 0);
    shoulderCap.castShadow = true;
    armGroup.add(shoulderCap);

    const upperArm = new THREE.Mesh(
      new THREE.CylinderGeometry((wear.sleeve ? sleeveR : armR) * 0.96, wear.sleeve === 1 ? armR * 1.02 : wear.sleeve ? sleeveR * 0.84 : armR * 0.82, 0.24, 14),
      wear.sleeve ? topMat : skinMat
    );
    const armUv = upperArm.geometry.attributes.uv;
    for (let i = 0; i < armUv.count; i++) armUv.setXY(i, armUv.getX(i) * 0.34, armUv.getY(i) * 0.43);
    upperArm.position.set(0, -0.125, 0);
    upperArm.castShadow = true;
    armGroup.add(upperArm);

    const elbowGroup = new THREE.Group();
    elbowGroup.position.y = -0.235;
    armGroup.add(elbowGroup);
    const elbowCap = new THREE.Mesh(new THREE.SphereGeometry((wear.sleeve === 2 ? sleeveR : armR) * 0.82, 12, 8), wear.sleeve === 2 ? topMat : skinMat);
    elbowGroup.add(elbowCap);

    const forearm = new THREE.Mesh(
      new THREE.CylinderGeometry((wear.sleeve === 2 ? sleeveR : armR) * 0.8, armR * (wear.sleeve === 2 ? 0.74 : 0.62), 0.22, 14),
      wear.sleeve === 2 ? topMat : skinMat
    );
    forearm.geometry.setAttribute('uv', armUv.clone());
    forearm.position.set(0, -0.11, 0);
    forearm.castShadow = true;
    elbowGroup.add(forearm);
    if (!isBabyStage) for (const mesh of [shoulderCap, upperArm, elbowCap, forearm]) covered.push({ mesh, cloth: mesh.material });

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
  headGroup.scale.set(headScale * (1 + by('faceWidth', 0.07)), headScale, headScale);
  upper.add(headGroup);

  // The skull with the features of the face drawn out of it
  const [hx, hy, hz] = isBabyStage
    ? [1.03, 0.97, 0.99]
    : faceShape === 'round'
    ? [1.02, 0.99, 0.98]
    : faceShape === 'angular'
    ? [0.94, 1.06, 0.96]
    : faceShape === 'heart'
    ? [0.98, 1.04, 0.95]
    : [0.92, 1.08, 0.96];
  const jawWide = (faceShape === 'heart' ? -0.13 : faceShape === 'angular' ? 0.09 : faceShape === 'round' ? 0.05 : 0) + by('jaw', 0.15);
  const chinDown = (faceShape === 'heart' || faceShape === 'angular' ? 0.006 : 0) + by('chin', 0.014);
  const cheeks = by('cheeks', 1) + (faceShape === 'round' ? 0.35 : 0);
  const sculpt = (p: THREE.BufferAttribute | THREE.InterleavedBufferAttribute) => {
    for (let i = 0; i < p.count; i++) {
      let [x, y, z] = [p.getX(i), p.getY(i), p.getZ(i)];
      const front = THREE.MathUtils.smoothstep(z, -0.05, 0.07);
      x *= 1 + jawWide * Math.exp(-Math.pow((y + 0.085) / 0.05, 2)) * (0.35 + 0.65 * front);
      const chin = Math.exp(-Math.pow(x / 0.05, 2)) * THREE.MathUtils.smoothstep(-y, 0.07, 0.14) * THREE.MathUtils.smoothstep(z, -0.02, 0.05);
      y -= chin * (0.007 + chinDown);
      z += chin * (0.006 + chinDown * 0.7);
      const cheek = Math.exp(-Math.pow((Math.abs(x) - 0.072) / 0.036, 2) - Math.pow((y + 0.042) / 0.034, 2)) * front;
      z += cheek * cheeks * 0.0095;
      x += Math.sign(x) * cheek * cheeks * 0.0065;
      p.setXYZ(i, x, y, z);
    }
  };
  const headGeo = new THREE.SphereGeometry(0.145, 40, 32);
  headGeo.scale(hx, hy, hz);
  sculpt(headGeo.attributes.position);
  headGeo.computeVertexNormals();
  const head = new THREE.Mesh(headGeo, skinMat);
  head.castShadow = true;
  headGroup.add(head);

  const details = appearance.details ?? [];
  if (details.includes('sick')) {
    // A red nose and dark rings under the eyes
    const red = makeStandard('#e0484d', 0.6, 0, { transparent: true, opacity: 0.5, depthWrite: false });
    const nose = new THREE.Mesh(new THREE.SphereGeometry(0.022, 12, 10), red);
    nose.scale.setScalar(1 + by('nose', 0.4));
    nose.position.set(0, -0.03, 0.142);
    headGroup.add(nose);
  }
  if (isBabyStage || details.includes('blush')) {
    const cheekMat = makeStandard('#fb7185', 0.7, 0, { transparent: true, opacity: isBabyStage ? 0.34 : 0.3, depthWrite: false });
    [-0.072, 0.072].forEach((cx) => {
      const cheek = new THREE.Mesh(new THREE.SphereGeometry(0.025, 12, 10), cheekMat);
      cheek.scale.set(1.1, 0.8, 0.4);
      cheek.position.set(cx, -0.026, 0.117 + by('cheeks', 0.004));
      cheek.rotation.y = cx * 7;
      headGroup.add(cheek);
    });
  }
  // Ears
  [-0.135, 0.135].forEach((ex) => {
    const ear = new THREE.Mesh(new THREE.SphereGeometry(0.025, 8, 8), skinMat);
    ear.scale.set(0.55, 1.15, 0.8).multiplyScalar(1 + by('ears', 0.4));
    ear.position.set(ex, -0.008, -0.01);
    headGroup.add(ear);
  });

  // Sculpted nose bridge & tip
  const noseSize = 1 + by('nose', 0.4);
  const noseWide = 1 + by('noseWidth', 0.45);
  const noseBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.016, 0.044, 8), skinMat);
  noseBridge.position.set(0, -0.006, 0.134);
  noseBridge.rotation.x = -0.18;
  noseBridge.scale.set(noseWide * Math.sqrt(noseSize), noseSize, noseSize);
  headGroup.add(noseBridge);
  const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), skinMat);
  noseTip.position.set(0, -0.025 - (noseSize - 1) * 0.012, 0.144 + (noseSize - 1) * 0.005);
  noseTip.scale.set(noseSize * noseWide, noseSize, noseSize);
  headGroup.add(noseTip);

  // Multi-layer expressive eyes (open eyes + sculpted closed eyelids with peaceful curved sleeping lashes)
  const browThickness = eyebrowStyle === 'thick' ? 0.014 : 0.009;
  const browMeshes: THREE.Mesh[] = [];
  const gaze: THREE.Group[] = [];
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

  const eyeSize = 1 + by('eyes', 0.24);
  [-0.046, 0.046].forEach((ex, idx) => {
    // Each eye grows round its own middle
    const place = (parent: THREE.Group) => {
      const g = new THREE.Group();
      g.position.set(ex + Math.sign(ex) * by('eyeGap', 0.008), 0.018, 0.125 - Math.abs(by('eyeGap', 0.002)));
      g.scale.setScalar(eyeSize);
      const inner = new THREE.Group();
      inner.position.set(-ex, -0.018, -0.125);
      g.add(inner);
      parent.add(g);
      return inner;
    };
    const openEye = place(openEyes);
    const closedEye = place(closedEyes);
    const sclera = new THREE.Mesh(new THREE.SphereGeometry(0.02, 12, 10), eyeWhiteMat);
    sclera.scale.set(1.12, 0.84, 0.74);
    sclera.position.set(ex, 0.018, 0.123);
    openEye.add(sclera);

    const iris = new THREE.Mesh(new THREE.SphereGeometry(0.012, 12, 10), irisMat);
    iris.scale.set(1.0, 1.0, 0.65);
    iris.position.set(ex, 0.018, 0.134);
    const ball = new THREE.Group();
    ball.add(iris);
    openEye.add(ball);
    gaze.push(ball);

    const pupil = new THREE.Mesh(new THREE.SphereGeometry(0.0062, 10, 8), pupilMat);
    pupil.position.set(ex, 0.018, 0.141);
    ball.add(pupil);

    const catchlight = new THREE.Mesh(new THREE.SphereGeometry(0.0024, 6, 6), eyeWhiteMat);
    catchlight.position.set(ex + 0.004, 0.022, 0.143);
    ball.add(catchlight);

    const lash = new THREE.Mesh(new RoundedBoxGeometry(0.042, 0.0055, 0.008, 2, 0.002), lashMat);
    lash.position.set(ex, 0.032, 0.132);
    openEye.add(lash);

    // Sculpted closed eyelid dome + downward-curving peaceful sleeping lash arc + soft lid crease
    const closedLid = new THREE.Mesh(new THREE.SphereGeometry(0.021, 12, 10), eyelidMat);
    closedLid.scale.set(1.12, 0.84, 0.72);
    closedLid.position.set(ex, 0.018, 0.125);
    closedEye.add(closedLid);

    const closedLashArc = new THREE.Mesh(
      new THREE.TorusGeometry(0.021, 0.0038, 8, 16, Math.PI * 0.72),
      lashMat
    );
    closedLashArc.position.set(ex, 0.03, 0.138);
    closedLashArc.rotation.z = -Math.PI * 0.86;
    closedEye.add(closedLashArc);

    const lidCrease = new THREE.Mesh(
      new THREE.TorusGeometry(0.02, 0.0018, 6, 12, Math.PI * 0.64),
      creaseMat
    );
    lidCrease.position.set(ex, 0.012, 0.136);
    lidCrease.rotation.z = Math.PI * 0.18;
    closedEye.add(lidCrease);

    const brow = new THREE.Mesh(
      new RoundedBoxGeometry(0.046, browThickness, 0.01, 2, 0.003),
      hairMat
    );
    brow.position.set(ex + Math.sign(ex) * by('eyeGap', 0.008), (eyebrowStyle === 'arched' ? 0.052 : 0.048) + (eyeSize - 1) * 0.016 + by('brows', 0.007), 0.13);
    brow.rotation.z = eyebrowStyle === 'arched' ? (idx === 0 ? 0.16 : -0.16) : 0;
    headGroup.add(brow);
    browMeshes.push(brow);
  });

  const leftBrow = browMeshes[0];
  const rightBrow = browMeshes[1];

  // Expressive sculpted lips / mouth
  const mouth = new THREE.Mesh(mouthGeometry(), lipMat);
  if (mouth.morphTargetInfluences) mouth.morphTargetInfluences[0] = 0.6;
  mouth.position.set(0, -0.062, 0.132);
  // The size lies in a frame of its own: the face moves the lips themselves
  const lipFrame = new THREE.Group();
  lipFrame.position.copy(mouth.position);
  mouth.position.set(0, 0, 0);
  lipFrame.scale.set(1 + by('mouth', 0.28), 1 + by('lips', 0.42), 1 + by('lips', 0.15));
  lipFrame.add(mouth);
  headGroup.add(lipFrame);

  const hat = appearance.hat ?? (appearance.accessory === 'hat' ? 'hat' : 'none');
  const glasses = appearance.glasses ?? (appearance.accessory === 'glasses' ? 'glasses' : 'none');
  const cloth = (color: string) => makeFabricMat(color, maxAniso);

  if (facialHair === 'stubble' || facialHair === 'beard' || facialHair === 'fullbeard') {
    const mat =
      facialHair === 'stubble'
        ? makeStandard(appearance.hairColor, 0.9, 0, { transparent: true, opacity: 0.32, depthWrite: false })
        : hairMat;
    const beard = new THREE.Mesh(beardGeometry(facialHair === 'fullbeard', [hx, hy, hz], sculpt), mat);
    if (facialHair === 'stubble') beard.scale.setScalar(0.985);
    headGroup.add(beard);
  }
  if (facialHair === 'goatee') {
    const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.03, 14, 12), hairMat);
    tuft.scale.set(0.92, 1.05, 0.6);
    tuft.position.set(0, -0.112 - by('chin', 0.016), 0.093 + by('chin', 0.006));
    headGroup.add(tuft);
  }
  if (facialHair === 'moustache' || facialHair === 'goatee' || facialHair === 'fullbeard' || facialHair === 'beard')
    for (const s of [-1, 1]) {
      const half = new THREE.Mesh(new THREE.CapsuleGeometry(0.0068, 0.024, 5, 10), hairMat);
      half.scale.z = 0.7;
      half.position.set(s * 0.017, -0.047, 0.134);
      half.rotation.z = s * (Math.PI / 2 - 0.34);
      headGroup.add(half);
    }

  addHair(headGroup, isBabyStage && appearance.hairStyle !== 'bald' ? 'buzz' : appearance.hairStyle, appearance.hairColor, cloth(appearance.topColor), hat !== 'none');
  addHat(headGroup, hat, hat === 'hat' ? '#0f766e' : appearance.topColor, cloth);

  if (glasses !== 'none') {
    const specs = new THREE.Group();
    specs.name = 'glasses';
    headGroup.add(specs);
    const frameMat = makeMetalMat(glasses === 'round' ? '#b98a3e' : '#1e293b', 0.25);
    const lens = new THREE.MeshPhysicalMaterial({ color: '#0b1120', roughness: 0.08, clearcoat: 1, transparent: true, opacity: 0.86 });
    const wide = 0.048 + by('eyeGap', 0.008);
    for (const s of [-1, 1]) {
      const rim = new THREE.Mesh(new THREE.TorusGeometry(0.036, glasses === 'round' ? 0.0036 : 0.006, 8, glasses === 'round' ? 28 : 18), frameMat);
      rim.position.set(s * wide, 0.018, 0.15);
      if (glasses !== 'round') rim.scale.set(1.08, 0.82, 1);
      specs.add(rim);
      if (glasses === 'sun') {
        const g = new THREE.Mesh(new THREE.CircleGeometry(0.036, 24), lens);
        g.scale.set(1.08, 0.82, 1);
        g.position.copy(rim.position);
        specs.add(g);
      }
      // From the rim back to the ear
      const from = new THREE.Vector3(s * (wide + 0.036), 0.024, 0.146);
      const to = new THREE.Vector3(s * 0.139, 0.02, 0.0);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.0032, 0.0032, from.distanceTo(to), 6), frameMat);
      arm.position.copy(from).lerp(to, 0.5);
      arm.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), to.sub(from).normalize());
      specs.add(arm);
    }
    const bridge = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.006, 0.006), frameMat);
    bridge.position.set(0, 0.024, 0.151);
    specs.add(bridge);
  }

  const gold = makeMetalMat('#e7b84b', 0.22);
  if (details.includes('earrings'))
    for (const s of [-1, 1]) {
      const drop = new THREE.Mesh(new THREE.TorusGeometry(0.012, 0.0032, 8, 18), gold);
      drop.rotation.y = Math.PI / 2;
      drop.position.set(s * 0.143, -0.047, -0.004);
      headGroup.add(drop);
    }
  if (details.includes('necklace') && !isBabyStage && !['coat', 'puffer', 'cozy', 'suit', 'formal'].includes(appearance.outfitStyle)) {
    // Lies on the collarbones, lower in front
    const loop: THREE.Vector3[] = [];
    for (let i = 0; i < 24; i++) {
      const a = (i / 24) * Math.PI * 2;
      const x = Math.sin(a) * 0.066;
      const y = 1.228 - 0.024 * Math.cos(a);
      loop.push(new THREE.Vector3(x, y, surface(x, y, Math.cos(a) >= 0 ? 1 : -1) + Math.sign(Math.cos(a)) * 0.004));
    }
    const chain = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(loop, true), 48, 0.003, 6, true), gold);
    const stone = new THREE.Mesh(new THREE.OctahedronGeometry(0.012), makeStandard('#e11d48', 0.15, 0.1));
    stone.position.set(0, 1.192, surface(0, 1.192, 1) + 0.009);
    upper.add(chain, stone);
  }
  if (details.includes('flower') && hat === 'none') {
    const petals = cloth('#fb7185');
    const bloom = new THREE.Group();
    bloom.name = 'flower';
    for (let i = 0; i < 5; i++) {
      const a = (i / 5) * Math.PI * 2;
      const p = new THREE.Mesh(new THREE.SphereGeometry(0.017, 10, 8), petals);
      p.scale.z = 0.45;
      p.position.set(Math.cos(a) * 0.018, Math.sin(a) * 0.018, 0);
      bloom.add(p);
    }
    const core = new THREE.Mesh(new THREE.SphereGeometry(0.01, 10, 8), cloth('#fde047'));
    core.position.z = 0.006;
    bloom.add(core);
    bloom.position.set(0.112, 0.088, 0.092);
    bloom.rotation.set(-0.45, 0.85, 0);
    headGroup.add(bloom);
  }
  const speck = (x: number, y: number, r: number, m: THREE.Material) => {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(r, 6, 5), m);
    // On the skull itself
    dot.position.set(x, y, 0.139 * Math.sqrt(Math.max(0, 1 - (x / 0.134) ** 2 - (y / 0.156) ** 2)) - 0.0004);
    headGroup.add(dot);
  };
  const spot = new THREE.Color(appearance.skinTone).offsetHSL(0, 0.05, -0.16).getHex();
  if (details.includes('freckles')) {
    const m = makeStandard(spot, 0.8, 0);
    for (const [x, y] of [[0.03, -0.014], [0.044, -0.022], [0.058, -0.013], [0.036, -0.03], [0.053, -0.034], [0.068, -0.024], [0.074, -0.01]])
      for (const s of [-1, 1]) speck(s * x + 0.002, y + s * 0.0015, 0.0023, m);
  }
  if (details.includes('mole')) speck(0.046, -0.052, 0.0036, makeStandard('#3f2a20', 0.7, 0));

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
  marker.position.set(0, 2.02 * tall + 0.16, 0);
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

  const rig: SimRig = {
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
      if (skirt) skirt.children[0].scale.y = on ? Math.min(1, 0.18 / skirt.userData.long) : 1;
    },
    held: null,
    item: null,
    headGroup,
    openEyes,
    closedEyes,
    leftBrow,
    rightBrow,
    mouth,
    gaze,
    marker,
    heldIngredients,
    heldPlate,
    heldPlateFood,
    babyBottle,
  };
  if (isRealistic(appearance)) addHuman(rig, appearance, pregnancyTrimester, { top: topMat, bottom: bottomMat });
  return rig;
}
