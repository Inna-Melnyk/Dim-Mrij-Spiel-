import * as THREE from 'three';
import type { FloorPattern, WallPattern } from '../types/game';

/**
 * Floors and walls of natural materials: oak, clay, terrazzo, rush, lime plaster. Everything is drawn in
 * metres, and every pattern repeats after one metre, so neighbouring tiles and walls join without a seam.
 */
type Ctx = CanvasRenderingContext2D;
type Rand = () => number;
type Look = { base: string; accent: string; rand: Rand };
type Draw = (c: Ctx, b: Ctx, look: Look) => void;

const TAU = Math.PI * 2;
export const tint = (hex: string, l: number, s = 0, h = 0) => `#${new THREE.Color(hex).offsetHSL(h, s, l).getHexString()}`;
const grey = (v: number) => `rgb(${v},${v},${v})`;
const poly = (c: Ctx, pts: Array<[number, number]>) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
/** The same drawing in the neighbouring metres as well */
const around = (c: Ctx, h: number, draw: () => void) => {
  for (const x of [-1, 0, 1])
    for (const y of h ? [-h, 0, h] : [0]) {
      c.save();
      c.translate(x, y);
      draw();
      c.restore();
    }
};

/** A board of oak along x with its grain, in a frame of its own */
function board(c: Ctx, b: Ctx, w: number, h: number, look: Look, seed: number) {
  const r = (i: number) => (((Math.sin(seed * 127.1 + i * 311.7) * 43758.5453) % 1) + 1) % 1;
  c.fillStyle = tint(look.base, (r(1) - 0.5) * 0.09, 0, (r(2) - 0.5) * 0.012);
  c.fillRect(0, 0, w, h);
  b.fillStyle = grey(176 + r(3) * 22);
  b.fillRect(0, 0, w, h);
  c.save();
  c.beginPath();
  c.rect(0, 0, w, h);
  c.clip();
  const lines = Math.round(h / 0.011);
  for (let i = 0; i < lines; i++) {
    const y = ((i + r(i + 10) * 0.8) / lines) * h;
    const bend = (r(i + 40) - 0.5) * h * 0.25;
    c.strokeStyle = r(i + 70) > 0.35 ? look.accent : tint(look.base, 0.07);
    c.globalAlpha = 0.14 + r(i + 90) * 0.22;
    c.lineWidth = 0.0012 + r(i + 120) * 0.0022;
    c.beginPath();
    c.moveTo(0, y);
    c.bezierCurveTo(w * 0.3, y + bend, w * 0.65, y - bend, w, y + bend * 0.4);
    c.stroke();
  }
  // A cathedral of year rings now and then
  if (r(5) > 0.45) {
    const x = w * (0.25 + r(6) * 0.5);
    c.globalAlpha = 0.2;
    c.strokeStyle = look.accent;
    c.lineWidth = 0.002;
    for (let i = 1; i < 5; i++) {
      c.beginPath();
      c.ellipse(x, h / 2, 0.05 * i + 0.03, h * 0.085 * i, 0, 0, TAU);
      c.stroke();
    }
  }
  c.restore();
  c.strokeStyle = 'rgba(52,30,12,0.55)';
  c.lineWidth = 0.004;
  c.strokeRect(0, 0, w, h);
  b.strokeStyle = grey(50);
  b.lineWidth = 0.006;
  b.strokeRect(0, 0, w, h);
}

/** Cloudy hand-worked surface: soft patches that wrap around */
function clouds(c: Ctx, look: Look, h: number, n: number, strength: number, size = 0.3) {
  for (let i = 0; i < n; i++) {
    const [x, y, r] = [look.rand() - 0.5, look.rand() * h, size * (0.4 + look.rand())];
    const col = parseInt(tint(look.base, look.rand() > 0.5 ? 0.09 : -0.08).slice(1), 16);
    const rgb = `${col >> 16},${(col >> 8) & 255},${col & 255}`;
    const squash = 0.4 + look.rand() * 0.6;
    const turn = look.rand() * 3;
    around(c, h, () => {
      c.translate(x, y);
      c.rotate(turn);
      c.scale(1, squash);
      const g = c.createRadialGradient(0, 0, 0, 0, 0, r);
      g.addColorStop(0, `rgba(${rgb},${strength})`);
      g.addColorStop(1, `rgba(${rgb},0)`);
      c.fillStyle = g;
      c.fillRect(-r, -r, r * 2, r * 2);
    });
  }
}

