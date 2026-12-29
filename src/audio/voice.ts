import { edges, filter, hash, level, rng, Rng, SR, TAU } from './dsp';

/**
 * The language of the people of Mriievo. The words are our own and mean nothing in particular; what counts
 * is the melody. A small voice is calculated here: vocal cords, throat and mouth, sound by sound.
 */
export type Mood = 'calm' | 'happy' | 'excited' | 'angry' | 'sad' | 'tender';

export interface Voice {
  /** Pitch in Hz */
  pitch: number;
  /** Size of the head: 1 grown man, larger = smaller head */
  tract: number;
  breath: number;
  /** Shakiness of old age */
  shake: number;
  speed: number;
}

export function voiceOf(id: string, age: string | undefined, gender: string | undefined): Voice {
  const r = rng(hash(`voice ${id}`));
  const woman = gender === 'female' || (gender !== 'male' && r() > 0.5);
  const own = 0.88 + r() * 0.26;
  const size = 0.96 + r() * 0.09;
  const v: Voice = {
    pitch: (woman ? 205 : 118) * own,
    tract: (woman ? 1.15 : 1) * size,
    breath: 0.05 + r() * 0.1,
    shake: 0,
    speed: 0.95 + r() * 0.15,
  };
  if (age === 'newborn' || age === 'infant') return { ...v, pitch: 390 * own, tract: 1.62 };
  if (age === 'toddler') return { ...v, pitch: 325 * own, tract: 1.5, speed: 0.82 };
  if (age === 'child') return { ...v, pitch: 268 * own, tract: 1.36 };
  if (age === 'teen') return { ...v, pitch: (woman ? 228 : 142) * own, tract: (woman ? 1.18 : 1.06) * size };
  if (age === 'elder') return { ...v, pitch: (woman ? 182 : 112) * own, breath: 0.2, shake: 1, speed: 0.84 };
  return v;
}

/** Vowels carry a capital letter when stressed */
const WORDS = {
  hello: ['velO', 'shibA', 'o velO', 'talI shiba'],
  yes: ['mhA', 'yepA', 'dO lu', 'hOpa'],
  no: ['nA to', 'uvE', 'nI ma ku'],
  happy: ['yulA', 'hOi ba', 'zi zA li', 'ma yOlo'],
  ow: ['oyA', 'ufE', 'e bO'],
  talk: [
    'tOma',
    'vikA',
    'ri',
    'lushE',
    'bO ni',
    'ka dU',
    'mirElo',
    'shA',
    'povI',
    'nu',
    'garI ta',
    'sElu',
    'do',
    'fimA',
    'yorU',
    'chI pa',
    'zE',
    'malO shi',
    'tu rE',
    'winA',
    'kEmo',
    'bilU na',
    'da',
    'hO vi',
    'pirA',
    'lE su',
    'go mI',
    'tashU',
    'rOne',
    'vA li ko',
  ],
};
export type Saying = keyof typeof WORDS;

