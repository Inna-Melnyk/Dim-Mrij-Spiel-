import type { EaselPaintingState, PaintingStyleId } from '../types/game';

/**
 * Pictures a Sim paints: a subject is drawn first, then a technique turns it into oil, watercolour,
 * pencil, glass, facets and so on. The seed shifts colours and details, so two pictures of
 * the same subject differ.
 */

export type PaintingStage = 1 | 2 | 3 | 4 | 5;
export type PaintingLook = Pick<EaselPaintingState, 'style' | 'technique' | 'seed' | 'skillLevel'> &
  Partial<Pick<EaselPaintingState, 'quality'>>;

const W = 256;
const H = 320;
const VARIANTS = 12;

const tierOf = (level: number) => (level >= 7 ? 3 : level >= 4 ? 2 : 1);
export const paintingKey = (p: PaintingLook, stage: PaintingStage): string =>
  [p.style, p.technique ?? 'oil', stage, tierOf(p.skillLevel), p.seed % VARIANTS, stage === 5 && p.quality === 'masterpiece' ? 'm' : ''].join('_');

type Rand = () => number;
type Ctx = CanvasRenderingContext2D;

function seeded(seed: number): Rand {
  let s = ((Math.abs(Math.floor(seed)) + 1) * 7919) % 2147483647;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

// --- Small brushes -------------------------------------------------------------------------------------

const fade = (c: Ctx, y0: number, y1: number, ...stops: string[]) => {
  const g = c.createLinearGradient(0, y0, 0, y1);
  stops.forEach((s, i) => g.addColorStop(i / (stops.length - 1), s));
  c.fillStyle = g;
  c.fillRect(0, y0, W, y1 - y0);
};
const disc = (c: Ctx, x: number, y: number, r: number, fill: string, ry = r, turn = 0) => {
  c.fillStyle = fill;
  c.beginPath();
  c.ellipse(x, y, r, ry, turn, 0, Math.PI * 2);
  c.fill();
};
const poly = (c: Ctx, fill: string, ...xy: number[]) => {
  c.fillStyle = fill;
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.closePath();
  c.fill();
};
const box = (c: Ctx, fill: string, x: number, y: number, w: number, h: number) => {
  c.fillStyle = fill;
  c.fillRect(x, y, w, h);
};
const hill = (c: Ctx, fill: string, y: number, rise: number, peak: number) => {
  c.fillStyle = fill;
  c.beginPath();
  c.moveTo(0, H);
  c.lineTo(0, y);
  c.quadraticCurveTo(peak, y - rise, W, y);
  c.lineTo(W, H);
  c.fill();
};
const line = (c: Ctx, stroke: string, width: number, ...xy: number[]) => {
  c.strokeStyle = stroke;
  c.lineWidth = width;
  c.lineCap = 'round';
  c.beginPath();
  for (let i = 0; i < xy.length; i += 2) c.lineTo(xy[i], xy[i + 1]);
  c.stroke();
};

// --- Subjects -------------------------------------------------------------------------------------------

/** back: first washes, forms: the main shapes, fine: light and details */
interface Subject {
  back: (c: Ctx, r: Rand) => void;
  forms: (c: Ctx, r: Rand) => void;
  fine: (c: Ctx, r: Rand) => void;
}

const SUBJECTS: Partial<Record<PaintingStyleId, Subject>> = {
  fruit: {
    back: (c) => {
      fade(c, 0, 210, '#5b4636', '#8a6a4c');
      fade(c, 210, H, '#d9b88a', '#a97c50');
    },
    forms: (c) => {
      disc(c, 128, 232, 88, '#e8edf2', 26);
      disc(c, 128, 226, 78, '#b9c6d3', 20);
      disc(c, 92, 196, 34, '#d9372c');
      disc(c, 156, 198, 32, '#f08c1d');
      disc(c, 124, 172, 30, '#a9c23f', 38);
      for (let i = 0; i < 11; i++) disc(c, 186 + (i % 4) * 13 - Math.floor(i / 4) * 5, 202 + Math.floor(i / 4) * 13, 9, i % 3 ? '#6b2d73' : '#83408c');
    },
    fine: (c) => {
      line(c, '#5a3a1c', 4, 124, 138, 130, 122);
      disc(c, 142, 126, 13, '#4d8a35', 6, -0.4);
      disc(c, 82, 184, 9, 'rgba(255,255,255,.55)', 6, -0.6);
      disc(c, 147, 186, 8, 'rgba(255,255,255,.45)', 5, -0.6);
      disc(c, 114, 158, 6, 'rgba(255,255,255,.45)', 11);
      disc(c, 128, 262, 90, 'rgba(60,35,15,.25)', 9);
    },
  },
  cat: {
    back: (c) => {
      box(c, '#d98e5f', 0, 0, W, H);
      fade(c, 28, 212, '#8ec9ef', '#e9f3e0');
      box(c, '#d98e5f', 0, 28, 30, 184);
      box(c, '#d98e5f', 226, 28, 30, 184);
      box(c, '#f4ead7', 0, 236, W, 22);
    },
    forms: (c, r) => {
      const fur = ['#2f2c35', '#d97a2b', '#8b8f98', '#f1e7d8'][Math.floor(r() * 4)];
      box(c, '#f7f1e6', 30, 24, 196, 9);
      box(c, '#f7f1e6', 30, 28, 9, 208);
      box(c, '#f7f1e6', 217, 28, 9, 208);
      box(c, '#f7f1e6', 124, 28, 7, 208);
      disc(c, 128, 196, 42, fur, 52);
      disc(c, 128, 126, 32, fur, 28);
      poly(c, fur, 100, 118, 102, 82, 124, 102);
      poly(c, fur, 156, 118, 154, 82, 132, 102);
      c.strokeStyle = fur;
      c.lineWidth = 14;
      c.lineCap = 'round';
      c.beginPath();
      c.moveTo(160, 226);
      c.quadraticCurveTo(212, 236, 200, 282);
      c.stroke();
    },
    fine: (c) => {
      disc(c, 116, 124, 7, '#e9d45c', 8);
      disc(c, 140, 124, 7, '#e9d45c', 8);
      disc(c, 116, 124, 2.4, '#1a1a1a', 7);
      disc(c, 140, 124, 2.4, '#1a1a1a', 7);
      poly(c, '#e58a8a', 124, 135, 132, 135, 128, 140);
      for (const s of [-1, 1]) for (const y of [134, 140]) line(c, 'rgba(255,255,255,.8)', 1.5, 128 + s * 12, 138, 128 + s * 42, y + 2);
      disc(c, 58, 214, 18, '#c8553d', 20);
      for (let i = -2; i <= 2; i++) disc(c, 58 + i * 9, 176 - (2 - Math.abs(i)) * 9, 6, '#4f9148', 20, i * 0.35);
    },
  },
  field: {
    back: (c) => {
      fade(c, 0, 150, '#4ba3e3', '#dff1f7');
      fade(c, 150, H, '#d8b02c', '#8a8a22');
    },
    forms: (c, r) => {
      for (let i = 0; i < 4; i++) disc(c, 30 + i * 66 + r() * 20, 40 + r() * 50, 32, 'rgba(255,255,255,.85)', 12);
      hill(c, '#7a9b37', 158, 26, 60 + r() * 130);
      fade(c, 172, H, '#e0b52a', '#6d7d22');
      for (let row = 0; row < 5; row++)
        for (let i = 0; i < 9 - row; i++) {
          const k = 4 + row * 4.4;
          disc(c, ((i + (row % 2) * 0.5) * W) / (8 - row), 186 + row * row * 6.4 + row * 5, k, '#f6c51f');
        }
    },
    fine: (c, r) => {
      for (const [x, y, k] of [[66, 236, 30], [186, 220, 26], [128, 284, 34]]) {
        line(c, '#4e6b1d', 6, x, y, x, H);
        for (let p = 0; p < 14; p++) {
          const a = (p / 14) * Math.PI * 2 + r() * 0.1;
          disc(c, x + Math.cos(a) * k * 0.8, y + Math.sin(a) * k * 0.8, k * 0.42, p % 2 ? '#f9c80e' : '#f2a90c', k * 0.17, a);
        }
        disc(c, x, y, k * 0.48, '#5b3413');
        disc(c, x - 2, y - 2, k * 0.26, '#7d4a1e');
      }
    },
  },
  winter: {
    back: (c) => {
      fade(c, 0, 190, '#5f7fae', '#f3cfc0');
      fade(c, 190, H, '#f4f7fb', '#c5d5e8');
    },
    forms: (c) => {
      hill(c, '#a9bcd6', 192, 60, 70);
      hill(c, '#e6eef7', 214, 34, 190);
      box(c, '#7a4a31', 98, 178, 78, 52);
      poly(c, '#f8fbff', 86, 184, 137, 136, 188, 184);
      box(c, '#5c3726', 156, 136, 12, 26);
      for (const [x, y, k] of [[36, 226, 1.2], [64, 214, 0.8], [218, 232, 1.3]])
        for (let i = 0; i < 3; i++) poly(c, i % 2 ? '#2f5a52' : '#3a6b60', x - 22 * k + i * 5, y - i * 22 * k, x, y - 40 * k - i * 20 * k, x + 22 * k - i * 5, y - i * 22 * k);
    },
    fine: (c, r) => {
      box(c, '#ffd67a', 112, 194, 15, 16);
      box(c, '#ffd67a', 146, 194, 15, 16);
      c.strokeStyle = 'rgba(255,255,255,.7)';
      c.lineWidth = 9;
      c.beginPath();
      c.moveTo(162, 132);
      c.bezierCurveTo(150, 104, 190, 92, 172, 58);
      c.stroke();
      line(c, '#b7c9e0', 8, 136, 232, 120, 264, 142, H);
      for (let i = 0; i < 70; i++) disc(c, r() * W, r() * H, 1 + r() * 2.2, 'rgba(255,255,255,.95)');
    },
  },
  lighthouse: {
    back: (c) => {
      fade(c, 0, 196, '#28507c', '#8fb9cf', '#f7d9a8');
      fade(c, 196, H, '#2c6f8c', '#153d5c');
    },
    forms: (c) => {
      poly(c, '#4c4a4d', 88, 236, 118, 206, 190, 200, 256, 214, 256, 300, 110, 300);
      poly(c, '#f4f1ea', 146, 210, 154, 88, 184, 88, 192, 210);
      for (const y of [112, 152, 190]) poly(c, '#cf3b34', 169 - 16 - (y - 88) / 17, y, 169 + 16 + (y - 88) / 17, y, 169 + 17 + (y - 88) / 17, y + 18, 169 - 17 - (y - 88) / 17, y + 18);
      box(c, '#2b2f36', 150, 82, 38, 6);
      box(c, '#ffe89a', 157, 62, 24, 20);
      poly(c, '#cf3b34', 151, 62, 169, 44, 187, 62);
    },
    fine: (c, r) => {
      poly(c, 'rgba(255,240,170,.42)', 157, 72, 0, 34, 0, 104);
      for (let i = 0; i < 26; i++) {
        const y = 208 + r() * 104;
        line(c, 'rgba(235,248,255,.6)', 2, r() * 200 - 20, y, r() * 40 + 60, y);
      }
      for (let i = 0; i < 4; i++) {
        const x = 24 + r() * 100;
        const y = 116 + r() * 50;
        line(c, '#f8fafc', 2.5, x - 9, y - 4, x, y, x + 9, y - 4);
      }
    },
  },
  forest: {
    back: (c) => {
      fade(c, 0, 220, '#f7dca0', '#e79b4c');
      fade(c, 220, H, '#9c5a26', '#5d3517');
    },
    forms: (c, r) => {
      for (let i = 0; i < 46; i++) disc(c, r() * W, r() * 170, 18 + r() * 22, ['#d9572b', '#e8892b', '#f0b13a', '#b23f24'][i % 4]);
      for (const x of [22, 70, 186, 234]) {
        const w = 12 + r() * 9;
        poly(c, '#4a2c1a', x - w / 2, 0, x + w / 2, 0, x + w / 2 + 5, 268, x - w / 2 - 5, 268);
      }
      poly(c, '#e2b071', 122, 214, 140, 214, 214, H, 66, H);
    },
    fine: (c, r) => {
      for (let i = 0; i < 4; i++) poly(c, 'rgba(255,238,180,.2)', 90 + i * 28, 0, 112 + i * 28, 0, 64 + i * 46, 250, 28 + i * 46, 250);
      for (let i = 0; i < 90; i++) disc(c, r() * W, 40 + r() * 280, 2.5 + r() * 2.5, ['#f6c04a', '#dc5a2a', '#f39a35'][i % 3], 2, r() * 3);
    },
  },
  city: {
    back: (c) => {
      fade(c, 0, 236, '#101a3c', '#3b2a63', '#c0567a');
      fade(c, 236, H, '#1c1c38', '#0d1024');
    },
    forms: (c, r) => {
      disc(c, 194, 58, 20, '#fbeec1');
      for (let row = 0; row < 2; row++)
        for (let x = -8; x < W; ) {
          const w = 26 + r() * 24;
          const h = (row ? 60 : 110) + r() * 76;
          box(c, row ? '#141a35' : '#2a2c58', x, 240 - h, w - 2, h);
          x += w;
        }
    },
    fine: (c, r) => {
      for (let i = 0; i < 130; i++) box(c, r() > 0.3 ? '#ffd66e' : '#8fd3ff', Math.floor(r() * 42) * 6 + 3, 126 + Math.floor(r() * 14) * 8, 3, 4);
      for (let i = 0; i < 34; i++) {
        c.globalAlpha = 0.45;
        box(c, r() > 0.4 ? '#ffcf6b' : '#ff7ba8', r() * W, 246 + r() * 24, 3, 14 + r() * 40);
      }
      c.globalAlpha = 1;
      line(c, '#0a0d1e', 5, 0, 240, W, 240);
    },
  },
  portrait: {
    back: (c, r) => {
      const tones = [['#2f5d62', '#a7c4bc'], ['#6b3f5d', '#d9a5b3'], ['#36486b', '#9bb1d4'], ['#7a5a2e', '#e0c48c']][Math.floor(r() * 4)];
      fade(c, 0, H, tones[1], tones[0]);
    },
    forms: (c, r) => {
      const hair = ['#3a2418', '#a34a1e', '#d9b45b', '#1d1b22'][Math.floor(r() * 4)];
      const skin = ['#f2cba6', '#dca57a', '#a86f4a'][Math.floor(r() * 3)];
      const dress = ['#b3363f', '#2d6a8a', '#e3b23c', '#4b7a4d'][Math.floor(r() * 4)];
      disc(c, 128, 142, 66, hair, 80);
      box(c, hair, 62, 142, 132, 82);
      disc(c, 128, 316, 104, dress, 84);
      box(c, skin, 112, 186, 32, 52);
      disc(c, 128, 238, 28, skin, 14);
      disc(c, 128, 142, 42, skin, 54);
      disc(c, 116, 94, 46, hair, 24, -0.3);
      disc(c, 158, 100, 24, hair, 24, 0.5);
    },
    fine: (c) => {
      for (const x of [111, 146]) {
        disc(c, x, 140, 8, '#fff', 5);
        disc(c, x + 1, 140, 4, '#3b5d4a', 4.6);
        line(c, '#4a2f20', 3, x - 9, 128, x, 125, x + 9, 128);
      }
      line(c, 'rgba(110,60,40,.55)', 2.5, 129, 142, 125, 160, 131, 162);
      disc(c, 128, 175, 10, '#b8433f', 4);
      line(c, '#8e2f2e', 1.5, 118, 175, 138, 175);
      disc(c, 102, 160, 9, 'rgba(230,110,90,.35)', 7);
      disc(c, 154, 160, 9, 'rgba(230,110,90,.35)', 7);
      for (let i = -3; i <= 3; i++) disc(c, 128 + i * 9, 246 - Math.abs(i) * 4, 4, '#f7f3e8');
    },
  },
  castle: {
    back: (c) => {
      fade(c, 0, 220, '#7c6bb0', '#f1a9a0', '#fde2b3');
      fade(c, 220, H, '#5d7f4a', '#33502f');
    },
    forms: (c) => {
      hill(c, '#8f86b8', 206, 70, 40);
      hill(c, '#5f7f56', 238, 58, 136);
      box(c, '#c9c2b8', 86, 142, 92, 72);
      for (const [x, y, w] of [[70, 118, 28], [118, 92, 30], [166, 126, 26]]) {
        box(c, '#ddd6ca', x, y, w, 214 - y);
        poly(c, '#7b3b52', x - 6, y, x + w / 2, y - 42, x + w + 6, y);
      }
      poly(c, '#d8b98a', 122, 214, 144, 214, 190, H, 88, H);
    },
    fine: (c, r) => {
      box(c, '#5a3a26', 122, 186, 22, 28);
      disc(c, 133, 186, 11, '#5a3a26');
      for (const [x, y] of [[82, 140], [131, 114], [177, 146], [98, 166], [160, 166]]) box(c, '#ffe08a', x, y, 5, 10);
      for (const [x, y] of [[84, 76], [133, 50], [179, 84]]) poly(c, '#e4b63a', x, y, x + 17, y + 5, x, y + 10);
      for (let i = 0; i < 26; i++) disc(c, r() * W, 258 + r() * 60, 7 + r() * 6, '#2c4729', 5);
    },
  },
  planets: {
    back: (c) => {
      fade(c, 0, H, '#070a1c', '#251a4d', '#0b1230');
      const g = c.createRadialGradient(80, 210, 10, 80, 210, 150);
      g.addColorStop(0, 'rgba(190,70,160,.6)');
      g.addColorStop(1, 'rgba(60,40,140,0)');
      c.fillStyle = g;
      c.fillRect(0, 0, W, H);
    },
    forms: (c, r) => {
      const main = ['#e39a4b', '#5aa9c9', '#c86a7a', '#8fae5a'][Math.floor(r() * 4)];
      disc(c, 146, 142, 62, main);
      for (let i = -3; i <= 3; i++) disc(c, 146, 142 + i * 16, Math.sqrt(3844 - i * i * 256) * 0.97, i % 2 ? 'rgba(255,255,255,.16)' : 'rgba(60,20,30,.16)', 5);
      disc(c, 48, 252, 26, '#9bb0c9');
      disc(c, 214, 278, 14, '#d5694f');
      disc(c, 40, 58, 11, '#e8d9a0');
    },
    fine: (c, r) => {
      disc(c, 172, 158, 56, 'rgba(5,6,25,.32)', 58);
      c.strokeStyle = 'rgba(250,230,180,.85)';
      c.lineWidth = 7;
      c.beginPath();
      c.ellipse(146, 142, 100, 22, -0.32, -0.25, Math.PI + 0.25);
      c.stroke();
      for (let i = 0; i < 90; i++) disc(c, r() * W, r() * H, 0.6 + r() * 1.5, 'rgba(255,255,255,.9)');
      for (const [x, y] of [[40, 246], [56, 262], [46, 266]]) disc(c, x, y, 5, 'rgba(60,80,110,.5)');
    },
  },
};

/** The first five subjects */
function drawClassic(ctx: Ctx, style: PaintingStyleId, stage: PaintingStage, skillTier: number, rand: Rand) {
  const w = W;
  const h = H;
  // Stage 2+: Underpainting background washes
  if (style === 'landscape') {
    const skyG = ctx.createLinearGradient(0, 0, 0, 200);
    skyG.addColorStop(0, skillTier >= 2 ? '#2563eb' : '#60a5fa');
    skyG.addColorStop(0.65, '#bae6fd');
    skyG.addColorStop(1, '#fef3c7');
    ctx.fillStyle = skyG;
    ctx.fillRect(0, 0, w, 200);
    ctx.fillStyle = '#65a30d';
    ctx.fillRect(0, 190, w, 130);
  } else if (style === 'floral') {
    const bg = ctx.createLinearGradient(0, 0, w, h);
    bg.addColorStop(0, '#fef3c7');
    bg.addColorStop(1, '#e0e7ff');
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#d6c3a5';
    ctx.fillRect(0, 235, w, 85);
  } else if (style === 'abstract') {
    ctx.fillStyle = '#1e293b';
    ctx.fillRect(0, 0, w, h);
    ctx.fillStyle = '#0ea5e9';
    ctx.globalAlpha = 0.65;
    ctx.fillRect(24, 32, 130, 160);
    ctx.fillStyle = '#f59e0b';
    ctx.beginPath();
    ctx.arc(170, 200, 68, 0, Math.PI * 2);
    ctx.fill();
    ctx.globalAlpha = 1;
  } else if (style === 'sunset') {
    const sg = ctx.createLinearGradient(0, 0, 0, 200);
    sg.addColorStop(0, '#4c1d95');
    sg.addColorStop(0.45, '#e11d48');
    sg.addColorStop(0.85, '#fb923c');
    sg.addColorStop(1, '#fde047');
    ctx.fillStyle = sg;
    ctx.fillRect(0, 0, w, 200);
    const seaG = ctx.createLinearGradient(0, 195, 0, h);
    seaG.addColorStop(0, '#be185d');
    seaG.addColorStop(1, '#1e1b4b');
    ctx.fillStyle = seaG;
    ctx.fillRect(0, 195, w, 125);
  } else {
    // Masterpiece: Starry night swirls
    const ng = ctx.createLinearGradient(0, 0, 0, h);
    ng.addColorStop(0, '#0f172a');
    ng.addColorStop(0.55, '#1d4ed8');
    ng.addColorStop(1, '#064e3b');
    ctx.fillStyle = ng;
    ctx.fillRect(0, 0, w, h);
  }

  if (stage === 2) return;

  // Stage 3+: Primary Composition Forms
  if (style === 'landscape') {
    ctx.fillStyle = '#0f766e';
    ctx.beginPath();
    ctx.moveTo(0, 200);
    ctx.quadraticCurveTo(68, 112, 152, 200);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#115e59';
    ctx.beginPath();
    ctx.moveTo(100, 200);
    ctx.quadraticCurveTo(192, 120, 256, 200);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#fde047';
    ctx.beginPath();
    ctx.arc(188, 82, 24, 0, Math.PI * 2);
    ctx.fill();
  } else if (style === 'floral') {
    // Ceramic vase
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.ellipse(128, 240, 38, 46, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#1d4ed8';
    ctx.fillRect(108, 186, 40, 24);
    // Stems & foliage
    ctx.strokeStyle = '#15803d';
    ctx.lineWidth = 5;
    for (let i = -2; i <= 2; i++) {
      ctx.beginPath();
      ctx.moveTo(128, 195);
      ctx.quadraticCurveTo(128 + i * 24, 150, 128 + i * 32, 95 + Math.abs(i) * 16);
      ctx.stroke();
    }
    const petalCols = ['#f43f5e', '#fbbf24', '#a855f7', '#fb7185', '#f97316'];
    for (let i = -2; i <= 2; i++) {
      ctx.fillStyle = petalCols[i + 2];
      ctx.beginPath();
      ctx.arc(128 + i * 32, 92 + Math.abs(i) * 16, 22, 0, Math.PI * 2);
      ctx.fill();
    }
  } else if (style === 'abstract') {
    ctx.fillStyle = '#ec4899';
    ctx.beginPath();
    ctx.moveTo(45, 275);
    ctx.lineTo(135, 95);
    ctx.lineTo(220, 275);
    ctx.closePath();
    ctx.fill();
    ctx.strokeStyle = '#f8fafc';
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.moveTo(20, 160);
    ctx.bezierCurveTo(90, 60, 170, 260, 240, 120);
    ctx.stroke();
  } else if (style === 'sunset') {
    const sunG = ctx.createRadialGradient(128, 175, 8, 128, 175, 54);
    sunG.addColorStop(0, '#fef9c3');
    sunG.addColorStop(0.55, '#fde047');
    sunG.addColorStop(1, 'rgba(251,146,60,0)');
    ctx.fillStyle = sunG;
    ctx.beginPath();
    ctx.arc(128, 175, 54, 0, Math.PI * 2);
    ctx.fill();
    // Sailboat silhouette
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.moveTo(170, 212);
    ctx.lineTo(212, 212);
    ctx.lineTo(204, 222);
    ctx.lineTo(176, 222);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(190, 165);
    ctx.lineTo(190, 210);
    ctx.lineTo(210, 210);
    ctx.closePath();
    ctx.fill();
  } else {
    // Masterpiece swirling cosmic light
    for (let s = 0; s < 14; s++) {
      ctx.strokeStyle = s % 2 === 0 ? '#60a5fa' : '#facc15';
      ctx.lineWidth = 4 + (s % 3) * 2;
      ctx.globalAlpha = 0.72;
      ctx.beginPath();
      ctx.arc(60 + (s % 3) * 70, 85 + Math.floor(s / 4) * 45, 22 + (s % 4) * 10, 0, Math.PI * 1.4);
      ctx.stroke();
    }
    ctx.globalAlpha = 1;
    // Village silhouettes
    ctx.fillStyle = '#0b1322';
    ctx.fillRect(0, 235, w, 85);
    ctx.beginPath();
    ctx.moveTo(35, 235);
    ctx.lineTo(52, 155);
    ctx.lineTo(70, 235);
    ctx.fill();
  }

  // Stage 4 & 5: Fine brushwork, highlights, reflections, and skill-tier richness!
  if (stage >= 4) {
    if (style === 'landscape') {
      // Winding golden path + pine trees
      ctx.strokeStyle = '#d97706';
      ctx.lineWidth = 14;
      ctx.beginPath();
      ctx.moveTo(132, 200);
      ctx.bezierCurveTo(96, 245, 166, 275, 118, 320);
      ctx.stroke();
      for (let t = 0; t < (skillTier >= 2 ? 7 : 3); t++) {
        const tx = 24 + t * 34;
        const ty = 205 + (t % 2) * 12;
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.moveTo(tx, ty - 28);
        ctx.lineTo(tx - 12, ty);
        ctx.lineTo(tx + 12, ty);
        ctx.closePath();
        ctx.fill();
      }
    } else if (style === 'floral') {
      // Flower centers & soft light sparkles
      for (let i = -2; i <= 2; i++) {
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(128 + i * 32, 92 + Math.abs(i) * 16, 7, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.45)';
      ctx.beginPath();
      ctx.ellipse(115, 230, 8, 22, -0.2, 0, Math.PI * 2);
      ctx.fill();
    } else if (style === 'sunset') {
      // Shimmering water reflections
      for (let r = 0; r < 14; r++) {
        ctx.fillStyle = r % 2 === 0 ? 'rgba(254, 240, 138, 0.75)' : 'rgba(251, 146, 60, 0.6)';
        const rw = 52 - r * 2.8;
        ctx.fillRect(128 - rw / 2 + (rand() - 0.5) * 16, 205 + r * 7, rw, 3);
      }
    } else if (style === 'masterpiece') {
      // Glowing golden stars & warm village windows
      for (let st = 0; st < 10; st++) {
        const sx = 24 + rand() * 208;
        const sy = 24 + rand() * 140;
        const g = ctx.createRadialGradient(sx, sy, 2, sx, sy, 16);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(1, 'rgba(250, 204, 21, 0)');
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(sx, sy, 16, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.fillStyle = '#fbbf24';
      for (let win = 0; win < 6; win++) {
        ctx.fillRect(92 + win * 24, 255 + (win % 2) * 18, 9, 12);
      }
    } else {
      // Abstract gold foil accents
      ctx.fillStyle = '#fbbf24';
      for (let k = 0; k < 12; k++) {
        ctx.beginPath();
        ctx.arc(30 + rand() * 196, 30 + rand() * 250, 4 + rand() * 7, 0, Math.PI * 2);
        ctx.fill();
      }
    }
  }

}

// --- Techniques --------------------------------------------------------------------------------------------

const clamp = (v: number) => (v < 0 ? 0 : v > 255 ? 255 : v);

/** Every pixel through `f`; coordinates included */
function perPixel(c: Ctx, f: (d: Uint8ClampedArray, i: number, x: number, y: number, src: Uint8ClampedArray) => void) {
  const img = c.getImageData(0, 0, W, H);
  const src = new Uint8ClampedArray(img.data);
  for (let y = 0, i = 0; y < H; y++) for (let x = 0; x < W; x++, i += 4) f(img.data, i, x, y, src);
  c.putImageData(img, 0, 0);
}

const grey = (s: Uint8ClampedArray, i: number) => s[i] * 0.3 + s[i + 1] * 0.59 + s[i + 2] * 0.11;

/** Soft or strong outlines on paper */
function pencil(c: Ctx, strength: number, shade: number, r: Rand) {
  perPixel(c, (d, i, x, y, s) => {
    const right = x < W - 2 ? i + 8 : i;
    const down = y < H - 2 ? i + W * 8 : i;
    const edge = Math.abs(grey(s, i) - grey(s, right)) + Math.abs(grey(s, i) - grey(s, down));
    const dark = 1 - grey(s, i) / 255;
    const hatch = (x + y) % 5 < 1 + dark * 3 ? dark * shade : dark * shade * 0.35;
    const v = clamp(246 - edge * strength - hatch * 190 - r() * 9);
    d[i] = v;
    d[i + 1] = v * 0.985;
    d[i + 2] = v * 0.94;
  });
}

/** Nearest and second nearest of scattered points, for shards of glass and facets */
function shards(count: number, r: Rand) {
  const cols = Math.round(Math.sqrt((count * W) / H));
  const cw = W / cols;
  const rows = Math.round(H / cw);
  const rh = H / rows;
  const at = Array.from({ length: cols * rows }, (_, i) => [((i % cols) + 0.1 + r() * 0.8) * cw, (Math.floor(i / cols) + 0.1 + r() * 0.8) * rh]);
  return (x: number, y: number) => {
    let best = 0;
    let d1 = 1e9;
    let d2 = 1e9;
    const cx = Math.floor(x / cw);
    const cy = Math.floor(y / rh);
    for (let gy = Math.max(0, cy - 2); gy <= Math.min(rows - 1, cy + 2); gy++)
      for (let gx = Math.max(0, cx - 2); gx <= Math.min(cols - 1, cx + 2); gx++) {
        const k = gy * cols + gx;
        const d = Math.hypot(at[k][0] - x, at[k][1] - y);
        if (d < d1) {
          d2 = d1;
          d1 = d;
          best = k;
        } else if (d < d2) d2 = d;
      }
    return { k: best, x: at[best][0], y: at[best][1], rim: d2 - d1 };
  };
}
const pixel = (x: number, y: number) =>
  (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4;

function technique(c: Ctx, kind: PaintingLook['technique'], r: Rand) {
  switch (kind) {
    case 'pencil':
      return pencil(c, 2.4, 0.9, r);
    case 'watercolor': {
      const blot = Array.from({ length: 9 }, () => [r() * W, r() * H, 30 + r() * 50]);
      return perPixel(c, (d, i, x, y, s) => {
        // Bleeds a little, pales towards the edge of the paper
        const j = (Math.min(H - 1, Math.max(0, y + Math.round(Math.sin(x * 0.19) * 2.5))) * W + Math.min(W - 1, Math.max(0, x + Math.round(Math.cos(y * 0.15) * 2.5)))) * 4;
        const edge = Math.min(x, y, W - x, H - y);
        const ragged = 9 + Math.sin(x * 0.21) * 3 + Math.cos(y * 0.17) * 3;
        let wash = edge < ragged ? 0 : 0.7;
        for (const [bx, by, br] of blot) {
          const q = Math.hypot(x - bx, y - by) / br;
          if (q < 1) wash *= 0.93 + q * 0.1;
        }
        const grain = (r() - 0.5) * 9;
        d[i] = clamp(250 - (250 - s[j]) * wash + grain);
        d[i + 1] = clamp(247 - (247 - s[j + 1]) * wash + grain);
        d[i + 2] = clamp(238 - (238 - s[j + 2]) * wash + grain);
      });
    }
    case 'pastel':
      // Chalk on toned paper
      return perPixel(c, (d, i, x, y, s) => {
        const j = pixel(x + (r() - 0.5) * 7, y + (r() - 0.5) * 7);
        const bare = r() < 0.16 || (x * 3 + y * 5) % 11 < 1;
        for (let k = 0; k < 3; k++) d[i + k] = bare ? [214, 200, 186][k] : clamp(s[j + k] * 0.68 + 82);
      });
    case 'ink':
      // Brush and wash on rice paper, with a red seal
      perPixel(c, (d, i, x, y, s) => {
        const j = pixel(x + Math.sin(y * 0.3) * 1.5, y);
        const g = grey(s, j);
        const edge = Math.abs(g - grey(s, pixel(x + 3, y))) + Math.abs(g - grey(s, pixel(x, y + 3)));
        const wash = g < 70 ? 78 : g < 120 ? 136 : g < 170 ? 196 : 238;
        const v = clamp((edge > 34 ? 30 : wash) + (r() - 0.5) * 12);
        d[i] = v;
        d[i + 1] = v * 0.98;
        d[i + 2] = v * 0.92;
      });
      box(c, '#b3261e', 20, H - 46, 22, 26);
      box(c, '#f3e9d8', 25, H - 40, 12, 2.5);
      box(c, '#f3e9d8', 30, H - 40, 2.5, 14);
      box(c, '#f3e9d8', 25, H - 29, 12, 2.5);
      return;
    case 'minimal':
      // A few calm, flat colours with clean borders
      perPixel(c, (d, i, x, y, s) => {
        for (let k = 0; k < 3; k++) {
          let sum = 0;
          for (let n = 0; n < 9; n++) sum += s[pixel(x + ((n % 3) - 1) * 4, y + (Math.floor(n / 3) - 1) * 4) + k];
          d[i + k] = clamp(Math.round(sum / 9 / 64) * 50 + 48);
        }
      });
      c.strokeStyle = '#f6f1e7';
      c.lineWidth = 44;
      c.strokeRect(0, 0, W, H);
      return;
    case 'stained': {
      const near = shards(190, r);
      return perPixel(c, (d, i, x, y, s) => {
        const cell = near(x, y);
        const j = pixel(cell.x, cell.y);
        const light = 1.12 + Math.sin(cell.k * 7.3) * 0.16;
        const lead = cell.rim < 2.6;
        const g = grey(s, j);
        for (let k = 0; k < 3; k++) d[i + k] = lead ? 24 : clamp((g + (s[j + k] - g) * 1.5) * light + 12);
      });
    }
    case 'cubism': {
      const near = shards(46, r);
      return perPixel(c, (d, i, x, y, s) => {
        const cell = near(x, y);
        const turn = Math.sin(cell.k * 12.9) * 0.55;
        const dx = x - cell.x;
        const dy = y - cell.y;
        // Each facet looks from its own angle
        const j = pixel(cell.x + (dx * Math.cos(turn) - dy * Math.sin(turn)) * 1.25, cell.y + (dx * Math.sin(turn) + dy * Math.cos(turn)) * 1.25);
        const shade = 1 + ((dx * Math.cos(cell.k) + dy * Math.sin(cell.k)) / 40) * 0.5;
        const n = (r() - 0.5) * 10;
        for (let k = 0; k < 3; k++) d[i + k] = clamp((cell.rim < 1.4 ? 0.45 : 1) * (s[j + k] * 0.86 + 14) * shade + n);
      });
    }
    case 'neon':
      return perPixel(c, (d, i, x, y, s) => {
        let core = 0;
        let glow = 0;
        const g = grey(s, i);
        for (const [n, weight] of [[2, 1], [5, 0.45], [9, 0.25]]) {
          const e = Math.abs(grey(s, pixel(x - n, y)) - grey(s, pixel(x + n, y))) + Math.abs(grey(s, pixel(x, y - n)) - grey(s, pixel(x, y + n)));
          if (n === 2) core = Math.min(1, e / 90);
          glow += Math.min(1, e / 150) * weight;
        }
        const hue = (x * 0.9 + y * 0.7) / 90 + g / 110;
        const base = [14, 8, 34];
        for (let k = 0; k < 3; k++) {
          const tone = 150 + 105 * Math.sin(hue + k * 2.1);
          d[i + k] = clamp(base[k] + s[i + k] * 0.13 + tone * glow * 0.75 + core * 120);
        }
      });
    case 'popart':
      return perPixel(c, (d, i, x, y, s) => {
        const g = grey(s, i);
        const dot = Math.hypot((x % 8) - 4, (y % 8) - 4) < (1 - g / 255) * 4.4;
        for (let k = 0; k < 3; k++) {
          const v = clamp(g + (s[i + k] - g) * 2.1 + 14);
          d[i + k] = clamp(Math.round(v / 85) * 85 - (dot ? 42 : 0));
        }
        const right = x < W - 1 ? i + 4 : i;
        const down = y < H - 1 ? i + W * 4 : i;
        if (Math.abs(g - grey(s, right)) + Math.abs(g - grey(s, down)) > 62) d[i] = d[i + 1] = d[i + 2] = 22;
      });
    case 'impression':
    case 'mosaic': {
      const s = c.getImageData(0, 0, W, H).data;
      const at = (x: number, y: number, jitter: number) => {
        const i = (Math.min(H - 1, Math.max(0, Math.round(y))) * W + Math.min(W - 1, Math.max(0, Math.round(x)))) * 4;
        const n = (r() - 0.5) * jitter;
        return `rgb(${clamp(s[i] + n)},${clamp(s[i + 1] + n * 0.8)},${clamp(s[i + 2] - n * 0.4)})`;
      };
      if (kind === 'mosaic') {
        box(c, '#e9e0cf', 0, 0, W, H);
        for (let y = 0; y < H; y += 8) for (let x = 0; x < W; x += 8) box(c, at(x + 4, y + 4, 46), x + 0.6 + r() * 0.7, y + 0.6 + r() * 0.7, 6.4, 6.4);
        return;
      }
      for (let i = 0; i < 5200; i++) {
        const x = r() * W;
        const y = r() * H;
        disc(c, x, y, 3.5 + r() * 4, at(x, y, 64), 1.8, Math.sin(x * 0.02) + Math.cos(y * 0.025));
      }
      return;
    }
    default: {
      // Oil: a hint of canvas weave and brush
      return perPixel(c, (d, i, x, y, s) => {
        const n = Math.sin(y * 1.9 + Math.sin(x * 0.07) * 5) * 4 + (r() - 0.5) * 7;
        for (let k = 0; k < 3; k++) d[i + k] = clamp(s[i + k] + n);
      });
    }
  }
}

/** Another mood of the same subject */
function tint(c: Ctx, variant: number) {
  const warm = ((variant * 5) % VARIANTS) / (VARIANTS - 1) - 0.5;
  const light = ((variant * 7) % VARIANTS) / (VARIANTS - 1) - 0.5;
  perPixel(c, (d, i, _x, _y, s) => {
    d[i] = clamp(s[i] * (1 + warm * 0.2 + light * 0.12));
    d[i + 1] = clamp(s[i + 1] * (1 + light * 0.14));
    d[i + 2] = clamp(s[i + 2] * (1 - warm * 0.24 + light * 0.12));
  });
}

export function drawPainting(p: PaintingLook, stage: PaintingStage): HTMLCanvasElement {
  const canvas = document.createElement('canvas');
  canvas.width = W;
  canvas.height = H;
  const c = canvas.getContext('2d', { willReadFrequently: true })!;
  const variant = p.seed % VARIANTS;
  const r = seeded(variant);
  const tier = tierOf(p.skillLevel);
  box(c, '#f5f0e4', 0, 0, W, H);

  // The sketch shows what it is going to be
  const drawn: PaintingStage = stage === 1 ? 4 : stage;
  const subject = SUBJECTS[p.style];
  if (subject) {
    subject.back(c, r);
    if (drawn >= 3) subject.forms(c, r);
    if (drawn >= 4) subject.fine(c, r);
  } else drawClassic(c, p.style, drawn, tier, r);

  if (stage === 1) {
    pencil(c, 1.5, 0.12, r);
    return canvas;
  }
  tint(c, variant);
  technique(c, p.technique, r);
  if (stage === 2) box(c, '#f5f0e4', 0, 240, W, 80);
  if (stage === 5) {
    if (p.quality === 'masterpiece') {
      const glow = c.createRadialGradient(W / 2, H * 0.4, 30, W / 2, H * 0.4, 210);
      glow.addColorStop(0, 'rgba(255,244,200,.2)');
      glow.addColorStop(1, 'rgba(40,20,0,.2)');
      c.fillStyle = glow;
      c.fillRect(0, 0, W, H);
    }
    // Signature
    c.strokeStyle = p.technique === 'pencil' || p.technique === 'watercolor' ? 'rgba(60,50,45,.8)' : 'rgba(255,255,255,.85)';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(W - 48, H - 18);
    c.quadraticCurveTo(W - 36, H - 28, W - 24, H - 18);
    c.stroke();
  }
  return canvas;
}
