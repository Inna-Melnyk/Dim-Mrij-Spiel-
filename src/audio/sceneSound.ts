import { flat } from '../engine/levels';
import type { SimEmotionId, WeatherType } from '../types/game';
import { filter, hash, SR } from './dsp';
import { mixer, Player } from './mixer';
import { sampleOf, TAKES } from './samples';
import { soundEngine } from './soundEngine';
import { animal, babble, babyCry, cough, laugh, Mood, say, sigh, sing, Voice, voiceOf } from './voice';

/** What the scene tells about a Sim every frame */
export interface HeardSim {
  id: string;
  x: number;
  z: number;
  kind: string;
  /** Seconds since it began */
  since: number;
  age?: string;
  gender?: string;
  emotion: SimEmotionId;
  /** Steps: one cycle holds two of them */
  walk: number;
  walking: boolean;
  floor: 'wood' | 'tile' | 'soft' | 'grass' | 'snow';
  wet: boolean;
  furnitureId?: string;
  catalogId?: string;
  /** Whom this Sim talks to */
  partner?: string;
  tone?: string;
  /** Musical skill, 0..10 */
  skill: number;
  asleep: boolean;
  selected?: boolean;
  visitor?: boolean;
  /** How well a toddler talks, 1..5 */
  speech?: number;
  /** A little one who needs something */
  unhappy?: boolean;
  /** Not well just now */
  ail?: 'cough' | 'sneeze' | 'belly';
}

interface View {
  /** Where the camera looks, how far away it is, and its right-hand direction */
  x: number;
  z: number;
  far: number;
  rx: number;
  rz: number;
  paused: boolean;
  fast: number;
  build: boolean;
  indoors: boolean;
  hour: number;
  weather: WeatherType;
  season: string;
}

interface Loop {
  src: AudioBufferSourceNode;
  gain: GainNode;
  pan?: StereoPannerNode;
  seen: number;
  shown: number;
}
interface Speech {
  start: number;
  shape: Float32Array;
}
interface Mind {
  voice: Voice;
  look: string;
  half: number;
  kind: string;
  next: number;
  n: number;
  speech?: Speech;
  ail?: boolean;
  /** How well a toddler talks */
  words?: number;
}

const LOOP_OF: Record<string, [name: string, gain: number, rate?: number]> = {
  shower: ['shower', 0.8],
  bath: ['bath', 0.8],
  washhands: ['tap', 0.7],
  dishes: ['tap', 0.75],
  stir: ['sizzle', 0.75],
  water: ['pour', 0.7],
  extinguish: ['hiss', 0.9],
  belt_walk: ['belt', 0.7],
  belt_run: ['belt', 0.9, 1.35],
  brew: ['machine', 0.8],
};
/** [sound, seconds between, how much that varies, loudness] */
const BEATS: Record<string, [name: string, every: number, vary: number, gain: number]> = {
  chop: ['chop', 0.34, 0.12, 0.55],
  type: ['key', 0.15, 0.3, 0.6],
  write: ['pencil', 0.4, 0.7, 0.7],
  draw: ['pencil', 0.45, 0.6, 0.7],
  paint: ['brush', 0.9, 1.2, 0.8],
  read: ['page', 9, 7, 0.8],
  scrub: ['scrub', 0.42, 0.06, 0.8],
  wipe: ['scrub', 0.55, 0.1, 0.55],
  repair: ['hammer', 0.62, 0.7, 0.75],
  garden: ['dig', 1.5, 0.6, 0.8],
  snowbuild: ['brush', 0.62, 0.3, 0.7],
  snowangel: ['brush', 1.05, 0.1, 0.8],
  trim: ['chop', 0.7, 0.4, 0.3],
  eat: ['munch', 0.95, 1.2, 0.7],
  snack: ['munch', 0.7, 0.8, 0.7],
  drink: ['sip', 4.2, 3, 0.8],
  swing: ['squeak', 1.45, 0.05, 0.7],
  ride: ['squeak', 1.2, 0.05, 0.4],
  weights: ['puff', 2.1, 0.3, 0.8],
  exercise: ['puff', 1.3, 0.3, 0.6],
  pushups: ['puff', 2.4, 0.1, 0.8],
  boardgame: ['pop', 5, 5, 0.35],
  serve: ['clink', 0.8, 0.5, 0.6],
  dishes: ['clink', 1.2, 1, 0.5],
  swim: ['stroke', 1.25, 0.15, 0.7],
  skate: ['brush', 1.0, 0.1, 0.7],
  fishing: ['stroke', 11, 5, 0.25],
  tread: ['stroke', 1.9, 0.9, 0.4],
  bath: ['stroke', 3.2, 2.4, 0.3],
  blocks: ['pop', 2.2, 1.6, 0.5],
};
const TALKS = /^(teachtalk|storytime|prattle|cheeron|talk|flirt|argue|speech|teach|phone|comfort|joke|gossip)$/;
const MOOD: Partial<Record<SimEmotionId, Mood>> = {
  happy: 'happy',
  excited: 'excited',
  confident: 'happy',
  romantic: 'tender',
  sad: 'sad',
  lonely: 'sad',
  stressed: 'angry',
  angry: 'angry',
};
const FRIENDLY_TUNES = [
  [
    [67, 0.4],
    [64, 0.4],
    [60, 0.7],
    [62, 0.35],
    [64, 0.35],
    [67, 0.9],
  ],
  [
    [60, 0.35],
    [62, 0.35],
    [64, 0.35],
    [67, 0.8],
    [65, 0.35],
    [64, 0.35],
    [62, 0.9],
  ],
  [
    [72, 0.6],
    [71, 0.3],
    [67, 0.6],
    [69, 0.3],
    [67, 0.3],
    [64, 0.9],
  ],
];

