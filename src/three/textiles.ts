import * as THREE from 'three';
import { tint } from './coverings';
import { FOLK_KINDS } from './textilesFolk';

/** Woven, embroidered, carved and painted ornament: drawn once per colour and shared by every model */
type Ctx = CanvasRenderingContext2D;
const TAU = Math.PI * 2;
const CREAM = '#f1e6d3';
const DARK = '#4a332a';
const SAND = '#dba66a';
const RUST = '#b5532f';
const SAGE = '#6f8a78';

/** A stepped kilim diamond: rings of colour from the outside in */
function kilim(c: Ctx, x: number, y: number, n: number, s: number, rings: string[], thick = 1) {
  for (let i = -n; i <= n; i++)
    for (let j = -n; j <= n; j++) {
      const d = n - Math.abs(i) - Math.abs(j);
      if (d < 0) continue;
      c.fillStyle = rings[Math.min(rings.length - 1, Math.floor(d / thick))];
      c.fillRect(Math.round(x + (i - 0.5) * s), Math.round(y + (j - 0.5) * s), Math.ceil(s), Math.ceil(s));
    }
}
/** Hooks on the points of a big diamond */
function hooks(c: Ctx, x: number, y: number, r: number, s: number, col: string) {
  c.fillStyle = col;
  for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]])
    for (let i = 0; i < 4; i++) {
      const [px, py] = [x + dx * (r + i * s * 1.6), y + dy * (r + i * s * 1.6)];
      const w = (4 - i) * s * 1.5;
      c.fillRect(px - (dx ? s / 2 : w / 2), py - (dy ? s / 2 : w / 2), dx ? s : w, dy ? s : w);
    }
}
const strip = (c: Ctx, y: number, h: number, w: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(0, y, w, h);
};
const zigzag = (c: Ctx, y: number, h: number, w: number, n: number, col: string) => {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    c.beginPath();
    c.moveTo((i / n) * w, y + h);
    c.lineTo(((i + 0.5) / n) * w, y);
    c.lineTo(((i + 1) / n) * w, y + h);
    c.fill();
  }
};
/** Threads over the whole cloth */
function threads(c: Ctx, w: number, h: number) {
  c.globalAlpha = 0.09;
  for (let y = 0; y < h; y += 3) strip(c, y, 1, w, y % 2 ? '#ffffff' : '#2b1a10');
  c.fillStyle = '#2b1a10';
  for (let x = 0; x < w; x += 4) c.fillRect(x, 0, 1, h);
  c.globalAlpha = 1;
}
const flower = (c: Ctx, x: number, y: number, r: number, n: number, col: string, mid: string) => {
  c.fillStyle = col;
  for (let i = 0; i < n; i++) {
    const a = (i / n) * TAU;
    c.beginPath();
    c.ellipse(x + Math.cos(a) * r * 0.6, y + Math.sin(a) * r * 0.6, r * 0.42, r * 0.2, a, 0, TAU);
    c.fill();
  }
  c.fillStyle = mid;
  c.beginPath();
  c.arc(x, y, r * 0.22, 0, TAU);
  c.fill();
};

