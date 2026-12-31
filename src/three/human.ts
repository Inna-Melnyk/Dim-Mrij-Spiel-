import * as THREE from 'three';
import type { FacialHairId, HairStyleId, OutfitStyleId, SimAppearance } from '../types/game';
import { beardGeometry, bodyGeometry, darkness, FACE, hairGeometry, headSize, humanKit, isBaby, isChild, mixBody, partGeometry, type FaceMove, type HumanKit } from './humanData';
import { addHat, CLOTHES, type ClothesCut } from './simClothes';
import type { SimRig } from './simModel';

/**
 * A realistic body that follows the joints of the older figure. All activities, seats and things in the
 * hand are measured for that figure, so it stays, unseen, and this one takes over what it does:
 * feet and busy hands go to the same place, everything else turns the same way.
 *
 * Lengths are in "body units" as in simMotion.ts, +z is where the Sim looks.
 */

const V = (x = 0, y = 0, z = 0) => new THREE.Vector3(x, y, z);
const Q = () => new THREE.Quaternion();
const { clamp, smoothstep } = THREE.MathUtils;
const ONE = Q();
const HIP_Y = 0.74;
const LEG = 0.68;
const PALM = 0.075;

const HAIR: Record<HairStyleId, string | null> = {
  short: 'haar_short01', ponytail: 'haar_ponytail01', afro: 'haar_afro01', buzz: 'haar_short04', bald: null,
  bob: 'bob', curly: 'curly', long: 'long', mohawk: 'mohawk', wavy: 'wavy', bun: 'bun', sidepart: 'sidepart', quiff: 'quiff', pixie: 'pixie', lob: 'lob',
  fringe: 'fringe', halfup: 'halfup', braid: 'braid', twinbraids: 'twinbraids', pigtails: 'pigtails', topknot: 'topknot',
};
/** Whose colour a trimming has */
type Tint = 'top' | 'shade' | 'bottom' | 'seam' | 'white' | 'cream' | 'tie' | 'dark' | 'gold' | 'scarf' | 'ruby';
interface Look {
  /** The outer piece, if it is not a plain top */
  outer?: string;
  /** Shirt front under an open jacket */
  under?: Tint;
  /** A band round the waist of a dress */
  band?: Tint;
  trim?: Array<[part: string, tint: Tint]>;
}
/** Collars, buttons, pockets and what else tells one set of clothes from another */
const LOOKS: Record<OutfitStyleId, Look> = {
  casual: { trim: [['bund_kurz', 'shade']] },
  shorts: { trim: [['bund_kurz', 'shade']] },
  skirt: { trim: [['bund_kurz', 'shade']] },
  dress: { trim: [['bund_kurz', 'shade']], band: 'shade' },
  sporty: { trim: [['bund_kurz', 'white'], ['sport', 'white']] },
  overalls: { trim: [['bund_kurz', 'shade'], ['latz', 'bottom'], ['latztasche', 'seam'], ['schnallen', 'gold']] },
  tank: { trim: [['tank', 'white']] },
  sundress: { band: 'shade' },
  gown: { band: 'gold' },
  nightgown: { trim: [['nacht', 'white']] },
  sweater: { trim: [['rippen', 'shade'], ['streif_hell', 'white'], ['streif_dunkel', 'shade']] },
  cozy: { trim: [['rolli', 'cream']] },
  streetwear: { trim: [['kapuze', 'top'], ['schnuere', 'white']] },
  tracksuit: { trim: [['steh', 'top'], ['reiss', 'white']] },
  formal: { trim: [['kragen_hemd', 'top'], ['knoepfe_hemd', 'white'], ['krawatte_hemd', 'tie']] },
  pajama: { trim: [['schlaf', 'white']] },
  suit: { outer: 'jacke', under: 'white', trim: [['kragen_brust', 'white'], ['krawatte_brust', 'tie'], ['revers_jacke', 'shade'], ['taschen_jacke', 'shade'], ['knoepfe_jacke', 'dark'], ['tuch_jacke', 'white']] },
  coat: { outer: 'mantel', under: 'cream', trim: [['revers_mantel', 'shade'], ['knoepfe_mantel', 'dark'], ['schal', 'scarf']] },
  puffer: { outer: 'stepp', trim: [['kragen_stepp', 'top'], ['taschen_stepp', 'shade']] },
};
const BROWS: Record<string, number> = { natural: 1, thick: 9, arched: 2 };

/** How much higher a place at the body is than on the older figure, which has short legs and a big head */
const HIGHER = [[0.7, 0.09, 0], [0.9, 0.09, 0.02], [1.0, 0.08, 0.05], [1.185, 0.1, 0.05], [1.3, 0.1, 0.02], [1.4, 0.065, 0], [1.5, 0.01, -0.01], [1.63, -0.05, 0], [2.2, 0, 0]];
/** ... and, with `k` 2, how much further in front */
function higher(y: number, k: 1 | 2 = 1): number {
  const i = HIGHER.findIndex(([h]) => y < h);
  if (i <= 0) return HIGHER[i === 0 ? 0 : HIGHER.length - 1][k];
  const [a, b] = [HIGHER[i - 1], HIGHER[i]];
  return a[k] + ((b[k] - a[k]) * (y - a[0])) / (b[0] - a[0]);
}

/** Turns a direction and a second axis into a frame */
const _m = new THREE.Matrix4();
const _x = V();
const _y = V();
const _z = V();
function frame(dir: THREE.Vector3, side: THREE.Vector3, out: THREE.Quaternion): THREE.Quaternion {
  _y.copy(dir).normalize();
  _z.crossVectors(side, _y).normalize();
  _x.crossVectors(_y, _z);
  return out.setFromRotationMatrix(_m.makeBasis(_x, _y, _z));
}

/** Where the middle joint of two bones is when the end reaches for a point; moves `end` if it is too far */
const _r = V();
const _p = V();
function bend(from: THREE.Vector3, end: THREE.Vector3, pole: THREE.Vector3, a: number, b: number, mid: THREE.Vector3): void {
  _r.subVectors(end, from);
  const d = clamp(_r.length(), Math.abs(a - b) + 0.02, (a + b) * 0.9985);
  _r.normalize();
  end.copy(from).addScaledVector(_r, d);
  const c = (a * a + d * d - b * b) / (2 * a * d);
  _p.copy(pole).addScaledVector(_r, -pole.dot(_r));
  if (_p.lengthSq() < 1e-10) _p.set(0, 0, 1).addScaledVector(_r, -_r.z);
  _p.normalize();
  mid.copy(from).addScaledVector(_r, a * c).addScaledVector(_p, a * Math.sqrt(Math.max(0, 1 - c * c)));
}

/** Light goes a little way into the skin: the edge of a shadow gets soft and reddish */
/** Which parts of the picture of the beard (cheeks and jaw, lip, chin), how dense on the skin, how long */
const BEARDS: Record<Exclude<FacialHairId, 'none'>, { where: [number, number, number]; skin: number; long: number }> = {
  stubble: { where: [1, 1, 1], skin: 0.42, long: 0 },
  moustache: { where: [0, 1, 0], skin: 0.75, long: 0.007 },
  goatee: { where: [0, 1, 1], skin: 0.75, long: 0.011 },
  beard: { where: [1, 1, 1], skin: 0.8, long: 0.008 },
  fullbeard: { where: [1, 1, 1], skin: 0.88, long: 0.021 },
};
const beardOf = (a: SimAppearance) => (a.facialHair && a.facialHair !== 'none' && !isChild(a) ? BEARDS[a.facialHair] : null);