class SceneSound {
  private view: View = {
    x: 0,
    z: 0,
    far: 12,
    rx: 1,
    rz: 0,
    paused: false,
    fast: 1,
    build: false,
    indoors: false,
    hour: 12,
    weather: 'sunny',
    season: 'summer',
  };
  private loops = new Map<string, Loop>();
  private minds = new Map<string, Mind>();
  private chats = new Map<string, { turn: number; next: number; seen: number }>();
  private frame = 0;
  private slowAt = 0;
  private slow = false;
  private talking: number[] = [];
  private nature = { bird: 0, car: 0, thunder: 0, alarm: 0, tv: 0 };
  /** Things that play: radio, piano, guitar */
  private bands = new Map<string, { player: Player; out: GainNode; seen: number; tickAt: number }>();
  private pets = new Map<string, { act: string; next: number }>();
  private asked = new Map<string, 'hello' | 'yes' | 'no' | 'happy' | 'ow'>();
  private cheer = false;
  private guests: Set<string> | null = null;
  private guestsNow = new Set<string>();

  constructor() {
    soundEngine.onCelebrate = () => (this.cheer = true);
  }

  /** The player has asked this Sim to do something: an answer as soon as the scene is drawn */
  answer(id: string, saying: 'hello' | 'yes' | 'no' | 'happy' | 'ow' = 'yes') {
    this.asked.set(id, saying);
  }

  begin(view: View) {
    this.view = view;
    this.frame++;
    const t = mixer.now;
    // Volumes follow the camera ten times a second; that is enough for the ear
    this.slow = t - this.slowAt > 0.1 || t < this.slowAt;
    if (this.slow) this.slowAt = t;
  }

  /** Loudness and side of something in the scene */
  private hear(x: number, z: number, reach = 5) {
    // Upstairs: the same place on the plan
    x = flat(x);
    const v = this.view;
    const dx = x - v.x;
    const dz = z - v.z;
    const d = Math.hypot(dx, dz);
    const near = 1 / (1 + (d / reach) ** 2);
    const zoom = Math.min(1.15, 9.5 / Math.max(5, v.far)) ** 0.8;
    return { gain: near * zoom * (v.build ? 0.25 : 1), pan: Math.max(-0.7, Math.min(0.7, (dx * v.rx + dz * v.rz) / 9)) };
  }

