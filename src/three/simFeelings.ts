import type { SimEmotionId } from '../types/game';
import { footing, frac, hand, kneeling, mix, mixHand, pulse, smooth, stand, type Moment, type Pose } from './simMotion';

/**
 * What feelings do to the body: how one tells a joke, whispers or says sorry, how the other one takes it,
 * and what people do in a mood while nothing else is going on. Hand 1 is the busy one.
 */

/** What the face does along with it (simFace.ts) */
export type FaceId = 'laugh' | 'delight' | 'yawn' | 'surprised' | 'wink' | 'shy' | 'smug' | 'plead' | 'love' | 'tongue' | 'focus' | 'effort' | 'blissful' | 'chew' | 'think' | 'fear' | 'fury' | 'weep';

type Move = (p: Pose, m: Moment) => void | false;
const { sin, abs, max, PI } = Math;
const HIP = 0.1;

/** Laughs in fits, 0..1 */
const fit = (m: Moment, every = 4) => smooth(0.1, 0.5, pulse(m.t, every, every * 0.72, m.seed));
const laughing = (p: Pose, m: Moment, u: number, deep = 0.3) => {
  const ha = abs(sin(m.t * 9)) * u;
  p.lean += deep * u * (0.6 + 0.4 * sin(m.t * 1.7)) + 0.05 * ha;
  p.headPitch -= 0.22 * u * (sin(m.t * 1.1 + m.seed) > 0 ? 1 : -0.8);
  p.bodyY += 0.014 * ha * m.scale;
  p.rate = 16;
  if (u > 0.4) p.face = 'laugh';
};
const heart = (p: Pose, u = 1) => mixHand(p, 1, -0.04, 1.14, 0.165, u);
const crossed = (p: Pose, u = 1) => {
  mixHand(p, 0, 0.12, 1.02, 0.15, u);
  mixHand(p, 1, -0.12, 1.05, 0.17, u);
};
const tap = (p: Pose, m: Moment, u = 1) => {
  // The toes go up and down, the heel stays
  p.legs[1].foot -= 0.32 * abs(sin(m.t * 6.5)) * u;
};
/** Palms that meet halfway between two people */
const between = (m: Moment, y: number) => (y * (1 + Math.min(1.5, m.other))) / 2;