/** Hair in layers over the skin: every layer keeps only the hairs that are longer */
function beardMaterial(k: HumanKit, b: NonNullable<ReturnType<typeof beardOf>>, color: string): THREE.MeshStandardMaterial {
  const m = new THREE.MeshStandardMaterial({ color: new THREE.Color(color).multiplyScalar(1.15), roughness: 0.62, side: THREE.DoubleSide });
  m.defines = { USE_UV: '' };
  m.onBeforeCompile = (s) => {
    s.uniforms.uBart = { value: k.tex('bart', false) };
    s.uniforms.uWhere = { value: new THREE.Vector3(...b.where) };
    s.uniforms.uLong = { value: b.long };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute float layer;\nuniform float uLong;\nvarying float vLayer;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvLayer = layer;\ntransformed += ( normal * .75 + vec3( 0., -.7, .1 ) * layer ) * layer * uLong + normal * .0006;');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying float vLayer;\nuniform sampler2D uBart;\nuniform vec3 uWhere;')
      .replace(
        '#include <map_fragment>',
        `vec3 there = texture2D( uBart, vUv ).rgb * uWhere;
        float much = max( there.r, max( there.g, there.b ) );
        vec2 cell = vUv * vec2( 620., 620. );
        vec2 id = floor( cell );
        float chance = fract( sin( dot( id, vec2( 12.9898, 78.233 ) ) ) * 43758.5453 );
        vec2 off = fract( cell ) - .5 - ( vec2( chance, fract( chance * 57. ) ) - .5 ) * .5;
        if ( much < .12 || vLayer > much * ( .45 + .55 * chance ) || length( off ) > .62 * ( 1.08 - vLayer * .75 ) ) discard;
        diffuseColor.rgb *= ( .45 + .75 * vLayer ) * ( .8 + .4 * fract( chance * 91. ) );`
      );
  };
  m.customProgramCacheKey = () => 'human-beard';
  return m;
}

function skinMaterial(k: HumanKit, a: SimAppearance, hairColor: string): THREE.MeshPhysicalMaterial {
  const tone = new THREE.Color(a.skinTone);
  const m = new THREE.MeshPhysicalMaterial({
    map: k.tex(`haut_${a.gender === 'male' || isChild(a) || a.ageGroup === 'elder' ? 'mann_' : ''}${darkness(a.skinTone) > 0.5 ? 'dunkel' : 'hell'}`),
    color: tone.clone().multiplyScalar(1 / 0.6),
    roughness: 0.52,
    specularIntensity: 0.5,
    sheen: 0.2,
    sheenRoughness: 0.5,
    sheenColor: new THREE.Color('#ffb8a0'),
  });
  // On dark skin the same lipstick is darker, too
  const lip = new THREE.Color(a.lipColor ?? '#c0716b');
  lip.lerp(tone.clone().multiply(new THREE.Color('#e8a49a')), darkness(a.skinTone) * 0.75);
  // A bald head and the down of a baby
  const bare = a.hairStyle === 'bald';
  const hair = bare ? tone.clone().multiplyScalar(1.04) : new THREE.Color(hairColor).multiplyScalar(0.36);
  const b = beardOf(a);
  const old = a.ageGroup === 'elder' ? 1 : (a.ageGroup ?? 'adult') === 'adult' ? 0.22 : 0;
  if (old) {
    m.bumpMap = k.tex('falten', false);
    m.bumpScale = 0.0045 * old;
  }
  m.onBeforeCompile = (s) => {
    s.uniforms.uLip = { value: lip };
    s.uniforms.uScalp = { value: hair };
    s.uniforms.uBlush = m.userData.blush;
    s.uniforms.uTone = { value: tone };
    s.uniforms.uFalten = { value: k.tex('falten', false) };
    s.uniforms.uSpeck = { value: new THREE.Vector3(a.details?.includes('freckles') ? 0.75 : 0, a.details?.includes('blush') || a.details?.includes('sick') ? 0.6 : isBaby(a) ? 0.4 : 0, a.details?.includes('sick') ? 0.3 : 0) };
    s.uniforms.uBart = { value: k.tex('bart', false) };
    s.uniforms.uWhere = { value: new THREE.Vector3(...(b?.where ?? [0, 0, 0])).multiplyScalar(b?.skin ?? 0) };
    s.uniforms.uStub = { value: new THREE.Color(hairColor).multiplyScalar(0.6) };
    // Lips, skin under the hair, evenness of the limbs, folds
    s.uniforms.uMuch = { value: new THREE.Vector4(isChild(a) ? 0.3 : a.gender === 'male' ? 0.35 : 0.62, bare ? 1 : isBaby(a) ? 0.4 : 0.75, isChild(a) || a.ageGroup === 'teen' ? 0.94 : 0.68, old) };
    s.vertexShader = s.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec2 mask;\nvarying vec2 vMask;\nvarying float vLimb;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvMask = mask;\nvLimb = 1. - smoothstep( 1.1, 1.35, position.y );');
    s.fragmentShader = s.fragmentShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vMask;\nvarying float vLimb;\nuniform vec3 uLip, uScalp, uTone, uWhere, uStub, uSpeck;\nuniform sampler2D uFalten;\nuniform vec4 uMuch;\nuniform sampler2D uBart;\nuniform float uBlush;')
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
        // The picture has red knees and tanned legs: closer to the colour of the face
        diffuseColor.rgb = mix( diffuseColor.rgb, uTone * .96, vLimb * uMuch.z );
        float shade = clamp( dot( sampledDiffuseColor.rgb, vec3( .3, .55, .15 ) ) / .42, .45, 1.35 );
        diffuseColor.rgb = mix( diffuseColor.rgb, uLip * shade, vMask.x * uMuch.x );
        diffuseColor.rgb = mix( diffuseColor.rgb, uScalp * mix( shade, 1., step( .99, uMuch.y ) ), vMask.y * uMuch.y );
        vec3 there = texture2D( uBart, vMapUv ).rgb * uWhere;
        diffuseColor.rgb = mix( diffuseColor.rgb, uStub, max( there.r, max( there.g, there.b ) ) );
        vec3 marks = texture2D( uFalten, vMapUv ).rgb;
        diffuseColor.rgb = mix( diffuseColor.rgb, diffuseColor.rgb * vec3( .95, 1., .84 ) * .94, uSpeck.z );
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( .6, .42, .3 ), marks.g * uSpeck.x );
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( 1.08, .62, .6 ), marks.b * uSpeck.y );
        #ifdef USE_BUMPMAP
          diffuseColor.rgb *= mix( vec3( 1. ), vec3( .82, .7, .66 ), ( 1. - texture2D( bumpMap, vMapUv ).r ) * uMuch.w );
        #endif
        diffuseColor.rgb *= mix( vec3( 1. ), vec3( 1.12, .72, .7 ), uBlush );`
      )
      .replace(
        '#include <lights_physical_pars_fragment>',
        `#include <lights_physical_pars_fragment>
        void RE_Skin( const in IncidentLight l, const in vec3 p, const in vec3 n, const in vec3 v, const in vec3 cn, const in PhysicalMaterial m, inout ReflectedLight r ) {
          RE_Direct_Physical( l, p, n, v, cn, m, r );
          float d = dot( n, l.direction ), w = max( 0., ( d + .3 ) / 1.3 );
          r.directDiffuse += max( 0., w * w - max( 0., d ) ) * l.color * m.diffuseColor * vec3( .75, .26, .14 ) * .3183;
        }
        #undef RE_Direct
        #define RE_Direct RE_Skin`
      );
  };
  m.userData.blush = { value: 0 };
  m.customProgramCacheKey = () => 'human-skin';
  return m;
}