function tileGrid(c: Ctx, b: Ctx, step: number, h: number, joint: string, each: (x: number, y: number, i: number, j: number) => void) {
  c.fillStyle = joint;
  c.fillRect(-1, -1, 3, h + 2);
  b.fillStyle = grey(60);
  b.fillRect(-1, -1, 3, h + 2);
  const n = Math.round(1 / step);
  for (let i = -n; i < 2 * n; i++) for (let j = 0; j < Math.ceil(h / step); j++) each(i * step - 0.5, j * step, ((i % n) + n) % n, j);
}

const ETHNO = ['#c4673f', '#5f8583', '#d9a566', '#8a4a30'];

const FLOORS: Partial<Record<FloorPattern, Draw>> = {
  parquet(c, b, look) {
    // Six boards to a metre, laid at 45 degrees
    const n = 6;
    const L = Math.SQRT1_2;
    const w = L / n;
    for (const x of [c, b]) x.rotate(Math.PI / 4);
    const at = (x: number, y: number, up: boolean, seed: number) => {
      for (const q of [c, b]) {
        q.save();
        q.translate(x, y);
        if (up) q.rotate(Math.PI / 2);
      }
      board(c, b, L, w, look, seed);
      for (const q of [c, b]) q.restore();
    };
    for (let m = -2; m <= 2; m++)
      for (let k = -14; k < 16; k++) {
        const seed = ((k % n) + n) % n;
        at(k * w + m * L, k * w - m * L, false, seed + 1);
        at(k * w + m * L, k * w - m * L, true, seed + 31);
      }
  },
  plank(c, b, look) {
    const w = 0.25;
    [0.35, -1, 0.72, -1].forEach((joint, i) => {
      const parts = joint < 0 ? [[-0.5, 1]] : [[joint - 1.5, 1], [joint - 0.5, 1]];
      for (const [x, len] of parts) {
        for (const q of [c, b]) {
          q.save();
          q.translate(x, i * w);
        }
        board(c, b, len, w, look, i + 3);
        for (const q of [c, b]) q.restore();
      }
    });
  },
  hexclay(c, b, look) {
    c.fillStyle = '#d8b79c';
    c.fillRect(-1, -1, 3, 3);
    b.fillStyle = grey(50);
    b.fillRect(-1, -1, 3, 3);
    const [cols, rows] = [4, 4];
    const w = 1 / cols;
    const h = 1 / rows;
    for (let j = -1; j <= rows; j++)
      for (let i = -1; i <= cols + 1; i++) {
        const [ii, jj] = [((i % cols) + cols) % cols, ((j % rows) + rows) % rows];
        const s = Math.sin(ii * 12.9 + jj * 78.2) * 43758.5;
        const t = s - Math.floor(s) - 0.5;
        const [x, y] = [i * w + (jj % 2 ? w / 2 : 0) - 0.5, j * h + h / 2];
        const hex = (k: number): Array<[number, number]> =>
          Array.from({ length: 6 }, (_, q) => [x + Math.sin((q / 6) * TAU) * (w / Math.sqrt(3)) * k, y + Math.cos((q / 6) * TAU) * ((h * 2) / 3) * k]);
        poly(c, hex(0.955));
        c.fillStyle = tint(look.base, t * 0.09, 0, t * 0.012);
        c.fill();
        c.save();
        c.clip();
        for (let q = 0; q < 5; q++) {
          c.globalAlpha = 0.12;
          c.fillStyle = q % 2 ? look.accent : '#f3c7a5';
          c.beginPath();
          c.ellipse(x + Math.sin(q * 4 + t * 9) * 0.07, y + Math.cos(q * 3 + t * 7) * 0.07, 0.07, 0.03, q + t, 0, TAU);
          c.fill();
        }
        c.restore();
        poly(b, hex(0.95));
        b.fillStyle = grey(190 + t * 30);
        b.fill();
      }
  },
  terrazzo(c, b, look) {
    c.fillStyle = look.base;
    c.fillRect(-1, -1, 3, 3);
    const chips = ['#c9764f', '#d9a679', '#8f9a94', '#5f6f73', '#b98a62', '#e2c7a4', '#a5553a', '#cfcac0'];
    const placed: Array<[number, number, number]> = [];
    for (let i = 0; i < 420; i++) {
      const r = i < 46 ? 0.016 + look.rand() * 0.014 : i < 150 ? 0.008 + look.rand() * 0.007 : 0.003 + look.rand() * 0.003;
      const [x, y] = [look.rand() - 0.5, look.rand()];
      if (placed.some(([px, py, pr]) => Math.hypot(Math.abs(px - x) > 0.5 ? 1 - Math.abs(px - x) : px - x, Math.abs(py - y) > 0.5 ? 1 - Math.abs(py - y) : py - y) < pr + r)) continue;
      placed.push([x, y, r]);
      const m = 5 + Math.floor(look.rand() * 3);
      const shape: Array<[number, number]> = Array.from({ length: m }, (_, q) => {
        const a = ((q + look.rand() * 0.6) / m) * TAU;
        const k = r * (0.7 + look.rand() * 0.4);
        return [x + Math.cos(a) * k * 1.2, y + Math.sin(a) * k];
      });
      const col = tint(chips[Math.floor(look.rand() * chips.length)], (look.rand() - 0.5) * 0.08);
      around(c, 1, () => {
        poly(c, shape);
        c.fillStyle = col;
        c.fill();
      });
    }
  },
  cement(c, b, look) {
    c.fillStyle = look.base;
    c.fillRect(-1, -1, 3, 3);
    clouds(c, look, 1, 34, 0.2, 0.32);
    c.globalAlpha = 0.07;
    for (let i = 0; i < 26; i++) {
      const [x, y, a] = [look.rand() - 0.5, look.rand(), look.rand() * 3];
      const white = i % 2 === 0;
      around(c, 1, () => {
        c.strokeStyle = white ? '#ffffff' : '#3f3a34';
        c.lineWidth = 0.006;
        c.beginPath();
        c.arc(x, y, 0.22, a, a + 0.9);
        c.stroke();
      });
    }
    c.globalAlpha = 1;
  },
  ethnotile(c, b, look) {
    const s = 0.25;
    tileGrid(c, b, s, 1, '#cfc4b2', (x, y, i, j) => {
      b.fillStyle = grey(200);
      b.fillRect(x + 0.003, y + 0.003, s - 0.006, s - 0.006);
      c.save();
      c.translate(x + s / 2, y + s / 2);
      c.beginPath();
      c.rect(-s / 2 + 0.002, -s / 2 + 0.002, s - 0.004, s - 0.004);
      c.clip();
      c.fillStyle = tint(look.base, (((i * 7 + j * 5) % 5) - 2) * 0.008);
      c.fillRect(-s, -s, 2 * s, 2 * s);
      const [A, B, C, D] = [0, 1, 2, 3].map((q) => ETHNO[(q + i + j) % 4]);
      const petal = (a: number, from: number, len: number, wide: number, col: string) => {
        c.save();
        c.rotate(a);
        c.fillStyle = col;
        c.beginPath();
        c.moveTo(from, 0);
        c.quadraticCurveTo(from + len / 2, wide, from + len, 0);
        c.quadraticCurveTo(from + len / 2, -wide, from, 0);
        c.fill();
        c.restore();
      };
      const dot = (r: number, col: string) => {
        c.fillStyle = col;
        c.beginPath();
        c.arc(0, 0, r, 0, TAU);
        c.fill();
      };
      switch ((i + j * 2 + (j > 1 ? 1 : 0)) % 5) {
        case 0:
          for (let q = 0; q < 8; q++) petal((q / 8) * TAU, 0.022, 0.085, 0.03, q % 2 ? B : A);
          dot(0.018, C);
          break;
        case 1:
          for (let q = 0; q < 4; q++) {
            petal((q / 4) * TAU + Math.PI / 4, 0.01, 0.155, 0.06, q % 2 ? A : B);
          }
          dot(0.02, look.base);
          dot(0.012, C);
          break;
        case 2:
          // Slanting stripes on two halves
          for (let q = -4; q < 5; q++) {
            c.fillStyle = q % 2 ? A : C;
            poly(c, [[q * 0.05, -0.13], [q * 0.05 + 0.026, -0.13], [q * 0.05 + 0.156, 0.13], [q * 0.05 + 0.13, 0.13]]);
            c.fill();
          }
          c.fillStyle = look.base;
          poly(c, [[-0.13, -0.03], [0.03, 0.13], [-0.13, 0.13]]);
          c.fill();
          break;
        case 3:
          for (let q = 0; q < 4; q++) {
            c.save();
            c.rotate((q / 4) * TAU);
            c.fillStyle = A;
            c.fillRect(0.02, -0.022, 0.05, 0.044);
            c.fillRect(0.055, -0.045, 0.028, 0.09);
            c.fillStyle = B;
            poly(c, [[0.125, 0.125], [0.07, 0.125], [0.125, 0.07]]);
            c.fill();
            c.restore();
          }
          c.save();
          c.rotate(Math.PI / 4);
          c.fillStyle = D;
          c.fillRect(-0.024, -0.024, 0.048, 0.048);
          c.restore();
          break;
        default:
          for (const [px, py] of [[-1, -1], [1, 1]]) {
            for (const [r, col] of [[0.17, B], [0.135, look.base], [0.1, A], [0.05, look.base]] as const) {
              c.fillStyle = col;
              c.beginPath();
              c.arc((px * s) / 2, (py * s) / 2, r, 0, TAU);
              c.fill();
            }
          }
      }
      c.restore();
    });
  },
  rush(c, b, look) {
    // Woven over two, under two
    const n = 24;
    const s = 1 / n;
    c.fillStyle = tint(look.base, -0.22);
    c.fillRect(-1, -1, 3, 3);
    b.fillStyle = grey(30);
    b.fillRect(-1, -1, 3, 3);
    for (let i = 0; i < n; i++)
      for (let j = 0; j < n; j++) {
        const flat = (Math.floor(i / 2) + j) % 2 === 0;
        const col = tint(look.base, (look.rand() - 0.5) * 0.13);
        for (const [q, main, hi] of [[c, col, tint(col, 0.08)], [b, grey(190), grey(250)]] as const) {
          q.fillStyle = main;
          const [x, y] = [i * s - 0.5, j * s];
          if (flat) q.fillRect(x - 0.001, y + 0.004, s + 0.002, s - 0.008);
          else q.fillRect(x + 0.004, y - 0.001, s - 0.008, s + 0.002);
          q.fillStyle = hi;
          if (flat) q.fillRect(x + 0.006, y + 0.012, s - 0.012, 0.008);
          else q.fillRect(x + 0.012, y + 0.006, 0.008, s - 0.012);
        }
      }
  },
};