  private shot(name: string, x: number, z: number, gain: number, rate = 1, reach?: number) {
    const h = this.hear(x, z, reach);
    mixer.shot(name, {
      bus: 'world',
      gain: gain * h.gain,
      pan: h.pan,
      take: Math.floor(Math.random() * TAKES),
      rate: rate * (0.95 + Math.random() * 0.1),
    });
  }

  /** Keeps a sound running for as long as it is asked for every frame. No place = everywhere */
  loop(key: string, name: string, gain: number, at?: { x: number; z: number }, rate = 1) {
    const { ctx } = mixer;
    if (!mixer.on || !ctx) return;
    let l = this.loops.get(key);
    if (l && !this.slow) {
      l.seen = this.frame;
      return;
    }
    const h = at ? this.hear(at.x, at.z) : { gain: 1, pan: 0 };
    const want = gain * h.gain;
    if (!l) {
      if (want < 0.006) return;
      const src = ctx.createBufferSource();
      const x = sampleOf(name);
      src.buffer = mixer.buffer(x);
      src.loop = true;
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      g.gain.value = 0;
      src.connect(g);
      const pan = ctx.createStereoPanner?.();
      if (pan) g.connect(pan).connect(mixer.bus('world'));
      else g.connect(mixer.bus('world'));
      src.start(0, Math.random() * (x.length / SR - 0.1));
      l = { src, gain: g, pan, seen: this.frame, shown: 0 };
      this.loops.set(key, l);
    }
    l.seen = this.frame;
    if (Math.abs(l.shown - want) > 0.004) {
      l.shown = want;
      l.gain.gain.setTargetAtTime(want, ctx.currentTime, 0.12);
    }
    l.pan?.pan.setTargetAtTime(h.pan, ctx.currentTime, 0.12);
  }

  private mind(s: Pick<HeardSim, 'id' | 'age' | 'gender'>): Mind {
    const look = `${s.age}|${s.gender}`;
    let m = this.minds.get(s.id);
    if (!m || m.look !== look) {
      m = { voice: voiceOf(s.id, s.age, s.gender), look, half: -1, kind: '', next: 0, n: hash(s.id) % 9973, speech: undefined };
      this.minds.set(s.id, m);
    }
    return m;
  }

  /** Gives somebody's mouth a sound; returns how long it takes */
  private speak(m: Mind, x: Float32Array, at: { x: number; z: number }, gain = 1): number {
    const t = mixer.now;
    this.talking = this.talking.filter((e) => e > t);
    if (this.talking.length >= 3) return 0.8;
    const h = this.hear(at.x, at.z, 6);
    if (!mixer.play(x, { bus: 'voice', gain: gain * h.gain, pan: h.pan })) return 1;
    // The mouth opens with the voice
    const step = Math.round(SR / 30);
    const shape = new Float32Array(Math.ceil(x.length / step));
    for (let i = 0; i < x.length; i++) shape[(i / step) | 0] = Math.max(shape[(i / step) | 0], Math.abs(x[i]));
    m.speech = { start: t, shape };
    this.talking.push(t + x.length / SR);
    return x.length / SR;
  }

  /** How wide a Sim's mouth is open, 0..1; null when silent */
  mouth(id: string): number | null {
    const s = this.minds.get(id)?.speech;
    if (!s || !mixer.on) return null;
    const i = Math.floor((mixer.now - s.start) * 30);
    return i >= 0 && i < s.shape.length ? Math.min(1, s.shape[i] * 1.5) : null;
  }

  /** A word at a special moment, e.g. when the player speaks to a Sim */
  word(s: Pick<HeardSim, 'id' | 'age' | 'gender' | 'x' | 'z' | 'emotion'>, saying: 'hello' | 'yes' | 'no' | 'happy' | 'ow') {
    if (!mixer.on || this.view.build) return;
    const m = this.mind(s);
    if (m.speech && mixer.now - m.speech.start < m.speech.shape.length / 30) return;
    if (s.age === 'newborn' || s.age === 'infant') this.speak(m, babble(m.voice, ++m.n), s, 0.7);
    else
      this.speak(
        m,
        say(m.voice, saying === 'happy' ? 'excited' : saying === 'ow' ? 'sad' : (MOOD[s.emotion] ?? 'calm'), saying, 0, ++m.n),
        s,
        0.85
      );
  }

