import { edges, filter, hash, hit, level, make, rng, Rng, SR, TAU } from './dsp';

/** Own music: a small band and a composer who knows a few rules and never plays the same tune twice */
export type Instrument =
  | 'keys'
  | 'nylon'
  | 'bass'
  | 'bell'
  | 'pad'
  | 'flute'
  | 'pluck'
  | 'marimba'
  | 'kick'
  | 'snare'
  | 'hat'
  | 'shaker'
  | 'click';
export type MusicStyle = 'home' | 'evening' | 'build' | 'create' | 'town' | 'radio' | 'piano' | 'guitar';

export interface Note {
  t: number;
  d: number;
  /** MIDI pitch; ignored by the drums */
  m: number;
  v: number;
  i: Instrument;
}
export interface Track {
  notes: Note[];
  secs: number;
}

const hzOf = (m: number) => 440 * 2 ** ((m - 69) / 12);

/** A plucked string: a burst of noise that runs round a loop and grows softer */
function string(f: number, secs: number, bright: number, damp: number, seed: number) {
  const r = rng(seed);
  // The averaging below adds half a sample to the way round
  const way = SR / f - 0.5;
  const line = new Float32Array(Math.ceil(way));
  const frac = line.length - way;
  const soft = filter('low', bright);
  for (let i = 0; i < line.length; i++) line[i] = soft(r() * 2 - 1);
  const mean = line.reduce((s, x) => s + x, 0) / line.length;
  for (let i = 0; i < line.length; i++) line[i] -= mean;
  let p = 0;
  let prev = 0;
  return make(secs, () => {
    const a = line[p];
    const b = line[(p + 1) % line.length];
    const y = a * (1 - frac) + b * frac;
    line[p] = (y * 0.5 + prev * 0.5) * damp;
    prev = y;
    p = (p + 1) % line.length;
    return y;
  });
}

const PLAYER: Record<Instrument, (f: number) => Float32Array> = {
  keys: (f) =>
    level(
      make(2.6, (t) => {
        const e = hit(t, 0.9, 0.004);
        return (
          (Math.sin(TAU * f * t + 1.5 * hit(t, 0.35) * Math.sin(TAU * f * t)) +
            0.16 * Math.sin(TAU * f * 14 * t) * hit(t, 0.03)) *
          e *
          (1 + 0.1 * Math.sin(TAU * 4.2 * t))
        );
      }),
      0.5
    ),
  nylon: (f) => level(string(f, 2, 2800, 0.9975, 3), 0.6),
  pluck: (f) => level(string(f, 0.7, 3600, 0.978, 4), 0.55),
  bass: (f) => {
    const low = filter('low', 620);
    const s = string(f, 1.6, 900, 0.996, 5);
    return level(
      make(1.6, (t, i) => low(s[i]) + 0.6 * Math.sin(TAU * f * t) * hit(t, 0.5, 0.008)),
      0.7
    );
  },
  bell: (f) =>
    level(
      make(
        2.4,
        (t) =>
          Math.sin(TAU * f * t) * hit(t, 0.7) +
          0.35 * Math.sin(TAU * f * 2.76 * t) * hit(t, 0.22) +
          0.12 * Math.sin(TAU * f * 5.4 * t) * hit(t, 0.08)
      ),
      0.45
    ),
  marimba: (f) =>
    level(
      make(0.9, (t) => Math.sin(TAU * f * t) * hit(t, 0.2) + 0.22 * Math.sin(TAU * f * 3.93 * t) * hit(t, 0.04)),
      0.55
    ),
  pad: (f) => {
    const x = make(5, (t) => {
      let y = 0;
      for (let h = 1; h < 6; h++)
        y += (Math.sin(TAU * f * h * 1.0022 * t) + Math.sin(TAU * f * h * 0.9978 * t + h)) / (h * h * 0.9);
      return y * Math.min(1, t / 0.9) * Math.min(1, (5 - t) / 1.4);
    });
    return level(edges(x, 0.05), 0.32);
  },
  flute: (f) => {
    const r = rng(7);
    const b = filter('band', Math.min(f * 2, 6000), 2);
    let a = 0;
    return level(
      edges(
        make(2, (t) => {
          a += (f * (1 + 0.006 * Math.min(1, t / 0.5) * Math.sin(TAU * 5.1 * t))) / SR;
          return (
            (Math.sin(TAU * a) + 0.22 * Math.sin(TAU * 2 * a) + 0.08 * Math.sin(TAU * 3 * a) + b(r() * 2 - 1) * 0.12) *
            Math.min(1, t / 0.05) *
            Math.min(1, (2 - t) / 0.4)
          );
        }),
        0.01
      ),
      0.42
    );
  },
  kick: () =>
    level(
      make(0.3, (t) => Math.sin(TAU * (46 + 60 * Math.exp(-t / 0.03)) * t) * hit(t, 0.08)),
      0.7
    ),
  snare: () => {
    const r = rng(8);
    const h = filter('band', 2600, 0.5);
    return level(
      make(0.22, (t) => h(r() * 2 - 1) * hit(t, 0.05)),
      0.4
    );
  },
  hat: () => {
    const r = rng(9);
    const h = filter('high', 6800);
    return level(
      make(0.08, (t) => h(r() * 2 - 1) * hit(t, 0.018, 0.001)),
      0.2
    );
  },
  shaker: () => {
    const r = rng(10);
    const h = filter('high', 5200);
    return level(
      make(0.12, (t) => h(r() * 2 - 1) * Math.sin(Math.PI * Math.min(1, t / 0.1)) ** 2),
      0.18
    );
  },
  click: () =>
    level(
      make(0.1, (t) => Math.sin(TAU * 1700 * t) * hit(t, 0.012, 0.001) + 0.4 * Math.sin(TAU * 2600 * t) * hit(t, 0.008, 0.001)),
      0.25
    ),
};
const DRUMS = new Set<Instrument>(['kick', 'snare', 'hat', 'shaker', 'click']);
const cache = new Map<string, Float32Array>();