/** y runs down from the ceiling; the wall is 2.4 m high */
const H = 2.4;
const WALLS: Partial<Record<WallPattern, Draw>> = {
  clay(c, b, look) {
    c.fillStyle = look.base;
    c.fillRect(-1, 0, 3, H);
    clouds(c, look, H, 46, 0.22, 0.4);
    clouds(b, { ...look, base: '#a8a8a8' }, H, 60, 0.5, 0.2);
    // Marks of the trowel and hairline cracks
    for (let i = 0; i < 15; i++) {
      let [x, y] = [look.rand() - 0.5, look.rand() * H];
      const pts: Array<[number, number]> = [[x, y]];
      let a = look.rand() * TAU;
      for (let q = 0; q < 7; q++) {
        a += (look.rand() - 0.5) * 1.3;
        x += Math.cos(a) * 0.045;
        y += Math.sin(a) * 0.045;
        pts.push([x, y]);
      }
      for (const q of [c, b])
        around(q, 0, () => {
          q.beginPath();
          pts.forEach(([px, py], m) => (m ? q.lineTo(px, py) : q.moveTo(px, py)));
          q.lineWidth = 0.004;
          q.strokeStyle = q === c ? look.accent : grey(70);
          q.globalAlpha = q === c ? 0.4 : 0.9;
          q.stroke();
          q.translate(0.003, 0.005);
          q.strokeStyle = '#ffffff';
          q.globalAlpha = 0.35;
          q.stroke();
        });
    }
  },
  slats(c, b, look) {
    const n = 14;
    const s = 1 / n;
    c.fillStyle = tint(look.base, -0.2);
    c.fillRect(-1, 0, 3, H);
    b.fillStyle = grey(10);
    b.fillRect(-1, 0, 3, H);
    for (let i = -n; i < 2 * n; i++) {
      const x = i * s - 0.5;
      const w = s * 0.7;
      const id = ((i % n) + n) % n;
      const col = tint(look.base, Math.sin(id * 5.3) * 0.035);
      c.fillStyle = col;
      c.fillRect(x, 0, w, H);
      for (let q = 0; q < 4; q++) {
        c.fillStyle = q % 2 ? look.accent : tint(col, 0.07);
        c.globalAlpha = 0.3;
        c.fillRect(x + w * (0.12 + 0.22 * q + 0.05 * Math.sin(id * 3 + q)), 0, 0.003, H);
      }
      c.globalAlpha = 0.5;
      c.fillStyle = tint(col, 0.12);
      c.fillRect(x, 0, 0.004, H);
      c.fillStyle = tint(col, -0.16);
      c.fillRect(x + w - 0.006, 0, 0.006, H);
      c.globalAlpha = 1;
      b.fillStyle = grey(225);
      b.fillRect(x, 0, w, H);
    }
  },
  arches(c, b, look) {
    c.fillStyle = look.base;
    c.fillRect(-1, 0, 3, H);
    const s = 0.25;
    const col = ['#d58c67', '#a9b9a4', '#e3c08c', '#c9714e', '#eac3a6'];
    const plan = [
      [1, 5, 0, 4], [3, 0, 2, 5], [0, 4, 1, 2], [2, 1, 6, 0], [6, 3, 5, 1],
      [4, 0, 1, 3], [1, 2, 0, 6], [0, 6, 3, 1], [5, 1, 0, 2], [2, 4, 1, 0],
    ];
    around(c, 0, () => {
      plan.forEach((row, j) =>
        row.forEach((kind, i) => {
          const a = col[(i * 2 + j * 3) % 5];
          const d = col[(i + j * 2 + 2) % 5];
          c.save();
          c.translate(i * s - 0.5, j * s - 0.05);
          c.fillStyle = a;
          c.beginPath();
          if (kind === 0) {
            // A quarter and its echo
            c.moveTo(0, s);
            c.arc(0, s, s * 0.94, -Math.PI / 2, 0);
            c.fill();
          } else if (kind === 1) {
            c.arc(s / 2, s / 2, s * 0.46, Math.PI, 0);
            c.fill();
            c.fillStyle = d;
            c.beginPath();
            c.arc(s / 2, s / 2 + 0.012, s * 0.46, 0, Math.PI);
            if ((i + j) % 2) c.fill();
          } else if (kind === 2) {
            c.strokeStyle = a;
            c.lineWidth = 0.011;
            for (let q = 0; q < 5; q++) {
              c.moveTo(0.055 + q * 0.035, 0.05);
              c.lineTo(0.055 + q * 0.035, 0.2);
            }
            c.stroke();
          } else if (kind === 3) {
            c.arc(s / 2, s / 2, s * 0.26, 0, TAU);
            c.fill();
          } else if (kind === 4) {
            c.arc(s / 2, s * 0.5, s * 0.46, Math.PI, 0);
            c.lineTo(s * 0.96, s);
            c.lineTo(s * 0.04, s);
            c.fill();
            c.fillStyle = look.base;
            c.beginPath();
            c.arc(s / 2, s * 0.56, s * 0.2, Math.PI, 0);
            c.lineTo(s * 0.7, s);
            c.lineTo(s * 0.3, s);
            c.fill();
          } else if (kind === 5) {
            c.fillRect(s * 0.06, s * 0.3, s * 0.88, s * 0.4);
          } else {
            c.arc(s, s / 2, s * 0.48, Math.PI / 2, -Math.PI / 2);
            c.fill();
            c.fillStyle = d;
            c.beginPath();
            c.arc(s * 0.25, s * 0.24, 0.03, 0, TAU);
            c.fill();
          }
          c.restore();
        })
      );
    });
    c.globalAlpha = 0.07;
    for (let i = 0; i < 700; i++) {
      c.fillStyle = i % 2 ? '#ffffff' : '#7a5a40';
      c.fillRect(look.rand() * 1.1 - 0.55, look.rand() * H, 0.012, 0.004);
    }
    c.globalAlpha = 1;
  },
  flutes(c, b, look) {
    const n = 16;
    const s = 1 / n;
    for (let i = -n; i < 2 * n; i++) {
      const x = i * s - 0.5;
      const g = c.createLinearGradient(x, 0, x + s, 0);
      g.addColorStop(0, tint(look.base, -0.2));
      g.addColorStop(0.14, tint(look.base, -0.05));
      g.addColorStop(0.42, tint(look.base, 0.05));
      g.addColorStop(0.82, tint(look.base, -0.04));
      g.addColorStop(1, tint(look.base, -0.2));
      c.fillStyle = g;
      c.fillRect(x, 0, s + 0.001, H);
      const q = b.createLinearGradient(x, 0, x + s, 0);
      for (const [t, v] of [[0, 10], [0.12, 130], [0.5, 250], [0.88, 130], [1, 10]]) q.addColorStop(t, grey(v));
      b.fillStyle = q;
      b.fillRect(x, 0, s + 0.001, H);
    }
  },
  relief(c, b, look) {
    const s = 0.25;
    tileGrid(c, b, s, H, tint(look.base, -0.16), (x, y, i, j) => {
      const m = 0.004;
      c.fillStyle = tint(look.base, Math.sin(i * 3.1 + j * 1.7) * 0.022);
      c.fillRect(x + m, y + m, s - 2 * m, s - 2 * m);
      b.fillStyle = grey(150);
      b.fillRect(x + m, y + m, s - 2 * m, s - 2 * m);
      const kind = (i * 3 + j * 5 + ((i * j) % 3)) % 5;
      if (kind === 0) return;
      // Light from above: every ridge has a bright and a dark side
      const ridge = (path: (q: Ctx) => void) => {
        for (const [dx, dy, col, a] of [[0.003, 0.005, tint(look.base, -0.36), 0.75], [-0.002, -0.003, '#ffffff', 0.7], [0, 0, tint(look.base, 0.03), 1]] as const) {
          c.save();
          c.translate(x + s / 2 + dx, y + s / 2 + dy);
          c.globalAlpha = a;
          c.strokeStyle = col;
          c.lineWidth = 0.007;
          path(c);
          c.stroke();
          c.restore();
        }
        b.save();
        b.translate(x + s / 2, y + s / 2);
        b.strokeStyle = grey(255);
        b.lineWidth = 0.01;
        path(b);
        b.stroke();
        b.restore();
      };
      const diamond = (q: Ctx, r: number) => {
        q.moveTo(0, -r);
        q.lineTo(r, 0);
        q.lineTo(0, r);
        q.lineTo(-r, 0);
        q.closePath();
      };
      ridge((q) => {
        q.beginPath();
        if (kind === 1 || kind === 3) {
          diamond(q, 0.1);
          if (kind === 3) {
            diamond(q, 0.055);
            q.moveTo(0.016, 0);
            q.arc(0, 0, 0.016, 0, TAU);
          }
        } else {
          const n = kind === 2 ? 8 : 4;
          for (let p = 0; p < n; p++) {
            const a = (p / n) * TAU + (kind === 4 ? Math.PI / 4 : 0);
            const [r, w] = [kind === 4 ? 0.125 : 0.095, kind === 4 ? 0.42 : 0.3];
            q.moveTo(Math.cos(a) * 0.016, Math.sin(a) * 0.016);
            q.quadraticCurveTo(Math.cos(a - w) * r * 0.65, Math.sin(a - w) * r * 0.65, Math.cos(a) * r, Math.sin(a) * r);
            q.quadraticCurveTo(Math.cos(a + w) * r * 0.65, Math.sin(a + w) * r * 0.65, Math.cos(a) * 0.016, Math.sin(a) * 0.016);
          }
        }
      });
    });
  },
  wainscot(c, b, look) {
    c.fillStyle = look.base;
    c.fillRect(-1, 0, 3, H);
    clouds(c, look, H, 30, 0.12, 0.4);
    const oak = look.accent;
    const top = H - 1.06;
    const n = 8;
    const s = 1 / n;
    for (let i = -n; i < 2 * n; i++) {
      const id = ((i % n) + n) % n;
      for (const q of [c, b]) {
        q.save();
        q.translate(i * s - 0.5, H);
        q.rotate(-Math.PI / 2);
      }
      board(c, b, 1.06, s, { ...look, base: oak, accent: tint(oak, -0.16) }, id + 9);
      for (const q of [c, b]) q.restore();
    }
    for (const [y, h, l] of [[top - 0.03, 0.075, 0.05], [top + 0.045, 0.012, -0.22]]) {
      c.fillStyle = tint(oak, l);
      c.fillRect(-1, y, 3, h);
      b.fillStyle = grey(l > 0 ? 255 : 40);
      b.fillRect(-1, y, 3, h);
    }
    c.fillStyle = 'rgba(70,45,20,0.25)';
    c.fillRect(-1, top - 0.036, 3, 0.006);
  },
  claybrick(c, b, look) {
    c.fillStyle = '#cdb7a0';
    c.fillRect(-1, 0, 3, H);
    b.fillStyle = grey(30);
    b.fillRect(-1, 0, 3, H);
    const [w, h] = [0.25, 0.08];
    for (let j = 0; j < 30; j++)
      for (let i = -5; i < 9; i++) {
        const id = ((i % 4) + 4) % 4;
        const v = Math.sin(id * 91.7 + j * 47.3) * 4375.5;
        const t = v - Math.floor(v) - 0.5;
        const x = i * w - 0.5 + (j % 2 ? w / 2 : 0);
        c.fillStyle = tint(look.base, t * 0.15, 0, t * 0.02);
        c.fillRect(x + 0.007, j * h + 0.006, w - 0.014, h - 0.012);
        c.globalAlpha = 0.18;
        c.fillStyle = '#ffffff';
        c.fillRect(x + 0.007, j * h + 0.006, w - 0.014, 0.006);
        c.fillStyle = look.accent;
        for (let q = 0; q < 5; q++) c.fillRect(x + 0.02 + (((q * 0.37 + t + 1) % 1) * (w - 0.06)), j * h + 0.016 + ((q * 0.29 + t + 1) % 1) * 0.04, 0.028, 0.006);
        c.globalAlpha = 1;
        b.fillStyle = grey(205 + t * 40);
        b.fillRect(x + 0.007, j * h + 0.006, w - 0.014, h - 0.012);
      }
  },
};