export const MANNERS: Record<string, Move> = {
  wave2(p, m) {
    stand(p, m);
    const u = smooth(0, 0.4, m.since) * (1 - smooth(2.4, 3, m.since % 5));
    mixHand(p, 1, 0.36 + 0.11 * sin(m.t * 8), 1.64, 0.14, u);
    p.headRoll = 0.08;
    p.face = 'delight';
  },
  praise(p, m) {
    stand(p, m);
    const thumb = pulse(m.t, 4.6, 1.8, m.seed) > 0.25;
    if (thumb) {
      hand(p, 1, 0.12, 1.2 + 0.02 * sin(m.t * 7), 0.36, true);
      p.headRoll = 0.1;
    } else {
      const o = sin(m.t * 1.9);
      hand(p, 1, 0.2 + 0.05 * o, 1.04, 0.34, true);
      hand(p, 0, -0.2 - 0.05 * o, 1.04, 0.34, true);
    }
    p.lean = 0.05;
    p.headPitch = 0.05 * sin(m.t * 3.2);
    p.face = 'delight';
  },
  flattered(p, m) {
    stand(p, m);
    heart(p);
    const shy = smooth(0, 0.6, sin(m.t * 0.9 + m.seed));
    mixHand(p, 0, -0.03, 0.98, 0.16, 1);
    p.headRoll = 0.16;
    p.headPitch = 0.2 * shy;
    p.headYaw = 0.22 * shy;
    p.roll = 0.1 * sin(m.t * 1.2);
    p.face = shy > 0.4 ? 'shy' : 'delight';
  },
  cheerup(p, m) {
    stand(p, m);
    const u = abs(sin(m.t * 2.6));
    hand(p, 1, 0.2, 1.2 + 0.16 * u, 0.26, true);
    hand(p, 0, -0.18, 1.02 + 0.05 * u, 0.27, true);
    p.bodyY += 0.014 * u;
    p.headPitch = 0.08 * sin(m.t * 5.2);
    p.face = 'delight';
    p.rate = 13;
  },
  whisper(p, m) {
    stand(p, m, true);
    p.lean = 0.24;
    p.side = -0.08;
    hand(p, 1, 0.1, 1.42, 0.2, true);
    hand(p, 0, -0.15, 0.98, 0.2, true);
    // Is anybody listening?
    p.headYaw = 0.7 * pulse(m.t, 5, 0.9, m.seed) - 0.6 * pulse(m.t, 5, 0.9, m.seed + 1.1);
    p.headRoll = 0.12;
    p.face = 'smug';
  },
  earclose(p, m) {
    stand(p, m, true);
    p.lean = 0.2;
    p.side = 0.07;
    hand(p, 1, 0.15, 1.46, 0.06, true);
    p.headYaw = -0.4;
    p.headRoll = 0.16;
    const oh = pulse(m.t, 4.4, 1.6, m.seed) > 0.4;
    if (oh) hand(p, 0, 0, 1.38, 0.19, true);
    p.face = oh ? 'surprised' : 'focus';
  },
  thrilled(p, m) {
    stand(p, m);
    const a = sin(m.t * 4.2);
    hand(p, 1, 0.3 + 0.1 * a, 1.22 + 0.16 * abs(a), 0.24, true);
    hand(p, 0, -0.3 - 0.1 * a, 1.2 + 0.18 * abs(sin(m.t * 3.3)), 0.24, true);
    p.bodyY += 0.03 * abs(sin(m.t * 5)) * m.scale;
    p.headPitch = -0.05 + 0.08 * sin(m.t * 6);
    p.rate = 15;
    p.face = 'delight';
  },
  explain(p, m) {
    stand(p, m);
    const k = Math.floor(m.t / 2.4 + m.seed) % 3;
    if (k === 0) {
      // One finger up: mind this
      hand(p, 1, 0.15, 1.36 + 0.03 * sin(m.t * 5), 0.24, true);
      hand(p, 0, -0.17, 0.87, 0.05, true);
    } else if (k === 1) {
      // Counts it on the fingers
      hand(p, 0, -0.04, 1.08, 0.27, true);
      hand(p, 1, 0.04, 1.11 + 0.03 * abs(sin(m.t * 5)), 0.29, true);
      p.headPitch = 0.16;
    } else {
      hand(p, 1, 0.24, 1.08, 0.3, true);
      hand(p, 0, -0.24, 1.08, 0.3, true);
    }
    p.headYaw = 0.1 * sin(m.t * 1.3);
    if (k !== 2) p.face = 'think';
  },
  thoughtful(p, m) {
    stand(p, m);
    hand(p, 0, 0.09, 1.0, 0.17, true);
    hand(p, 1, 0.02, 1.33, 0.165, true);
    p.headPitch = 0.07 + 0.09 * sin(m.t * 4) * pulse(m.t, 3.4, 1.4, m.seed);
    p.headRoll = 0.1;
    p.face = 'think';
  },
  boast(p, m) {
    stand(p, m);
    if (Math.floor(m.t / 2.6) % 2) {
      const f = 0.03 * sin(m.t * 7);
      hand(p, 1, 0.3, 1.42 + f, 0.06, true);
      hand(p, 0, -0.3, 1.42 + f, 0.06, true);
    } else {
      hand(p, 1, 0.02, 1.18 + 0.03 * abs(sin(m.t * 6)), 0.18, true);
      hand(p, 0, -0.18, 0.87, 0.04, true);
    }
    p.lean = -0.09;
    p.headPitch = -0.14;
    p.twist = 0.14 * sin(m.t * 1.2);
    p.face = 'smug';
  },
  unimpressed(p, m) {
    stand(p, m, true);
    crossed(p);
    tap(p, m, smooth(0, 0.3, sin(m.t * 0.8 + m.seed)));
    const roll = pulse(m.t, 5, 1.6, m.seed);
    p.headPitch = -0.2 * roll;
    p.headYaw = 0.5 * roll;
    p.lean = -0.03;
    p.face = 'think';
  },
  unload(p, m) {
    stand(p, m, true);
    const sob = pulse(m.t, 5.2, 2.2, m.seed);
    p.lean = 0.14 + 0.08 * sob;
    p.headPitch = 0.26 + 0.12 * sob;
    mixHand(p, 1, 0.04, 1.47, 0.17, smooth(0.1, 0.5, sob));
    if (sob < 0.1) {
      hand(p, 1, 0.24, 0.98 + 0.05 * sin(m.t * 2), 0.26, true);
      hand(p, 0, -0.24, 0.98 + 0.05 * sin(m.t * 2), 0.26, true);
    }
    p.face = sob > 0.5 ? 'weep' : 'plead';
  },
  /** A hand on the shoulder of the one who has a hard time */
  console(p, m) {
    stand(p, m, true);
    p.lean = 0.1;
    hand(p, 1, 0.12, between(m, 1.22) + 0.02 * sin(m.t * 3.4), 0.5);
    hand(p, 0, -0.03, 1.0, 0.17, true);
    p.headRoll = 0.2;
    p.headPitch = 0.1 + 0.05 * sin(m.t * 2.2);
    p.face = 'plead';
  },
  joke(p, m) {
    stand(p, m);
    // Tells it with both hands, and laughs first
    const u = frac(m.t / 6 + m.seed * 0.3);
    if (u < 0.62) {
      const a = sin(m.t * 3.1);
      hand(p, 1, 0.26 + 0.1 * a, 1.14 + 0.14 * sin(m.t * 2.2), 0.28, true);
      hand(p, 0, -0.26 + 0.1 * a, 1.1 - 0.12 * sin(m.t * 2.2), 0.28, true);
      p.side = 0.08 * a;
      p.headYaw = 0.14 * a;
      p.lean = 0.06;
      p.face = 'delight';
    } else {
      hand(p, 1, 0.17, 0.62 + 0.07 * abs(sin(m.t * 6)), 0.2);
      hand(p, 0, -0.03, 0.95, 0.16, true);
      laughing(p, m, smooth(0.62, 0.7, u) * (1 - smooth(0.93, 1, u)));
    }
  },
  laugh(p, m) {
    stand(p, m, true);
    const u = fit(m, 5);
    hand(p, 0, -0.03, 0.96, 0.16, true);
    if (u > 0.3) hand(p, 1, 0.03, 1.4, 0.19, true);
    laughing(p, m, u);
    if (u < 0.3) p.face = 'delight';
  },
  laughhard(p, m) {
    stand(p, m, true);
    const slap = abs(sin(m.t * 5));
    if (frac(m.t / 7) < 0.55) {
      hand(p, 0, -0.04, 0.95, 0.16, true);
      hand(p, 1, 0.17, 0.58 + 0.1 * slap, 0.24);
      laughing(p, m, 1, 0.52);
    } else {
      // Wipes a tear from the eye
      hand(p, 0, -0.04, 0.95, 0.16, true);
      hand(p, 1, 0.05, 1.49, 0.16, true);
      laughing(p, m, 0.7, 0.08);
    }
  },
  sillyface(p, m) {
    stand(p, m, true);
    if (Math.floor(m.t / 2.5) % 2) {
      const w = 0.02 * sin(m.t * 12);
      hand(p, 0, -0.17, 1.55 + w, 0.03, true);
      hand(p, 1, 0.17, 1.55 - w, 0.03, true);
    } else hand(p, 1, 0.02, 1.47, 0.2, true);
    p.lean = 0.18;
    p.headRoll = 0.24 * sin(m.t * 2.4);
    p.headPitch = -0.08;
    p.rate = 15;
    p.face = 'tongue';
  },
  prank(p, m) {
    stand(p, m, true);
    hand(p, 1, 0.12, 1.2 + 0.03 * sin(m.t * 9), 0.45, true);
    hand(p, 0, -0.04, 0.95, 0.16, true);
    laughing(p, m, 0.5 + 0.5 * fit(m, 3), 0.2);
    p.face = 'laugh';
  },
  startled(p, m) {
    const jump = m.since < 0.6 ? sin((m.since / 0.6) * PI) : 0;
    stand(p, m, true);
    p.bodyY += 0.1 * jump * m.scale;
    if (m.since < 2.4) {
      hand(p, 0, -0.2, 1.36, 0.2, true);
      hand(p, 1, 0.2, 1.36, 0.2, true);
      p.lean = -0.14;
      p.headPitch = -0.06;
      p.face = 'surprised';
      p.rate = 20;
      return;
    }
    // …and then they see the fun of it
    MANNERS.laugh(p, m);
  },
  highfive(p, m) {
    stand(p, m, true);
    const u = frac(m.since / 2.6);
    const up = smooth(0.05, 0.34, u) * (1 - smooth(0.5, 0.8, u));
    const hit = smooth(0.3, 0.4, u) * (1 - smooth(0.5, 0.62, u));
    hand(p, 1, mix(0.24, 0.06, hit), mix(0.8, between(m, 1.56), up), mix(0.1, 0.24 + 0.2 * hit, up));
    p.lean = 0.08 * hit;
    p.bodyY += 0.04 * up * m.scale;
    p.rate = 18;
    p.face = 'delight';
  },
  holdhands(p, m) {
    stand(p, m);
    const s = 0.05 * sin(m.t * 1.5);
    hand(p, 0, -0.16 + s, between(m, 0.93), 0.42);
    hand(p, 1, 0.16 + s, between(m, 0.93), 0.42);
    p.sway = 0.035 * sin(m.t * 1.5);
    p.headRoll = 0.12 * sin(m.t * 0.75);
    p.face = 'love';
  },
  shyask(p, m) {
    stand(p, m);
    // Rubs the neck, looks at the shoes, takes heart
    const u = smooth(-0.1, 0.4, sin(m.t * 1.1));
    mixHand(p, 1, 0.06, 1.42, -0.09, u);
    hand(p, 0, mix(-0.2, -0.1, 1 - u), mix(0.8, 1.02, 1 - u), mix(0.08, 0.34, 1 - u), true);
    p.headPitch = 0.26 * u;
    p.headYaw = 0.24 * u;
    p.roll = 0.12 * sin(m.t * 1.6);
    p.face = 'shy';
  },
  shy(p, m) {
    stand(p, m);
    const u = smooth(-0.2, 0.5, sin(m.t * 0.9 + m.seed));
    // Winds a lock of hair round a finger
    hand(p, 1, 0.14, 1.42 + 0.02 * sin(m.t * 4), 0.1 + 0.02 * Math.cos(m.t * 4), true);
    hand(p, 0, 0.05, 1.0, 0.16, true);
    p.headPitch = 0.22 * u;
    p.headYaw = 0.3 * u;
    p.headRoll = 0.14;
    p.roll = 0.16 * sin(m.t * 1.3);
    p.face = 'shy';
  },
  swoon(p, m) {
    stand(p, m);
    hand(p, 0, 0.05, 1.12, 0.165, true);
    hand(p, 1, -0.02, 1.16, 0.185, true);
    p.sway = 0.04 * sin(m.t * 1.2);
    p.headRoll = 0.2;
    p.headPitch = -0.05;
    p.lean = -0.03 + 0.02 * sin(m.t * 1.7);
    p.face = 'love';
  },
  poem(p, m) {
    stand(p, m);
    const u = 0.5 + 0.5 * sin(m.t * 1.1);
    hand(p, 0, 0.03, 1.13, 0.165, true);
    hand(p, 1, 0.2 + 0.1 * u, 1.14 + 0.2 * u, 0.38, true);
    p.lean = 0.05;
    p.headPitch = -0.08 * u;
    p.headRoll = 0.1 * sin(m.t * 0.8);
    p.face = 'love';
  },
  wink(p, m) {
    stand(p, m);
    const u = pulse(m.t, 3, 1.1, m.seed);
    hand(p, 0, -0.17, 0.87, 0.04, true);
    mixHand(p, 1, 0.13, 1.38, 0.3, smooth(0, 0.5, u));
    p.headRoll = 0.16 * (u > 0 ? 1 : 0.4);
    p.side = 0.05;
    p.face = u > 0.35 ? 'wink' : 'smug';
  },
  propose(p, m) {
    kneeling(p, m, 0.02);
    hand(p, 0, -0.05, 1.08, 0.36, true);
    hand(p, 1, 0.05, 1.1 + 0.01 * sin(m.t * 3), 0.37, true);
    p.headPitch = -0.34;
    p.face = 'love';
  },
  amazed(p, m) {
    stand(p, m, true);
    const s = 0.008 * sin(m.t * 11);
    hand(p, 0, -0.05, 1.4 + s, 0.175, true);
    hand(p, 1, 0.05, 1.4 - s, 0.175, true);
    p.headPitch = 0.22;
    p.bodyY += 0.02 * abs(sin(m.t * 4.4)) * m.scale * smooth(3, 4, m.since);
    p.face = m.since < 3 ? 'surprised' : 'delight';
  },
  feelbelly(p, m) {
    stand(p, m, true);
    p.lean = 0.3;
    hand(p, 1, 0.02 + 0.05 * sin(m.t * 1.6), 0.94, 0.5);
    hand(p, 0, -0.17, 0.9, 0.1, true);
    p.headPitch = 0.3;
    p.face = 'love';
  },
  tender(p, m) {
    stand(p, m);
    hand(p, 0, -0.07, 0.9 + 0.015 * sin(m.t * 1.6), 0.24, true);
    p.headPitch = 0.26;
    p.headRoll = 0.1;
    p.face = 'love';
  },
  sorry(p, m) {
    // First the words, then the hug
    if (m.since > 6) return false;
    stand(p, m, true);
    heart(p);
    const u = sin(m.t * 1.3);
    hand(p, 0, -0.18, 1.0 + 0.03 * u, 0.28, true);
    p.lean = 0.1;
    p.headPitch = 0.3 + 0.08 * u;
    p.face = 'plead';
  },
  forgive(p, m) {
    if (m.since > 6) return false;
    stand(p, m, true);
    const thaw = smooth(2.5, 5, m.since);
    crossed(p, 1 - thaw);
    p.headYaw = 0.5 * (1 - thaw);
    p.headPitch = 0.08 * sin(m.t * 4) * thaw;
    p.face = thaw > 0.5 ? 'shy' : 'think';
  },
  yell(p, m) {
    stand(p, m, true);
    const u = abs(sin(m.t * 4));
    p.lean = 0.24 + 0.05 * u;
    hand(p, 0, -0.27, 0.8 + 0.05 * u, -0.06, true);
    hand(p, 1, 0.27, 0.8 + 0.05 * u, -0.06, true);
    if (sin(m.t * 0.9) > 0.2) hand(p, 1, 0.12, 1.2 + 0.05 * u, 0.36 + 0.08 * u, true);
    p.headPitch = -0.12;
    p.headYaw = 0.08 * sin(m.t * 9);
    p.rate = 17;
    p.face = 'fury';
  },
  cower(p, m) {
    stand(p, m, true);
    hand(p, 0, -0.13, 1.32 + 0.01 * sin(m.t * 13), 0.27, true);
    hand(p, 1, 0.13, 1.3 - 0.01 * sin(m.t * 13), 0.28, true);
    p.lean = -0.16;
    p.headPitch = 0.16;
    p.headYaw = 0.24;
    p.bodyY -= 0.03 * m.scale;
    p.face = 'fear';
  },
  wag(p, m) {
    stand(p, m, true);
    hand(p, 1, 0.13 + 0.05 * sin(m.t * 8), 1.3, 0.33, true);
    hand(p, 0, -0.17, 0.87, 0.04, true);
    p.lean = 0.1;
    p.headPitch = 0.06;
    p.rate = 16;
    p.face = 'fury';
  },
  shrug(p, m) {
    stand(p, m, true);
    const u = smooth(0.1, 0.5, pulse(m.t, 3.6, 2, m.seed));
    mixHand(p, 0, -0.32, 1.08, 0.18, u);
    mixHand(p, 1, 0.32, 1.08, 0.18, u);
    p.bodyY += 0.01 * u;
    p.headRoll = 0.18 * u;
    p.headYaw = 0.25 * sin(m.t * 2.2) * (1 - u);
    p.face = 'think';
  },
  mock(p, m) {
    stand(p, m);
    // Hands that chatter like a beak
    const c = abs(sin(m.t * 7));
    hand(p, 1, 0.22, 1.3 + 0.03 * c, 0.22, true);
    hand(p, 0, -0.17, 0.87, 0.04, true);
    p.headRoll = 0.2 * sin(m.t * 3.4);
    p.headYaw = 0.15 * sin(m.t * 1.7);
    p.rate = 15;
    p.face = pulse(m.t, 4, 1.4, m.seed) > 0.3 ? 'tongue' : 'smug';
  },
  argueback(p, m) {
    // Takes it, then hits back
    if (sin(m.t * 0.9 + m.seed) > -0.1) return false;
    stand(p, m, true);
    const jab = abs(sin(m.t * 5));
    hand(p, 1, 0.2, 1.1 + 0.08 * jab, 0.3 + 0.08 * jab, true);
    hand(p, 0, -0.2, 1.1 + 0.08 * jab, 0.3 + 0.08 * jab, true);
    p.lean = 0.1;
    p.headYaw = 0.12 * sin(m.t * 7);
    p.rate = 15;
    p.face = 'fury';
  },
  heartbroken(p, m) {
    stand(p, m, true);
    if (m.since < 2.5) {
      hand(p, 1, 0.01, 1.4, 0.18, true);
      hand(p, 0, 0.05, 1.05, 0.165, true);
      p.lean = -0.06;
      p.face = 'surprised';
      return;
    }
    const sob = pulse(m.t, 1.5, 0.75, m.seed);
    hand(p, 0, -0.055, 1.44, 0.17, true);
    hand(p, 1, 0.055, 1.44, 0.17, true);
    p.lean = 0.2 + 0.05 * sob;
    p.headPitch = 0.42 + 0.08 * sob;
    p.closeEyes = true;
    p.face = 'weep';
  },
};

