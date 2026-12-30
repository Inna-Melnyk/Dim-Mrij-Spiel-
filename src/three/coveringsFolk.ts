import type { FloorPattern, WallPattern } from '../types/game';
import { around, board, clouds, grey, poly, TAU, tileGrid, tint, type Ctx, type Draw, type Look } from './coveringTools';

/**
 * Coverings with Ukrainian folk motifs: embroidery, carved friezes, paper cuts, relief tiles, and the oak and
 * plaster they are combined with. Like the rest, all of it repeats after one metre.
 */
const H = 2.4;
const RUST = '#b9502f';
const AMBER = '#dd8a4c';
type Pair = [Ctx, Ctx];
type P2 = [number, number];

const fresh = (s: number) => () => (s = (s * 16807) % 2147483647) / 2147483647;
/** The same metre again on its left and right, on the colour and on the bump */
const wide = (c: Ctx, b: Ctx, look: Look, draw: () => void) => {
  for (const x of [-1, 1, 0]) {
    look.rand = fresh(4711);
    both([c, b], (q) => (q.translate(x, 0), q.beginPath(), q.rect(-0.5, 0, 1, H), q.clip()), draw);
  }
};
const both = (qs: Pair, move: (q: Ctx) => void, draw: () => void) => {
  for (const q of qs) {
    q.save();
    move(q);
  }
  draw();
  for (const q of qs) q.restore();
};
const area = (c: Ctx, b: Ctx, x: number, y: number, w: number, h: number, col: string, height: number) => {
  c.fillStyle = col;
  c.fillRect(x, y, w, h);
  b.fillStyle = grey(height);
  b.fillRect(x, y, w, h);
};
/** Lit from above: a bright and a dark side, and the ridge itself */
function ridge(c: Ctx, b: Ctx, col: string, lw: number, path: (q: Ctx) => void, fill = false) {
  const paint = (q: Ctx, style: string, a: number, dx: number, dy: number) => {
    q.save();
    q.translate(dx, dy);
    q.globalAlpha = a;
    q.beginPath();
    path(q);
    q.lineWidth = lw;
    q.fillStyle = q.strokeStyle = style;
    if (fill) q.fill();
    else q.stroke();
    q.restore();
  };
  paint(c, tint(col, -0.3), 0.7, 0.002, 0.004);
  paint(c, tint(col, 0.2), 0.8, -0.0015, -0.0025);
  paint(c, tint(col, 0.05), 1, 0, 0);
  paint(b, grey(255), 1, 0, 0);
}
const lozenge = (q: Ctx, x: number, y: number, rx: number, ry: number) => {
  q.moveTo(x, y - ry);
  q.lineTo(x + rx, y);
  q.lineTo(x, y + ry);
  q.lineTo(x - rx, y);
  q.closePath();
};
const petals = (q: Ctx, x: number, y: number, r: number, n: number, wideness = 0.32, turn = 0) => {
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU + turn;
    q.moveTo(x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16);
    q.quadraticCurveTo(x + Math.cos(a - wideness) * r * 0.7, y + Math.sin(a - wideness) * r * 0.7, x + Math.cos(a) * r, y + Math.sin(a) * r);
    q.quadraticCurveTo(x + Math.cos(a + wideness) * r * 0.7, y + Math.sin(a + wideness) * r * 0.7, x + Math.cos(a) * r * 0.16, y + Math.sin(a) * r * 0.16);
  }
};

// ---- Fields ----
function plaster(c: Ctx, b: Ctx, look: Look, y0: number, y1: number, base = look.base, cracks = 9) {
  const own = { ...look, base };
  both([c, b], (q) => (q.beginPath(), q.rect(-1, y0, 3, y1 - y0), q.clip()), () => {
    area(c, b, -1, y0, 3, y1 - y0, base, 150);
    clouds(c, own, H, 40, 0.2, 0.4);
    clouds(b, { ...look, base: '#a0a0a0' }, H, 40, 0.45, 0.2);
    for (let i = 0; i < cracks; i++) {
      let [x, y] = [look.rand() - 0.5, y0 + look.rand() * (y1 - y0)];
      let a = look.rand() * TAU;
      const pts: P2[] = [[x, y]];
      for (let q = 0; q < 7; q++) {
        a += (look.rand() - 0.5) * 1.4;
        pts.push([(x += Math.cos(a) * 0.04), (y += Math.sin(a) * 0.04)]);
      }
      around(c, 0, () => {
        for (const [d, col, al] of [[0, tint(base, -0.18), 0.35], [0.005, '#ffffff', 0.4]] as const) {
          c.globalAlpha = al;
          c.strokeStyle = col;
          c.lineWidth = 0.004;
          c.beginPath();
          pts.forEach(([px, py], m) => (m ? c.lineTo(px, py + d) : c.moveTo(px, py + d)));
          c.stroke();
        }
      });
    }
  });
}
const oakOf = (look: Look, col: string): Look => ({ ...look, base: col, accent: tint(col, -0.16) });
/** Upright boards from x0 to x1 */
function boardsV(c: Ctx, b: Ctx, oak: Look, x0: number, x1: number, y0: number, y1: number, n: number, seed = 0) {
  const w = (x1 - x0) / n;
  for (let i = 0; i < n; i++) both([c, b], (q) => (q.translate(x0 + i * w, y1), q.rotate(-Math.PI / 2)), () => board(c, b, y1 - y0, w, oak, i + 3 + seed));
}
/** Lying boards; every second row has a joint */
function boardsH(c: Ctx, b: Ctx, oak: Look, y0: number, y1: number, n: number, joints = true) {
  const h = (y1 - y0) / n;
  for (let j = 0; j < n; j++) {
    const at = joints && j % 2 ? 0.2 + ((j * 0.37) % 0.6) : 0;
    for (const x of joints ? [-1.5, -0.5, 0.5] : [-0.6]) both([c, b], (q) => q.translate(x + at, y0 + j * h), () => board(c, b, joints ? 1 : 1.2, h, oak, j + 5));
  }
}
/** A moulding along the wall */
const rail = (c: Ctx, b: Ctx, y: number, h: number, col: string) => {
  area(c, b, -1, y, 3, h, tint(col, 0.05), 250);
  c.fillStyle = tint(col, 0.14);
  c.fillRect(-1, y, 3, h * 0.16);
  c.fillStyle = tint(col, -0.16);
  c.fillRect(-1, y + h * 0.82, 3, h * 0.18);
  c.fillStyle = 'rgba(50,30,10,0.28)';
  c.fillRect(-1, y + h, 3, 0.008);
};
function slatsV(c: Ctx, b: Ctx, col: string, x0: number, x1: number, y0: number, y1: number, n: number) {
  const s = (x1 - x0) / n;
  area(c, b, x0, y0, x1 - x0, y1 - y0, tint(col, -0.22), 10);
  for (let i = 0; i < n; i++) {
    const x = x0 + i * s + s * 0.15;
    area(c, b, x, y0, s * 0.7, y1 - y0, tint(col, Math.sin(i * 5.3) * 0.03), 230);
    c.fillStyle = tint(col, 0.13);
    c.fillRect(x, y0, s * 0.08, y1 - y0);
    c.fillStyle = tint(col, -0.12);
    c.fillRect(x + s * 0.6, y0, s * 0.1, y1 - y0);
  }
}
function linen(c: Ctx, b: Ctx, look: Look, x: number, y: number, w: number, h: number, col = look.base) {
  area(c, b, x, y, w, h, col, 120);
  const s = 0.008;
  for (let i = 0; i * s < h; i++) {
    c.globalAlpha = 0.1 + look.rand() * 0.18;
    c.fillStyle = i % 2 ? '#ffffff' : tint(col, -0.22);
    c.fillRect(x, y + i * s, w, s * 0.5);
  }
  for (let i = 0; i * s < w; i++) {
    c.globalAlpha = 0.08 + look.rand() * 0.16;
    c.fillStyle = i % 2 ? '#ffffff' : tint(col, -0.22);
    c.fillRect(x + i * s, y, s * 0.5, h);
  }
  c.globalAlpha = 1;
}
/** A frame with its panel set in */
function framed(c: Ctx, b: Ctx, oak: Look, x: number, y: number, w: number, h: number, seed: number) {
  both([c, b], (q) => q.translate(x, y), () => board(c, b, w, h, oak, seed));
  const m = 0.05;
  for (const [g, lw] of [[m, 0.012], [m + 0.022, 0.006]]) ridge(c, b, oak.base, lw, (q) => q.rect(x + g, y + g, w - 2 * g, h - 2 * g));
}

