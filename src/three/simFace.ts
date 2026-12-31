import * as THREE from 'three';
import type { SimEmotionId, TraitId } from '../types/game';
import type { SimRig } from './simModel';
import type { FaceId } from './simFeelings';
import type { Bearing } from './simMotion';

/** Lips that can smile: a soft bar along x whose ends go up with the morph */
export function mouthGeometry(): THREE.BufferGeometry {
  const g = new THREE.CapsuleGeometry(0.0062, 0.035, 5, 10, 10);
  g.rotateZ(Math.PI / 2);
  const p = g.attributes.position;
  const up = new Float32Array(p.count * 3);
  for (let i = 0; i < p.count; i++) {
    const k = p.getX(i) / 0.024;
    // Fuller in the middle, and round the face at the corners
    p.setY(i, p.getY(i) * (1.12 - 0.42 * k * k));
    p.setZ(i, p.getZ(i) - 0.0035 * k * k);
    up[i * 3 + 1] = 0.0135 * (k * k - 0.35);
  }
  g.morphAttributes.position = [new THREE.BufferAttribute(up, 3)];
  g.morphTargetsRelative = true;
  g.computeVertexNormals();
  return g;
}

interface Look {
  /** Corners of the mouth, -1..1 */
  smile: number;
  wide: number;
  open: number;
  /** Inner ends of the brows: down (angry) .. up (sad) */
  tilt: number;
  brow: number;
  /** One brow higher than the other */
  skew?: number;
  lids: number;
}
const LOOKS: Record<SimEmotionId, Look> = {
  happy: { smile: 0.75, wide: 1.15, open: 1, tilt: 0.06, brow: 0.001, lids: 1 },
  excited: { smile: 1.1, wide: 1.28, open: 1.55, tilt: 0.1, brow: 0.008, lids: 1.12 },
  confident: { smile: 0.6, wide: 1.12, open: 0.95, tilt: -0.08, brow: 0.001, skew: 0.005, lids: 0.86 },
  romantic: { smile: 0.8, wide: 1.05, open: 1.05, tilt: 0.16, brow: 0.004, lids: 0.76 },
  bored: { smile: -0.12, wide: 0.92, open: 0.85, tilt: 0.04, brow: -0.001, lids: 0.66 },
  lonely: { smile: -0.45, wide: 0.88, open: 0.9, tilt: 0.22, brow: 0.003, lids: 0.88 },
  sad: { smile: -0.95, wide: 0.9, open: 0.9, tilt: 0.34, brow: 0.004, lids: 0.78 },
  stressed: { smile: -0.4, wide: 1.1, open: 0.75, tilt: 0.24, brow: 0.006, lids: 1.08 },
  angry: { smile: -0.75, wide: 0.95, open: 0.95, tilt: -0.36, brow: -0.006, lids: 0.8 },
};