/** The recording to play for a note, and how much faster to play it */
export function soundOf(i: Instrument, m: number): { x: Float32Array; rate: number; key: string } {
  const base = DRUMS.has(i) ? 60 : Math.round(m / 3) * 3;
  const key = `${i}:${base}`;
  let x = cache.get(key);
  if (!x) cache.set(key, (x = PLAYER[i](hzOf(base))));
  return { x, rate: DRUMS.has(i) ? 1 : 2 ** ((m - base) / 12), key };
}

// ---- Composing -----------------------------------------------------------------------------------

type Chord = [root: number, kind: keyof typeof KINDS];
const KINDS = {
  maj7: [0, 4, 7, 11],
  six: [0, 4, 7, 9],
  add9: [0, 4, 7, 14],
  m7: [0, 3, 7, 10],
  m9: [0, 3, 7, 14],
  dom: [0, 4, 7, 10],
  half: [0, 3, 6, 10],
};
const I: Chord = [0, 'maj7'];
const I6: Chord = [0, 'six'];
const I9: Chord = [0, 'add9'];
const ii: Chord = [2, 'm7'];
const iii: Chord = [4, 'm7'];
const IV: Chord = [5, 'maj7'];
const iv: Chord = [5, 'm7'];
const V: Chord = [7, 'dom'];
const vi: Chord = [9, 'm7'];
const VI: Chord = [9, 'dom'];
const II: Chord = [2, 'dom'];
const flatVII: Chord = [10, 'maj7'];

/** Eight bars each: verse and middle part */
const SONGS: Array<{ a: Chord[]; b: Chord[] }> = [
  { a: [I6, vi, ii, V, I6, VI, ii, V], b: [IV, iv, iii, VI, ii, V, I6, I6] },
  { a: [I, I, IV, iv, iii, VI, ii, V], b: [vi, iii, IV, I, ii, II, V, V] },
  { a: [I9, V, vi, IV, I9, V, IV, I9], b: [vi, IV, I9, V, vi, IV, ii, V] },
  { a: [I, flatVII, IV, I, I, flatVII, ii, V], b: [IV, V, iii, vi, IV, V, I, I] },
  { a: [vi, ii, V, I, IV, ii, V, I6], b: [ii, V, iii, VI, ii, iv, I6, V] },
];
const SCALE = [0, 2, 4, 5, 7, 9, 11];