/** Who does what: the one who speaks and the one it is said to. '' keeps the usual movement */
const PAIRS: Array<[RegExp, string, string]> = [
  [/^wave_hi/, 'wave2', 'wave2'],
  [/^(compliment|praise)/, 'praise', 'flattered'],
  [/^(cheer_up|inspire|auto_comfort)/, 'cheerup', 'thoughtful'],
  [/^share_secret/, 'whisper', 'earclose'],
  [/^(share_joy|share_idea)/, 'thrilled', 'laugh'],
  [/^(give_advice|explain_smart|meaning_of_life|share_book|share_recipe|talk_hobby)/, 'explain', 'thoughtful'],
  [/^show_off/, 'boast', 'unimpressed'],
  [/^(unload|auto_vent)/, 'unload', 'console'],
  [/^complain/, 'unload', 'thoughtful'],
  [/^(tell_joke|funny_story|auto_joke)/, 'joke', 'laugh'],
  [/^belly_laugh/, 'joke', 'laughhard'],
  [/^silly_face/, 'sillyface', 'laugh'],
  [/^(big_|auto_)?prank/, 'prank', 'startled'],
  [/^high_five/, 'highfive', 'highfive'],
  [/^hold_hands/, 'holdhands', 'holdhands'],
  [/^ask_date/, 'shyask', 'swoon'],
  [/^(confess_love|love_poem|tender_words)/, 'poem', 'swoon'],
  [/^serenade/, '', 'swoon'],
  [/^wink/, 'wink', 'shy'],
  [/^(flirt_sweet|auto_flirt)/, '', 'shy'],
  [/^propose_marry/, 'propose', 'amazed'],
  [/^feel_belly/, 'feelbelly', 'tender'],
  [/^(apologize|auto_makeup)/, 'sorry', 'forgive'],
  [/^(yell|vent_on)/, 'yell', 'cower'],
  [/^interrogate/, 'wag', 'shrug'],
  [/^tease/, 'mock', 'unimpressed'],
  [/^break_up/, 'wag', 'heartbroken'],
  [/^(argue_drama|pick_fight|auto_quarrel)/, '', 'argueback'],
];
export function mannerOf(socialId: string | undefined, listens: boolean): string | undefined {
  const found = socialId ? PAIRS.find(([re]) => re.test(socialId)) : undefined;
  return found?.[listens ? 2 : 1] || undefined;
}

