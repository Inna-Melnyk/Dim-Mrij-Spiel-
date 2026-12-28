import { edges, filter, hit, level, make, mixIn, rng, seamless, SR, TAU } from './dsp';

/** Everyday sounds of the house and the garden, all calculated */

const noise = (r: () => number) => () => r() * 2 - 1;

/** Air bubbles: that is what water sounds like */
function bubbles(x: Float32Array, r: () => number, perSecond: number, low: number, high: number, gain: number) {
  const secs = x.length / SR;
  for (let k = 0; k < secs * perSecond; k++) {
    const f = low * (high / low) ** r();
    const len = 0.012 + r() * 0.05;
    const g = gain * (0.3 + 0.7 * r());
    const at = Math.floor(r() * (x.length - len * SR));
    let a = 0;
    for (let i = 0; i < len * SR; i++) {
      const u = i / (len * SR);
      a += (f * (1 + 0.5 * u)) / SR;
      x[at + i] += g * Math.sin(TAU * a) * Math.sin(Math.PI * u) * (1 - u);
    }
  }
  return x;
}

const wash = (secs: number, seed: number, low: number, high: number, gain: number, wave = 0) => {
  const r = rng(seed);
  const n = noise(r);
  const [a, b] = [filter('high', low, 0.5), filter('low', high, 0.5)];
  return make(secs, (t) => b(a(n())) * gain * (1 - wave + wave * Math.sin(TAU * 0.37 * t + 2 * Math.sin(TAU * 0.11 * t))));
};

const crackle = (x: Float32Array, r: () => number, perSecond: number, gain: number) => {
  for (let k = 0; k < (x.length / SR) * perSecond; k++) {
    const at = Math.floor(r() * (x.length - 0.03 * SR));
    const g = gain * r() ** 3;
    const f = filter('band', 900 + r() * 3600, 1.2);
    for (let i = 0; i < 0.025 * SR; i++) x[at + i] += f(r() * 2 - 1) * g * hit(i / SR, 0.004, 0.0003) * 5;
  }
  return x;
};

/** As loud as asked on average; single peaks are rounded off */
const even = (x: Float32Array, db: number) => {
  const mean = Math.sqrt(x.reduce((s, v) => s + v * v, 0) / x.length) || 1;
  const k = 10 ** (db / 20) / mean;
  for (let i = 0; i < x.length; i++) x[i] = 0.7 * Math.tanh((x[i] * k) / 0.7);
  return x;
};

/** Loops: they run round and round without a seam */
const LOOPS: Record<string, () => Float32Array> = {
  shower: () => level(seamless(bubbles(wash(4.4, 1, 900, 7500, 0.5, 0.06), rng(2), 90, 700, 2600, 0.16)), 0.42),
  tap: () => level(seamless(bubbles(wash(3.4, 3, 700, 5200, 0.34, 0.08), rng(4), 70, 450, 1700, 0.2)), 0.36),
  bath: () => level(seamless(bubbles(wash(5.4, 5, 300, 1500, 0.1, 0.5), rng(6), 16, 260, 900, 0.3)), 0.3),
  fountain: () => level(seamless(bubbles(wash(5.4, 7, 600, 4200, 0.24, 0.12), rng(8), 60, 380, 1500, 0.22)), 0.34),
  pour: () => level(seamless(bubbles(wash(2.4, 9, 900, 4600, 0.16), rng(10), 60, 600, 2200, 0.24)), 0.32),
  sizzle: () => level(seamless(crackle(wash(4.4, 11, 2600, 8800, 0.4, 0.16), rng(12), 60, 0.5)), 0.34),
  fire: () => {
    const x = wash(5.4, 13, 60, 420, 1.1, 0.3);
    return level(seamless(crackle(x, rng(14), 13, 1.5)), 0.5);
  },
  blaze: () => level(seamless(crackle(wash(4.4, 15, 60, 900, 1.3, 0.35), rng(16), 45, 1.4)), 0.65),
  rain: () => level(seamless(crackle(wash(6.4, 17, 900, 7000, 0.4, 0.1), rng(18), 130, 0.55)), 0.4),
  wind: () => {
    const r = rng(19);
    const n = noise(r);
    let y = 0;
    let z = 0;
    // A slowly turning whistle
    return level(
      seamless(
        make(9.4, (t) => {
          const f = 330 + 170 * Math.sin(TAU * 0.13 * t) + 90 * Math.sin(TAU * 0.31 * t + 1);
          const k = (TAU * f) / SR;
          y += k * z;
          z += k * (n() * 0.35 - y - z * 0.55);
          return y * (0.6 + 0.4 * Math.sin(TAU * 0.17 * t + 2));
        }),
        1
      ),
      0.4
    );
  },
  crickets: () => {
    const x = new Float32Array(Math.round(6.4 * SR));
    for (const [f, every, at, g] of [
      [4300, 0.62, 0, 0.6],
      [4750, 0.8, 0.21, 0.35],
      [3900, 1.05, 0.5, 0.25],
    ])
      for (let t0 = at; t0 < 6.2; t0 += every)
        for (let c = 0; c < 3; c++)
          mixIn(
            x,
            make(0.04, (t) => Math.sin(TAU * f * t) * Math.sin(Math.PI * Math.min(1, t / 0.04)) ** 2),
            t0 + c * 0.055,
            g
          );
    return level(seamless(x), 0.2);
  },
  belt: () =>
    level(
      seamless(
        make(2.4, (t) => 0.5 * Math.sin(TAU * 62 * t) + 0.2 * Math.sin(TAU * 124 * t + 1) + 0.12 * Math.sin(TAU * 186 * t))
      ),
      0.24
    ),
  hiss: () => level(seamless(wash(2.4, 21, 1800, 9000, 0.6, 0.06)), 0.5),
  machine: () => level(seamless(bubbles(wash(2.6, 22, 250, 2600, 0.3, 0.1), rng(23), 26, 240, 700, 0.4)), 0.32),
};