interface Phone {
  f: [number, number, number];
  voiced: number;
  hiss: number;
  /** Where the hiss sits, and how wide */
  at: number;
  wide: number;
  /** Breath through the mouth */
  air: number;
  secs: number;
  nasal?: boolean;
}
const VOWEL: Record<string, [number, number, number]> = {
  a: [760, 1250, 2550],
  e: [530, 1850, 2550],
  i: [310, 2250, 2950],
  o: [500, 900, 2500],
  u: [345, 800, 2300],
};
const ph = (f: Phone['f'], voiced: number, secs: number, more: Partial<Phone> = {}): Phone => ({
  f,
  voiced,
  secs,
  hiss: 0,
  at: 4000,
  wide: 2000,
  air: 0,
  ...more,
});
const CONSONANT: Record<string, Phone[]> = {
  m: [ph([270, 1000, 2200], 0.42, 0.075, { nasal: true })],
  n: [ph([270, 1600, 2600], 0.42, 0.065, { nasal: true })],
  l: [ph([370, 1150, 2700], 0.6, 0.06)],
  r: [ph([430, 1350, 1800], 0.6, 0.03), ph([330, 1400, 1900], 0.22, 0.02), ph([430, 1350, 1800], 0.6, 0.025)],
  y: [ph([285, 2250, 3000], 0.65, 0.06)],
  w: [ph([300, 700, 2300], 0.6, 0.06)],
  v: [ph([300, 1000, 2300], 0.42, 0.055, { hiss: 0.06, at: 5200, wide: 5000 })],
  z: [ph([300, 1650, 2600], 0.34, 0.07, { hiss: 0.2, at: 6400, wide: 1800 })],
  s: [ph([300, 1650, 2600], 0, 0.095, { hiss: 0.34, at: 6600, wide: 2000 })],
  S: [ph([300, 1850, 2500], 0, 0.1, { hiss: 0.42, at: 3100, wide: 1300 })],
  f: [ph([300, 1000, 2300], 0, 0.085, { hiss: 0.13, at: 5600, wide: 6000 })],
  h: [ph([600, 1400, 2500], 0, 0.06, { air: 0.5 })],
  p: [ph([280, 850, 2200], 0, 0.055), ph([350, 900, 2300], 0, 0.014, { hiss: 0.42, at: 1000, wide: 1500, air: 0.2 })],
  b: [ph([260, 850, 2200], 0.14, 0.05), ph([350, 900, 2300], 0.5, 0.01, { hiss: 0.18, at: 900, wide: 1200 })],
  t: [ph([280, 1750, 2650], 0, 0.05), ph([350, 1750, 2650], 0, 0.02, { hiss: 0.48, at: 4300, wide: 2400, air: 0.2 })],
  d: [ph([260, 1750, 2650], 0.14, 0.045), ph([350, 1750, 2650], 0.5, 0.01, { hiss: 0.22, at: 3800, wide: 2400 })],
  k: [ph([280, 1950, 2400], 0, 0.055), ph([350, 1950, 2400], 0, 0.026, { hiss: 0.46, at: 1950, wide: 900, air: 0.25 })],
  g: [ph([260, 1950, 2400], 0.14, 0.05), ph([350, 1950, 2400], 0.5, 0.012, { hiss: 0.2, at: 1900, wide: 900 })],
  C: [ph([280, 1850, 2600], 0, 0.045), ph([330, 1850, 2600], 0, 0.065, { hiss: 0.44, at: 3300, wide: 1500 })],
};

const FEEL: Record<Mood, { speed: number; pitch: number; range: number; press: number; air: number; loud: number }> = {
  calm: { speed: 1, pitch: 1, range: 0.2, press: 0.5, air: 0, loud: 0.8 },
  happy: { speed: 1.1, pitch: 1.12, range: 0.34, press: 0.6, air: 0, loud: 0.9 },
  excited: { speed: 1.2, pitch: 1.22, range: 0.46, press: 0.7, air: 0, loud: 1 },
  angry: { speed: 1.16, pitch: 1.1, range: 0.4, press: 0.95, air: 0, loud: 1 },
  sad: { speed: 0.76, pitch: 0.9, range: 0.1, press: 0.25, air: 0.12, loud: 0.62 },
  tender: { speed: 0.84, pitch: 0.94, range: 0.2, press: 0.2, air: 0.2, loud: 0.6 },
};

interface Part extends Phone {
  /** Pitch at the end of this part, times the voice's own */
  tone: number;
}

const resonator = () => {
  let y1 = 0;
  let y2 = 0;
  let a = 0;
  let b = 0;
  let c = 0;
  return {
    set(f: number, bw: number) {
      c = -Math.exp((-TAU * bw) / SR);
      b = 2 * Math.exp((-Math.PI * bw) / SR) * Math.cos((TAU * Math.min(f, SR * 0.46)) / SR);
      a = 1 - b - c;
    },
    run(x: number) {
      const y = a * x + b * y1 + c * y2;
      y2 = y1;
      y1 = y;
      return y;
    },
  };
};