const eyes = new Map<string, THREE.CanvasTexture>();
/** The iris in the colour of the Sim, with the fibres of the picture */
function eyeTexture(k: HumanKit, color: string): THREE.CanvasTexture {
  const known = eyes.get(color);
  if (known) return known;
  const c = document.createElement('canvas');
  c.width = c.height = 512;
  const x = c.getContext('2d')!;
  x.drawImage(k.image('augen'), 0, 0, 512, 512);
  const d = x.getImageData(0, 0, 512, 512);
  const [r, g, b] = new THREE.Color(color).convertLinearToSRGB().toArray();
  for (const [cx, cy] of [[150, 359], [361, 153]])
    for (let py = -62; py <= 62; py++)
      for (let px = -62; px <= 62; px++) {
        const far = Math.hypot(px, py);
        const k = 1 - smoothstep(far, 57, 62);
        if (!k) continue;
        const i = ((cy + py) * 512 + cx + px) * 4;
        const l = Math.pow((d.data[i] * 0.3 + d.data[i + 1] * 0.45 + d.data[i + 2] * 0.25) / 92, 1.25) * (1 - 0.45 * smoothstep(far, 44, 60));
        [r, g, b].forEach((q, a) => (d.data[i + a] = clamp(d.data[i + a] * (1 - k) + q * 255 * l * k, 0, 255)));
      }
  x.putImageData(d, 0, 0);
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 4;
  if (eyes.size > 24) {
    const [old, tex] = eyes.entries().next().value!;
    eyes.delete(old);
    tex.dispose();
  }
  eyes.set(color, t);
  return t;
}

/** The top ends inside the skirt */
function tuck(g: THREE.BufferGeometry, waist: number, shoulder: number): void {
  const p = g.attributes.position;
  const n = g.attributes.normal;
  const inside = (i: number) => p.getY(i) < waist - 0.02 && Math.abs(p.getX(i)) < shoulder * 1.6;
  const old = g.index!;
  const left: number[] = [];
  for (let i = 0; i < old.count; i += 3) {
    const f = [old.getX(i), old.getX(i + 1), old.getX(i + 2)];
    if (!f.every(inside)) left.push(...f);
  }
  g.setIndex(left);
  for (let i = 0; i < p.count; i++) {
    const deep = 0.022 * (1 - smoothstep(p.getY(i), waist - 0.02, waist + 0.045));
    p.setXYZ(i, p.getX(i) - n.getX(i) * deep, p.getY(i), p.getZ(i) - n.getZ(i) * deep);
  }
}

/** The waistband of a skirt: a smooth ring over the line where top and skirt meet */
function waistband(skirt: THREE.BufferGeometry, top: THREE.BufferGeometry, axis: THREE.Vector3): THREE.BufferGeometry {
  const N = 48;
  const s = skirt.attributes.position;
  const t = top.attributes.position;
  const turn = (p: typeof s, i: number) => ((Math.atan2(p.getX(i) - axis.x, p.getZ(i) - axis.z) / (2 * Math.PI) + 1) % 1) * N;
  const far = (p: typeof s, i: number) => Math.hypot(p.getX(i) - axis.x, p.getZ(i) - axis.z);
  const edge = new Array<number>(N).fill(-Infinity);
  for (let i = 0; i < s.count; i++) {
    const b = Math.floor(turn(s, i)) % N;
    edge[b] = Math.max(edge[b], s.getY(i));
  }
  const known = edge.filter(Number.isFinite);
  const high = known.reduce((x, y) => x + y, 0) / known.length;
  let wide = new Array<number>(N).fill(0);
  const near = new Array<number>(N).fill(0);
  const many = new Array<number>(N).fill(0);
  const best = new Array<number>(N).fill(Infinity);
  for (let i = 0; i < s.count; i++) {
    const off = Math.abs(s.getY(i) - high + 0.01);
    const at = turn(s, i);
    for (let b = 0; b < N; b++) {
      const gap = Math.abs(((at - b + N * 1.5) % N) - N / 2);
      if (gap < 1.5 && off < 0.015) {
        wide[b] += far(s, i);
        many[b]++;
      }
      if (gap + off * 60 < best[b]) {
        best[b] = gap + off * 60;
        near[b] = i;
      }
    }
  }
  wide = wide.map((w, b) => (many[b] ? w / many[b] : 0));
  const index = top.index!;
  for (let k = 0; k < index.count; k++) {
    const i = index.getX(k);
    // Arms hang beside the waist in no body, but the sleeves are part of the same cloth
    if (Math.abs(t.getY(i) - high) > 0.012 || far(t, i) > 0.24) continue;
    const at = Math.round(turn(t, i)) % N;
    wide[at] = Math.max(wide[at], far(t, i));
  }
  for (let r = 0; r < 3; r++) wide = wide.map((w, b) => Math.max(w, (wide[(b + 1) % N] + wide[(b + N - 1) % N]) / 2));
  for (let r = 0; r < 2; r++) wide = wide.map((w, b) => (2 * w + wide[(b + 1) % N] + wide[(b + N - 1) % N]) / 4);
  // Nothing of the skirt looks out above
  for (let i = 0; i < s.count; i++) if (s.getY(i) > high) s.setY(i, high);
  // From inside over the upper edge, down, and back in
  const cut: [number, number][] = [[-0.014, 0.009], [0.002, 0.011], [0.004, 0.009], [0.007, -0.008], [0.01, -0.02], [-0.006, -0.025]];
  const pos: number[] = [];
  const uv: number[] = [];
  const si: number[] = [];
  const sw: number[] = [];
  const tri: number[] = [];
  const bones = skirt.attributes.skinIndex;
  const pull = skirt.attributes.skinWeight;
  for (let b = 0; b <= N; b++) {
    const c = b % N;
    const w = (c / N) * 2 * Math.PI;
    cut.forEach(([out, up], j) => {
      pos.push(axis.x + Math.sin(w) * (wide[c] + out), high + up, axis.z + Math.cos(w) * (wide[c] + out));
      uv.push((b / N) * 1.6, j * 0.02);
      for (let q = 0; q < 4; q++) {
        si.push(bones.getComponent(near[c], q));
        sw.push(pull.getComponent(near[c], q));
      }
      if (b < N && j + 1 < cut.length) {
        const i = b * cut.length + j;
        tri.push(i, i + 1, i + cut.length, i + 1, i + cut.length + 1, i + cut.length);
      }
    });
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2));
  g.setAttribute('skinIndex', new THREE.Uint16BufferAttribute(si, 4));
  g.setAttribute('skinWeight', new THREE.Float32BufferAttribute(sw, 4));
  g.setIndex(tri);
  g.computeVertexNormals();
  // Where the ring closes
  const n = g.attributes.normal;
  for (let j = 0; j < cut.length; j++) {
    const z = N * cut.length + j;
    const v = new THREE.Vector3().fromBufferAttribute(n, j).add(new THREE.Vector3().fromBufferAttribute(n, z)).normalize();
    n.setXYZ(j, v.x, v.y, v.z);
    n.setXYZ(z, v.x, v.y, v.z);
  }
  return g;
}

/** Moves its bones whenever the scene brings its matrices up to date, whoever moved the older figure */
class Follower extends THREE.Group {
  follow: () => void = () => {};
  override updateMatrixWorld(force?: boolean): void {
    let o: THREE.Object3D | null = this;
    while (o?.visible) o = o.parent;
    if (!o) this.follow();
    super.updateMatrixWorld(force);
  }
}