// ---- Ornamental bands: along x from 0 to len, down from 0 to h ----
/** Cross-stitch in little squares; the motif returns the colour of a stitch */
function stitched(c: Ctx, len: number, h: number, motif: (i: number, j: number, rows: number) => string | null) {
  const s = 1 / 128;
  const rows = Math.round(h / s);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i * s < len - 1e-6; i++) {
      const col = motif(i, j, rows);
      if (!col) continue;
      c.fillStyle = col;
      c.fillRect(i * s + s * 0.06, j * s + s * 0.06, s * 0.92, s * 0.92);
    }
}
/** Lozenges with a star in each, flowers between them and teeth on the edges */
const lozenges = (period: number, main: string, second: string) => (i: number, j: number, rows: number): string | null => {
  const edge = Math.min(j, rows - 1 - j);
  if (edge === 3) return main;
  if (edge < 3) return edge === 2 ? (i % 4 < 3 ? main : null) : edge === 1 ? (i % 4 === 1 ? second : null) : i % 4 === 1 ? main : null;
  if (edge === 4) return null;
  const hh = rows / 2 - 5;
  const ax = Math.abs((i % period) - period / 2 + 0.5);
  const ay = Math.abs(j - rows / 2 + 0.5);
  const d = (ax * hh) / (period / 2) + ay;
  if (Math.abs(d - hh + 1) < 1.05) return main;
  if (Math.abs(d - hh + 3.6) < 0.75) return (i + j) % 2 ? second : null;
  if (d < hh * 0.62) {
    if (ax < 1 && ay < 1) return second;
    if (Math.abs(ax - ay) < 1.1 && ax + ay < hh * 0.62) return main;
    if ((ax < 1 || ay < 1) && ax + ay > 2.5) return second;
    return Math.abs(ax + ay - hh * 0.42) < 1 ? main : null;
  }
  const e = period / 2 - ax + (hh - ay);
  if (e < hh * 0.55) return e < 1.6 ? second : Math.abs(period / 2 - ax - (hh - ay)) < 1.1 || period / 2 - ax < 1 ? main : null;
  return null;
};
function carvedBand(c: Ctx, b: Ctx, len: number, h: number, n: number, col: string) {
  area(c, b, 0, 0, len, h, tint(col, -0.1), 40);
  const s = len / n;
  for (const y of [h * 0.045, h * 0.955]) ridge(c, b, col, h * 0.07, (q) => (q.moveTo(0, y), q.lineTo(len, y)));
  both([c, b], (q) => (q.beginPath(), q.rect(0, 0, len, h), q.clip()), () => {
    const lw = Math.min(s, h) * 0.055;
    for (let i = 0; i < n; i++) {
      const x = s * (i + 0.5);
      ridge(c, b, col, lw, (q) => lozenge(q, x, h / 2, s * 0.47, h * 0.4));
      ridge(c, b, col, lw * 0.8, (q) => petals(q, x, h / 2, Math.min(s, h) * 0.27, 8, 0.3), true);
    }
    for (let i = 0; i <= n; i++)
      for (const y of [h * 0.12, h * 0.88]) ridge(c, b, col, lw, (q) => petals(q, s * i, y, Math.min(s, h) * 0.17, 6, 0.4, 0.5), true);
  });
}
/** Square relief tiles, their side is the height of the band */
function reliefTiles(c: Ctx, b: Ctx, len: number, h: number, n: number, col: string) {
  const s = len / n;
  const rows = Math.max(1, Math.round(h / s));
  const t = h / rows;
  area(c, b, 0, 0, len, h, tint(col, -0.2), 30);
  for (let j = 0; j < rows; j++)
    for (let i = 0; i < n; i++) {
      const [x, y] = [i * s, j * t];
      area(c, b, x + 0.003, y + 0.003, s - 0.006, t - 0.006, tint(col, Math.sin(i * 3.1 + j * 1.7) * 0.02), 150);
      const m = [x + s / 2, y + t / 2] as const;
      const r = Math.min(s, t) / 2;
      ridge(c, b, col, r * 0.06, (q) => q.rect(x + s * 0.08, y + t * 0.08, s * 0.84, t * 0.84));
      ridge(c, b, col, r * 0.07, (q) => petals(q, ...m, r * 0.72, 4, 0.5, Math.PI / 4));
      ridge(c, b, col, r * 0.07, (q) => petals(q, ...m, r * 0.42, 8, 0.32), true);
      for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) ridge(c, b, col, r * 0.06, (q) => lozenge(q, m[0] + dx * r * 0.62, m[1] + dy * r * 0.62, r * 0.13, r * 0.13));
    }
}
/** White cut paper on oak: a row of oak leaves between two edges */
function paperCut(c: Ctx, b: Ctx, len: number, h: number, n: number, oak: Look, white = '#f6f2ea') {
  both([c, b], () => {}, () => board(c, b, len, h, oak, 4));
  const s = len / n;
  const cut = (path: (q: Ctx) => void) => {
    for (const [d, col] of [[0.005, 'rgba(70,40,15,0.45)'], [0, white]] as const) {
      c.save();
      c.translate(d * 0.6, d);
      c.fillStyle = col;
      c.beginPath();
      path(c);
      c.fill();
      c.restore();
    }
    b.fillStyle = grey(255);
    b.beginPath();
    path(b);
    b.fill();
  };
  cut((q) => (q.rect(0, 0, len, h * 0.07), q.rect(0, h * 0.86, len, h * 0.14)));
  for (let i = 0; i < n; i++) {
    const x = s * (i + 0.5);
    const k = i % 2 ? 0.88 : 1;
    cut((q) => {
      q.rect(x - s * 0.035, h * 0.12, s * 0.07, h * 0.76);
      // Lobes in pairs, the widest in the middle
      for (let l = 0; l < 5; l++) {
        const y = h * (0.8 - l * 0.135);
        const w = s * [0.28, 0.42, 0.46, 0.38, 0.22][l] * k;
        for (const f of [-1, 1]) {
          q.moveTo(x, y);
          q.bezierCurveTo(x + f * w * 0.5, y - h * 0.02, x + f * w, y - h * 0.05, x + f * w, y - h * 0.13);
          q.bezierCurveTo(x + f * w * 0.75, y - h * 0.15, x + f * w * 0.3, y - h * 0.1, x, y - h * 0.09);
        }
      }
      q.moveTo(x + s * 0.09, h * 0.14);
      q.ellipse(x, h * 0.14, s * 0.09, h * 0.08, 0, 0, TAU);
    });
    c.fillStyle = tint(oak.base, -0.05);
    for (const f of [-0.5, 0, 0.5]) {
      c.beginPath();
      lozenge(c, x + f * s * 0.62, h * 0.93, s * 0.07, h * 0.035);
      c.fill();
    }
  }
}
/** Puts a band upright: its length runs down the wall */
const upright = (c: Ctx, b: Ctx, x: number, w: number, draw: () => void) =>
  both([c, b], (q) => (q.translate(x + w, 0), q.rotate(Math.PI / 2)), draw);