/** Throat and mouth: turns a row of speech sounds into a wave */
function utter(parts: Part[], v: Voice, press: number, air: number, r: Rng, vibrato = 0): Float32Array {
  const total = parts.reduce((s, p) => s + p.secs, 0) + 0.06;
  const out = new Float32Array(Math.round(total * SR));
  const mouth = [resonator(), resonator(), resonator(), resonator()];
  const teeth = resonator();
  const soft = filter('low', 2600 + 5000 * press, 0.6);
  const now = { f1: parts[0].f[0], f2: parts[0].f[1], f3: parts[0].f[2], voiced: 0, hiss: 0, air: 0, tone: parts[0].tone };
  let k = 0;
  let end = parts[0].secs;
  let cords = 0;
  let wobble = 0;
  let was = 0;
  for (let i = 0; i < out.length; i++) {
    const t = i / SR;
    while (k < parts.length - 1 && t >= end) end += parts[++k].secs;
    const p = parts[k];
    const over = k === parts.length - 1 && t >= end;
    if (i % 32 === 0) {
      const go = (secs: number) => 1 - Math.exp(-32 / SR / secs);
      const [slide, quick] = [go(0.016), go(0.005)];
      now.f1 += (p.f[0] - now.f1) * slide;
      now.f2 += (p.f[1] - now.f2) * slide;
      now.f3 += (p.f[2] - now.f3) * slide;
      now.voiced += ((over ? 0 : p.voiced) - now.voiced) * go(over ? 0.02 : 0.009);
      now.hiss += ((over ? 0 : p.hiss) - now.hiss) * quick;
      now.air += ((over ? 0 : p.air) - now.air) * quick;
      now.tone += (p.tone - now.tone) * go(0.045);
      wobble += (r() - 0.5) * 0.02 - wobble * 0.08;
      const w = p.nasal ? 2.6 : 1;
      mouth[0].set(now.f1 * v.tract, 70 * w);
      mouth[1].set(now.f2 * v.tract, 95 * w);
      mouth[2].set(now.f3 * v.tract, 150 * w);
      mouth[3].set(3600 * v.tract, 260);
      teeth.set(p.at * (0.75 + 0.25 * v.tract), p.wide);
    }
    const f0 =
      v.pitch *
      now.tone *
      (1 + wobble + 0.012 * v.shake * Math.sin(TAU * 5.6 * t) + vibrato * Math.min(1, t / 0.5) * Math.sin(TAU * 5.3 * t));
    cords += f0 / SR;
    if (cords >= 1) cords -= 1;
    const open = 0.68 - 0.18 * press;
    const u = cords / open;
    const pulse = u < 1 ? 2 * u - 3 * u * u : 0;
    const n = r() * 2 - 1;
    const breath = n * ((v.breath + air) * now.voiced * (u < 1 ? 0.5 : 0.15) + now.air);
    let x = soft(pulse * now.voiced + breath * 0.5);
    for (const m of mouth) x = m.run(x);
    // Lips let the high tones out best
    out[i] = x + 2.2 * (x - was) + teeth.run(n) * now.hiss * 0.62;
    was = x;
  }
  return edges(out);
}

function phonesOf(word: string): Array<{ p: Phone; vowel: boolean; stress: boolean }> {
  const out: Array<{ p: Phone; vowel: boolean; stress: boolean }> = [];
  const text = word.replace(/sh/g, '$').replace(/ch/g, '%').replace(/ /g, '');
  for (const c of text) {
    const low = c.toLowerCase();
    if (VOWEL[low]) out.push({ p: ph(VOWEL[low], 1, c === low ? 0.082 : 0.135), vowel: true, stress: c !== low });
    else for (const p of CONSONANT[c === '$' ? 'S' : c === '%' ? 'C' : c] ?? []) out.push({ p, vowel: false, stress: false });
  }
  return out;
}

/** One sentence. `words` 0 = just the saying itself */
export function say(v: Voice, mood: Mood, saying: Saying, words: number, seed: number, question = false): Float32Array {
  const r = rng(seed);
  const feel = FEEL[mood];
  const list =
    words > 0
      ? Array.from({ length: words }, () => WORDS[saying][Math.floor(r() * WORDS[saying].length)])
      : [WORDS[saying][Math.floor(r() * WORDS[saying].length)]];
  const parts: Part[] = [];
  list.forEach((word, w) => {
    const along = list.length > 1 ? w / (list.length - 1) : 0.5;
    const base = feel.pitch * (1.08 - 0.2 * along);
    const last = w === list.length - 1;
    for (const { p, vowel, stress } of phonesOf(word)) {
      const lift = stress ? feel.range * (0.7 + 0.5 * r()) : 0;
      const ending = last && vowel ? (question ? feel.range + 0.12 : stress ? 0 : -0.1) : 0;
      const long = last && vowel ? 1.3 : 1;
      parts.push({ ...p, tone: base * (1 + lift + ending), secs: (p.secs * long) / (feel.speed * v.speed) });
    }
    // A short breath in a long sentence
    if (!last && w % 3 === 2 && r() > 0.4) parts.push({ ...ph(parts[parts.length - 1].f, 0, 0.1 + r() * 0.08), tone: base });
  });
  return level(utter(parts, v, feel.press, feel.air, r), 0.85 * feel.loud);
}