  sim(s: HeardSim) {
    if (s.visitor) this.guestsNow.add(s.id);
    if (!mixer.on) return;
    if (s.visitor && this.guests && !this.guests.has(s.id)) {
      soundEngine.signal('doorbell');
      this.asked.set(s.id, 'hello');
    }
    const word = this.asked.get(s.id) ?? (this.cheer && s.selected ? 'happy' : null);
    if (word) {
      this.asked.delete(s.id);
      if (word === 'happy') this.cheer = false;
      if (!s.asleep) this.word(s, word);
    }
    const v = this.view;
    const t = mixer.now;
    const m = this.mind(s);
    const began = m.kind !== s.kind;
    const was = m.kind;
    if (began) {
      m.kind = s.kind;
      m.next = t + 0.25 + Math.random() * 0.5;
    }
    // Steps
    const half = Math.floor(s.walk * 2);
    if (s.walking && half !== m.half && !v.paused) {
      const small = s.age === 'toddler' || s.age === 'child';
      this.shot(`step_${s.wet ? 'wet' : s.floor}`, s.x, s.z, small ? 0.34 : 0.55, small ? 1.25 : 1, 4);
    }
    m.half = half;
    if (v.paused) return;

    if (s.ail && !m.ail) this.speak(m, s.ail === 'belly' ? sigh(m.voice, 'effort', ++m.n) : cough(m.voice, s.ail === 'sneeze', ++m.n), s, 0.7);
    m.ail = Boolean(s.ail);
    if (began && was === 'toilet') this.shot('flush', s.x, s.z, 0.7);
    if (began && s.kind === 'kiss') this.shot('kiss', s.x, s.z, 0.8);
    if (began && (s.kind === 'hug' || s.kind === 'relaxing') && s.age !== 'newborn')
      this.speak(m, sigh(m.voice, 'mmm', ++m.n), s, 0.6);

    const loop = LOOP_OF[s.kind];
    if (loop && s.since > 0.4) this.loop(`sim ${s.id}`, loop[0], loop[1], s, loop[2]);

    // Music made at home
    if ((s.kind === 'piano' || s.kind === 'guitar') && s.since > 0.6) this.band(s.furnitureId ?? s.id, s.kind, s, s.skill);
    if (s.kind === 'dance' && s.catalogId === 'music_speaker') this.radio(s.furnitureId ?? s.id, s);

    if (t < m.next) return;
    const again = (every: number, vary: number) => (m.next = t + every + Math.random() * vary);

    m.words = s.speech;
    if (s.age === 'toddler' && !s.asleep && !TALKS.test(s.kind) && (s.unhappy || s.speech! <= 2)) {
      // Cries for whatever it cannot name yet
      if (s.unhappy) again(this.speak(m, s.speech! <= 2 ? babyCry(m.voice, ++m.n) : say(m.voice, 'sad', 'no', 1, ++m.n), s, 0.55) + 3, 5);
      else again(this.speak(m, babble(m.voice, ++m.n), s, 0.4) + 8, 12);
      return;
    }
    if (s.age === 'newborn' || s.age === 'infant') {
      if (s.asleep) again(3, 2);
      else if (s.unhappy) again(this.speak(m, babyCry(m.voice, ++m.n), s, 0.62) + 0.6, 2);
      else again(this.speak(m, babble(m.voice, ++m.n), s, 0.5) + 5, 9);
      return;
    }
    if (s.asleep) {
      const snores = s.age === 'adult' || s.age === 'elder';
      this.shot(snores && hash(s.id) % 3 === 0 ? 'snore' : 'breath', s.x, s.z, 0.6);
      again(3.4, 0.6);
      return;
    }
    if (s.kind === 'drums') {
      const e = Math.round(t / 0.25) % 8;
      if (s.skill > 2 || Math.random() > 0.25)
        this.shot(e % 4 === 0 ? 'drum_kick' : e % 4 === 2 ? 'drum_snare' : 'drum_hat', s.x, s.z, 0.6);
      if (e % 2 === 0) this.shot('drum_hat', s.x, s.z, 0.4);
      m.next = (Math.round(t / 0.25) + 1) * 0.25 + (s.skill < 4 ? Math.random() * 0.05 : 0);
      return;
    }
    if (s.kind === 'sing') {
      const tune = FRIENDLY_TUNES[++m.n % FRIENDLY_TUNES.length].map(([n, d]) => ({
        m: n + (s.skill < 3 && Math.random() < 0.3 ? 1 : 0),
        d,
      }));
      again(this.speak(m, sing(m.voice, tune, m.n), s, 0.8) + 0.4, 0.8);
      return;
    }
    if (TALKS.test(s.kind)) {
      if (s.partner) {
        this.chat(s, t);
        m.next = t + 0.12;
      } else {
        const long = s.kind === 'speech' || s.kind === 'teach' ? 5 : 3;
        again(
          this.speak(
            m,
            s.speech === 1
              ? babble(m.voice, ++m.n)
              : say(m.voice, MOOD[s.emotion] ?? 'calm', 'talk', s.speech ? s.speech - 2 : 1 + Math.floor(Math.random() * long), ++m.n, Math.random() < 0.3),
            s,
            0.62
          ) + (s.kind === 'phone' ? 2.5 : 0.7),
          2
        );
      }
      return;
    }
    const cries: Partial<Record<string, () => Float32Array>> = {
      vent: () => say(m.voice, 'angry', Math.random() < 0.4 ? 'no' : 'talk', 2, m.n),
      cry: () => sigh(m.voice, 'sob', m.n),
      giggle: () => laugh(m.voice, m.n),
      jump: () => (Math.random() < 0.5 ? laugh(m.voice, m.n) : say(m.voice, 'excited', 'happy', 1, m.n)),
      dream: () => sigh(m.voice, 'mmm', m.n),
      stumble: () => say(m.voice, 'sad', 'ow', 0, m.n),
      strut: () => sigh(m.voice, 'ooh', m.n),
    };
    const cry = cries[s.kind];
    if (cry) {
      m.n++;
      again(this.speak(m, cry(), s, 0.65) + (s.kind === 'stumble' ? 4 : 1), 2);
      return;
    }
    if (s.kind === 'mourn') {
      again(this.speak(m, sigh(m.voice, 'sob', ++m.n), s, 0.5) + 4, 5);
      return;
    }
    const beat = BEATS[s.kind];
    if (beat && s.since > 0.5) {
      this.shot(beat[0], s.x, s.z, beat[3]);
      again(beat[1], beat[2]);
      return;
    }
    again(1, 1);
  }