const FACES: Record<FaceId, Look> = {
  laugh: { smile: 1.25, wide: 1.3, open: 1.6, tilt: 0.12, brow: 0.008, lids: 0.7 },
  delight: { smile: 1.15, wide: 1.26, open: 1.2, tilt: 0.1, brow: 0.007, lids: 1.05 },
  yawn: { smile: -0.3, wide: 0.72, open: 1.3, tilt: 0.18, brow: 0.011, lids: 0.42 },
  surprised: { smile: 0, wide: 0.7, open: 1.3, tilt: 0.08, brow: 0.015, lids: 1.28 },
  wink: { smile: 1, wide: 1.2, open: 1.05, tilt: 0, brow: 0.002, skew: 0.007, lids: 1 },
  shy: { smile: 0.7, wide: 0.86, open: 0.85, tilt: 0.2, brow: 0.006, lids: 0.7 },
  smug: { smile: 0.75, wide: 1.1, open: 0.8, tilt: -0.12, brow: 0.002, skew: 0.009, lids: 0.68 },
  plead: { smile: -0.35, wide: 0.86, open: 0.95, tilt: 0.38, brow: 0.009, lids: 1.05 },
  love: { smile: 0.85, wide: 1.06, open: 1.05, tilt: 0.17, brow: 0.005, lids: 0.72 },
  tongue: { smile: 0.7, wide: 1.1, open: 1.1, tilt: -0.1, brow: 0.01, skew: 0.006, lids: 1.15 },
  focus: { smile: 0.05, wide: 0.86, open: 0.8, tilt: -0.17, brow: -0.003, lids: 0.82 },
  effort: { smile: -0.25, wide: 1.2, open: 1.1, tilt: -0.3, brow: -0.006, lids: 0.5 },
  blissful: { smile: 0.9, wide: 1.08, open: 0.95, tilt: 0.12, brow: 0.005, lids: 0.56 },
  chew: { smile: 0.45, wide: 0.92, open: 1.05, tilt: 0.04, brow: 0.002, lids: 0.95 },
  think: { smile: -0.05, wide: 0.82, open: 0.85, tilt: -0.05, brow: 0.004, skew: 0.009, lids: 0.86 },
  fear: { smile: -0.55, wide: 1.12, open: 1.15, tilt: 0.36, brow: 0.012, lids: 1.22 },
  fury: { smile: -0.85, wide: 1.1, open: 1.4, tilt: -0.44, brow: -0.009, lids: 0.86 },
  weep: { smile: -1.15, wide: 0.95, open: 1.05, tilt: 0.42, brow: 0.007, lids: 0.5 },
};
/** How far the jaw drops: a dark mouth with teeth shows between the lips */
const JAW: Partial<Record<FaceId, number>> = { laugh: 0.85, delight: 0.35, yawn: 1.25, surprised: 0.8, fury: 0.6, tongue: 0.35, effort: 0.22, fear: 0.4, weep: 0.3 };
const PINK: Partial<Record<FaceId, number>> = { shy: 0.5, love: 0.4, laugh: 0.18, fury: 0.42, effort: 0.35 };
/** The face that goes with what the hands do */
const BY_KIND: Array<[RegExp, FaceId]> = [
  [/^(paint|type|write|draw|repair|chop|boardgame|blocks|cutcake|examine|fishing|dishes)$/, 'focus'],
  [/^(weights|pushups|belt_run|exercise)$/, 'effort'],
  [/^(eat|snack|cone|marshmallow)$/, 'chew'],
  [/^(bath|float|ringfloat|relax|relaxing|yoga|meditate|smell|warmhands|stretch)$/, 'blissful'],
  [/^(cheers|toast|clap|dance|highfive|snowball|snowangel|snowbuild|waterball|poolslide|ride)$/, 'delight'],
  [/^(petting|storytime|cheeron|vows)$/, 'love'],
  [/^extinguish$/, 'fear'],
  [/^(puzzled|stargaze|dream)$/, 'think'],
];

/** Things only some faces need: made when they are wanted for the first time */
interface Extras {
  hole: THREE.Mesh;
  teeth: THREE.Mesh;
  tongue: THREE.Mesh;
  blush: THREE.MeshStandardMaterial;
  cheeks: THREE.Group;
  tears: THREE.Mesh[];
}
function extras(rig: SimRig): Extras {
  const lips = rig.mouth.parent!;
  const mesh = (geo: THREE.BufferGeometry, color: string, rough = 0.5) => new THREE.Mesh(geo, new THREE.MeshStandardMaterial({ color, roughness: rough }));
  const hole = mesh(new THREE.SphereGeometry(0.015, 14, 10), '#4a1218', 0.7);
  const teeth = mesh(new THREE.BoxGeometry(0.021, 0.0042, 0.003), '#fdfcf7', 0.3);
  const tongue = mesh(new THREE.CapsuleGeometry(0.0062, 0.013, 4, 8), '#e2667a');
  tongue.rotation.x = -0.35;
  lips.add(hole, teeth, tongue);
  const cheeks = new THREE.Group();
  const blush = new THREE.MeshStandardMaterial({ color: '#f4637c', roughness: 0.8, transparent: true, opacity: 0, depthWrite: false, vertexColors: true });
  // Fades out towards its edge
  const patch = new THREE.SphereGeometry(0.03, 18, 14);
  const at = patch.attributes.position;
  const fade = new Float32Array(at.count * 4).fill(1);
  for (let i = 0; i < at.count; i++) fade[i * 4 + 3] = at.getZ(i) > 0 ? Math.max(0, 1 - Math.hypot(at.getX(i), at.getY(i)) / 0.026) : 0;
  patch.setAttribute('color', new THREE.BufferAttribute(fade, 4));
  for (const x of [-0.066, 0.066]) {
    const c = new THREE.Mesh(patch, blush);
    c.scale.set(1.15, 0.75, 0.4);
    c.position.set(x, -0.028, 0.1175);
    c.rotation.y = x * 7;
    cheeks.add(c);
  }
  rig.headGroup.add(cheeks);
  const tears = [-1, 1].map((s) => {
    const t = new THREE.Mesh(new THREE.SphereGeometry(0.0052, 8, 8), new THREE.MeshStandardMaterial({ color: '#bfe3fb', roughness: 0.08, metalness: 0.1 }));
    t.userData.side = s;
    t.scale.set(1, 1.5, 0.8);
    rig.headGroup.add(t);
    return t;
  });
  return { hole, teeth, tongue, blush, cheeks, tears };
}