// --- On their own ------------------------------------------------------------------------------------------

/** The body wants something more than the mood does */
export type Urge = 'tired' | 'hungry' | 'toilet';

const yawn = (p: Pose, m: Moment, on: number) => {
  mixHand(p, 1, 0.01, 1.39, 0.2, on);
  p.headPitch -= 0.24 * on;
  p.lean -= 0.05 * on;
  if (on > 0.5) p.face = 'yawn';
  void m;
};
const rubEyes = (p: Pose, m: Moment, on: number) => {
  mixHand(p, 0, -0.05 + 0.012 * sin(m.t * 6), 1.47, 0.165, on);
  mixHand(p, 1, 0.05 - 0.012 * sin(m.t * 6), 1.47, 0.165, on);
  p.headPitch += 0.18 * on;
  if (on > 0.6) p.closeEyes = true;
};
const stretch = (p: Pose, m: Moment, on: number) => {
  mixHand(p, 0, -0.1, 1.86, 0.02, on);
  mixHand(p, 1, 0.1, 1.86, 0.02, on);
  p.lean -= 0.1 * on;
  p.side += 0.12 * sin(m.t * 0.9) * on;
  p.headPitch -= 0.15 * on;
  if (on > 0.6) p.face = 'blissful';
};
const hugSelf = (p: Pose, m: Moment, on: number) => {
  mixHand(p, 0, 0.15, 1.1, 0.13, on);
  mixHand(p, 1, -0.15, 1.12 + 0.012 * sin(m.t * 2.4), 0.15, on);
  p.headPitch += 0.14 * on;
  p.sway += 0.03 * sin(m.t * 1.1) * on;
};
const sigh = (p: Pose, m: Moment, on: number) => {
  const u = sin(frac(m.t / 3) * PI);
  p.lean += (0.06 * u + 0.05) * on;
  p.headPitch += 0.16 * on;
  p.bodyY -= 0.008 * u * on;
};