type Draw = (c: Ctx, w: number, h: number, main: string) => void;
const KINDS: Record<string, [number, number, Draw]> = {
  ...FOLK_KINDS,
  rug: [768, 512, (c, w, h, main) => {
    strip(c, 0, h, w, DARK);
    for (let x = 0; x < 32; x++) for (const y of [16, h - 16]) kilim(c, 12 + x * 24, y, 2, 4, [x % 2 ? main : SAND]);
    for (let y = 0; y < 20; y++) for (const x of [16, w - 16]) kilim(c, x, 28 + y * 24, 2, 4, [y % 2 ? main : SAND]);
    c.fillStyle = main;
    c.fillRect(32, 32, w - 64, h - 64);
    for (let x = 0; x < 22; x++) for (const y of [48, h - 48]) kilim(c, 56 + x * 31, y, 3, 4, [CREAM, CREAM, main]);
    for (let y = 0; y < 12; y++) for (const x of [48, w - 48]) kilim(c, x, 82 + y * 32, 3, 4, [CREAM, CREAM, main]);
    c.fillStyle = DARK;
    c.fillRect(64, 64, w - 128, h - 128);
    c.fillStyle = CREAM;
    c.fillRect(70, 70, w - 140, h - 140);
    const big = [DARK, main, SAND, CREAM, main, DARK, SAND];
    hooks(c, w / 2, h / 2, 118, 8, RUST);
    kilim(c, w / 2, h / 2, 14, 8, big, 2);
    for (const x of [w * 0.23, w * 0.77]) {
      hooks(c, x, h / 2, 62, 6, main);
      kilim(c, x, h / 2, 9, 7, [main, DARK, SAND, main, CREAM], 2);
    }
    for (const x of [w * 0.15, w * 0.36, w * 0.64, w * 0.85]) for (const y of [h * 0.23, h * 0.77]) kilim(c, x, y, 4, 6, [SAND, main, DARK]);
    for (const x of [w * 0.25, w * 0.75]) for (const y of [h * 0.2, h * 0.8]) kilim(c, x, y, 3, 5, [DARK, SAND]);
  }],
  runner: [256, 768, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    const bands: Array<[number, string]> = [[18, DARK], [26, main], [10, SAND], [44, CREAM], [12, RUST], [30, DARK], [10, SAND], [50, main], [8, CREAM]];
    for (const flip of [0, 1]) {
      let y = 0;
      for (const [t, col] of bands) {
        const at = flip ? h - y - t : y;
        strip(c, at, t, w, col);
        if (t > 40) for (let i = 0; i < 6; i++) kilim(c, 21 + i * 43, at + t / 2, 3, 5, col === CREAM ? [main, SAND, DARK] : [CREAM, CREAM, DARK]);
        else if (t > 24) zigzag(c, at + 5, t - 10, w, 10, CREAM);
        y += t;
      }
    }
    hooks(c, w / 2, h / 2, 84, 7, RUST);
    kilim(c, w / 2, h / 2, 11, 7, [DARK, main, SAND, CREAM, main, DARK], 2);
    for (const y of [h * 0.345, h * 0.655]) for (const x of [w * 0.2, w * 0.8]) kilim(c, x, y, 5, 6, [main, SAND, DARK]);
  }],
  blanket: [512, 512, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    const edge = (y0: number, up: boolean) => {
      let y = 0;
      for (const [t, col] of [[10, DARK], [16, CREAM], [30, main], [8, SAND], [14, DARK], [26, CREAM], [10, main], [16, SAND], [8, DARK]] as Array<[number, string]>) {
        const at = up ? y0 - y - t : y0 + y;
        strip(c, at, t, w, col);
        if (t === 30) for (let i = 0; i < 13; i++) kilim(c, 20 + i * 39.4, at + 15, 2, 5, [CREAM, SAND]);
        if (t === 26) zigzag(c, at + 5, 16, w, 16, RUST);
        y += t;
      }
    };
    edge(0, false);
    edge(h, true);
    for (const [x, n] of [[w * 0.18, 7], [w / 2, 11], [w * 0.82, 7]]) {
      hooks(c, x, h / 2, n * 7 + 6, 6, main);
      kilim(c, x, h / 2, n, 7, [main, SAND, DARK, CREAM, main], 2);
    }
    for (const x of [w * 0.34, w * 0.66]) for (const y of [h * 0.39, h * 0.61]) kilim(c, x, y, 3, 5, [DARK, SAND]);
  }],
  throw: [512, 256, (c, w, h, main) => {
    const bands: Array<[number, string]> = [[14, DARK], [28, main], [8, CREAM], [24, SAGE], [10, SAND], [34, CREAM], [20, main], [34, CREAM], [10, SAND], [24, SAGE], [8, CREAM], [28, main], [14, DARK]];
    let y = 0;
    for (const [t, col] of bands) {
      strip(c, y, t, w, col);
      if (t === 34) for (let i = 0; i < 12; i++) kilim(c, 21 + i * 43, y + 17, 3, 4, [i % 2 ? main : SAGE, DARK]);
      if (t === 28) zigzag(c, y + 6, 16, w, 18, CREAM);
      if (t === 24) for (let i = 0; i < 20; i++) kilim(c, 13 + i * 26, y + 12, 2, 4, [CREAM, SAND]);
      y += t;
    }
  }],
  cushionA: [256, 256, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    hooks(c, w / 2, h / 2, 66, 7, main);
    kilim(c, w / 2, h / 2, 9, 7, [main, CREAM, SAND, main, DARK], 2);
    for (const x of [42, w - 42]) for (const y of [42, h - 42]) kilim(c, x, y, 4, 6, [main, SAND, DARK]);
  }],
  cushionB: [256, 256, (c, w, h, main) => {
    strip(c, 0, h, w, main);
    for (let i = 0; i < 5; i++) {
      strip(c, 14 + i * 52, 8, w, DARK);
      strip(c, 26 + i * 52, 22, w, i % 2 ? SAND : CREAM);
      if (i % 2) zigzag(c, 28 + i * 52, 16, w, 9, DARK);
      else for (let q = 0; q < 7; q++) kilim(c, 18 + q * 37, 37 + i * 52, 2, 4, [main, DARK]);
    }
  }],
  cushionC: [256, 256, (c, w, h) => {
    strip(c, 0, h, w, '#d9c8a8');
    c.strokeStyle = '#b9a27b';
    c.lineWidth = 3;
    for (let i = 0; i <= 8; i++) {
      c.strokeRect(i * 32, -4, 0, h + 8);
      c.strokeRect(-4, i * 32, w + 8, 0);
    }
  }],
  cushionD: [256, 256, (c, w, h, main) => {
    strip(c, 0, h, w, tint(CREAM, 0.01));
    for (const [n, col] of [[14, main], [10, CREAM], [8, SAND], [4, CREAM], [2, main]] as const) kilim(c, w / 2, h / 2, n, 8, [col]);
  }],
  stitch: [256, 256, (c, w, h, main) => {
    strip(c, 0, h, w, '#f7f0e4');
    for (let i = 0; i < 10; i++) {
      const y = 12 + i * 26;
      for (const x of [16, w - 16]) kilim(c, x, y, 2, 4, [i % 2 ? main : DARK, CREAM]);
    }
    flower(c, w / 2, h / 2, 40, 8, main, SAND);
    for (const s of [-1, 1]) {
      flower(c, w / 2 + s * 62, h / 2 + 12, 22, 6, main, DARK);
      c.strokeStyle = DARK;
      c.lineWidth = 3;
      c.beginPath();
      c.moveTo(w / 2 + s * 20, h / 2 + 30);
      c.quadraticCurveTo(w / 2 + s * 50, h / 2 + 60, w / 2 + s * 86, h / 2 + 40);
      c.stroke();
    }
  }],
  hangBig: [320, 448, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    for (const y of [24, h - 48]) {
      strip(c, y, 24, w, SAND);
      zigzag(c, y + 2, 20, w, 9, main);
      for (let i = 0; i < 8; i++) kilim(c, 20 + i * 40, y + 12, 2, 4, [SAGE, CREAM]);
      strip(c, y - 6, 4, w, DARK);
      strip(c, y + 26, 4, w, DARK);
    }
    hooks(c, w / 2, h / 2, 96, 8, main);
    kilim(c, w / 2, h / 2, 11, 9, [main, SAND, CREAM, main, SAGE, CREAM], 2);
    for (const x of [44, w - 44]) for (const y of [h * 0.26, h * 0.74]) kilim(c, x, y, 4, 6, [SAND, main, CREAM]);
  }],
  hangSmall: [256, 288, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    for (const [x, y] of [[0, 0], [w, 0], [0, h], [w, h]]) kilim(c, x, y, 12, 9, [SAGE, main, CREAM, SAND, DARK], 2);
    kilim(c, w / 2, h / 2, 8, 9, [DARK, main, SAND, CREAM], 2);
  }],
  hangTri: [224, 416, (c, w, h, main) => {
    strip(c, 0, h, w, CREAM);
    const col = [main, SAND, SAGE, RUST, '#c9a08a', DARK];
    for (let r = 0; r < 6; r++)
      for (const x of [60, 164]) {
        const y = 50 + r * 58;
        c.fillStyle = col[(r + (x > 100 ? 2 : 0)) % 6];
        c.beginPath();
        const up = (r + (x > 100 ? 1 : 0)) % 2 === 0;
        c.moveTo(x - 38, y + (up ? 36 : 0));
        c.lineTo(x, y + (up ? 0 : 36));
        c.lineTo(x + 38, y + (up ? 36 : 0));
        c.fill();
      }
  }],
  mosaic: [512, 512, (c, w, h, main) => {
    strip(c, 0, h, w, '#cbb497');
    const ring = (r0: number, r1: number, n: number, cols: string[], gap = 0.16) => {
      for (let i = 0; i < n; i++) {
        const [a, b] = [((i + gap / 2) / n) * TAU, ((i + 1 - gap / 2) / n) * TAU];
        c.fillStyle = tint(cols[i % cols.length], Math.sin(i * 7.7) * 0.025);
        c.beginPath();
        c.arc(w / 2, h / 2, r1, a, b);
        c.arc(w / 2, h / 2, r0, b, a, true);
        c.fill();
      }
    };
    ring(228, 254, 60, [CREAM]);
    for (let q = 0; q < 6; q++) ring(116 + q * 18, 131 + q * 18, 44, q % 2 ? [CREAM, CREAM, main, CREAM] : [CREAM, main, CREAM, CREAM], 0.2);
    ring(86, 112, 32, [main, SAND]);
    ring(56, 82, 24, [CREAM, main]);
    ring(28, 52, 12, [RUST, SAND]);
    flower(c, w / 2, h / 2, 30, 8, CREAM, main);
  }],
  /** White on white: takes the colour of the wood it is on */
  carve: [256, 256, (c, w, h) => {
    strip(c, 0, h, w, '#d9d2cb');
    const line = (r: number) => {
      for (const [d, col, lw] of [[3, '#6d5a4c', 9], [-2, '#ffffff', 7], [0, '#e9e3dc', 7]] as const) {
        c.strokeStyle = col;
        c.lineWidth = lw;
        c.beginPath();
        c.moveTo(w / 2, h / 2 - r + d);
        c.lineTo(w / 2 + r, h / 2 + d);
        c.lineTo(w / 2, h / 2 + r + d);
        c.lineTo(w / 2 - r, h / 2 + d);
        c.closePath();
        c.stroke();
      }
    };
    for (const r of [22, 48, 74, 100, 150, 178, 206]) line(r);
  }],
  meander: [512, 96, (c, w, h) => {
    strip(c, 0, h, w, '#cfc6bd');
    for (const [d, col, lw] of [[4, '#6d5a4c', 9], [-2, '#ffffff', 7], [0, '#efe9e2', 7]] as const) {
      c.strokeStyle = col;
      c.lineWidth = lw;
      c.beginPath();
      for (let i = -1; i < 9; i++) {
        const x = i * 64;
        for (const s of [1, -1]) {
          const at = x + (s < 0 ? 32 : 0);
          c.moveTo(at, h / 2 - s * 40 + d);
          c.lineTo(at + 40, h / 2 + d);
          c.lineTo(at + 12, h / 2 + s * 28 + d);
          c.lineTo(at - 8, h / 2 + s * 10 + d);
          c.lineTo(at + 10, h / 2 - s * 6 + d);
        }
      }
      c.stroke();
    }
  }],
  // Little knots of wool, light and dark
  knots: [256, 256, (c, w, h) => {
    strip(c, 0, h, w, '#cfcac0');
    for (let i = 0; i < 900; i++) {
      const v = Math.sin(i * 91.7) * 9973.1;
      const q = Math.sin(i * 47.3) * 7919.7;
      const [x, y] = [(v - Math.floor(v)) * w, (q - Math.floor(q)) * h];
      const r = 7 + (i % 5);
      for (const [dx, dy] of [[0, 0], [w, 0], [-w, 0], [0, h], [0, -h]]) {
        c.fillStyle = 'rgba(120,110,95,0.35)';
        c.beginPath();
        c.arc(x + dx + 1, y + dy + 2, r, 0, TAU);
        c.fill();
        c.fillStyle = i % 3 ? '#ffffff' : '#ece7dd';
        c.beginPath();
        c.arc(x + dx, y + dy, r - 1.5, 0, TAU);
        c.fill();
      }
    }
  }],
  weave: [128, 128, (c, w, h) => {
    strip(c, 0, h, w, '#8c7b69');
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        const up = (x + y) % 2 === 0;
        c.fillStyle = up ? '#ffffff' : '#d5cabd';
        c.fillRect(x * 16 + 1, y * 16 + (up ? 1 : 4), 14, up ? 14 : 9);
        c.fillStyle = 'rgba(90,65,40,0.35)';
        c.fillRect(x * 16 + 1, y * 16 + 12, 14, 3);
      }
  }],
  straw: [256, 256, (c, w, h) => {
    // Four fields that meet in the middle
    for (let i = 0; i < 4; i++) {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((i * Math.PI) / 2);
      c.beginPath();
      c.moveTo(0, 0);
      c.lineTo(w / 2, -h / 2);
      c.lineTo(w / 2, h / 2);
      c.clip();
      for (let x = 0; x < 16; x++) {
        c.fillStyle = x % 2 ? '#fff6e0' : '#dcc79c';
        c.fillRect(x * 8, -h / 2, 8, h);
        c.fillStyle = 'rgba(120,85,35,0.4)';
        c.fillRect(x * 8, -h / 2, 1.6, h);
      }
      c.restore();
    }
  }],
  tiles: [256, 256, (c, w, h) => {
    strip(c, 0, h, w, '#b9b1a4');
    for (let y = 0; y < 8; y++)
      for (let x = 0; x < 8; x++) {
        c.fillStyle = tint('#f6f2ea', Math.sin(x * 5 + y * 9) * 0.012);
        c.fillRect(x * 32 + 1.5, y * 32 + 1.5, 29, 29);
      }
  }],
  /** Around a pot; v runs from the foot to the rim */
  pot: [512, 256, (c, w, h, main) => {
    strip(c, 0, h, w, main);
    c.globalAlpha = 0.08;
    for (let y = 0; y < h; y += 7) strip(c, y, 2, w, y % 2 ? '#ffffff' : '#000000');
    c.globalAlpha = 1;
    const y = 104;
    strip(c, y - 26, 4, w, CREAM);
    strip(c, y + 22, 4, w, CREAM);
    c.strokeStyle = CREAM;
    c.lineWidth = 5;
    c.beginPath();
    for (let i = 0; i <= 32; i++) c.lineTo(i * 16, y + (i % 2 ? 13 : -13));
    c.stroke();
    for (let i = 0; i < 16; i++) {
      c.fillStyle = CREAM;
      c.beginPath();
      c.arc(i * 32, y + 10, 4, 0, TAU);
      c.arc(i * 32 + 16, y - 10, 4, 0, TAU);
      c.fill();
    }
  }],
  potWhite: [512, 256, (c, w, h, main) => {
    strip(c, 0, h, w, '#f3ebdd');
    for (let i = 0; i < 8; i++) {
      flower(c, 32 + i * 64, 112, 24, 6, main, SAND);
      c.fillStyle = SAGE;
      c.beginPath();
      c.ellipse(64 + i * 64, 116, 6, 14, 0.5, 0, TAU);
      c.fill();
    }
    for (const y of [70, 152]) strip(c, y, 5, w, main);
  }],
  /** The upper face of a disc: its middle is the middle of the picture */
  ...Object.fromEntries(
    [[RUST, '#c98562', 8], ['#3f6d96', '#7fa3bd', 10], ['#b8553a', '#e0a78f', 6], ['#8d7a45', '#c08a4a', 9]].map(([a, b, n], i) => [
      `plate${i}`,
      [256, 256, (c: Ctx, w: number, h: number) => {
        strip(c, 0, h, w, '#f4ecdf');
        const ring = (r: number, lw: number, col: string) => {
          c.strokeStyle = col;
          c.lineWidth = lw;
          c.beginPath();
          c.arc(w / 2, h / 2, r, 0, TAU);
          c.stroke();
        };
        ring(121, 9, a as string);
        ring(80, 3, b as string);
        for (let q = 0; q < 18; q++) {
          const t = (q / 18) * TAU;
          flower(c, w / 2 + Math.cos(t) * 100, h / 2 + Math.sin(t) * 100, 11, 4, (q % 2 ? a : b) as string, '#f4ecdf');
        }
        flower(c, w / 2, h / 2, 66, n as number, a as string, b as string);
        flower(c, w / 2, h / 2, 34, n as number, b as string, a as string);
      }] as [number, number, Draw],
    ])
  ),
  clock: [256, 256, (c, w, h, main) => {
    strip(c, 0, h, w, '#efe2d0');
    c.fillStyle = main;
    c.beginPath();
    c.moveTo(0, h / 2);
    c.lineTo(w / 2, h / 2);
    c.lineTo(w / 2, h);
    c.lineTo(0, h);
    c.fill();
    for (let i = 0; i < 12; i++) {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((i / 12) * TAU);
      c.fillStyle = DARK;
      c.fillRect(-2.5, -118, 5, i % 3 ? 14 : 26);
      c.restore();
    }
  }],
};
const CLOTH = /^(rug|runner|blanket|throw|cushion|stitch|hang|patchwork|lightrug|waves)/;

const made = new Map<string, THREE.CanvasTexture>();
export function ornament(kind: string, main = RUST, aniso = 4, repeat: [number, number] = [1, 1]): THREE.CanvasTexture {
  const key = `${kind}|${main}|${repeat}`;
  let t = made.get(key);
  if (!t) {
    const [w, h, draw] = KINDS[kind];
    const el = document.createElement('canvas');
    el.width = w;
    el.height = h;
    const c = el.getContext('2d')!;
    draw(c, w, h, main);
    if (CLOTH.test(kind)) threads(c, w, h);
    t = new THREE.CanvasTexture(el);
    t.colorSpace = THREE.SRGBColorSpace;
    t.wrapS = t.wrapT = THREE.RepeatWrapping;
    t.repeat.set(...repeat);
    t.anisotropy = Math.min(8, Math.max(1, aniso));
    made.set(key, t);
  }
  return t;
}