/** Where the oak or the clay below begins */
const DADO = 1.42;
const embroidered = (c: Ctx, b: Ctx, len: number, h: number, period: number, ground: string | null, main = RUST, second = AMBER) => {
  if (ground) area(c, b, 0, 0, len, h, ground, 150);
  stitched(c, len, h, lozenges(period, main, second));
};
const across = (c: Ctx, b: Ctx, y: number, draw: () => void) => both([c, b], (q) => q.translate(-0.5, y), draw);

const leafy = (q: Ctx, x: number, y: number, len: number, w: number, a: number) => {
  const [dx, dy] = [Math.cos(a), Math.sin(a)];
  q.moveTo(x, y);
  q.quadraticCurveTo(x + dx * len * 0.5 - dy * w, y + dy * len * 0.5 + dx * w, x + dx * len, y + dy * len);
  q.quadraticCurveTo(x + dx * len * 0.5 + dy * w, y + dy * len * 0.5 - dx * w, x, y);
};

export const FOLK_WALLS: Partial<Record<WallPattern, Draw>> = {
  // ---- Bands along the wall ----
  h_carved: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, 1.2);
      boardsH(c, b, oakOf(look, look.accent), 1.46, H, 6);
      across(c, b, 1.2, () => carvedBand(c, b, 1, 0.26, 5, look.accent));
      rail(c, b, 1.175, 0.035, look.accent);
      rail(c, b, 1.445, 0.03, look.accent);
    }),
  h_stitch: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, DADO, look.base, 5);
      across(c, b, 1.0, () => embroidered(c, b, 1, 0.36, 32, null));
      boardsV(c, b, oakOf(look, look.accent), -0.5, 0.5, DADO, H, 8);
      rail(c, b, DADO - 0.02, 0.05, look.accent);
    }),
  h_two: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, 1.26);
      plaster(c, b, look, 1.42, H, look.accent, 6);
      across(c, b, 1.2, () => embroidered(c, b, 1, 0.22, 16, tint(look.base, 0.05)));
    }),
  h_ceramic: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, 1.2);
      boardsH(c, b, oakOf(look, look.accent), 1.4, H, 6, false);
      across(c, b, 1.2, () => reliefTiles(c, b, 1, 0.2, 5, tint(look.base, -0.03)));
      rail(c, b, 1.18, 0.03, tint(look.base, -0.06));
    }),
  h_three: (c, b, look) =>
    wide(c, b, look, () => {
      linen(c, b, look, -0.5, 0, 1, 1.3);
      across(c, b, 0.15, () => stitched(c, 1, 0.1, (i, j, rows) => {
        const e = Math.min(j, rows - 1 - j);
        if (e === 0) return tint(look.accent, 0.12);
        const [x, y] = [Math.abs((i % 8) - 3.5), Math.abs(j - rows / 2 + 0.5)];
        return Math.abs(x + y - 3.6) < 0.8 || x + y < 1.2 ? tint(look.accent, 0.14) : null;
      }));
      const oak = oakOf(look, look.accent);
      area(c, b, -0.5, 1.58, 1, H - 1.58, look.accent, 170);
      for (const x of [-0.5, 0]) framed(c, b, oak, x, 1.6, 0.5, 0.64, x ? 4 : 8);
      across(c, b, 1.3, () => carvedBand(c, b, 1, 0.26, 5, look.accent));
      rail(c, b, 0, 0.05, look.accent);
      rail(c, b, 0.06, 0.035, tint(look.accent, -0.05));
      for (const y of [1.275, 1.555]) rail(c, b, y, 0.03, '#c79a45');
    }),
  h_inlay: (c, b, look) =>
    wide(c, b, look, () => {
      boardsH(c, b, { ...look }, 0, H, 14, false);
      for (const y of [0.68, 1.88]) {
        across(c, b, y, () => carvedBand(c, b, 1, 0.17, 7, look.base));
      }
    }),
  h_vytynanka: (c, b, look) =>
    wide(c, b, look, () => {
      const oak = oakOf(look, look.accent);
      plaster(c, b, look, 0, 1.12);
      boardsV(c, b, oak, -0.5, 0.5, DADO, H, 8);
      across(c, b, 1.12, () => paperCut(c, b, 1, 0.31, 6, oak));
      rail(c, b, DADO - 0.01, 0.045, look.accent);
    }),
  h_terra: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, 1.2);
      const n = 11;
      const s = (H - 1.4) / n;
      area(c, b, -0.5, 1.4, 1, H - 1.4, tint(look.accent, -0.22), 10);
      for (let i = 0; i < n; i++) {
        area(c, b, -0.5, 1.4 + i * s + s * 0.14, 1, s * 0.74, tint(look.accent, Math.sin(i * 4) * 0.03), 230);
        c.fillStyle = tint(look.accent, 0.12);
        c.fillRect(-0.5, 1.4 + i * s + s * 0.14, 1, s * 0.1);
      }
      across(c, b, 1.2, () => reliefTiles(c, b, 1, 0.2, 5, '#bf5236'));
    }),
  h_frames: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, DADO, look.base, 3);
      across(c, b, 1.12, () => stitched(c, 1, 0.24, (i, j, rows) => {
        const [x, y] = [Math.abs((i % 32) - 15.5), Math.abs(j - rows / 2 + 0.5)];
        const d = x + y;
        const [x2, y2] = [16 - x, Math.abs(j - rows * 0.68)];
        const col = tint(look.accent, 0.1);
        if (Math.abs(d - 13) < 1 || Math.abs(d - 8) < 1 || d < 3) return col;
        return Math.abs(x2 + y2 - 6) < 0.9 || x2 + y2 < 2 ? tint(look.accent, 0.2) : null;
      }));
      area(c, b, -0.5, DADO, 1, H - DADO, look.accent, 170);
      for (const x of [-0.5, 0]) framed(c, b, oakOf(look, look.accent), x, DADO + 0.05, 0.5, H - DADO - 0.2, x ? 4 : 8);
      rail(c, b, DADO - 0.01, 0.055, look.accent);
    }),

  // ---- Bands from the ceiling to the floor ----
  v_carved: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, H, look.base, 5);
      boardsV(c, b, oakOf(look, look.accent), -0.5, 0.12, 0, H, 6);
      upright(c, b, 0.12, 0.17, () => carvedBand(c, b, H, 0.17, 14, look.accent));
    }),
  v_stitch: (c, b, look) =>
    wide(c, b, look, () => {
      boardsV(c, b, oakOf(look, look.accent), -0.5, 0.5, 0, H, 9);
      upright(c, b, 0.0, 0.4, () => embroidered(c, b, H, 0.4, 32, look.base));
    }),
  v_two: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, 1.4);
      plaster(c, b, look, 1.4, H, look.accent, 6);
      upright(c, b, -0.11, 0.22, () => embroidered(c, b, H, 0.22, 16, tint(look.base, 0.05)));
    }),
  v_ceramic: (c, b, look) =>
    wide(c, b, look, () => {
      boardsV(c, b, oakOf(look, look.accent), -0.5, 0.5, 0, H, 9);
      upright(c, b, 0.02, 0.36, () => reliefTiles(c, b, H, 0.36, 13, look.base));
    }),
  v_three: (c, b, look) =>
    wide(c, b, look, () => {
      const oak = oakOf(look, look.accent);
      linen(c, b, look, -0.5, 0, 0.36, 1.45);
      framed(c, b, oak, -0.5, 1.45, 0.36, 0.82, 4);
      slatsV(c, b, look.accent, 0.14, 0.5, 0, 1.45, 7);
      framed(c, b, oak, 0.14, 1.45, 0.36, 0.82, 8);
      rail(c, b, 1.43, 0.045, look.accent);
      upright(c, b, -0.14, 0.28, () => carvedBand(c, b, H, 0.28, 9, look.accent));
      rail(c, b, 0, 0.05, look.accent);
      rail(c, b, 0.06, 0.035, tint(look.accent, -0.05));
    }),
  v_inlay: (c, b, look) =>
    wide(c, b, look, () => {
      boardsV(c, b, { ...look }, -0.5, 0.5, 0, H, 10);
      for (const x of [-0.31, 0.19]) upright(c, b, x, 0.12, () => carvedBand(c, b, H, 0.12, 20, look.base));
    }),
  v_vytynanka: (c, b, look) =>
    wide(c, b, look, () => {
      const oak = oakOf(look, look.accent);
      boardsV(c, b, oak, -0.5, 0.5, 0, H, 9);
      upright(c, b, 0.04, 0.3, () => paperCut(c, b, H, 0.3, 14, oak, look.base));
    }),
  v_terra: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, H, look.base, 7);
      slatsV(c, b, look.accent, -0.16, 0.2, 0, H, 6);
      upright(c, b, 0.2, 0.15, () => reliefTiles(c, b, H, 0.15, 16, '#bf5236'));
    }),

  // ---- Wood, reed and cloth ----
  carvedslats: (c, b, look) =>
    wide(c, b, look, () => {
      slatsV(c, b, look.base, -0.5, 0.5, 0, H, 14);
      upright(c, b, -0.0714, 0.1428, () => {
        // A plait of two cords
        area(c, b, 0, 0, H, 0.1428, tint(look.base, -0.18), 20);
        for (const f of [0, 1, 2])
          ridge(c, b, look.base, 0.018, (q) => {
            for (let i = 0; i <= 288; i++) q[i ? 'lineTo' : 'moveTo']((i / 288) * H, 0.0714 + Math.sin((i / 288) * TAU * 16 + (f * TAU) / 3) * 0.05);
          });
      });
    }),
  linenpanel: (c, b, look) =>
    wide(c, b, look, () => {
      linen(c, b, look, -0.5, 0, 1, H);
      const oak = oakOf(look, look.accent);
      for (const x of [-0.5, 0]) both([c, b], (q) => (q.translate(x - 0.0275, H), q.rotate(-Math.PI / 2)), () => board(c, b, H, 0.055, oak, 3));
      both([c, b], (q) => (q.translate(0.5 - 0.0275, H), q.rotate(-Math.PI / 2)), () => board(c, b, H, 0.055, oak, 3));
      for (const y of [0, 1.17, H - 0.2]) both([c, b], (q) => q.translate(-0.5, y), () => board(c, b, 1, 0.06, oak, 6));
      c.fillStyle = 'rgba(60,40,20,0.22)';
      for (const x of [-0.4725, 0.0275]) c.fillRect(x, 0, 0.008, H);
      for (const y of [0.06, 1.23]) c.fillRect(-0.5, y, 1, 0.008);
    }),
  shingles: (c, b, look) =>
    wide(c, b, look, () => {
      area(c, b, -0.5, 0, 1, H, tint(look.base, -0.24), 10);
      const [n, h] = [9, 0.16];
      for (let j = 15; j >= -1; j--)
        for (let i = -1; i <= n; i++) {
          const id = ((i % n) + n) % n;
          const t = Math.abs(Math.sin(id * 12.9 + j * 78.2) * 43758.5) % 1;
          const w = 1 / n;
          const x = i * w - 0.5 + (j % 2 ? w / 2 : 0);
          const shape = (q: Ctx, d: number) => {
            q.beginPath();
            q.moveTo(x + 0.003, j * h - 0.06);
            q.lineTo(x + 0.003, j * h + h * 0.72 + d);
            q.quadraticCurveTo(x + 0.006, j * h + h + d, x + w / 2, j * h + h + 0.01 + d);
            q.quadraticCurveTo(x + w - 0.006, j * h + h + d, x + w - 0.003, j * h + h * 0.72 + d);
            q.lineTo(x + w - 0.003, j * h - 0.06);
            q.fill();
          };
          // Rows are laid from the floor up, each over the one below
          c.fillStyle = 'rgba(40,22,8,0.45)';
          shape(c, 0.01);
          const col = tint(look.base, (t - 0.5) * 0.12, 0, (t - 0.5) * 0.02);
          c.fillStyle = col;
          shape(c, 0);
          for (let g = 1; g < 6; g++) {
            c.globalAlpha = 0.28;
            c.fillStyle = g % 2 ? look.accent : tint(col, 0.08);
            c.fillRect(x + (w * (g + t * 0.6)) / 6.6, j * h, 0.0025, h * 0.85);
          }
          c.globalAlpha = 1;
          b.fillStyle = grey(120);
          shape(b, 0.006);
          b.fillStyle = grey(190 + t * 50);
          shape(b, 0);
        }
    }),
  reed: (c, b, look) =>
    wide(c, b, look, () => {
      area(c, b, -0.5, 0, 1, H, tint(look.base, -0.2), 10);
      const n = 62;
      for (let i = 0; i < n; i++) {
        const t = Math.abs(Math.sin(i * 91.7) * 4375.5) % 1;
        const w = 1 / n;
        const x = -0.5 + i * w;
        const lean = Math.sin(i * 3.7) * 0.004;
        const col = tint(look.base, (t - 0.45) * 0.2, 0, (t - 0.5) * 0.02);
        for (const [q, main, hi] of [[c, col, tint(col, 0.13)], [b, grey(180 + t * 40), grey(255)]] as const) {
          q.fillStyle = main;
          poly(q, [[x + 0.001 + lean, 0], [x + w - 0.002 + lean, 0], [x + w - 0.002 - lean, H], [x + 0.001 - lean, H]]);
          q.fill();
          q.fillStyle = hi;
          q.fillRect(x + w * 0.3, 0, w * 0.18, H);
        }
        // Knots of the stem
        c.fillStyle = tint(col, -0.18);
        for (let y = t * 0.6; y < H; y += 0.55 + t * 0.2) c.fillRect(x + 0.001, y, w - 0.003, 0.007);
      }
      for (const y of [0.22, 1.12, 2.02]) {
        area(c, b, -0.5, y, 1, 0.045, tint(look.base, 0.03), 255);
        for (let i = 0; i < 40; i++) {
          c.fillStyle = tint(look.base, i % 2 ? -0.14 : 0.1);
          poly(c, [[-0.5 + i / 40, y], [-0.49 + i / 40, y], [-0.48 + i / 40, y + 0.045], [-0.49 + i / 40, y + 0.045]]);
          c.fill();
        }
        c.fillStyle = 'rgba(50,30,10,0.35)';
        c.fillRect(-0.5, y + 0.045, 1, 0.01);
      }
    }),
  whitebrick: (c, b, look) =>
    wide(c, b, look, () => {
      area(c, b, -0.5, 0, 1, H, tint(look.base, -0.11), 40);
      const [w, h] = [0.25, 0.08];
      for (let j = 0; j < 30; j++)
        for (let i = -1; i < 4; i++) {
          const v = Math.sin(((i + 4) % 4) * 91.7 + j * 47.3) * 4375.5;
          const t = v - Math.floor(v) - 0.5;
          const x = i * w - 0.5 + (j % 2 ? w / 2 : 0);
          const box: [number, number, number, number, number] = [x + 0.006, j * h + 0.005, w - 0.012, h - 0.01, 0.012];
          for (const [q, col, d] of [[c, tint(look.base, -0.2), 0.004], [c, tint(look.base, t * 0.05), 0], [b, grey(210 + t * 60), 0]] as const) {
            q.fillStyle = col;
            q.beginPath();
            q.roundRect(box[0], box[1] + d, ...(box.slice(2) as [number, number, number]));
            q.fill();
          }
          // The clay shows where the lime is thin
          c.globalAlpha = 0.06 + Math.max(0, t) * 0.12;
          c.fillStyle = '#c89a80';
          c.beginPath();
          c.ellipse(x + w * (0.3 + Math.abs(t)), j * h + h * 0.5, 0.055, 0.02, t * 0.2, 0, TAU);
          c.fill();
          c.globalAlpha = 1;
        }
    }),

  // ---- Plaster, paint and paper ----
  rosettes: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, H, look.base, 16);
      for (const [x, y] of [[-0.25, 0.42], [0.25, 1.02], [-0.25, 1.62]]) {
        ridge(c, b, look.base, 0.01, (q) => petals(q, x, y, 0.115, 10, 0.24), true);
        ridge(c, b, tint(look.base, 0.03), 0.006, (q) => q.arc(x, y, 0.026, 0, TAU), true);
        // A blade of grass on both sides
        for (const f of [-1, 1])
          for (let i = 0; i < 4; i++) ridge(c, b, look.base, 0.004, (q) => leafy(q, x + f * (0.16 + i * 0.018), y + 0.13 - i * 0.055, 0.075, 0.014, -Math.PI / 2 + f * 0.6), true);
      }
    }),
  painted: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, H, look.base, 3);
      const y0 = H - 0.34;
      const col = [look.accent, AMBER, '#a33a28', '#e0a06a'];
      for (const y of [y0 - 0.2, y0 + 0.17]) {
        c.fillStyle = look.accent;
        c.fillRect(-0.5, y, 1, 0.008);
      }
      const n = 4;
      for (let i = -1; i <= n; i++) {
        const x = -0.5 + (i + 0.5) / n;
        c.strokeStyle = col[2];
        c.lineWidth = 0.005;
        c.beginPath();
        c.moveTo(x - 0.5 / n, y0 + 0.02);
        c.quadraticCurveTo(x - 0.25 / n, y0 + (i & 1 ? 0.1 : -0.08), x, y0);
        c.quadraticCurveTo(x + 0.25 / n, y0 + (i & 1 ? -0.08 : 0.1), x + 0.5 / n, y0 + 0.02);
        c.stroke();
        const drop = (px: number, py: number, len: number, w: number, a: number, k: number) => {
          c.fillStyle = col[k];
          c.beginPath();
          leafy(c, px, py, len, w, a);
          c.fill();
        };
        for (let l = 0; l < 9; l++) {
          const a = -Math.PI * (0.02 + l * 0.12);
          drop(x, y0 + 0.02, i & 1 ? 0.13 : 0.15 - Math.abs(l - 4) * 0.012, 0.02, a, l % 2);
        }
        for (const f of [-1, 1]) {
          drop(x, y0 + 0.03, 0.1, 0.022, Math.PI / 2 + f * 0.8, 2);
          drop(x + f * 0.07, y0 + 0.07, 0.06, 0.014, f > 0 ? -0.3 : Math.PI + 0.3, 3);
        }
        c.fillStyle = col[3];
        c.beginPath();
        c.arc(x, y0 + 0.02, 0.018, 0, TAU);
        c.arc(x + 0.5 / n, y0 + 0.02, 0.012, 0, TAU);
        c.fill();
      }
    }),
  mural: (c, b, look) =>
    wide(c, b, look, () => {
      plaster(c, b, look, 0, H, look.base, 2);
      const [gold, sage, coral, teal] = [look.accent, '#8b9a76', '#e08b62', '#7f9f9a'];
      const blob = (col: string, path: (q: Ctx) => void) => {
        c.fillStyle = col;
        c.beginPath();
        path(c);
        c.fill();
      };
      // Sun
      blob(gold, (q) => {
        for (let i = 0; i < 18; i++) leafy(q, 0.02 + Math.cos((i / 18) * TAU) * 0.1, 0.5 + Math.sin((i / 18) * TAU) * 0.1, 0.05, 0.012, (i / 18) * TAU);
      });
      blob(gold, (q) => q.arc(0.02, 0.5, 0.085, 0, TAU));
      const bird = (x: number, y: number, f: number, col: string, wing: string, s = 1) => {
        both([c, b], (q) => (q.translate(x, y), q.scale(f * s, s)), () => {
          blob(col, (q) => {
            q.moveTo(-0.14, 0.03);
            q.quadraticCurveTo(-0.05, 0.09, 0.05, 0.03);
            q.quadraticCurveTo(0.08, -0.04, 0.12, -0.04);
            q.lineTo(0.145, -0.025);
            q.lineTo(0.12, -0.012);
            q.quadraticCurveTo(0.12, 0.1, 0.0, 0.1);
            q.quadraticCurveTo(-0.06, 0.1, -0.14, 0.03);
          });
          blob(wing, (q) => {
            for (let i = 0; i < 4; i++) leafy(q, 0.03, 0.05, 0.13 - i * 0.015, 0.018, Math.PI + 0.75 - i * 0.3);
          });
          blob('#4b4038', (q) => q.arc(0.1, -0.022, 0.006, 0, TAU));
        });
      };
      bird(-0.3, 0.4, 1, gold, coral, 0.85);
      bird(0.33, 0.62, -1, gold, sage, 0.8);
      bird(-0.26, 0.98, 1, teal, sage);
      bird(0.27, 1.12, -1, teal, coral);
      // Flowers grow from the floor
      const stem = (x: number, top: number, col: string, head: number, leaves: string) => {
        c.strokeStyle = leaves;
        c.lineWidth = 0.009;
        c.beginPath();
        c.moveTo(x, H - 0.1);
        c.lineTo(x, top);
        c.stroke();
        blob(leaves, (q) => {
          for (let y = H - 0.2; y > top + 0.13; y -= 0.1) for (const f of [-1, 1]) leafy(q, x, y, 0.085, 0.024, -Math.PI / 2 + f * 0.95);
        });
        if (head) {
          blob(col, (q) => petals(q, x, top, head, 11, 0.2));
          blob(tint(col, -0.14), (q) => q.arc(x, top, head * 0.3, 0, TAU));
        } else blob(col, (q) => [-0.55, -0.2, 0.2, 0.55].forEach((a) => leafy(q, x, top + 0.03, 0.09, 0.02, -Math.PI / 2 + a)));
      };
      stem(-0.42, 1.42, coral, 0, sage);
      stem(-0.22, 1.52, gold, 0.085, tint(gold, -0.12));
      stem(0.01, 1.3, coral, 0, sage);
      stem(0.22, 1.62, gold, 0.085, tint(gold, -0.12));
      stem(0.42, 1.4, coral, 0, teal);
      blob(coral, (q) => {
        for (const [x, y] of [[-0.08, 0.8], [0.16, 0.86], [-0.42, 0.72], [0.46, 0.92], [-0.12, 1.16]]) petals(q, x, y, 0.03, 5, 0.3);
      });
    }),
  lozenges: (c, b, look) =>
    wide(c, b, look, () => {
      area(c, b, -0.5, 0, 1, H, look.base, 150);
      const [s, h] = [0.25, 0.3];
      for (let j = 0; j <= 16; j++)
        for (let i = 0; i <= 4; i++) {
          const x = -0.5 + i * s + (j % 2 ? s / 2 : 0);
          const y = (j * h) / 2;
          c.strokeStyle = c.fillStyle = look.accent;
          c.globalAlpha = 0.85;
          for (const [k, lw] of [[0.42, 0.008], [0.28, 0.005], [0.15, 0.006]]) {
            c.lineWidth = lw;
            c.beginPath();
            lozenge(c, x, y, s * k, h * k);
            c.stroke();
          }
          c.beginPath();
          lozenge(c, x, y, s * 0.05, h * 0.05);
          for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) leafy(c, x + (dx * s) / 4 - dy * 0.012, y + (dy * h) / 4 + dx * 0.012, 0.035, 0.008, Math.atan2(dy * h, dx * s) + Math.PI / 2);
          c.fill();
          c.globalAlpha = 1;
        }
    }),
  stitchpaper: (c, b, look) =>
    wide(c, b, look, () => {
      linen(c, b, look, -0.5, 0, 1, H);
      upright(c, b, -0.5 + 0.03, 0.14, () => {
        c.fillStyle = tint(look.base, 0.05);
        c.fillRect(0, 0, H, 0.14);
        stitched(c, H, 0.14, (i, j, rows) => {
          const e = Math.min(j, rows - 1 - j);
          if (e === 0) return i % 2 ? look.accent : null;
          const [x, y] = [Math.abs((i % 12) - 5.5), Math.abs(j - rows / 2 + 0.5)];
          return Math.abs(x - y) < 0.8 && y < 5.5 ? look.accent : x > 4.6 && y < 3 ? tint(look.accent, 0.1) : null;
        });
      });
      const cell = 1 / 128;
      for (let j = 0; j < 8; j++)
        for (const [q, x] of [[0, -0.12], [1, 0.12], [0, 0.36]]) {
          const y = 0.16 + j * 0.3 + q * 0.15;
          c.fillStyle = look.accent;
          for (let r = 1; r < 5; r++) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1], [0.7, 0.7], [-0.7, 0.7], [0.7, -0.7], [-0.7, -0.7]]) if (r < 4 || !(dx * dy)) c.fillRect(x + dx * r * cell * 1.25 - cell / 2, y + dy * r * cell * 1.25 - cell / 2, cell, cell);
        }
    }),
};
/** In these the first colour is the plaster and the second the wood; the wood stays when the plaster is painted */
export const WITH_TRIM: ReadonlySet<string> = new Set([
  ...(Object.keys(FOLK_WALLS).filter((p) => /^[hv]_/.test(p) && !p.endsWith('_inlay'))),
  'linenpanel', 'painted', 'mural', 'lozenges', 'stitchpaper',
]);