export function laugh(v: Voice, seed: number): Float32Array {
  const r = rng(seed);
  const vowel = VOWEL['aaeio'[Math.floor(r() * 5)]];
  const parts: Part[] = [];
  const n = 3 + Math.floor(r() * 4);
  for (let i = 0; i < n; i++) {
    const tone = 1.45 - (0.5 * i) / n + r() * 0.08;
    parts.push(
      { ...ph(vowel, 0, 0.055, { air: 0.42 }), tone },
      { ...ph(vowel, 0.95 - (0.35 * i) / n, 0.085), tone: tone * 1.04 }
    );
  }
  return level(utter(parts, v, 0.45, 0.12, r), 0.72);
}

/** `ah`, `mm`, `oh`: one short sound */
export function sigh(v: Voice, kind: 'yawn' | 'effort' | 'mmm' | 'ooh' | 'sob', seed: number): Float32Array {
  const r = rng(seed);
  const P = (vowel: string, voiced: number, secs: number, tone: number, air = 0): Part => ({
    ...ph(VOWEL[vowel], voiced, secs, { air }),
    tone,
  });
  const sets: Record<string, Part[]> = {
    yawn: [P('a', 0.1, 0.35, 0.9, 0.3), P('a', 0.6, 0.5, 1.25, 0.1), P('o', 0.5, 0.45, 0.8, 0.12), P('u', 0.15, 0.3, 0.62, 0.2)],
    effort: [P('e', 0, 0.05, 1, 0.3), P('e', 0.55, 0.13, 1.12, 0.15), P('a', 0.1, 0.24, 0.9, 0.42)],
    mmm: [
      { ...ph([270, 1000, 2200], 0.6, 0.16, { nasal: true }), tone: 0.95 },
      { ...ph([270, 1000, 2200], 0.7, 0.26, { nasal: true }), tone: 1.25 },
      { ...ph([270, 1000, 2200], 0.4, 0.2, { nasal: true }), tone: 0.86 },
    ],
    ooh: [P('u', 0.8, 0.14, 1.1), P('o', 0.9, 0.24, 1.5), P('u', 0.5, 0.16, 1.05)],
    sob: [
      P('u', 0.2, 0.09, 1.25, 0.3),
      P('a', 0.7, 0.2, 1.35, 0.1),
      P('u', 0, 0.09, 1.2, 0.3),
      P('a', 0.6, 0.22, 1.1, 0.12),
      P('u', 0.4, 0.32, 0.85, 0.15),
    ],
  };
  return level(utter(sets[kind], v, kind === 'effort' ? 0.7 : 0.35, 0.06, r), kind === 'mmm' ? 0.5 : 0.65);
}

/** Two or three short coughs, or a breath in and a sneeze */
export function cough(v: Voice, sneeze: boolean, seed: number): Float32Array {
  const r = rng(seed);
  const P = (vowel: string, voiced: number, secs: number, tone: number, air: number): Part => ({ ...ph(VOWEL[vowel], voiced, secs, { air }), tone });
  const parts: Part[] = sneeze
    ? [P('a', 0.15, 0.3, 1.1, 0.25), P('a', 0, 0.08, 1.2, 0), P('i', 0.5, 0.07, 1.6, 0.6), P('u', 0.15, 0.24, 1, 0.9)]
    : Array.from({ length: 2 + Math.floor(r() * 2) }, () => [P('e', 0.35, 0.06, 0.95, 0.8), P('a', 0.12, 0.12, 0.8, 0.5), P('a', 0, 0.1, 0.8, 0)]).flat();
  return level(utter(parts, v, 0.75, 0.1, r), 0.55);
}

export function babyCry(v: Voice, seed: number): Float32Array {
  const r = rng(seed);
  const parts: Part[] = [];
  for (let i = 0; i < 3; i++) {
    const top = 1.12 + r() * 0.22;
    parts.push(
      { ...ph(VOWEL.e, 0.1, 0.12, { air: 0.35 }), tone: 1 },
      { ...ph(VOWEL.a, 0.9, 0.22), tone: top },
      { ...ph(VOWEL.a, 1, 0.42 + r() * 0.25), tone: top * 0.97 },
      { ...ph(VOWEL.e, 0.5, 0.16), tone: 0.8 },
      { ...ph(VOWEL.e, 0, 0.16), tone: 0.8 }
    );
  }
  return level(utter(parts, v, 0.85, 0.08, r, 0.02), 0.62);
}