  /** Two people take turns; the listener answers, laughs or grumbles */
  private chat(s: HeardSim, t: number) {
    const key = s.id;
    let c = this.chats.get(key);
    if (!c || t - c.seen > 6) this.chats.set(key, (c = { turn: 0, next: t, seen: t }));
    c.seen = t;
    if (t < c.next) return;
    const other = this.minds.get(s.partner!);
    const answers = c.turn % 3 === 2 && other;
    const m = answers ? other : this.mind(s);
    const mood: Mood =
      s.tone === 'conflict' || s.kind === 'argue'
        ? 'angry'
        : s.tone === 'romantic' || s.kind === 'flirt'
          ? 'tender'
          : s.tone === 'funny'
            ? 'excited'
            : answers
              ? 'calm'
              : (MOOD[s.emotion] ?? 'calm');
    m.n++;
    const joke = (s.tone === 'funny' && (answers || Math.random() < 0.3)) || (mood === 'happy' && Math.random() < 0.15);
    const x = joke
      ? laugh(m.voice, m.n)
      : m.words === 1
      ? babble(m.voice, m.n)
      : answers && Math.random() < 0.5
        ? say(m.voice, mood, mood === 'angry' ? 'no' : 'yes', 0, m.n)
        : say(
            m.voice,
            mood,
            c.turn === 0 && mood !== 'angry' ? 'hello' : 'talk',
            c.turn === 0 && mood !== 'angry' ? 0 : answers ? 2 : 2 + Math.floor(Math.random() * 4),
            m.n,
            Math.random() < 0.35
          );
    c.next = t + this.speak(m, x, s, answers ? 0.75 : 0.85) + 0.18 + Math.random() * 0.4;
    c.turn++;
  }