type Alone = (p: Pose, m: Moment, on: number) => void;
export const ALONE: Record<SimEmotionId | Urge, Alone[]> = {
  happy: [
    stretch,
    (p, m, on) => {
      // Hands behind the back, rocking on the heels, humming
      mixHand(p, 0, -0.05, 0.86, -0.15, on);
      mixHand(p, 1, 0.05, 0.86, -0.15, on);
      p.sway += 0.03 * sin(m.t * 2.2) * on;
      p.headRoll += 0.13 * sin(m.t * 2.2) * on;
    },
    (p, m, on) => {
      // A few steps to a tune in the head
      const u = sin(m.t * 5.2);
      p.sway += 0.05 * u * on;
      p.bodyY += 0.018 * abs(u) * on * m.scale;
      mixHand(p, 0, -0.2, 1.02 + 0.06 * u, 0.2, on);
      mixHand(p, 1, 0.2, 1.02 - 0.06 * u, 0.2, on);
      p.headPitch += 0.07 * u * on;
      if (on > 0.5) p.face = 'delight';
    },
  ],
  excited: [
    (p, m, on) => {
      const u = abs(sin(m.t * 7));
      mixHand(p, 0, -0.05 - 0.04 * u, 1.16, 0.25, on);
      mixHand(p, 1, 0.05 + 0.04 * u, 1.16, 0.25, on);
      p.bodyY += 0.045 * abs(sin(m.t * 5.5)) * on * m.scale;
      if (on > 0.5) p.face = 'laugh';
    },
    (p, m, on) => {
      const u = abs(sin(m.t * 4));
      mixHand(p, 0, -0.26, 1.42 + 0.1 * u, 0.12, on);
      mixHand(p, 1, 0.26, 1.42 + 0.1 * u, 0.12, on);
      p.bodyY += 0.03 * u * on * m.scale;
      if (on > 0.5) p.face = 'delight';
    },
  ],
  confident: [
    (p, m, on) => {
      // Dusts off the shoulder
      mixHand(p, 1, -0.17 - 0.03 * sin(m.t * 9), 1.25, 0.08, on);
      p.headYaw += -0.4 * on;
      if (on > 0.5) p.face = 'smug';
    },
    (p, m, on) => {
      mixHand(p, 0, -0.035, 1.2 + 0.008 * sin(m.t * 5), 0.16, on);
      mixHand(p, 1, 0.035, 1.2 + 0.008 * sin(m.t * 5), 0.16, on);
      p.headPitch -= 0.12 * on;
      p.lean -= 0.05 * on;
      if (on > 0.5) p.face = 'smug';
    },
  ],
  romantic: [
    (p, m, on) => {
      mixHand(p, 0, 0.05, 1.12, 0.165, on);
      mixHand(p, 1, -0.02, 1.16, 0.185, on);
      p.headRoll += 0.2 * on;
      p.sway += 0.04 * sin(m.t * 1.3) * on;
      if (on > 0.5) p.face = 'love';
    },
    (p, m, on) => {
      mixHand(p, 1, 0.14, 1.42 + 0.02 * sin(m.t * 4), 0.1, on);
      p.headRoll += 0.16 * on;
      p.roll += 0.14 * sin(m.t * 1.1) * on;
      if (on > 0.5) p.face = 'love';
    },
  ],
  bored: [
    yawn,
    (p, m, on) => {
      // Kicks a pebble that is not there
      const u = max(0, sin(m.t * 2.4));
      mixHand(p, 0, -0.13, 0.84, 0.09, on);
      mixHand(p, 1, 0.13, 0.84, 0.09, on);
      p.legs[1].x -= 0.35 * u * on;
      p.legs[1].knee += 0.12 * u * on;
      p.headPitch += 0.3 * on;
    },
    (p, m, on) => {
      // Looks at the fingernails
      mixHand(p, 1, 0.06, 1.2, 0.26, on);
      p.headPitch += 0.2 * on;
      p.headRoll += 0.1 * sin(m.t * 0.8) * on;
      p.side += 0.05 * on;
    },
  ],
  lonely: [hugSelf, sigh],
  sad: [
    (p, m, on) => {
      mixHand(p, 1, 0.05 + 0.02 * sin(m.t * 3), 1.47, 0.165, on);
      p.headPitch += 0.2 * on;
      if (on > 0.5) p.face = 'weep';
    },
    hugSelf,
    sigh,
  ],
  stressed: [
    (p, m, on) => {
      const u = 0.012 * sin(m.t * 5);
      mixHand(p, 0, -0.1 + u, 1.53, 0.12, on);
      mixHand(p, 1, 0.1 - u, 1.53, 0.12, on);
      p.headPitch += 0.2 * on;
      if (on > 0.6) p.closeEyes = true;
    },
    (p, m, on) => {
      // Bites the nails and looks about
      mixHand(p, 1, 0.012, 1.385 + 0.006 * sin(m.t * 14), 0.172, on);
      mixHand(p, 0, 0.1, 1.0, 0.16, on);
      p.headYaw += 0.4 * sin(m.t * 1.9) * on;
      if (on > 0.5) p.face = 'fear';
    },
  ],
  angry: [
    (p, m, on) => {
      crossed(p, on);
      tap(p, m, on);
      p.headYaw *= 1 - on;
    },
    (p, m, on) => {
      const u = 0.012 * sin(m.t * 17);
      mixHand(p, 0, -0.24, 0.84 + u, 0.05, on);
      mixHand(p, 1, 0.24, 0.84 - u, 0.05, on);
      p.lean += 0.08 * on;
      p.headPitch += 0.08 * on;
      if (on > 0.5) p.face = 'fury';
    },
  ],
  tired: [yawn, rubEyes, stretch],
  hungry: [
    (p, m, on) => {
      const a = m.t * 2.6;
      mixHand(p, 1, 0.05 * sin(a), 0.95 + 0.04 * Math.cos(a), 0.165, on);
      p.headPitch += 0.2 * on;
      p.lean += 0.06 * on;
    },
  ],
  toilet: [
    (p, m, on) => {
      // Knees together, hopping from one foot to the other
      const u = sin(m.t * 7);
      footing(p, m.scale, 0.045 + 0.01 * u, [
        { x: HIP - 0.045, z: 0.02, y: 0.03 * max(0, u) },
        { x: HIP - 0.045, z: -0.02, y: 0.03 * max(0, -u) },
      ]);
      hand(p, 0, -0.03, 0.8, 0.16, true);
      hand(p, 1, 0.03, 0.8, 0.17, true);
      p.sway += 0.035 * u;
      p.lean += 0.14;
      p.headYaw += 0.3 * sin(m.t * 2);
      p.rate = 16;
      p.face = 'effort';
      void on;
    },
  ],
};