/** Two bars of melody: when a note begins and how long it lasts, in beats of a 4/4 bar */
const RHYTHMS: Array<Array<[number, number]>> = [
  [
    [0, 1.5],
    [1.5, 0.5],
    [2, 1],
    [3, 1],
    [4, 2.5],
    [6.5, 0.5],
    [7, 1],
  ],
  [
    [0.5, 0.5],
    [1, 0.5],
    [1.5, 1],
    [2.5, 1.5],
    [4.5, 0.5],
    [5, 0.5],
    [5.5, 2],
  ],
  [
    [0, 0.5],
    [0.5, 0.5],
    [1, 1],
    [2, 0.5],
    [2.5, 1.5],
    [4, 3],
  ],
  [
    [0, 2],
    [2, 1],
    [3, 1],
    [4, 1.5],
    [5.5, 0.5],
    [6, 2],
  ],
  [
    [1, 0.5],
    [1.5, 0.5],
    [2, 0.5],
    [2.5, 1],
    [3.5, 2],
    [6, 0.5],
    [6.5, 1],
  ],
  [
    [0, 0.75],
    [0.75, 0.75],
    [1.5, 1],
    [2.5, 0.5],
    [3, 1],
    [4, 0.75],
    [4.75, 0.75],
    [5.5, 2],
  ],
];
const WALTZ: Array<Array<[number, number]>> = [
  [
    [0, 2],
    [2, 1],
    [3, 3],
  ],
  [
    [0, 1],
    [1, 1],
    [2, 1],
    [3, 2],
    [5, 1],
  ],
  [
    [0, 1.5],
    [1.5, 0.5],
    [2, 1],
    [3, 1],
    [4, 2],
  ],
];

interface Band {
  bpm: [number, number];
  beats: 3 | 4;
  lead: Instrument[];
  low: number;
  high: number;
  loud: number;
  /** How often a phrase of the melody is left out */
  rest: number;
  swing: number;
}
const BANDS: Record<MusicStyle, Band> = {
  home: { bpm: [76, 88], beats: 4, lead: ['nylon', 'keys', 'marimba'], low: 64, high: 81, loud: 0.62, rest: 0.25, swing: 0.1 },
  evening: { bpm: [58, 68], beats: 3, lead: ['bell', 'keys', 'flute'], low: 67, high: 84, loud: 0.5, rest: 0.3, swing: 0 },
  build: { bpm: [116, 132], beats: 4, lead: ['flute', 'keys', 'nylon'], low: 67, high: 84, loud: 0.66, rest: 0.12, swing: 0 },
  create: {
    bpm: [98, 110],
    beats: 4,
    lead: ['marimba', 'keys', 'flute'],
    low: 65,
    high: 82,
    loud: 0.66,
    rest: 0.18,
    swing: 0.16,
  },
  town: { bpm: [92, 104], beats: 4, lead: ['pluck', 'bell', 'flute'], low: 67, high: 86, loud: 0.64, rest: 0.12, swing: 0.14 },
  radio: { bpm: [112, 122], beats: 4, lead: ['keys', 'marimba', 'pluck'], low: 67, high: 84, loud: 0.8, rest: 0.1, swing: 0 },
  piano: { bpm: [84, 112], beats: 4, lead: ['keys'], low: 65, high: 84, loud: 0.8, rest: 0.05, swing: 0 },
  guitar: { bpm: [80, 104], beats: 4, lead: ['nylon'], low: 60, high: 76, loud: 0.8, rest: 0.1, swing: 0 },
};

const pick = <T>(r: Rng, x: readonly T[]): T => x[Math.floor(r() * x.length)];

