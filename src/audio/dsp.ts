/** Small building blocks for sounds that are calculated, not recorded. Nothing here needs a browser. */
export const SR = 22050;
export const TAU = Math.PI * 2;
export type Rng = () => number;

export const rng = (seed: number): Rng => {
  let a = seed | 0 || 1;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

/** The same number for the same text */
export const hash = (text: string): number => {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) h = Math.imul(h ^ text.charCodeAt(i), 16777619);
  return h >>> 0;
};

export const make = (seconds: number, at: (t: number, i: number) => number): Float32Array => {
  const out = new Float32Array(Math.max(1, Math.round(seconds * SR)));
  for (let i = 0; i < out.length; i++) out[i] = at(i / SR, i);
  return out;
};

/** Filter with two poles; `kind` as in every synthesizer */
export const filter = (kind: 'low' | 'high' | 'band', f: number, q = 0.7) => {
  const w = (TAU * Math.min(f, SR * 0.47)) / SR;
  const al = Math.sin(w) / (2 * q);
  const c = Math.cos(w);
  const a0 = 1 + al;
  const [b0, b1, b2] =
    kind === 'low' ? [(1 - c) / 2, 1 - c, (1 - c) / 2] : kind === 'high' ? [(1 + c) / 2, -(1 + c), (1 + c) / 2] : [al, 0, -al];
  let x1 = 0;
  let x2 = 0;
  let y1 = 0;
  let y2 = 0;
  return (x: number) => {
    const y = (b0 * x + b1 * x1 + b2 * x2 + 2 * c * y1 - (1 - al) * y2) / a0;
    x2 = x1;
    x1 = x;
    y2 = y1;
    y1 = y;
    return y;
  };
};

/** Sharp start, soft end */
export const hit = (t: number, decay: number, attack = 0.002) => (t < 0 ? 0 : Math.min(1, t / attack) * Math.exp(-t / decay));

export const peakOf = (x: Float32Array) => x.reduce((m, v) => Math.max(m, Math.abs(v)), 0);

export const level = (x: Float32Array, peak = 0.8): Float32Array => {
  const k = peak / (peakOf(x) || 1);
  for (let i = 0; i < x.length; i++) x[i] *= k;
  return x;
};

/** No clicks at either end */
export const edges = (x: Float32Array, seconds = 0.004): Float32Array => {
  const n = Math.min(x.length >> 1, Math.round(seconds * SR));
  for (let i = 0; i < n; i++) {
    x[i] *= i / n;
    x[x.length - 1 - i] *= i / n;
  }
  return x;
};

/** Blends the end into the beginning, so the sound can run round and round */
export const seamless = (x: Float32Array, seconds = 0.4): Float32Array => {
  const n = Math.round(seconds * SR);
  const out = x.slice(0, x.length - n);
  for (let i = 0; i < n; i++) {
    const k = i / n;
    out[i] = x[i] * Math.sqrt(k) + x[x.length - n + i] * Math.sqrt(1 - k);
  }
  return out;
};

/** Adds one sound into another */
export const mixIn = (into: Float32Array, x: Float32Array, at: number, gain = 1) => {
  const o = Math.round(at * SR);
  for (let i = 0; i < x.length && o + i < into.length; i++) if (o + i >= 0) into[o + i] += x[i] * gain;
};