/** A sudden feeling, `u` from 0 to 1 */
export type Burst = SimEmotionId | 'win';
export const BURST_S = 2.6;
export function burst(p: Pose, m: Moment, kind: Burst, u: number) {
  const on = smooth(0, 0.16, u) * (1 - smooth(0.82, 1, u));
  if (kind === 'win' || kind === 'excited' || kind === 'happy') {
    const hop = abs(sin(u * PI * 3)) * on;
    mixHand(p, 1, 0.22, 1.46 + 0.14 * hop, 0.14, on);
    mixHand(p, 0, kind === 'happy' ? -0.17 : -0.22, kind === 'happy' ? 0.9 : 1.46 + 0.14 * hop, 0.12, on);
    p.bodyY += 0.09 * hop * m.scale;
    p.headPitch -= 0.14 * on;
    p.face = 'laugh';
    p.rate = 17;
  } else if (kind === 'angry') {
    const k = u * 3;
    const lift = Math.max(0, sin(frac(k) * PI)) * on;
    footing(p, m.scale, 0.012, [{ x: HIP + 0.02, z: 0 }, { x: HIP + 0.02, z: 0.06 * lift, y: 0.13 * lift }]);
    mixHand(p, 0, -0.25, 0.82, 0.03, on);
    mixHand(p, 1, 0.25, 0.82, 0.03, on);
    p.lean += 0.1 * on;
    p.rate = 18;
    p.face = 'fury';
  } else if (kind === 'sad' || kind === 'lonely') {
    mixHand(p, 1, 0.02, 1.4, 0.18, on);
    p.lean += 0.16 * on;
    p.headPitch += 0.32 * on;
    p.face = 'weep';
  } else if (kind === 'stressed') {
    mixHand(p, 0, -0.13, 1.6, 0.05, on);
    mixHand(p, 1, 0.13, 1.6, 0.05, on);
    p.headYaw += 0.25 * sin(m.t * 8) * on;
    p.face = 'fear';
  } else if (kind === 'romantic') {
    mixHand(p, 0, 0.05, 1.12, 0.165, on);
    mixHand(p, 1, -0.02, 1.16, 0.185, on);
    p.headRoll += 0.22 * on;
    p.face = 'love';
  } else if (kind === 'confident') {
    ALONE.confident[0](p, m, on);
  } else yawn(p, m, on);
}