const canvas = (h: number) => {
  const el = document.createElement('canvas');
  el.width = 512;
  el.height = h;
  const ctx = el.getContext('2d')!;
  return { el, ctx };
};
const prepare = (h: number, high: number, wide: number) => {
  const [c, b] = [canvas(h), canvas(h)];
  b.ctx.fillStyle = grey(160);
  b.ctx.fillRect(0, 0, 512, h);
  for (const q of [c.ctx, b.ctx]) {
    q.translate(256, 0);
    q.scale(512 / wide, h / high);
  }
  return { c, b };
};

/** Map and bump of a floor drawn here, one metre square; null for the older patterns */
export function drawFloor(pattern: FloorPattern, look: Look) {
  const draw = FLOORS[pattern];
  if (!draw) return null;
  const { c, b } = prepare(512, 1, 1);
  draw(c.ctx, b.ctx, look);
  return { map: c.el, bump: b.el };
}

/** The same for a wall of 2.4 m with its skirting board */
export function drawWall(pattern: WallPattern, look: Look, skirting: string) {
  const draw = WALLS[pattern];
  if (!draw) return null;
  const { c, b } = prepare(1024, H, 1.06);
  draw(c.ctx, b.ctx, look);
  for (const [y, h, col] of [[H - 0.14, 0.14, skirting], [H - 0.14, 0.012, tint(skirting, 0.1)], [H - 0.152, 0.012, 'rgba(40,25,10,0.22)']] as const) {
    c.ctx.fillStyle = col;
    c.ctx.fillRect(-1, y, 3, h);
  }
  b.ctx.fillStyle = grey(240);
  b.ctx.fillRect(-1, H - 0.14, 3, 0.14);
  return { map: c.el, bump: b.el };
}
export const isGlazed = (p: string) => p === 'ethnotile' || p === 'terrazzo' || p === 'relief';

const pictures = new Map<string, string>();
/** Little picture for the catalog, as a CSS background; undefined for the older patterns */
export function coveringPicture(pattern: string, base: string, accent: string): string | undefined {
  if (!(pattern in FLOORS) && !(pattern in WALLS)) return undefined;
  const key = `${pattern}|${base}|${accent}`;
  let css = pictures.get(key);
  if (!css) {
    let seed = 11;
    const look = { base, accent, rand: () => (seed = (seed * 16807) % 2147483647) / 2147483647 };
    const floor = drawFloor(pattern as FloorPattern, look);
    const from = floor ?? drawWall(pattern as WallPattern, look, accent)!;
    const el = document.createElement('canvas');
    el.width = el.height = 96;
    // Of a wall: the square metre around the middle, where a wainscot shows both its halves
    const [y, h] = floor ? [0, 512] : [384, 427];
    el.getContext('2d')!.drawImage(from.map, 0, y, 512, h, 0, 0, 96, 96);
    css = `url(${el.toDataURL('image/png')}) center / cover`;
    pictures.set(key, css);
  }
  return css;
}