export interface FaceState {
  extras?: Extras;
  jaw: number;
  pink: number;
  /** How far the lips are open while talking */
  say: number;
  /** Where the eyes look and when they go somewhere else */
  eye: { x: number; y: number; toX: number; toY: number; next: number };
  clock: number;
  now: Look;
  browY: number;
  tiltL: number;
  tiltR: number;
}

/** Moves the face towards what the Sim feels */
export function applyFace(
  rig: SimRig,
  state: FaceState | undefined,
  o: { mood: SimEmotionId; asleep: boolean; kind: string; tired: boolean; speaking: number | null; breath: number; dt: number; face?: FaceId; partner?: boolean; blush?: number }
): FaceState {
  const st = state ?? {
    now: { ...LOOKS.happy },
    jaw: 0,
    pink: 0,
    say: 0,
    eye: { x: 0, y: 0, toX: 0, toY: 0, next: 0 },
    clock: Math.random() * 9,
    browY: rig.leftBrow.position.y,
    tiltL: rig.leftBrow.rotation.z,
    tiltR: rig.rightBrow.rotation.z,
  };
  st.clock += o.dt;
  const t = st.clock;
  let face = o.asleep ? undefined : o.face ?? BY_KIND.find(([re]) => re.test(o.kind))?.[1];
  // Good food and hard work change the face only now and then
  if (!o.face && face === 'delight' && Math.sin(t * 0.7) < -0.3) face = undefined;
  let want = LOOKS[o.mood];
  if (o.asleep) want = { smile: 0.1, wide: 0.86, open: 0.84 + 0.14 * Math.max(0, o.breath), tilt: 0, brow: 0, lids: 1 };
  else if (o.face) want = FACES[o.face];
  else if (o.kind === 'argue' || o.kind === 'vent') want = { ...LOOKS.angry, open: 2 };
  else if (o.kind === 'giggle' || o.kind === 'jump') want = { ...LOOKS.excited, open: 2 };
  else if (o.kind === 'cry') want = LOOKS.sad;
  else if (o.kind === 'spy') want = { ...LOOKS.angry, lids: 0.6, skew: 0.006 };
  else if (o.kind === 'stumble') want = { ...LOOKS.stressed, open: 2.4, wide: 0.8, brow: 0.012, lids: 1.2 };
  else if (/^(hug|kiss|slowdance|flirt|care_|dream)/.test(o.kind)) want = LOOKS.romantic;
  else if (face) want = FACES[face];
  if (!o.asleep && /^(argue|vent)$/.test(o.kind) && !o.face) face = 'fury';
  else if (!o.asleep && /^(giggle|jump)$/.test(o.kind)) face = 'laugh';
  const n = st.now;
  const k = 1 - Math.exp(-o.dt * 6);
  n.smile += (want.smile - n.smile) * k;
  n.wide += (want.wide - n.wide) * k;
  n.open += (want.open - n.open) * k;
  n.tilt += (want.tilt - n.tilt) * k;
  n.brow += (want.brow - n.brow) * k;
  n.skew = (n.skew ?? 0) + ((want.skew ?? 0) - (n.skew ?? 0)) * k;
  n.lids += ((o.tired && !o.asleep ? Math.min(want.lids, 0.7) : want.lids) - n.lids) * k;

  const say = o.speaking ?? 0;
  st.say = say;
  rig.feels = st;
  const calm = o.speaking === null;
  const jaw = o.asleep ? 0 : Math.max(calm ? ((face && JAW[face]) ?? (o.kind === 'sing' ? 0.45 + 0.4 * Math.sin(t * 5) : 0)) * (face === 'laugh' ? 0.8 + 0.2 * Math.sin(t * 18) : 1) : 0, face === 'chew' ? Math.max(0, Math.sin(t * 7)) * 0.05 : 0);
  st.jaw += (jaw - st.jaw) * (1 - Math.exp(-o.dt * 10));
  const pink = o.asleep ? 0 : Math.max((face && PINK[face]) ?? 0, o.blush ?? 0);
  st.pink += (pink - st.pink) * (1 - Math.exp(-o.dt * 2));
  if (!st.extras && (st.jaw > 0.04 || st.pink > 0.03 || face === 'weep' || o.kind === 'cry')) st.extras = extras(rig);
  const x = st.extras;
  if (x) {
    const open = st.jaw;
    x.hole.visible = open > 0.06;
    x.hole.scale.set(1.24 * n.wide, Math.max(0.05, open * 1.36), 0.42);
    const mid = -0.0059 * n.smile;
    x.hole.position.set(0, mid, 0.0034);
    x.teeth.visible = open > 0.25 && face !== 'yawn' && face !== 'surprised';
    x.teeth.scale.set(n.wide * 1.2, 1 + 0.4 * open, 1);
    x.teeth.position.set(0, mid + 0.0125 * Math.min(1, open), 0.0074);
    x.tongue.visible = face === 'tongue';
    x.tongue.position.set(0.004, mid - 0.006, 0.0095);
    x.blush.opacity = st.pink;
    x.cheeks.visible = st.pink > 0.02;
    const weeps = !o.asleep && (face === 'weep' || o.kind === 'cry');
    x.tears.forEach((d) => {
      // Rolls down the cheek
      const s = d.userData.side as number;
      const u = (t * 0.55 + (s > 0 ? 0.45 : 0)) % 1;
      d.visible = weeps;
      d.position.set(s * (0.05 + 0.006 * u), 0.002 - 0.072 * u * u, 0.1395 - 0.014 * u * u);
    });
  }
  // The eyes rest on something, then jump to the next thing
  const e = st.eye;
  if ((e.next -= o.dt) <= 0) {
    const shy = face === 'shy' || o.mood === 'sad' || o.mood === 'lonely';
    const far = o.partner && !shy ? 0.25 : face === 'focus' ? 0.35 : 1;
    e.toX = (Math.random() * 2 - 1) * 0.0052 * far;
    e.toY = (Math.random() * 2 - 1) * 0.0022 * far + (face === 'think' ? 0.0036 : shy ? -0.0034 : face === 'focus' ? -0.0022 : 0);
    e.next = o.partner ? 1.2 + Math.random() * 2.4 : 0.6 + Math.random() * 2.6;
  }
  const quick = 1 - Math.exp(-o.dt * 26);
  e.x += (e.toX - e.x) * quick;
  e.y += (e.toY - e.y) * quick;
  for (const g of rig.gaze) g.position.set(e.x, e.y, -Math.abs(e.x) * 0.25);
  // One eye alone, for a wink
  const wink = face === 'wink' && !o.asleep && rig.openEyes.visible;
  rig.openEyes.children[0].visible = !wink;
  rig.closedEyes.children[1].visible = !wink;
  if (wink) rig.closedEyes.visible = true;

  rig.mouth.scale.set(n.wide * (1 - 0.2 * say) * (1 + 0.12 * st.jaw), (calm ? n.open : Math.min(n.open, 1.2)) * (1 + 2.6 * say + 1.5 * st.jaw), 1);
  if (rig.mouth.morphTargetInfluences) rig.mouth.morphTargetInfluences[0] = n.smile / Math.max(1, rig.mouth.scale.y * 0.8);
  rig.leftBrow.rotation.z = st.tiltL + n.tilt;
  rig.rightBrow.rotation.z = st.tiltR - n.tilt;
  rig.leftBrow.position.y = st.browY + n.brow + n.skew + 0.004 * say;
  rig.rightBrow.position.y = st.browY + n.brow + 0.004 * say;
  // The eyes narrow round their own middle
  rig.openEyes.scale.y = n.lids;
  rig.openEyes.position.y = EYE_Y * (1 - n.lids);
  return st;
}
const EYE_Y = 0.018;

