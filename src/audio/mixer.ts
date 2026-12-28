import { getUiPrefs, subscribeUiPrefs } from '../ui/uiPrefs';
import { rng, SR } from './dsp';
import { compose, MusicStyle, soundOf, Track } from './music';
import { sampleOf } from './samples';

export type Bus = 'music' | 'voice' | 'fx' | 'world';

/** Everything that is heard goes through here: four groups with their own loudness, a little room, a limiter */
class Mixer {
  ctx: AudioContext | null = null;
  private buses = {} as Record<Bus, GainNode>;
  private main!: GainNode;
  private room!: GainNode;
  private buffers = new WeakMap<Float32Array, AudioBuffer>();

  constructor() {
    if (typeof window === 'undefined') return;
    // Browsers only let a page make sounds after the first touch
    const wake = () => {
      if (getUiPrefs().sound) this.start();
    };
    for (const e of ['pointerup', 'touchend', 'click', 'keydown'])
      window.addEventListener(e, wake, { passive: true, capture: true });
    document.addEventListener('visibilitychange', () => {
      if (!this.ctx) return;
      if (document.hidden) void this.ctx.suspend().catch(() => {});
      else if (getUiPrefs().sound) void this.ctx.resume().catch(() => {});
    });
    subscribeUiPrefs(() => this.levels());
  }

  /** Running and allowed to be heard */
  get on(): boolean {
    return this.ctx?.state === 'running' && getUiPrefs().sound;
  }
  get now(): number {
    return this.ctx?.currentTime ?? 0;
  }

  start() {
    if (!this.ctx) {
      const Ctx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!Ctx) return;
      const ctx = new Ctx({ latencyHint: 'balanced' });
      this.ctx = ctx;
      const limiter = ctx.createDynamicsCompressor();
      limiter.threshold.value = -9;
      limiter.knee.value = 8;
      limiter.ratio.value = 12;
      limiter.attack.value = 0.004;
      limiter.release.value = 0.2;
      this.main = ctx.createGain();
      this.main.gain.value = 0;
      this.main.connect(limiter).connect(ctx.destination);
      // A small, soft room
      const echo = ctx.createConvolver();
      const tail = ctx.createBuffer(2, Math.round(ctx.sampleRate * 1.1), ctx.sampleRate);
      for (let c = 0; c < 2; c++) {
        const r = rng(50 + c);
        const x = tail.getChannelData(c);
        let y = 0;
        for (let i = 0; i < x.length; i++) {
          const t = i / ctx.sampleRate;
          y += (r() * 2 - 1 - y) * (0.6 - 0.45 * Math.min(1, t));
          x[i] = y * Math.exp(-t / 0.24) * Math.min(1, t / 0.008);
        }
      }
      echo.buffer = tail;
      this.room = ctx.createGain();
      this.room.connect(echo).connect(this.main);
      for (const [bus, wet] of [
        ['music', 0.16],
        ['voice', 0.1],
        ['fx', 0.04],
        ['world', 0.05],
      ] as Array<[Bus, number]>) {
        const g = ctx.createGain();
        const send = ctx.createGain();
        send.gain.value = wet;
        g.connect(this.main);
        g.connect(send).connect(this.room);
        this.buses[bus] = g;
      }
      this.levels(true);
    }
    if (this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume().catch(() => {});
  }

  private levels(now = false) {
    const p = getUiPrefs();
    if (!this.ctx) return;
    const t = this.ctx.currentTime;
    // What the ear takes for half as loud is much less than half
    const set = (g: GainNode, v: number) => (now ? g.gain.setValueAtTime(v, t) : g.gain.setTargetAtTime(v, t, 0.06));
    set(this.main, p.sound ? 1 : 0);
    set(this.buses.music, 2.1 * p.volMusic ** 2);
    set(this.buses.voice, 2 * p.volVoice ** 2);
    set(this.buses.fx, 1.5 * p.volFx ** 2);
    set(this.buses.world, 2.2 * p.volFx ** 2);
    if (p.sound && this.ctx.state !== 'running' && !document.hidden) void this.ctx.resume().catch(() => {});
  }

  bus(b: Bus): GainNode {
    return this.buses[b];
  }