/** `skill` 0..10 matters for people who practise: beginners play slowly and hit wrong notes */
export function compose(style: MusicStyle, seed: number, skill = 10): Track {
  const r = rng(seed ^ hash(style));
  const band = BANDS[style];
  const solo = style === 'piano' || style === 'guitar';
  const key = pick(r, [-5, -3, -2, 0, 2, 3, 5]);
  const song = pick(r, SONGS);
  const lead = pick(r, band.lead);
  const beat = 60 / ((band.bpm[0] + r() * (band.bpm[1] - band.bpm[0])) * (solo ? 0.55 + 0.045 * Math.min(10, skill) : 1));
  const notes: Note[] = [];
  const bars = solo ? [...song.a] : [...song.a, ...song.a, ...song.b, ...song.a];
  const swing = (b: number) => (Math.abs((b % 1) - 0.5) < 0.01 ? b + band.swing : b);
  const human = () => (r() - 0.5) * 0.014 + (solo ? (r() - 0.5) * 0.02 * Math.max(0, 7 - skill) : 0);
  const put = (i: Instrument, bar: number, b: number, d: number, m: number, v: number) =>
    notes.push({
      i,
      m,
      t: Math.max(0, (bar * band.beats + swing(b)) * beat + human()),
      d: d * beat,
      v: v * band.loud * (0.9 + r() * 0.2),
    });

  // Accompaniment
  let hands = [55, 59, 62, 66];
  bars.forEach(([root, kind], bar) => {
    const part = Math.floor(bar / 8);
    // The nearest way to take the next chord
    const tones = KINDS[kind].map((n) => root + key + n);
    hands = hands
      .map((h) => {
        const all = tones.flatMap((n) => [-12, 0, 12, 24, 36, 48, 60, 72].map((o) => n + o)).filter((n) => n >= 50 && n <= 69);
        return all.reduce((a, n) => (Math.abs(n - h) < Math.abs(a - h) ? n : a), all[0]);
      })
      .filter((n, i, x) => x.indexOf(n) === i);
    while (hands.length < 3) hands.push(hands[hands.length - 1] + 5);
    const low = ((root + key + 120) % 12) + 36;
    const bass = low < 40 ? low + 12 : low;
    const fifth = bass + (kind === 'half' ? 6 : 7);
    const chord = (i: Instrument, b: number, d: number, v: number, roll = 0) =>
      hands.forEach((m, n) => put(i, bar, b + n * roll, d, m, v * (n === 0 ? 0.8 : 1)));
    if (style === 'build') {
      // Light and bouncing, off the beat
      for (const b of bar % 2 ? [0.5, 1.5, 3] : [0, 1.5, 2.5]) chord('nylon', b, 0.6, 0.2);
      put('bass', bar, 0, 1.4, bass, 0.5);
      put('bass', bar, 1.5, 0.5, fifth, 0.32);
      put('bass', bar, 2, 1.4, fifth, 0.46);
      put('bass', bar, 3.5, 0.5, bass, 0.3);
      for (let b = 0; b < 4; b += 0.5) put('shaker', bar, b, 0.1, 60, b % 1 ? 0.5 : 0.3);
      if (part > 0) for (const b of bar % 2 ? [1, 2.5] : [0, 1.5, 3]) put('click', bar, b, 0.1, 60, 0.26);
    } else if (style === 'create') {
      for (const b of [0.5, 2, 3.5]) chord('keys', b, 0.7, 0.2);
      put('bass', bar, 0, 0.9, bass, 0.52);
      put('bass', bar, 1.5, 0.5, bass + 12, 0.3);
      put('bass', bar, 2.5, 0.8, fifth, 0.42);
      for (const b of [0, 2.5]) put('kick', bar, b, 0.2, 60, 0.42);
      for (const b of [1, 3]) put('snare', bar, b, 0.2, 60, 0.3);
      for (let b = 0; b < 4; b += 0.5) put('hat', bar, b, 0.1, 60, b % 1 ? 0.5 : 0.28);
    } else if (style === 'radio') {
      for (const b of [0.5, 1.5, 2.5, 3.5]) chord('keys', b, 0.4, 0.22);
      for (const b of [0, 0.75, 1.5, 2, 3, 3.5]) put('bass', bar, b, 0.5, b === 3 ? fifth : bass, 0.5);
      for (let b = 0; b < 4; b++) put('kick', bar, b, 0.2, 60, 0.7);
      for (const b of [1, 3]) put('snare', bar, b, 0.2, 60, 0.5);
      for (let b = 0.5; b < 4; b++) put('hat', bar, b, 0.1, 60, 0.7);
    } else if (style === 'town') {
      put('bass', bar, 0, 0.8, bass, 0.46);
      put('bass', bar, 2, 0.8, fifth, 0.4);
      for (const b of [1, 3]) chord('pluck', b, 0.4, 0.26);
      if (part > 0) for (const b of [1, 3]) put('shaker', bar, b, 0.1, 60, 0.5);
    } else if (style === 'evening') {
      put('bass', bar, 0, 2.6, bass, 0.34);
      if (bar % 2 === 0 || part > 1) chord('pad', 0, 3, 0.15);
      hands.slice(0, 3).forEach((m, n) => put('keys', bar, n, 1.6, m, 0.2));
    } else if (style === 'home') {
      put('bass', bar, 0, 2.4, bass, 0.36);
      if (part > 0) put('bass', bar, 2.5, 1.2, fifth, 0.24);
      if (part % 2 === 1) chord('pad', 0, 4, 0.12);
      [0, 1, 2, 1, 3, 2, 1, 2].forEach(
        (n, e) => (e % 2 === 0 || r() > 0.35) && put('nylon', bar, e / 2, 1.4, hands[n % hands.length], 0.18)
      );
    } else if (skill >= 3) {
      // Practising with the left hand as well
      const inst = style === 'piano' ? 'keys' : 'nylon';
      put(inst, bar, 0, 2, bass + (style === 'piano' ? 0 : 12), 0.42);
      if (skill >= 6) [0, 1, 2, 1].forEach((n, q) => put(inst, bar, q + (q ? 0 : 0.5), 0.9, hands[n % hands.length], 0.24));
      else put(inst, bar, 2, 1.6, hands[0], 0.3);
    }
  });

  // Melody: one idea, said again a little differently, and brought home
  const chordAt = (bar: number) => KINDS[bars[bar][1]].map((n) => (bars[bar][0] + n + 120) % 12);
  const scale = SCALE.map((n) => (n + key + 120) % 12);
  const step = (m: number, by: number, allowed: number[]) => {
    let n = m;
    for (let left = Math.abs(by); left > 0 && Math.abs(n - m) < 24; ) {
      n += Math.sign(by);
      if (allowed.includes(((n % 12) + 12) % 12)) left--;
    }
    return n;
  };
  const near = (m: number, allowed: number[]) => {
    for (let d = 0; d < 7; d++) for (const s of [d, -d]) if (allowed.includes((((m + s) % 12) + 12) % 12)) return m + s;
    return m;
  };
  const idea = () => {
    const rhythm = pick(r, band.beats === 3 ? WALTZ : RHYTHMS);
    return rhythm.map(([b, d]) => ({ b, d, go: pick(r, [-2, -1, -1, 1, 1, 2, r() > 0.75 ? 4 : 1]) }));
  };
  const ideas = [idea(), idea()];
  for (let from = 0; from + 1 < bars.length; from += 2) {
    const part = Math.floor(from / 8);
    const inPart = (from % 8) / 2;
    if (!solo && part === 0 && from < 0) continue;
    if (inPart !== 0 && inPart !== 3 && r() < band.rest) continue;
    const say = ideas[part === 2 ? 1 : 0];
    let m = Math.round((band.low + band.high) / 2) + [0, 2, 4, -1][inPart];
    const last = inPart === 3;
    say.forEach((n, k) => {
      const bar = from + Math.floor(n.b / band.beats);
      if (bar >= bars.length) return;
      const tones = chordAt(bar).map((x) => (x + key + 120) % 12);
      const strong = n.b % 1 === 0 && n.d >= 1;
      const varied = inPart === 2 && k > say.length / 2 ? -n.go : n.go;
      m = k === 0 ? near(m, tones) : step(m, varied, scale);
      if (strong) m = near(m, tones);
      if (m > band.high) m = near(m - 7, tones);
      if (m < band.low) m = near(m + 7, tones);
      const end = last && k === say.length - 1;
      if (end) m = near(m, bars.length - 1 === bar || inPart === 3 ? tones.slice(0, 3) : tones);
      const slip = solo && r() < Math.max(0, 0.3 - skill * 0.045);
      put(lead, from, n.b, end ? n.d + 1 : n.d, m + (slip ? pick(r, [-1, 1]) : 0), part === 2 ? 0.52 : 0.46);
    });
  }
  // A last, long chord
  const close = bars.length;
  const home = [0, 7, 12, 16, 19].map((n) => n + key + 48);
  if (!solo || skill >= 3) home.forEach((m, n) => put(style === 'guitar' ? 'nylon' : 'keys', close, n * 0.12, 4, m, 0.26));
  notes.sort((a, b) => a.t - b.t);
  return { notes, secs: (close + 1.5) * band.beats * beat };
}