/** Puts the realistic body into a finished older figure. `null`: not for this Sim */
export function addHuman(rig: SimRig, whose: SimAppearance, trimester: number, mats: { top: THREE.Material; bottom: THREE.Material }): void {
  const k = humanKit()!;
  // Hair turns grey with the years
  const a = whose.ageGroup === 'elder' ? { ...whose, hairColor: `#${new THREE.Color(whose.hairColor).lerp(new THREE.Color('#c4c2be'), 0.6).getHexString()}` } : whose;
  const baby = isBaby(a);
  // The older figure stays for its joints only: nothing of it is drawn
  const things = new Set<THREE.Object3D>([rig.babyBottle, rig.heldIngredients, rig.heldPlate]);
  const hide = (o: THREE.Object3D) => {
    if (things.has(o)) return;
    if (o instanceof THREE.Mesh) o.layers.disableAll();
    o.children.forEach(hide);
  };
  hide(rig.bodyGroup);

  const body = mixBody(k, a, trimester);
  const cut: ClothesCut = baby ? { sleeve: 2, leg: 2 } : CLOTHES[a.outfitStyle] ?? CLOTHES.casual;
  const joint: Record<string, THREE.Vector3> = {};
  k.head.knochen.forEach((n, i) => (joint[n] = V(body.joints[i * 3], body.joints[i * 3 + 1], body.joints[i * 3 + 2])));

  // ---- Skeleton: every bone lies directly in the figure and is placed as a whole ----
  const figure = new Follower();
  figure.name = 'human';
  const names = [...k.head.knochen];
  const bones = names.map((n) => {
    const b = new THREE.Bone();
    b.name = n;
    b.position.copy(joint[n]);
    figure.add(b);
    return b;
  });
  const eyeGeo = partGeometry(k, body, 'augen', false);
  {
    // The eyes turn round their own middle
    const p = eyeGeo.attributes.position;
    const at = eyeGeo.attributes.skinIndex;
    for (const s of [1, -1]) {
      const box = new THREE.Box3();
      for (let i = 0; i < p.count; i++) if (p.getX(i) * s > 0) box.expandByPoint(_p.fromBufferAttribute(p, i));
      const n = s > 0 ? 'eye_l' : 'eye_r';
      joint[n] = box.getCenter(V());
      for (let i = 0; i < p.count; i++) if (p.getX(i) * s > 0) at.setX(i, names.length);
      const b = new THREE.Bone();
      b.name = n;
      b.position.copy(joint[n]);
      figure.add(b);
      bones.push(b);
      names.push(n);
    }
  }
  const skeleton = new THREE.Skeleton(bones, bones.map((b) => new THREE.Matrix4().makeTranslation(-b.position.x, -b.position.y, -b.position.z)));
  const bone = Object.fromEntries(bones.map((b) => [b.name, b])) as Record<string, THREE.Bone>;

  // ---- What can be seen ----
  const still = new THREE.Matrix4();
  const put = (g: THREE.BufferGeometry, m: THREE.Material, shadow = true) => {
    const mesh = new THREE.SkinnedMesh(g, m);
    mesh.bind(skeleton, still);
    // Large enough for every pose, so that nobody has to measure it; out of the picture nothing is drawn
    mesh.boundingSphere = new THREE.Sphere(V(0, 0.85, 0), 1.5);
    mesh.castShadow = shadow;
    mesh.receiveShadow = true;
    figure.add(mesh);
    return mesh;
  };
  // Hair that stands up does not fit under a hat
  const covered = (a.hat ?? (a.accessory === 'hat' ? 'hat' : 'none')) !== 'none' && a.hat !== 'veil';
  const FLAT: Partial<Record<HairStyleId, HairStyleId>> = { topknot: 'ponytail', mohawk: 'buzz', quiff: 'short', afro: 'curly' };
  const style = (covered && FLAT[a.hairStyle]) || a.hairStyle;
  const hairName = baby ? null : HAIR[style] === undefined ? 'bob' : HAIR[style];
  const skin = skinMaterial(k, a, a.hairColor);
  const { face: faceGeo, rest: restGeo, restIndex, v } = bodyGeometry(k, body, hairName ?? 'haar_short04');
  const face = put(faceGeo, skin);
  const rest = put(restGeo, skin);
  const eye = put(eyeGeo, new THREE.MeshPhysicalMaterial({ map: eyeTexture(k, a.eyeColor ?? '#3b82f6'), roughness: 0.16, clearcoat: 1, clearcoatRoughness: 0.05 }), false);
  eye.receiveShadow = true;
  const soft = (map: THREE.Texture, color: string) =>
    new THREE.MeshStandardMaterial({ map, color, roughness: 0.8, transparent: true, depthWrite: false, side: THREE.DoubleSide });
  const brow = put(partGeometry(k, body, `braue_${BROWS[a.eyebrowStyle ?? 'natural'] ?? 1}`, true), soft(k.tex(`braue_${BROWS[a.eyebrowStyle ?? 'natural'] ?? 1}`), a.hairColor), false);
  const lash = put(partGeometry(k, body, 'wimpern', true), soft(k.tex('wimpern'), '#ffffff'), false);
  const teeth = put(partGeometry(k, body, 'zaehne', true), new THREE.MeshPhysicalMaterial({ map: k.tex('zaehne'), roughness: 0.3, clearcoat: 0.4 }), false);
  teeth.visible = false;
  const moving = [face, brow, lash, teeth];
  const beard = beardOf(a);
  if (beard?.long) moving.push(put(beardGeometry(k, body, beard.long > 0.015 ? 16 : 10), beardMaterial(k, beard, a.hairColor), false));
  // From further away nobody sees lashes and single hairs
  let far = false;
  face.onBeforeRender = (_r, _s, camera) => {
    if (!(camera instanceof THREE.PerspectiveCamera)) return;
    const e = camera.matrixWorld.elements;
    const w = face.matrixWorld.elements;
    far = Math.hypot(e[12] - w[12], e[13] - w[13], e[14] - w[14]) * Math.tan((camera.fov * Math.PI) / 360) > 3.2;
  };
  let tips: THREE.SkinnedMesh | null = null;
  let strands: THREE.BufferGeometry | null = null;
  if (hairName) {
    const own = hairName in k.head.haare;
    const map = k.tex(own ? 'haar_neu' : hairName);
    const color = new THREE.Color(a.hairColor).multiplyScalar(2.1);
    const g = own ? hairGeometry(k, body, hairName) : partGeometry(k, body, hairName, false);
    strands = g;
    const hair = new THREE.MeshPhysicalMaterial({ map, color, alphaTest: 0.45, side: THREE.DoubleSide, roughness: 0.5, sheen: 0.35, sheenRoughness: 0.35, sheenColor: new THREE.Color(a.hairColor).lerp(new THREE.Color('#ffffff'), 0.35) });
    const locks = new THREE.MeshStandardMaterial({ map, color, transparent: true, depthWrite: false, side: THREE.DoubleSide, roughness: 0.55 });
    if (own)
      for (const m of [hair, locks]) {
        // Strands have no wrong side: light falls on both as on the round head
        m.onBeforeCompile = (s) => {
          s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', THREE.ShaderChunk.normal_fragment_begin.replace('gl_FrontFacing ? 1.0 : - 1.0', '1.0'));
        };
        m.customProgramCacheKey = () => 'human-strands';
      }
    put(g, hair);
    // The tips: a second, soft pass over the dense hair
    tips = put(g, locks, false);
    tips.renderOrder = 1;
  }

  // ---- Clothes ----
  const cloth = (m: THREE.Material) => {
    const c = m.clone() as THREE.MeshPhysicalMaterial;
    c.side = THREE.DoubleSide;
    c.sheen = 0.2;
    return c;
  };
  const top = cloth(mats.top);
  const bottom = baby ? top : cloth(mats.bottom);
  const woman = a.gender !== 'male' && !isChild(a) && a.ageGroup !== 'teen';
  const falls = { hips: joint.thigh_l.y, shoulder: joint.upperarm_l.y, half: joint.upperarm_l.x };
  const wear = (name: string, m: THREE.Material, push = 0) => {
    const jacket = name === 'jacke' || name === 'mantel' || name === 'stepp';
    const top = name.startsWith('hemd') || jacket;
    const long = name === 'rock' || name === 'robe';
    // Quilts and stiff cloth keep their shape
    const even = name === 'stepp' ? 3 : top ? (woman ? 14 : 60) : long ? 20 : 8;
    return { name, mesh: put(partGeometry(k, body, name, false, push, name === 'stiefel' ? undefined : { ...falls, top, even }), m) };
  };
  const legs = cut.leg === 2 ? 'hose' : cut.leg === 1 || cut.hem === undefined ? 'shorts' : null;
  const look: Look = baby ? {} : LOOKS[a.outfitStyle] ?? {};
  const tints = new Map<Tint, THREE.Material>();
  const tint = (t: Tint): THREE.Material => {
    if (t === 'top') return top;
    if (t === 'bottom') return bottom;
    let m = tints.get(t) as THREE.MeshPhysicalMaterial | undefined;
    if (!m) {
      m = cloth(mats.top);
      m.map = null;
      const from = new THREE.Color(t === 'seam' ? a.bottomColor : a.topColor);
      const l = from.getHSL({ h: 0, s: 0, l: 0 }).l;
      if (t === 'shade' || t === 'seam') m.color.copy(from.offsetHSL(0, 0, l > 0.3 ? -0.09 : 0.09));
      else m.color.set({ white: '#f8fafc', cream: '#efe3cf', tie: '#0f5f66', dark: '#1b1f27', gold: '#e3b34a', scarf: l > 0.5 ? '#a32626' : '#ead0a4', ruby: '#d0123f' }[t]);
      if (t === 'gold') Object.assign(m, { metalness: 0.8, roughness: 0.3 });
      tints.set(t, m);
    }
    return m;
  };
  const push = (woman ? 0.002 : 0.005) + (look.outer ? 0 : (cut.bulk ?? 0) * 0.06);
  const dry = [wear(look.outer ?? ['hemd_ohne', 'hemd_kurz', 'hemd_lang'][cut.sleeve], top, push)];
  if (!look.outer && cut.hem !== undefined && cut.leg === 0) tuck(dry[0].mesh.geometry, joint.spine_01.y, joint.upperarm_l.x);
  if (legs) dry.push(wear(legs, bottom));
  if (cut.hem !== undefined && cut.leg === 0) dry.push(wear(cut.hem < 0.3 ? 'robe' : 'rock', cut.ownSkirt ? bottom : top));
  if ((cut.ownSkirt || look.band) && cut.hem !== undefined && cut.leg === 0) {
    const skirt = dry[dry.length - 1].mesh;
    skirt.add(put(waistband(skirt.geometry, dry[0].mesh.geometry, joint.spine_01), cut.ownSkirt ? bottom : tint(look.band!)));
  }
  if (look.under) {
    // Only its front shows; behind it would come through the jacket
    const shirt = wear('hemd_brust', tint(look.under), push - 0.006);
    const p = shirt.mesh.geometry.attributes.position;
    const old = shirt.mesh.geometry.index!;
    const left: number[] = [];
    for (let i = 0; i < old.count; i += 3) {
      const f = [old.getX(i), old.getX(i + 1), old.getX(i + 2)];
      if (f.some((j) => p.getZ(j) > joint.upperarm_l.z)) left.push(...f);
    }
    shirt.mesh.geometry.setIndex(left);
    dry.push(shirt);
  }
  if (cut.boots && !baby) dry.push(wear('stiefel', new THREE.MeshStandardMaterial({ color: a.shoeColor, roughness: 0.6, side: THREE.DoubleSide })));
  // Trousers end under the top and in the boots: what nobody sees cannot look out either
  const trousers = dry.find((c) => c.name === 'hose' || c.name === 'shorts');
  if (trousers) {
    const g = dry[0].mesh.geometry.attributes.position;
    let hem = Infinity;
    for (let i = 0; i < g.count; i++) if (Math.abs(g.getX(i)) < falls.half * 0.8) hem = Math.min(hem, g.getY(i));
    const shaft = dry.find((c) => c.name === 'stiefel')?.mesh.geometry;
    shaft?.computeBoundingBox();
    const low = shaft ? shaft.boundingBox!.max.y - 0.012 : -1;
    const legs = trousers.mesh.geometry;
    const p = legs.attributes.position;
    if (shaft)
      // Tucked into the boot: narrower than its upper edge
      for (let i = 0; i < p.count; i++) {
        const s = p.getX(i) > 0 ? 'l' : 'r';
        const y = p.getY(i);
        if (y > low + 0.09) continue;
        const [up, down] = [joint[`calf_${s}`], joint[`foot_${s}`]];
        const f = clamp((up.y - y) / (up.y - down.y), 0, 1);
        const [cx, cz] = [up.x + (down.x - up.x) * f, up.z + (down.z - up.z) * f];
        const by = 1 - 0.36 * (1 - smoothstep(y, low + 0.015, low + 0.09));
        p.setX(i, cx + (p.getX(i) - cx) * by);
        p.setZ(i, cz + (p.getZ(i) - cz) * by);
      }
    const old = legs.index!;
    const left: number[] = [];
    for (let i = 0; i < old.count; i += 3) {
      const f = [old.getX(i), old.getX(i + 1), old.getX(i + 2)];
      if (!f.every((q) => p.getY(q) > hem + 0.028) && !f.every((q) => p.getY(q) < low - 0.03)) left.push(...f);
    }
    legs.setIndex(left);
  }
  // Trimmings lie on the finished cloth and follow its points
  const cloths = new Map(dry.map((c) => [c.name, c.mesh.geometry.userData.points as Float32Array]));
  const jewels: Array<[string, Tint]> = [];
  if (a.details?.includes('necklace') && !baby && !look.outer && !['cozy', 'formal'].includes(a.outfitStyle)) {
    const on = ['ohne', 'kurz', 'lang'][cut.sleeve];
    jewels.push([`kette_${on}`, 'gold'], [`stein_${on}`, 'ruby']);
  }
  for (const [part, t] of [...(look.trim ?? []), ...jewels]) {
    let on = cloths.get(k.head.teile[part].auf!);
    // The scarf lies on the shirt nobody sees under the coat
    if (!on) cloths.set(k.head.teile[part].auf!, (on = partGeometry(k, body, k.head.teile[part].auf!, false, 0.016, { ...falls, top: true, even: 14 }).userData.points as Float32Array));
    const mesh = put(partGeometry(k, body, part, false, 0, undefined, on), tint(t), false);
    dry.push({ name: part, mesh });
  }
  let wet: typeof dry | null = null;
  const shoeHead = k.head.teile.schuhe;
  const shoes = put(
    partGeometry(k, body, 'schuhe', false),
    baby ? top : new THREE.MeshStandardMaterial({ map: k.tex('schuhe'), color: new THREE.Color(a.shoeColor).multiplyScalar(1.8), normalMap: k.tex('schuhe_relief', false), roughness: 0.55 })
  );
  let sole = Infinity;
  {
    const p = shoes.geometry.attributes.position;
    for (let i = 0; i < p.count; i++) sole = Math.min(sole, p.getY(i));
  }
  if (legs === 'hose' && !cut.boots && !baby) {
    // The upper edge of the shoe stays inside the trousers
    const p = dry[1].mesh.geometry.attributes.position;
    let hem = Infinity;
    for (let i = 0; i < p.count; i++) hem = Math.min(hem, p.getY(i));
    hem += (0.03 * joint.head.y) / 1.5;
    const q = shoes.geometry.attributes.position;
    const old = shoes.geometry.index!;
    const left: number[] = [];
    for (let i = 0; i < old.count; i += 3) {
      const f = [old.getX(i), old.getX(i + 1), old.getX(i + 2)];
      if (!f.every((j) => q.getY(j) > hem)) left.push(...f);
    }
    shoes.geometry.setIndex(left);
  }
  let bathing = false;
  let feet: 'shoes' | 'bare' | 'hidden' = 'shoes';
  /** Everybody always wears something: the trunk from the thighs to the chest is never drawn */
  const plain = k.get(k.head.basis);
  const trunk = (i: number) => plain[i * 3 + 1] > 6900 && plain[i * 3 + 1] < 12250 && Math.abs(plain[i * 3]) < 1900;
  /** Skin under cloth and in shoes is not drawn */
  const uncover = () => {
    const gone = new Uint8Array(k.head.koerper.punkte);
    for (const c of bathing && wet ? wet : dry) {
      const weg = k.head.teile[c.name].weg;
      if (weg) for (const i of k.get(weg)) gone[i] = 1;
    }
    for (let i = 0; i < gone.length; i++) if (trunk(i)) gone[i] = 1;
    if (feet !== 'bare') for (const i of k.get(shoeHead.weg!)) gone[i] = 1;
    const left: number[] = [];
    for (let i = 0; i < restIndex.length; i += 3)
      if (!(gone[v[restIndex[i]]] && gone[v[restIndex[i + 1]]] && gone[v[restIndex[i + 2]]])) left.push(restIndex[i], restIndex[i + 1], restIndex[i + 2]);
    restGeo.setIndex(new THREE.BufferAttribute(new Uint16Array(left), 1));
    shoes.visible = feet === 'shoes';
    for (const c of dry) c.mesh.visible = !bathing;
    for (const c of wet ?? []) c.mesh.visible = bathing;
  };
  uncover();
  const oldFootwear = rig.footwear;
  const oldSwimwear = rig.swimwear;
  rig.footwear = (kind) => {
    oldFootwear(kind);
    if (kind === feet) return;
    feet = kind;
    uncover();
  };
  rig.swimwear = (on) => {
    oldSwimwear(on);
    if (on === bathing) return;
    bathing = on;
    if (on) wet ??= [wear('hemd_ohne', top), wear('shorts', legs ? bottom : top)];
    uncover();
  };

  // ---- Hats and glasses were made for the bigger head of the older figure ----
  const hat = a.hat ?? (a.accessory === 'hat' ? 'hat' : 'none');
  if (hat !== 'none') {
    const g = new THREE.Group();
    addHat(g, hat, hat === 'hat' ? '#0f766e' : a.topColor, (color) => {
      const m = (mats.top as THREE.MeshPhysicalMaterial).clone();
      m.map = null;
      m.color.set(color);
      return m;
    });
    const box = new THREE.Box3().setFromBufferAttribute(faceGeo.attributes.position as THREE.BufferAttribute);
    const [wide, deep] = headSize(k, body);
    // Hair needs a little room
    const room = hairName === 'curly' ? 1.12 : hairName ? 1 : 0.93;
    const [w, h, d] = hat === 'hat' ? [0.6, 0.66, 0.68] : hat === 'veil' ? [0.6, 0.68, 0.72] : hat === 'cap' ? [0.6, 0.71, 0.73] : [0.575, 0.68, 0.695];
    g.scale.set(w * wide * room, h * deep, d * deep * room);
    g.position.set(0, box.max.y + 0.012 * deep - (hat === 'hat' ? 0.19 : hat === 'veil' ? 0.176 : 0.2) * h * deep, joint.head.z + (hat === 'veil' ? 0.03 : 0.022)).sub(joint.head);
    bone.head.add(g);
    if (strands && hat !== 'veil') {
      // What lies under the hat is pressed flat against its inside: middle, size and tilt of the crown as in addHat
      const [cy, cz, rx, ry, rz, tilt] = hat === 'cap' ? [0.048, -0.004, 0.154, 0.143, 0.162, -0.12] : hat === 'beanie' ? [0.062, -0.012, 0.155, 0.156, 0.161, -0.2] : [0.09, -0.005, 0.135, 0.15, 0.135, -0.1];
      const p = strands.attributes.position;
      const o = V();
      const turn = new THREE.Euler(tilt, 0, 0);
      const back = new THREE.Euler(-tilt, 0, 0);
      const off = V(0, cy, cz);
      const base = joint.head.clone().add(g.position);
      for (let i = 0; i < p.count; i++) {
        o.fromBufferAttribute(p, i).sub(base).divide(g.scale).sub(off).applyEuler(back);
        if (o.y < 0) continue;
        const out = Math.hypot(o.x / rx, o.y / ry, o.z / rz);
        // Softly at the rim, so that the hair below it does not jump
        const most = 0.95 + 0.25 * (1 - smoothstep(o.y, 0, 0.02));
        if (out <= most) continue;
        o.multiplyScalar(most / out).applyEuler(turn).add(off).multiply(g.scale).add(base);
        p.setXYZ(i, o.x, o.y, o.z);
      }
      p.needsUpdate = true;
    }
  }

  // Glasses and tears keep their places relative to the eyes
  const mid = joint.eye_l.clone().add(joint.eye_r).multiplyScalar(0.5);
  const small = joint.eye_l.distanceTo(joint.eye_r) / 0.092;
  const mask = new THREE.Group();
  mask.scale.set(small, small, small * 0.9);
  mask.position.copy(mid).sub(joint.head).add(V(0, -0.018 * small, 0.012 - 0.125 * small * 0.9));
  bone.head.add(mask);
  const specs = rig.headGroup.getObjectByName('glasses');
  if (specs) {
    specs.traverse((o) => o.layers.enable(0));
    mask.add(specs);
  }

  // Earrings, a flower in the hair, a mole
  const spot = (x: number, y: number, better: (px: number, py: number, pz: number) => number) => {
    let best = -Infinity;
    const o = V();
    for (let i = 0; i < k.head.koerper.punkte; i++) {
      const [px, py, pz] = [plain[i * 3] * 1e-4, plain[i * 3 + 1] * 1e-4, plain[i * 3 + 2] * 1e-4];
      if (py < 1.4 || px * x < 0 || Math.abs(py - y) > 0.006) continue;
      const b = better(px, py, pz);
      if (b > best) {
        best = b;
        o.fromArray(body.p, i * 3);
      }
    }
    return o.sub(joint.head);
  };
  if (a.details?.includes('earrings'))
    for (const s of [1, -1]) {
      const drop = new THREE.Mesh(new THREE.TorusGeometry(0.0085, 0.0014, 8, 20), tint('gold'));
      drop.position.copy(spot(s, 1.462, (px) => Math.abs(px))).add(V(s * 0.001, -0.009, 0));
      drop.rotation.y = Math.PI / 2;
      bone.head.add(drop);
    }
  const bloom = rig.headGroup.getObjectByName('flower');
  if (bloom) {
    bloom.traverse((o) => o.layers.enable(0));
    bloom.position.copy(spot(1, 1.54, (px, _, pz) => px - Math.abs(pz - 0.07) * 2)).add(V(0.014, 0, 0));
    bloom.rotation.set(-0.2, 1.1, 0);
    bone.head.add(bloom);
  }
  if (a.details?.includes('mole')) {
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0016, 8, 6), new THREE.MeshStandardMaterial({ color: '#3f2a20', roughness: 0.7 }));
    dot.position.copy(spot(1, 1.437, (px, _, pz) => (pz > 0.05 ? -Math.abs(px - 0.03) : -9)));
    bone.head.add(dot);
  }

  // How far this body is from the one the table HIGHER was made for
  const apart = [joint.thigh_l.y - 0.825, joint.upperarm_l.y - 1.262, mid.y - 1.491];
  const above = (y: number) => higher(y) + (y < 1.185 ? THREE.MathUtils.lerp(apart[0], apart[1], smoothstep(y, 0.7, 1.185)) : THREE.MathUtils.lerp(apart[1], apart[2], smoothstep(y, 1.185, 1.42)));
  const before = (y: number) => higher(y, 2) + smoothstep(y, 1.25, 1.4) * Math.max(0, mid.z - 0.11);
  /** The moves of the face are made for the eyes and mouth of a grown woman */
  const larger = joint.eye_l.distanceTo(joint.eye_r) / 0.0569;

  // ---- Following ----
  const at = Object.fromEntries(names.map((n) => [n, { p: V(), q: Q() }])) as Record<string, { p: THREE.Vector3; q: THREE.Quaternion }>;
  const len = (x: string, y: string) => joint[x].distanceTo(joint[y]);
  const hips = joint.thigh_l.clone().add(joint.thigh_r).multiplyScalar(0.5);
  const lift = { shoes: -sole, bare: 0, hidden: 0 };
  interface Side {
    s: string;
    hip: THREE.Group;
    knee: THREE.Group;
    foot: THREE.Group;
    arm: THREE.Group;
    elbow: THREE.Group;
    legA: number;
    legB: number;
    armA: number;
    armB: number;
    restLeg: [THREE.Quaternion, THREE.Quaternion];
    restArm: [THREE.Quaternion, THREE.Quaternion];
    curl: Array<{ n: string; from: string; axis: THREE.Vector3; much: number; close: THREE.Quaternion | null }>;
    out: 1 | -1;
    busy: number;
    own: number;
    grip: number;
  }
  const RIGHT = V(1, 0, 0);
  const sides: Side[] = (['r', 'l'] as const).map((s, i) => {
    const j = (n: string) => joint[`${n}_${s}`];
    const dir = (x: string, y: string) => j(y).clone().sub(j(x)).normalize();
    const hinge = dir('upperarm', 'lowerarm').cross(dir('lowerarm', 'hand')).normalize();
    const out = i ? 1 : -1;
    const across = j('index_01').clone().sub(j('pinky_01')).normalize();
    const curl: Side['curl'] = [];
    // The body model spreads its fingers: at ease they lie side by side
    const middle = dir('middle_01', 'middle_03');
    const together = (f: string) => {
      const own = dir(`${f}_01`, `${f}_03`);
      return Q().setFromUnitVectors(own, own.clone().lerp(middle, 0.97).normalize());
    };
    for (const f of ['index', 'middle', 'ring', 'pinky', 'thumb'])
      for (const n of [1, 2, 3])
        curl.push({ n: `${f}_0${n}_${s}`, from: n === 1 ? `hand_${s}` : `${f}_0${n - 1}_${s}`, axis: across.clone().multiplyScalar(-out), much: f === 'thumb' ? 0.35 : 1, close: n === 1 && f !== 'thumb' ? together(f) : null });
    return {
      s,
      hip: i ? rig.rightLeg : rig.leftLeg,
      knee: i ? rig.rightKnee : rig.leftKnee,
      foot: i ? rig.rightFoot : rig.leftFoot,
      arm: i ? rig.rightArm : rig.leftArm,
      elbow: i ? rig.rightElbow : rig.leftElbow,
      legA: len(`thigh_${s}`, `calf_${s}`),
      legB: len(`calf_${s}`, `foot_${s}`),
      armA: len(`upperarm_${s}`, `lowerarm_${s}`),
      armB: len(`lowerarm_${s}`, `hand_${s}`),
      restLeg: [frame(dir('thigh', 'calf'), RIGHT, Q()).invert(), frame(dir('calf', 'foot'), RIGHT, Q()).invert()],
      restArm: [frame(dir('upperarm', 'lowerarm'), hinge, Q()).invert(), frame(dir('lowerarm', 'hand'), hinge, Q()).invert()],
      curl,
      out,
      busy: 0,
      own: 0,
      grip: 0,
    };
  });
  /** Position of a bone from the one it hangs on */
  const hang = (n: string, from: string) => at[n].p.copy(joint[n]).sub(joint[from]).applyQuaternion(at[from].q).add(at[from].p);

  const [qs, qa, qb, qh, q1] = [Q(), Q(), Q(), Q(), Q()];
  const [a0, a1, a2, b0, b1, b2, pole, d1, d2, side, goal] = Array.from({ length: 11 }, () => V());
  let then = 0;
  const bases = new WeakMap<THREE.Object3D, THREE.Vector3>();
  /** Something held moves along with the real hand */
  const shift = (o: THREE.Object3D, by: THREE.Vector3) => {
    let b = bases.get(o);
    if (!b) bases.set(o, (b = o.position.clone()));
    o.position.copy(b).add(by);
    o.updateMatrix();
  };
  figure.follow = () => {
    const now = performance.now();
    // The first time everything is in its place at once
    const dt = then ? Math.min(0.1, (now - then) / 1000) : 9;
    then = now;
    const up = lift[feet];
    qs.copy(rig.spine.quaternion);

    // Legs of the older figure: where the ankles are, and how far the body stands above them
    let stands = -1;
    const old = sides.map((o) => {
      const hip = o.hip.position;
      const knee = V(0, -0.35, 0).applyQuaternion(o.hip.quaternion).add(hip);
      const qk = o.hip.quaternion.clone().multiply(o.knee.quaternion);
      const ankle = V(0, -0.33, 0).applyQuaternion(qk).add(knee);
      stands = Math.max(stands, (hip.y - ankle.y) / LEG);
      return { hip, knee, ankle, qk, qf: qk.clone().multiply(o.foot.quaternion) };
    });
    // Real legs are longer: standing the hips are higher, sitting they are where the seat is
    const rise = (hips.y + up - HIP_Y) * smoothstep(stands, 0.74, 1);
    const pel = at.pelvis;
    pel.q.copy(ONE).slerp(qs, 0.16);
    d1.set(0, HIP_Y + rise, 0);
    pel.p.copy(joint.pelvis).sub(hips).applyQuaternion(pel.q).add(d1);
    sides.forEach((o, i) => {
      const [T, C, F, B] = [at[`thigh_${o.s}`], at[`calf_${o.s}`], at[`foot_${o.s}`], at[`ball_${o.s}`]];
      const w = old[i];
      T.p.copy(joint[`thigh_${o.s}`]).sub(joint.pelvis).applyQuaternion(pel.q).add(pel.p);
      const an = joint[`foot_${o.s}`];
      F.p.set(0, an.y + up - 0.061, -0.012).applyQuaternion(w.qf).add(w.ankle);
      pole.copy(w.hip).add(w.ankle).multiplyScalar(-0.5).add(w.knee);
      pole.add(d2.set(0, 0, 0.06).applyQuaternion(w.qk)).add(d2.set(0, 0, 0.03).applyQuaternion(o.hip.quaternion));
      bend(T.p, F.p, pole, o.legA, o.legB, C.p);
      d1.subVectors(C.p, T.p).normalize();
      side.crossVectors(d1, pole).negate().normalize();
      T.q.copy(frame(d1, side, q1)).multiply(o.restLeg[0]);
      d2.subVectors(F.p, C.p).normalize();
      C.q.copy(frame(d2, side, q1)).multiply(o.restLeg[1]);
      F.q.copy(w.qf);
      hang(`ball_${o.s}`, `foot_${o.s}`);
      // The toes stay on the floor while the heel comes up
      d1.set(0, 0, 1).applyQuaternion(w.qf);
      const heel = clamp(-d1.y, 0, 0.8) * smoothstep(stands, 0.8, 0.95);
      B.q.copy(F.q).multiply(q1.setFromAxisAngle(RIGHT, -Math.asin(heel) * 0.85));
    });

    // Back: the bend is spread over all of its bones
    for (const [n, from, much] of [['spine_01', 'pelvis', 0.4], ['spine_02', 'spine_01', 0.72], ['spine_03', 'spine_02', 1], ['neck_01', 'spine_03', 1], ['head', 'neck_01', 1]] as const) {
      hang(n, from);
      if (n === 'neck_01') {
        qh.copy(qs).multiply(rig.headGroup.quaternion);
        at[n].q.copy(qs).slerp(qh, 0.45);
      } else if (n === 'head') at[n].q.copy(qh);
      else at[n].q.copy(ONE).slerp(qs, much);
    }

    sides.forEach((o, i) => {
      const s = o.s;
      // The arm of the older figure
      a0.copy(o.arm.position).add(rig.upper.position).applyQuaternion(qs).add(rig.spine.position);
      qa.copy(qs).multiply(o.arm.quaternion);
      a1.set(0, -0.235, 0).applyQuaternion(qa).add(a0);
      qb.copy(qa).multiply(o.elbow.quaternion);
      a2.set(0, -0.235, 0.003).applyQuaternion(qb).add(a1);
      d1.subVectors(a1, a0).normalize();
      d2.subVectors(a2, a1).normalize();
      // The shoulder goes along when the arm is lifted
      hang(`clavicle_${s}`, 'spine_03');
      const lifted = b0.copy(d1).applyQuaternion(q1.copy(qs).invert()).y;
      // ... and sinks a little when it hangs
      const high = smoothstep(lifted, -0.25, 1) * 0.5 - (1 - smoothstep(lifted, -1, -0.45)) * 0.26;
      at[`clavicle_${s}`].q.copy(qs).multiply(q1.setFromAxisAngle(b0.set(0, 0, 1), o.out * high));
      const U = at[`upperarm_${s}`];
      const L = at[`lowerarm_${s}`];
      const H = at[`hand_${s}`];
      hang(`upperarm_${s}`, `clavicle_${s}`);
      // A hand with something to do goes to its place, a free one only turns the same way
      const holds = Boolean(rig.held?.parts.some((x) => x.parent === o.elbow)) || (i === 1 && rig.babyBottle.visible) || rig.heldPlate.visible || rig.heldIngredients.visible;
      const k1 = 1 - Math.exp(-dt * 9);
      const reach = rig.reach?.[i] ?? 0;
      o.busy += ((holds || reach ? 1 : 0) - o.busy) * k1;
      o.own += ((reach === 1 ? 0 : 1) - o.own) * k1;
      o.grip += ((holds ? 1 : 0) - o.grip) * k1;
      goal.copy(U.p).addScaledVector(d1, o.armA).addScaledVector(d2, o.armB + PALM);
      // Places at the own body lie where they are on this one
      b1.copy(a2).sub(rig.spine.position).applyQuaternion(q1.copy(qs).invert()).sub(rig.upper.position);
      b2.set(0, above(b1.y) * o.own, holds ? before(b1.y) - higher(b1.y, 2) : before(b1.y) * o.own).applyQuaternion(qs).add(a2);
      goal.lerp(b2, o.busy);
      H.p.copy(goal).addScaledVector(d2, -PALM);
      pole.copy(a0).add(a2).multiplyScalar(-0.5).add(a1).add(b1.set(0, 0, -0.03).applyQuaternion(qa));
      bend(U.p, H.p, pole, o.armA, o.armB, L.p);
      // Where the hand really got to
      if (holds) {
        b0.copy(H.p).addScaledVector(d2, PALM).sub(a2).applyQuaternion(q1.copy(qb).invert());
        for (const x of rig.held?.parts ?? []) if (x.parent === o.elbow) shift(x, b0);
        if (i === 1 && rig.babyBottle.visible) shift(rig.babyBottle, b0);
      }
      b0.subVectors(L.p, U.p).normalize();
      b2.subVectors(H.p, L.p).normalize();
      side.crossVectors(pole, b0).normalize();
      U.q.copy(frame(b0, side, q1)).multiply(o.restArm[0]);
      L.q.copy(frame(b2, side, q1)).multiply(o.restArm[1]);
      H.q.copy(L.q);
      for (const c of o.curl) {
        hang(c.n, c.from);
        const thumb = c.much < 1;
        at[c.n].q.copy(at[c.from].q);
        if (c.close) at[c.n].q.multiply(c.close);
        at[c.n].q.multiply(q1.setFromAxisAngle(c.axis, (0.3 + 0.65 * o.grip) * (thumb ? 0.3 : 1)));
      }
    });

    for (const x of [rig.heldPlate, rig.heldIngredients, ...(rig.held?.parts ?? [])])
      if (x.visible && x.parent === rig.upper) shift(x, b0.set(0, above(bases.get(x)?.y ?? x.position.y), 0));

    // Eyes and face
    const look = rig.gaze[0].position;
    for (const n of ['eye_l', 'eye_r']) {
      hang(n, 'head');
      at[n].q.copy(at.head.q).multiply(q1.setFromEuler(_e.set(-look.y * 60, look.x * 55, 0, 'YXZ')));
    }
    names.forEach((n, i) => {
      if (n === 'Root') return;
      bones[i].position.copy(at[n].p);
      bones[i].quaternion.copy(at[n].q);
    });
    expression();
  };

  const strength: Record<FaceMove, number> = Object.fromEntries(FACE.map((n) => [n, 0])) as Record<FaceMove, number>;
  function expression(): void {
    const s = rig.feels;
    const x = s?.extras;
    if (x && x.hole.layers.mask) {
      for (const o of [x.hole, x.teeth, x.tongue, ...x.cheeks.children]) o.layers.disableAll();
      for (const o of x.tears) mask.add(o);
    }
    const w = strength;
    const closed = rig.closedEyes.visible;
    const oneL = closed && !rig.closedEyes.children[1].visible;
    const oneR = closed && !rig.closedEyes.children[0].visible;
    const n = s?.now;
    const lids = n ? n.lids : 1;
    const half = clamp((1 - lids) * 1.05, 0, 0.75);
    w.blinzelL = closed && !oneL ? 1 : half;
    w.blinzelR = closed && !oneR ? 1 : half;
    w.gross = clamp((lids - 1.02) * 2.2, 0, 0.8);
    const smile = n ? n.smile : 0.35;
    w.laecheln = clamp(smile, 0, 1.2) * 0.85;
    w.traurig = clamp(-smile, 0, 1.2) * 0.75;
    w.eng = clamp(smile - 0.7, 0, 0.5) * 0.6;
    w.breit = n ? clamp(n.wide - 1.1, 0, 0.3) * 0.8 : 0;
    w.spitz = n ? clamp(0.95 - n.wide, 0, 0.3) * 1.6 : 0;
    w.mund = clamp((s?.jaw ?? 0) * 0.62 + (s?.say ?? 0) * 0.3, 0, 1);
    w.brauenRunter = n ? clamp(-n.tilt * 2.2 - n.brow * 40, 0, 1) : 0;
    // At rest the brows of the body model lie low and look stern
    const calm = 0.22 * (1 - w.brauenRunter);
    w.brauenInnen = clamp((n ? n.tilt * 2.1 : 0) + calm, 0, 0.9);
    w.brauenHochL = clamp((n ? n.brow * 55 : 0) + calm, 0, 0.8);
    w.brauenHochR = clamp((n ? (n.brow + (n.skew ?? 0)) * 55 : 0) + calm, 0, 0.9);
    skin.userData.blush.value = (s?.pink ?? 0) * 0.5;
    for (const m of moving) FACE.forEach((f, i) => (m.morphTargetInfluences![i] = w[f] * larger));
    teeth.visible = !far && (w.mund > 0.03 || w.laecheln > 0.45);
    lash.visible = !far;
    if (tips) tips.visible = !far;
  }

  rig.bodyGroup.add(figure);
  rig.human = figure;
  // Pictures of the face look here
  const box = new THREE.Box3().setFromBufferAttribute(faceGeo.attributes.position as THREE.BufferAttribute);
  rig.portrait = { y: joint.head.y + 0.05 + lift.shoes, size: (box.max.y - joint.neck_01.y) / 0.33 };
}
const _e = new THREE.Euler();