const knock = (f: number, decay: number, click: number, clickF: number, seed: number) => {
  const r = rng(seed);
  const n = noise(r);
  const b = filter('band', clickF, 0.8);
  const k = 0.92 + r() * 0.16;
  return make(
    decay * 5 + 0.03,
    (t) => Math.sin(TAU * f * k * (t - 0.12 * t * t * 10)) * hit(t, decay) + b(n()) * click * hit(t, 0.007, 0.0005)
  );
};
const rustle = (secs: number, low: number, high: number, seed: number, grains = 0) => {
  const r = rng(seed);
  const n = noise(r);
  const [a, b] = [filter('high', low), filter('low', high)];
  let g = 1;
  return edges(
    make(secs, (t, i) => {
      if (grains && i % Math.round(SR / grains) === 0) g = r() ** 1.6 * 1.6;
      return b(a(n())) * g * Math.sin(Math.PI * Math.min(1, t / secs)) ** 0.7;
    })
  );
};
const tone = (f: number, secs: number, decay: number, partials: Array<[number, number]> = [[1, 1]]) =>
  edges(
    make(secs, (t) => partials.reduce((s, [m, g]) => s + g * Math.sin(TAU * f * m * t) * hit(t, decay / Math.sqrt(m), 0.003), 0))
  );
const join = (secs: number, ...bits: Array<[Float32Array, number, number?]>) => {
  const x = new Float32Array(Math.round(secs * SR));
  for (const [b, at, g] of bits) mixIn(x, b, at, g ?? 1);
  return x;
};
const chirp = (notes: Array<[number, number, number]>, gap: number) => {
  const x = new Float32Array(Math.round((notes.reduce((s, n) => s + n[2] + gap, 0) + 0.05) * SR));
  let at = 0;
  for (const [from, to, secs] of notes) {
    let a = 0;
    mixIn(
      x,
      make(secs, (t) => {
        a += (from * (to / from) ** (t / secs)) / SR;
        return Math.sin(TAU * a) * Math.sin((Math.PI * t) / secs) ** 0.8;
      }),
      at
    );
    at += secs + gap;
  }
  return x;
};
const splash = (power: number, seed: number) => {
  const r = rng(seed);
  const n = noise(r);
  const [a, b] = [filter('high', 260), filter('low', 1800 + 4200 * power)];
  const x = make(
    0.35 + power * 0.9,
    (t) =>
      b(a(n())) * hit(t, 0.06 + 0.2 * power, 0.012) +
      (power > 0.5 ? 0.9 * Math.sin(TAU * (95 - 40 * t) * t) * hit(t, 0.07, 0.004) : 0)
  );
  return bubbles(x, r, 40 + power * 60, 300, 1500, 0.16);
};