/** Threads over and under, `n` to a metre */
function woven(c: Ctx, b: Ctx, look: Look, n: number, fat: number, spread: number) {
  const s = 1 / n;
  area(c, b, -1, -1, 3, 3, tint(look.base, -0.2), 30);
  for (let i = 0; i < n; i++)
    for (let j = 0; j < n; j++) {
      const flat = (i + j) % 2 === 0;
      const col = tint(look.base, (look.rand() - 0.5) * spread);
      const [w, h] = flat ? [s * 1.05, s * fat] : [s * fat, s * 1.05];
      around(c, 0, () => {
        c.fillStyle = col;
        c.beginPath();
        c.ellipse((i + 0.5) * s - 0.5, (j + 0.5) * s, w / 2 + s * 0.08, h / 2, 0, 0, TAU);
        c.fill();
        c.globalAlpha = 0.35;
        c.fillStyle = tint(col, 0.12);
        c.fillRect((i + 0.5) * s - 0.5 - w * 0.28, (j + 0.5) * s - h * 0.28, w * 0.56, h * 0.2);
        c.globalAlpha = 1;
      });
      around(b, 0, () => {
        b.fillStyle = grey(flat ? 230 : 180);
        b.beginPath();
        b.ellipse((i + 0.5) * s - 0.5, (j + 0.5) * s, w / 2, h / 2, 0, 0, TAU);
        b.fill();
      });
    }
}

