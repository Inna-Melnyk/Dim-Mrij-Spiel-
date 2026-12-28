import * as THREE from 'three';
import type { SimEmotionId, TraitId } from '../types/game';
import type { SimRig } from './simModel';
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

export interface FaceState {
  now: Look;
  browY: number;
  tiltL: number;
  tiltR: number;
}

/** Moves the face towards what the Sim feels */
export function applyFace(
  rig: SimRig,
  state: FaceState | undefined,
  o: { mood: SimEmotionId; asleep: boolean; kind: string; tired: boolean; speaking: number | null; breath: number; dt: number }
): FaceState {
  const st = state ?? {
    now: { ...LOOKS.happy },
    browY: rig.leftBrow.position.y,
    tiltL: rig.leftBrow.rotation.z,
    tiltR: rig.rightBrow.rotation.z,
  };
  let want = LOOKS[o.mood];
  if (o.asleep) want = { smile: 0.1, wide: 0.86, open: 0.84 + 0.14 * Math.max(0, o.breath), tilt: 0, brow: 0, lids: 1 };
  else if (o.kind === 'argue' || o.kind === 'vent') want = { ...LOOKS.angry, open: 2 };
  else if (o.kind === 'giggle' || o.kind === 'jump') want = { ...LOOKS.excited, open: 2 };
  else if (o.kind === 'cry') want = LOOKS.sad;
  else if (o.kind === 'spy') want = { ...LOOKS.angry, lids: 0.6, skew: 0.006 };
  else if (o.kind === 'stumble') want = { ...LOOKS.stressed, open: 2.4, wide: 0.8, brow: 0.012, lids: 1.2 };
  else if (/^(hug|kiss|slowdance|flirt|care_|dream)/.test(o.kind)) want = LOOKS.romantic;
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
  rig.mouth.scale.set(n.wide * (1 - 0.2 * say), (o.speaking === null ? n.open : Math.min(n.open, 1.2)) * (1 + 2.6 * say), 1);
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