  private band(key: string, style: 'piano' | 'guitar' | 'radio', at: { x: number; z: number }, skill: number) {
    const { ctx } = mixer;
    if (!ctx) return;
    let b = this.bands.get(key);
    if (!b) {
      const out = ctx.createGain();
      out.gain.value = 0;
      out.connect(mixer.bus('music'));
      b = { player: new Player(() => out), out, seen: 0, tickAt: 0 };
      this.bands.set(key, b);
    }
    b.seen = this.frame;
    if (!this.slow) return;
    b.out.gain.setTargetAtTime(this.hear(at.x, at.z, 7).gain * 1.25, ctx.currentTime, 0.12);
    if (mixer.now - b.tickAt < 0.25) return;
    b.tickAt = mixer.now;
    if (!b.player.tick()) b.player.begin(style, Math.floor(Math.random() * 1e6), skill);
  }
  radio(key: string, at: { x: number; z: number }) {
    if (!this.view.paused) this.band(key, 'radio', at, 10);
  }

  /** A film on TV: far voices behind a small loudspeaker */
  tv(key: string, at: { x: number; z: number }) {
    if (!mixer.on || this.view.paused || mixer.now < this.nature.tv) return;
    const n = Math.floor(Math.random() * 1e6);
    const v = voiceOf(`tv${n % 7}`, 'adult', n % 2 ? 'male' : 'female');
    const x =
      n % 5 === 0
        ? laugh(v, n)
        : say(v, (['calm', 'excited', 'happy', 'angry'] as Mood[])[n % 4], 'talk', 2 + (n % 5), n, n % 3 === 0);
    const [lo, hi] = [filter('low', 2300), filter('high', 420)];
    for (let i = 0; i < x.length; i++) x[i] = lo(hi(x[i]));
    const h = this.hear(at.x, at.z);
    mixer.play(x, { bus: 'world', gain: 0.4 * h.gain, pan: h.pan });
    this.nature.tv = mixer.now + x.length / SR + 0.2 + Math.random() * 1.1;
  }

  pet(p: { id: string; kind: 'cat' | 'dog'; x: number; z: number; act?: string; hungry: boolean; loved: boolean }) {
    if (!mixer.on || this.view.paused) return;
    const t = mixer.now;
    let q = this.pets.get(p.id);
    if (!q) this.pets.set(p.id, (q = { act: p.act ?? '', next: t + 4 + Math.random() * 14 }));
    const act = p.act ?? '';
    if (q.act !== act) {
      q.act = act;
      if (act === 'play' || act === 'trick') q.next = Math.min(q.next, t + 0.4);
    }
    if (t < q.next) return;
    const seed = Math.floor(Math.random() * 1e6);
    const x =
      act === 'sleep'
        ? p.kind === 'cat'
          ? animal('purr', seed)
          : null
        : p.kind === 'cat'
          ? animal(p.loved && !p.hungry && seed % 2 ? 'purr' : 'meow', seed)
          : animal(p.hungry ? 'whine' : 'bark', seed);
    const h = this.hear(p.x, p.z);
    if (x) mixer.play(x, { bus: 'voice', gain: 0.42 * h.gain, pan: h.pan, rate: 0.94 + (hash(p.id) % 100) / 700 });
    q.next = t + (p.hungry ? 7 : act === 'play' ? 5 : 22) + Math.random() * 20;
  }

  /** Fire in the house: flames and the smoke alarm */
  fire(at: { x: number; z: number }, detector: boolean) {
    this.loop('blaze', 'blaze', 1, at);
    if (!detector || this.view.paused || mixer.now < this.nature.alarm) return;
    this.nature.alarm = mixer.now + 1.5;
    mixer.shot('alarm', { bus: 'world', gain: 0.5 });
  }