export const FOLK_FLOORS: Partial<Record<FloorPattern, Draw>> = {
  chevron(c, b, look) {
    // Two columns to a metre; the boards rise to the middle of each pair
    const [w, h] = [0.5, 0.125];
    for (let col = -1; col < 3; col++)
      for (let j = -6; j < 14; j++) {
        const up = (col + 2) % 2 === 0 ? 1 : -1;
        const x = -0.5 + col * w;
        const y = j * h;
        const [l, r] = up > 0 ? [y + w * 0.6, y] : [y, y + w * 0.6];
        both([c, b], (q) => {
          poly(q, [[x, l], [x + w, r], [x + w, r + h], [x, l + h]]);
          q.clip();
          q.translate(x, l);
          q.transform(1, (r - l) / w, 0, 1, 0, 0);
        }, () => board(c, b, w, h, look, (((j % 8) + 8) % 8) + ((col + 2) % 2) * 11));
      }
    for (const x of [-0.5, 0, 0.5]) {
      c.fillStyle = 'rgba(52,30,12,0.5)';
      c.fillRect(x - 0.002, -1, 0.004, 3);
    }
  },
  diagonal(c, b, look) {
    const n = 7;
    const w = Math.SQRT1_2 / n;
    for (const q of [c, b]) q.rotate(-Math.PI / 4);
    for (let j = -2 * n; j < 3 * n; j++) {
      const id = ((j % n) + n) % n;
      // One metre sideways is a step of n boards and a shift of its half diagonal
      const turn = Math.floor(j / n);
      const L = Math.SQRT2;
      for (let m = -2; m < 3; m++) both([c, b], (q) => q.translate(m * L + ((id * 0.43) % 1) * L - turn * Math.SQRT1_2, j * w), () => board(c, b, L, w, look, id + 2));
    }
  },
  inlay(c, b, look) {
    const s = 0.5;
    const pale = { ...look, base: tint(look.base, 0.07) };
    for (let i = -2; i < 3; i++)
      for (let j = -1; j < 3; j++) {
        both([c, b], (q) => q.translate(i * s + s / 2, j * s + s / 2), () => {
          const h = s / 2;
          // Four fields of thin boards turned to the middle
          for (let k = 0; k < 4; k++)
            both([c, b], (q) => {
              q.rotate((k * Math.PI) / 2);
              poly(q, [[0, 0], [h, -h], [h, h]]);
              q.clip();
              q.translate(h, -h);
              q.rotate(Math.PI / 2);
            }, () => {
              for (let m = 0; m < 4; m++) both([c, b], (q) => q.translate(0, (m * h) / 4), () => board(c, b, s, h / 4, k % 2 ? pale : look, m + k * 5 + 2));
            });
          for (const t of [1, -1])
            both([c, b], (q) => q.rotate((t * Math.PI) / 4), () => {
              both([c, b], (q) => q.translate(-h * Math.SQRT2, -0.021), () => board(c, b, s * Math.SQRT2, 0.042, { ...look, base: tint(look.base, -0.13) }, t + 6));
            });
          for (const [r, col] of [[0.085, tint(look.base, -0.2)], [0.066, tint(look.base, 0.1)], [0.03, tint(look.base, -0.2)]] as const) {
            c.fillStyle = col;
            c.beginPath();
            lozenge(c, 0, 0, r, r);
            c.fill();
          }
        });
        c.strokeStyle = 'rgba(52,30,12,0.55)';
        c.lineWidth = 0.005;
        c.strokeRect(i * s, j * s, s, s);
      }
  },
  cork(c, b, look) {
    area(c, b, -1, -1, 3, 3, look.base, 150);
    clouds(c, look, 1, 14, 0.16, 0.2);
    for (let i = 0; i < 2600; i++) {
      const [x, y, r, t] = [look.rand() - 0.5, look.rand(), 0.002 + look.rand() * 0.0065, look.rand()];
      c.globalAlpha = 0.25 + look.rand() * 0.4;
      c.fillStyle = t > 0.55 ? look.accent : t > 0.2 ? tint(look.base, 0.1) : tint(look.accent, -0.12);
      around(c, 1, () => {
        c.beginPath();
        c.ellipse(x, y, r, r * 0.6, t * 6, 0, TAU);
        c.fill();
      });
      if (i % 3 === 0) {
        b.fillStyle = grey(80 + t * 150);
        b.fillRect(x, y, r, r);
      }
    }
    c.globalAlpha = 0.55;
    c.fillStyle = look.accent;
    for (const t of [0, 0.5]) {
      c.fillRect(-1, t, 3, 0.004);
      c.fillRect(t - 0.5, -1, 0.004, 3);
    }
    c.fillRect(0.498, -1, 0.004, 3);
    c.globalAlpha = 1;
  },
  claytile(c, b, look) {
    const s = 0.25;
    tileGrid(c, b, s, 1, tint(look.base, 0.2, -0.25), (x, y, i, j) => {
      const v = Math.sin(i * 12.9 + j * 78.2) * 43758.5;
      const t = v - Math.floor(v) - 0.5;
      area(c, b, x + 0.004, y + 0.004, s - 0.008, s - 0.008, tint(look.base, t * 0.07, 0, t * 0.01), 200 + t * 20);
      c.globalAlpha = 0.12;
      for (let q = 0; q < 6; q++) {
        c.fillStyle = q % 2 ? '#7a3319' : '#f5caa8';
        c.beginPath();
        c.ellipse(x + s * (0.5 + Math.sin(q * 4 + t * 9) * 0.3), y + s * (0.5 + Math.cos(q * 3 + t * 7) * 0.3), 0.05, 0.02, q, 0, TAU);
        c.fill();
      }
      c.globalAlpha = 1;
      if ((i + 2 * j) % 4 !== 1) return;
      const m = [x + s / 2, y + s / 2] as const;
      const line = (path: (q: Ctx) => void, lw = 0.006) => ridge(c, b, look.accent, lw, path);
      line((q) => q.rect(x + 0.018, y + 0.018, s - 0.036, s - 0.036), 0.004);
      line((q) => lozenge(q, ...m, 0.095, 0.095));
      ridge(c, b, look.accent, 0, (q) => petals(q, ...m, 0.068, 8, 0.28), true);
      for (const [dx, dy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]]) line((q) => q.arc(m[0] + dx * 0.078, m[1] + dy * 0.078, 0.017, 0, TAU), 0.005);
    });
  },
  folktile(c, b, look) {
    const s = 0.25;
    const warm = look.accent === '#8b8a88' ? '#c07650' : tint(look.accent, 0.1);
    tileGrid(c, b, s, 1, tint(look.base, -0.14), (x, y, i, j) => {
      area(c, b, x + 0.0015, y + 0.0015, s - 0.003, s - 0.003, tint(look.base, Math.sin(i * 7 + j * 3) * 0.008), 200);
      both([c, b], (q) => (q.beginPath(), q.rect(x, y, s, s), q.clip(), q.translate(x + s / 2, y + s / 2)), () => {
        // A net of lozenges with toothed sides, a flower in each and one on every knot
        c.fillStyle = look.accent;
        for (const [fx, fy] of [[1, 1], [-1, 1], [1, -1], [-1, -1]])
          for (let k = 0; k <= 8; k++) {
            const t = k / 8;
            const r = 0.0085 + (k % 2 ? 0.004 : 0);
            c.beginPath();
            lozenge(c, fx * t * 0.125, fy * (1 - t) * 0.125, r, r);
            c.fill();
          }
        const flower = (px: number, py: number, r: number, col: string, mid: string) => {
          c.fillStyle = col;
          c.beginPath();
          petals(c, px, py, r, 4, 0.55);
          petals(c, px, py, r * 0.75, 4, 0.4, Math.PI / 4);
          c.fill();
          c.fillStyle = mid;
          c.beginPath();
          c.arc(px, py, r * 0.17, 0, TAU);
          c.fill();
        };
        flower(0, 0, 0.075, warm, look.base);
        for (const px of [-0.125, 0.125]) for (const py of [-0.125, 0.125]) flower(px, py, 0.075, look.accent, warm);
      });
    });
  },
  medallion(c, b, look) {
    const [w, h] = [0.25, 0.25];
    const flowers = ['#6f959c', '#dd8f45', '#c05a3c', '#e0b24e'];
    tileGrid(c, b, w, 1, tint(look.accent, -0.1), (x, y, i, j) => {
      area(c, b, x + 0.002, y + 0.002, w - 0.004, h - 0.004, tint(look.accent, 0.04), 200);
      both([c, b], (q) => (q.beginPath(), q.rect(x + 0.002, y + 0.002, w - 0.004, h - 0.004), q.clip(), q.translate(x + w / 2, y + h / 2)), () => {
        c.strokeStyle = tint(look.accent, 0.26);
        c.lineWidth = 0.004;
        for (const sx of [-1, 1])
          for (const sy of [-1, 1])
            for (const r of [0.03, 0.05]) {
              c.beginPath();
              c.arc((sx * w) / 2, (sy * h) / 2, r, 0, TAU);
              c.stroke();
            }
        for (const [k, col] of [[0.5, look.base], [0.44, tint(look.accent, 0.1)], [0.42, look.base]] as const) {
          c.fillStyle = col;
          c.beginPath();
          lozenge(c, 0, 0, w * k, h * k);
          c.fill();
        }
        const a = flowers[(i + j * 2) % 4];
        const z = flowers[(i + j * 2 + 1) % 4];
        for (const [col, r, n, turn] of [[z, 0.082, 4, 0], [a, 0.062, 8, Math.PI / 8], [look.base, 0.03, 8, 0]] as const) {
          c.fillStyle = col;
          c.beginPath();
          petals(c, 0, 0, r, n, 0.3, turn);
          c.fill();
        }
        c.fillStyle = z;
        c.beginPath();
        c.arc(0, 0, 0.012, 0, TAU);
        c.fill();
      });
    });
  },
  hemp: (c, b, look) => woven(c, b, look, 30, 0.72, 0.13),
  linen: (c, b, look) => woven(c, b, look, 46, 0.6, 0.07),
  pebble(c, b, look) {
    area(c, b, -1, -1, 3, 3, look.base, 160);
    const stones = ['#8b969b', '#5d6b72', '#c9a27c', '#b7aea2', '#a8794f', '#d9c7ae', '#767d7c', '#e3dccf'];
    const placed: Array<[number, number, number]> = [];
    const gap = (a: number, z: number) => Math.min(Math.abs(a - z), 1 - Math.abs(a - z));
    for (let i = 0; i < 700; i++) {
      const r = i < 40 ? 0.028 + look.rand() * 0.016 : i < 200 ? 0.012 + look.rand() * 0.01 : 0.003 + look.rand() * 0.005;
      const [x, y] = [look.rand() - 0.5, look.rand()];
      if (placed.some(([px, py, pr]) => Math.hypot(gap(px, x), gap(py, y)) < pr + r + 0.002)) continue;
      placed.push([x, y, r]);
      const col = tint(stones[Math.floor(look.rand() * stones.length)], (look.rand() - 0.5) * 0.08);
      const [a, k] = [look.rand() * 3, 0.62 + look.rand() * 0.3];
      around(c, 1, () => {
        c.fillStyle = tint(look.base, -0.12);
        c.beginPath();
        c.ellipse(x, y + 0.0015, r * 1.04, r * k * 1.04, a, 0, TAU);
        c.fill();
        c.fillStyle = col;
        c.beginPath();
        c.ellipse(x, y, r, r * k, a, 0, TAU);
        c.fill();
        if (r > 0.012) {
          c.globalAlpha = 0.25;
          c.fillStyle = '#ffffff';
          c.beginPath();
          c.ellipse(x - r * 0.2, y - r * 0.2, r * 0.45, r * 0.18, a, 0, TAU);
          c.fill();
          c.globalAlpha = 1;
        }
      });
    }
  },
};