/** Single sounds; `v` = one of several takes, so nothing sounds like a machine */
const SHOTS: Record<string, (v: number) => Float32Array> = {
  step_wood: (v) => level(knock(118, 0.03, 0.5, 1500, 100 + v), 0.42),
  step_tile: (v) => level(knock(165, 0.016, 1.1, 2900, 110 + v), 0.34),
  step_soft: (v) => level(rustle(0.09, 90, 520, 120 + v), 0.3),
  step_grass: (v) => level(rustle(0.13, 1400, 5200, 130 + v, 160), 0.2),
  step_snow: (v) => level(rustle(0.17, 700, 3400, 140 + v, 240), 0.34),
  step_wet: (v) => level(join(0.2, [knock(140, 0.02, 0.5, 1800, 150 + v), 0], [splash(0.05, 155 + v), 0.01, 0.5]), 0.3),
  splash: (v) => level(splash(1, 160 + v), 0.75),
  stroke: (v) => level(splash(0.16, 170 + v), 0.32),
  page: (v) => level(join(0.4, [rustle(0.22, 1700, 7000, 180 + v, 90), 0], [rustle(0.12, 900, 4200, 190 + v), 0.2, 0.8]), 0.24),
  key: (v) =>
    level(
      join(0.09, [knock(260, 0.008, 1, 2400 + v * 260, 200 + v), 0], [knock(200, 0.006, 0.7, 1900, 210 + v), 0.055, 0.45]),
      0.2
    ),
  pencil: (v) => level(rustle(0.16 + 0.05 * v, 2100, 6200, 220 + v, 60), 0.15),
  brush: (v) => level(rustle(0.32 + 0.06 * v, 900, 3800, 230 + v, 40), 0.14),
  chop: (v) => level(knock(210, 0.018, 1, 2100, 240 + v), 0.4),
  scrub: (v) => level(rustle(0.2, 1100, 4600, 250 + v, 110), 0.22),
  munch: (v) => level(rustle(0.12, 500, 3200, 260 + v, 130), 0.2),
  clink: (v) =>
    level(
      tone(2100 + v * 330, 0.32, 0.06, [
        [1, 1],
        [2.76, 0.5],
        [5.4, 0.25],
      ]),
      0.16
    ),
  sip: (v) => level(rustle(0.26, 1500, 5200, 280 + v, 50), 0.12),
  dig: (v) => level(join(0.4, [rustle(0.2, 500, 3000, 290 + v, 150), 0], [knock(90, 0.03, 0.2, 700, 295 + v), 0.2, 0.7]), 0.32),
  hammer: (v) =>
    level(
      join(
        0.35,
        [knock(240, 0.02, 1, 2600, 300 + v), 0],
        [
          tone(1500 + 90 * v, 0.3, 0.05, [
            [1, 0.4],
            [2.7, 0.3],
          ]),
          0,
          0.5,
        ]
      ),
      0.4
    ),
  ratchet: () =>
    level(
      join(
        0.5,
        ...Array.from({ length: 9 }, (_, i): [Float32Array, number, number] => [
          knock(900, 0.004, 1, 3200, 310 + i),
          i * 0.045,
          0.7,
        ])
      ),
      0.22
    ),
  squeak: (v) => {
    let a = 0;
    return level(
      edges(
        make(0.42, (t) => {
          a += (430 + 60 * v + 190 * Math.sin((Math.PI * t) / 0.42)) / SR;
          const s = a % 1;
          return (
            (s < 0.5 ? 1 : -1) * 0.3 * Math.sin((Math.PI * t) / 0.42) + Math.sin(TAU * a) * 0.5 * Math.sin((Math.PI * t) / 0.42)
          );
        }),
        0.03
      ),
      0.09
    );
  },
  kiss: () => level(join(0.2, [chirp([[900, 2600, 0.05]], 0), 0], [rustle(0.05, 1500, 6000, 320), 0.03, 0.8]), 0.24),
  snore: (v) => {
    const r = rng(330 + v);
    const f = filter('low', 520);
    return level(
      edges(
        make(
          1.3,
          (t) =>
            f((r() * 2 - 1) * (0.25 + 0.75 * Math.max(0, Math.sin(TAU * 31 * t)) ** 2)) * Math.sin((Math.PI * t) / 1.3) ** 1.3
        ),
        0.05
      ),
      0.24
    );
  },
  breath: (v) => level(rustle(1.1, 300, 1500, 340 + v), 0.05),
  puff: (v) => level(rustle(0.34, 500, 2600, 345 + v), 0.14),
  flush: () => {
    const r = rng(350);
    const n = noise(r);
    const [a, b] = [filter('high', 160), filter('low', 2400)];
    const x = make(
      3.6,
      (t) => b(a(n())) * Math.min(1, t / 0.25) * Math.exp(-Math.max(0, t - 1.3) / 0.6) * (1 + 0.3 * Math.sin(TAU * 7 * t))
    );
    return level(edges(bubbles(x, r, 45, 200, 900, 0.3), 0.05), 0.42);
  },
  bird_a: (v) =>
    level(
      chirp(
        [
          [3100 + v * 120, 4300, 0.09],
          [4300, 3300, 0.1],
          [3100, 4400, 0.08],
          [4500, 3900, 0.14],
        ],
        0.05
      ),
      0.2
    ),
  bird_b: (v) =>
    level(
      chirp(
        Array.from({ length: 6 + v }, () => [5200, 4300, 0.045] as [number, number, number]),
        0.035
      ),
      0.13
    ),
  bird_c: (v) =>
    level(
      chirp(
        [
          [2300, 2350, 0.24],
          [1850 + v * 60, 1830, 0.3],
        ],
        0.08
      ),
      0.18
    ),
  owl: () =>
    level(
      chirp(
        [
          [420, 440, 0.18],
          [430, 400, 0.5],
        ],
        0.22
      ),
      0.16
    ),
  car: () => {
    const n = noise(rng(360));
    const f = filter('low', 520);
    return level(
      edges(
        make(
          5.5,
          (t) =>
            f(n()) * Math.sin((Math.PI * t) / 5.5) ** 3 +
            0.05 * Math.sin(TAU * (88 - 3 * t) * t) * Math.sin((Math.PI * t) / 5.5) ** 4
        ),
        0.2
      ),
      0.2
    );
  },
  thunder: (v) => {
    const r = rng(370 + v);
    const n = noise(r);
    const f = filter('low', 130);
    let g = 1;
    return level(
      edges(
        make(5, (t, i) => {
          if (i % 2600 === 0) g = 0.3 + r();
          return f(n()) * g * Math.min(1, t / 0.15) * Math.exp(-t / 1.4);
        }),
        0.1
      ),
      0.5
    );
  },
  doorbell: () =>
    level(
      join(
        1.7,
        [
          tone(659.3, 1.2, 0.35, [
            [1, 1],
            [2, 0.3],
            [3.01, 0.15],
          ]),
          0,
        ],
        [
          tone(523.3, 1.2, 0.45, [
            [1, 1],
            [2, 0.3],
            [3.01, 0.15],
          ]),
          0.42,
        ]
      ),
      0.36
    ),
  ring: () => {
    const x = join(1.3);
    [0, 0.16, 0.32, 0.62, 0.78].forEach((at, i) =>
      mixIn(
        x,
        tone([880, 1108.7, 1318.5, 1108.7, 1318.5][i], 0.4, 0.09, [
          [1, 1],
          [2, 0.2],
        ]),
        at
      )
    );
    return level(x, 0.24);
  },
  message: () => level(join(0.6, [tone(1174.7, 0.4, 0.08), 0], [tone(1568, 0.45, 0.12), 0.1]), 0.18),
  alarm: () =>
    level(
      edges(
        join(
          0.9,
          ...[0, 0.3, 0.6].map((at): [Float32Array, number] => [
            edges(
              make(0.16, (t) => Math.sin(TAU * 2900 * t)),
              0.01
            ),
            at,
          ])
        )
      ),
      0.24
    ),
  horn: () =>
    level(
      edges(
        make(0.5, (t) => (Math.sin(TAU * 392 * t) + Math.sin(TAU * 493.9 * t)) * (t < 0.14 || t > 0.22 ? 1 : 0.05)),
        0.02
      ),
      0.16
    ),
  pop: () => level(chirp([[380, 900, 0.05]], 0), 0.22),
  bounce: () => level(knock(150, 0.05, 0.3, 700, 380), 0.3),
  drum_kick: () =>
    level(
      make(0.35, (t) => Math.sin(TAU * (48 + 70 * Math.exp(-t / 0.03)) * t) * hit(t, 0.09)),
      0.7
    ),
  drum_snare: () => {
    const n = noise(rng(390));
    const h = filter('high', 1300);
    return level(
      make(0.3, (t) => h(n()) * hit(t, 0.06) + 0.5 * Math.sin(TAU * 190 * t) * hit(t, 0.04)),
      0.45
    );
  },
  drum_hat: (v) => {
    const n = noise(rng(395 + v));
    const h = filter('high', 6500);
    return level(
      make(v ? 0.25 : 0.08, (t) => h(n()) * hit(t, v ? 0.07 : 0.018, 0.001)),
      0.2
    );
  },
};

/** Average loudness of the loops in dB */
const LOUD: Record<string, number> = {
  shower: -21,
  tap: -23,
  bath: -28,
  fountain: -25,
  pour: -25,
  sizzle: -25,
  fire: -25,
  blaze: -19,
  rain: -24,
  wind: -27,
  crickets: -33,
  belt: -30,
  hiss: -20,
  machine: -25,
};
const cache = new Map<string, Float32Array>();
/** Takes of one sound */
export const TAKES = 4;
export const sampleNames = { loops: Object.keys(LOOPS), shots: Object.keys(SHOTS) };

export function sampleOf(name: string, take = 0): Float32Array {
  const key = `${name}:${take}`;
  let x = cache.get(key);
  if (!x) {
    x = LOOPS[name] ? even(LOOPS[name](), LOUD[name]) : edges(SHOTS[name](take), 0.002);
    cache.set(key, x);
  }
  return x;
}