const BEARINGS: Record<SimEmotionId, Bearing> = {
  happy: { up: 0.15, tense: 0, bounce: 0.35, sway: 0 },
  excited: { up: 0.5, tense: 0, bounce: 1, sway: 0 },
  confident: { up: 1, tense: 0, bounce: 0.2, sway: 0 },
  romantic: { up: 0.2, tense: 0, bounce: 0.25, sway: 0.8 },
  bored: { up: -0.5, tense: 0, bounce: 0, sway: 0.5 },
  lonely: { up: -0.6, tense: 0, bounce: 0, sway: 0 },
  sad: { up: -1, tense: 0, bounce: 0, sway: 0 },
  stressed: { up: -0.35, tense: 0.6, bounce: 0, sway: 0 },
  angry: { up: 0, tense: 1, bounce: 0, sway: 0 },
};
/** How somebody in this mood and with this character carries themselves */
export function bearingOf(mood: SimEmotionId, traits: TraitId[], energy: number): Bearing {
  const b = { ...BEARINGS[mood] };
  if (traits.includes('lazy')) b.up -= 0.3;
  if (traits.includes('active')) b.bounce += 0.3;
  if (traits.includes('ambitious') || traits.includes('neat')) b.up += 0.2;
  if (traits.includes('clumsy')) b.sway += 0.6;
  if (energy < 25) b.up -= 0.5;
  b.up = Math.max(-1.2, Math.min(1.1, b.up));
  return b;
}
