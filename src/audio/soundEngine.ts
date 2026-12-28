import { mixer, Player } from './mixer';
import type { MusicStyle } from './music';
import { TAKES } from './samples';
import { make, hit, TAU, edges, mixIn, SR } from './dsp';

/** Where the player is: every place has music of its own */
export type Place = 'home' | 'build' | 'create' | 'town' | null;

const blip = (from: number, to: number, secs: number, soft = 0) => {
  let a = 0;
  return edges(
    make(secs, (t) => {
      a += (from * (to / from) ** (t / secs)) / SR;
      return (Math.sin(TAU * a) + soft * Math.sin(TAU * 2 * a)) * hit(t, secs / 3.2, 0.003);
    })
  );
};
const chime = (notes: number[], gap: number, ring: number) => {
  const x = new Float32Array(Math.round((notes.length * gap + ring * 4) * SR));
  notes.forEach((f, i) =>
    mixIn(
      x,
      make(ring * 4, (t) => (Math.sin(TAU * f * t) + 0.3 * Math.sin(TAU * f * 2 * t) * hit(t, ring / 3)) * hit(t, ring, 0.004)),
      i * gap
    )
  );
  return edges(x, 0.01);
};
const UI: Record<string, () => Float32Array> = {
  tap: () => blip(560, 380, 0.07),
  place: () => blip(210, 440, 0.13, 0.4),
  sell: () => chime([587.33, 880], 0.07, 0.09),
  celebrate: () => chime([523.25, 659.25, 783.99, 1046.5], 0.085, 0.2),
  open: () => blip(185, 300, 0.13, 0.5),
  close: () => blip(210, 112, 0.1, 0.4),
};
const LOUD: Record<string, number> = { tap: 0.09, place: 0.16, sell: 0.13, celebrate: 0.14, open: 0.06, close: 0.07 };

class SoundEngine {
  private ui = new Map<string, Float32Array>();
  private doorAt = 0;
  private place: Place = null;
  private style: MusicStyle | null = null;
  private evening = false;
  private creating = false;
  private quietUntil = 0;
  private seed = Math.floor(Math.random() * 1e6);
  private player = new Player(() => mixer.bus('music'));
  /** Somebody plays the radio or the piano: the music from nowhere waits */
  private musicAtHome = false;

  constructor() {
    if (typeof window !== 'undefined') window.setInterval(() => this.music(), 280);
  }

  private click(name: string) {
    if (!mixer.on) return;
    let x = this.ui.get(name);
    if (!x) this.ui.set(name, (x = UI[name]()));
    mixer.play(x, { gain: LOUD[name] });
  }
  playTap() {
    this.click('tap');
  }
  playPlace() {
    this.click('place');
  }
  playSell() {
    this.click('sell');
  }
  onCelebrate?: () => void;
  playCelebrate() {
    this.click('celebrate');
    this.onCelebrate?.();
  }
  private door(name: 'open' | 'close') {
    const t = performance.now();
    if (t - this.doorAt < 220) return;
    this.doorAt = t;
    this.click(name);
  }
  playDoorOpen() {
    this.door('open');
  }
  playDoorClose() {
    this.door('close');
  }
  /** Doorbell, telephone, car horn… */
  signal(name: 'doorbell' | 'ring' | 'message' | 'horn' | 'pop') {
    mixer.shot(name, { gain: 0.7, take: Math.floor(Math.random() * TAKES) });
  }

  setPlace(place: Place) {
    if (place === this.place) return;
    this.place = place;
    this.quietUntil = 0;
  }
  /** A new family is being made */
  setCreating(on: boolean) {
    this.creating = on;
    this.quietUntil = 0;
  }
  setEvening(evening: boolean) {
    this.evening = evening;
  }
  setMusicAtHome(on: boolean) {
    this.musicAtHome = on;
  }

  private music() {
    if (!mixer.on) return;
    const p = this.creating ? 'create' : this.place;
    const style: MusicStyle | null =
      p === null ? null : p === 'home' ? (this.musicAtHome ? null : this.evening ? 'evening' : 'home') : p;
    if (style !== this.style) {
      // Dusk alone does not cut a tune short
      if (!(this.player.playing && p === 'home' && style && this.style && (this.style === 'home' || this.style === 'evening')))
        this.player.stop();
      this.style = style;
    }
    if (!style || this.player.tick() || mixer.now < this.quietUntil) return;
    if (this.quietUntil > 0) {
      this.quietUntil = 0;
      this.player.begin(style, this.seed++, undefined, p === 'home' ? 0.72 : 1);
    } else {
      // At home life itself should be heard as well
      this.quietUntil = mixer.now + (p === 'home' ? 25 + Math.random() * 35 : 1.2);
      if (this.first) this.quietUntil = mixer.now + 1;
      this.first = false;
    }
  }
  private first = true;
}

export const soundEngine = new SoundEngine();