  buffer(x: Float32Array): AudioBuffer {
    let b = this.buffers.get(x);
    if (!b) {
      b = this.ctx!.createBuffer(1, x.length, SR);
      b.getChannelData(0).set(x);
      this.buffers.set(x, b);
    }
    return b;
  }

  /** Plays a sound once. `pan` -1 left … 1 right */
  play(
    x: Float32Array,
    o: { bus?: Bus; gain?: number; rate?: number; pan?: number; delay?: number } = {}
  ): AudioBufferSourceNode | null {
    if (!this.on || !this.ctx || (o.gain ?? 1) < 0.004) return null;
    const src = this.ctx.createBufferSource();
    src.buffer = this.buffer(x);
    src.playbackRate.value = o.rate ?? 1;
    const g = this.ctx.createGain();
    g.gain.value = o.gain ?? 1;
    src.connect(g);
    let end: AudioNode = g;
    if (o.pan && this.ctx.createStereoPanner) {
      const p = this.ctx.createStereoPanner();
      p.pan.value = Math.max(-1, Math.min(1, o.pan));
      end = g.connect(p);
    }
    end.connect(this.buses[o.bus ?? 'fx']);
    src.onended = () => {
      src.disconnect();
      g.disconnect();
      if (end !== g) end.disconnect();
    };
    src.start(this.ctx.currentTime + (o.delay ?? 0));
    return src;
  }

  shot(name: string, o: { bus?: Bus; gain?: number; rate?: number; pan?: number; delay?: number; take?: number } = {}) {
    if (this.on) this.play(sampleOf(name, o.take ?? 0), o);
  }
}
export const mixer = new Mixer();

/** Plays composed tracks note by note, a moment ahead of time */
export class Player {
  private out: GainNode | null = null;
  private track: Track | null = null;
  private from = 0;
  private next = 0;
  private sounding: AudioBufferSourceNode[] = [];

  constructor(private dest: () => AudioNode) {}

  get playing(): boolean {
    return Boolean(this.track);
  }

  begin(style: MusicStyle, seed: number, skill?: number, gain = 1) {
    if (!mixer.on || !mixer.ctx) return;
    this.stop(0.4);
    this.out = mixer.ctx.createGain();
    this.out.gain.value = gain;
    this.out.connect(this.dest());
    this.track = compose(style, seed, skill);
    this.from = mixer.now + 0.15;
    this.next = 0;
  }

  /** Call a few times a second. False when the piece is over */
  tick(): boolean {
    const { ctx } = mixer;
    if (!this.track || !this.out || !ctx) return false;
    const t = mixer.now - this.from;
    const { notes } = this.track;
    while (this.next < notes.length && notes[this.next].t < t + 0.9) {
      const n = notes[this.next++];
      if (n.t < t - 0.05) continue;
      const { x, rate } = soundOf(n.i, n.m);
      const src = ctx.createBufferSource();
      src.buffer = mixer.buffer(x);
      src.playbackRate.value = rate;
      const g = ctx.createGain();
      const at = this.from + Math.max(n.t, t);
      g.gain.setValueAtTime(n.v, at);
      g.gain.setTargetAtTime(0, at + n.d, 0.09);
      src.connect(g).connect(this.out);
      src.start(at);
      src.stop(Math.min(at + n.d + 0.6, at + x.length / SR / rate + 0.05));
      src.onended = () => {
        src.disconnect();
        g.disconnect();
        this.sounding = this.sounding.filter((s) => s !== src);
      };
      this.sounding.push(src);
    }
    if (t < this.track.secs) return true;
    this.track = null;
    return false;
  }

  stop(fade = 1.2) {
    const { ctx } = mixer;
    this.track = null;
    if (!this.out || !ctx) return;
    const out = this.out;
    const last = this.sounding;
    this.out = null;
    this.sounding = [];
    out.gain.cancelScheduledValues(mixer.now);
    out.gain.setTargetAtTime(0, mixer.now, fade / 3);
    for (const s of last) {
      try {
        s.stop(mixer.now + fade);
      } catch {
        /* already over */
      }
    }
    window.setTimeout(() => out.disconnect(), fade * 1000 + 200);
  }
}