export function babble(v: Voice, seed: number): Float32Array {
  const r = rng(seed);
  const s = ['bA ba', 'dA da bu', 'ma mA', 'gu gU', 'a bU ba', 'nyA nya', 'bu dA'];
  const parts = phonesOf(s[Math.floor(r() * s.length)]).map(({ p, stress }) => ({
    ...p,
    secs: p.secs * 1.25,
    tone: 1 + (stress ? 0.32 : 0) + r() * 0.12,
  }));
  return level(utter(parts, v, 0.4, 0.05, r), 0.6);
}

/** Sings a melody: pitches as MIDI notes, lengths in seconds */
export function sing(v: Voice, melody: Array<{ m: number; d: number }>, seed: number): Float32Array {
  const r = rng(seed);
  const la = ['la', 'lo', 'na', 'yo', 'du', 'mi', 'she'];
  // The key moves by octaves until it suits the voice
  const hz = (m: number) => 440 * 2 ** ((m - 69) / 12);
  const mid = melody.reduce((s, n) => s + hz(n.m), 0) / melody.length;
  const shift = 2 ** Math.round(Math.log2((v.pitch * 1.35) / mid));
  const parts: Part[] = [];
  for (const n of melody) {
    const bits = phonesOf(la[Math.floor(r() * la.length)]);
    const tone = (hz(n.m) * shift) / v.pitch;
    const used = bits.filter((b) => !b.vowel).reduce((s, b) => s + b.p.secs, 0);
    for (const b of bits) parts.push({ ...b.p, secs: b.vowel ? Math.max(0.08, n.d - used) : b.p.secs, tone });
  }
  return level(utter(parts, v, 0.45, 0.04, r, 0.018), 0.72);
}

/** Cats and dogs: the same throat, another shape */
export function animal(kind: 'meow' | 'bark' | 'purr' | 'whine', seed: number): Float32Array {
  const r = rng(seed);
  const own = 0.9 + r() * 0.25;
  const P = (f: Phone['f'], voiced: number, secs: number, tone: number, air = 0): Part => ({
    ...ph(f, voiced, secs, { air }),
    tone,
  });
  if (kind === 'meow') {
    const v: Voice = { pitch: 560 * own, tract: 1.7, breath: 0.08, shake: 0, speed: 1 };
    return level(
      utter(
        [
          P([300, 2100, 2900], 0.4, 0.09, 0.9),
          P([700, 1700, 2700], 1, 0.2, 1.25),
          P([760, 1200, 2500], 0.9, 0.2, 1.12),
          P([380, 850, 2300], 0.4, 0.18, 0.78),
        ],
        v,
        0.6,
        0.05,
        r
      ),
      0.6
    );
  }
  if (kind === 'whine') {
    const v: Voice = { pitch: 620 * own, tract: 1.5, breath: 0.1, shake: 0, speed: 1 };
    return level(
      utter(
        [P([320, 1500, 2500], 0.5, 0.14, 1), P([320, 1500, 2500], 0.8, 0.26, 1.4), P([320, 1500, 2500], 0.3, 0.2, 0.95)],
        v,
        0.2,
        0.1,
        r
      ),
      0.4
    );
  }
  if (kind === 'purr') {
    const low = filter('low', 420);
    const out = new Float32Array(Math.round(2.6 * SR));
    for (let i = 0; i < out.length; i++) {
      const t = i / SR;
      const breath = 0.55 + 0.45 * Math.sin(TAU * 0.78 * t);
      out[i] = low((r() * 2 - 1) * Math.max(0, Math.sin(TAU * 25 * t)) ** 2) * breath;
    }
    return level(edges(out, 0.2), 0.35);
  }
  const v: Voice = { pitch: 300 * own, tract: 1.05, breath: 0.7, shake: 0, speed: 1 };
  const one = [
    P([450, 1100, 2300], 0.3, 0.025, 1.1, 0.4),
    P([780, 1300, 2500], 1, 0.075, 1.5, 0.35),
    P([500, 1000, 2300], 0.5, 0.06, 0.8, 0.3),
    P([400, 900, 2200], 0, 0.14, 0.8),
  ];
  return level(utter(r() > 0.5 ? [...one, ...one] : one, v, 0.95, 0.3, r), 0.75);
}