  end() {
    this.guests = this.guestsNow;
    this.guestsNow = new Set();
    this.asked.clear();
    const v = this.view;
    const t = mixer.now;
    if (mixer.on) {
      // The world outside, quieter behind walls and from up high
      const out = (v.indoors ? 0.35 : 1) * (v.build ? 0.45 : 1) * (v.paused ? 0.6 : 1);
      const day = v.hour > 5 && v.hour < 20.5;
      if (v.weather === 'rain') this.loop('rain', 'rain', 0.75 * out);
      const windy = v.weather === 'snow' ? 0.5 : v.season === 'autumn' ? 0.3 : v.weather === 'rain' ? 0.28 : 0.1;
      this.loop('wind', 'wind', windy * out);
      if (!day && v.season !== 'winter' && v.season !== 'autumn' && v.weather !== 'rain')
        this.loop('crickets', 'crickets', 0.6 * out);
      if (!v.paused) {
        if (t > this.nature.bird) {
          const singing = day && v.season !== 'winter' && v.weather !== 'rain';
          if (this.nature.bird && (singing || (!day && Math.random() < 0.12)))
            mixer.shot(singing ? ['bird_a', 'bird_b', 'bird_c'][Math.floor(Math.random() * 3)] : 'owl', {
              bus: 'world',
              gain: (0.2 + Math.random() * 0.45) * out,
              pan: Math.random() * 1.6 - 0.8,
              take: Math.floor(Math.random() * TAKES),
              rate: 0.92 + Math.random() * 0.16,
            });
          this.nature.bird = t + (v.season === 'spring' || v.hour < 8 ? 1.5 : 4) + Math.random() * 8;
        }
        if (t > this.nature.car) {
          if (this.nature.car)
            mixer.shot('car', { bus: 'world', gain: 0.6 * out, pan: Math.random() - 0.5, rate: 0.9 + Math.random() * 0.25 });
          this.nature.car = t + 25 + Math.random() * 60;
        }
        if (v.weather === 'rain' && t > this.nature.thunder) {
          if (this.nature.thunder)
            mixer.shot('thunder', { bus: 'world', gain: 0.75 * out, take: Math.floor(Math.random() * TAKES) });
          this.nature.thunder = t + 30 + Math.random() * 70;
        }
      }
    }
    for (const [key, l] of this.loops) {
      if (l.seen === this.frame && mixer.ctx) continue;
      this.loops.delete(key);
      l.gain.gain.setTargetAtTime(0, t, 0.12);
      l.src.stop(t + 0.7);
      l.src.onended = () => {
        l.src.disconnect();
        l.gain.disconnect();
        l.pan?.disconnect();
      };
    }
    for (const [key, b] of this.bands) {
      if (b.seen === this.frame) continue;
      this.bands.delete(key);
      b.player.stop(0.7);
      window.setTimeout(() => b.out.disconnect(), 1200);
    }
    soundEngine.setMusicAtHome(this.bands.size > 0);
  }

  /** A few words to try out the volume */
  sample() {
    const n = Math.floor(Math.random() * 1e5);
    mixer.play(say(voiceOf(`${n % 9}`, 'adult', n % 2 ? 'male' : 'female'), 'happy', 'talk', 2, n), { bus: 'voice', gain: 0.8 });
  }

  /** The scene is closed */
  silence() {
    this.frame++;
    this.guests = null;
    for (const l of this.loops.values()) {
      l.gain.gain.setTargetAtTime(0, mixer.now, 0.1);
      l.src.stop(mixer.now + 0.5);
    }
    this.loops.clear();
    for (const b of this.bands.values()) {
      b.player.stop(0.4);
      window.setTimeout(() => b.out.disconnect(), 900);
    }
    this.bands.clear();
    this.minds.clear();
    this.chats.clear();
    this.pets.clear();
    soundEngine.setMusicAtHome(false);
  }
}
export const sceneSound = new SceneSound();
