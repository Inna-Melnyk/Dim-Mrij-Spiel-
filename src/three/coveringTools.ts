import * as THREE from 'three';

/** Brushes of the floor and wall coverings: everything is measured in metres */
export type Ctx = CanvasRenderingContext2D;
export type Rand = () => number;
export type Look = { base: string; accent: string; rand: Rand };
export type Draw = (c: Ctx, b: Ctx, look: Look) => void;

export const TAU = Math.PI * 2;
export const tint = (hex: string, l: number, s = 0, h = 0) => `#${new THREE.Color(hex).offsetHSL(h, s, l).getHexString()}`;
export const grey = (v: number) => `rgb(${v},${v},${v})`;
export const poly = (c: Ctx, pts: Array<[number, number]>) => {
  c.beginPath();
  pts.forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};
/** The same drawing in the neighbouring metres as well */
export const around = (c: Ctx, h: number, draw: () => void) => {
  for (const x of [-1, 0, 1])
    for (const y of h ? [-h, 0, h] : [0]) {
      c.save();
      c.translate(x, y);
      draw();
      c.restore();
    }
};

/** A board of oak along x with its grain, in a frame of its own */
export function board(c: Ctx, b: Ctx, w: number, h: number, look: Look, seed: number) {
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
export function clouds(c: Ctx, look: Look, h: number, n: number, strength: number, size = 0.3) {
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

export function tileGrid(c: Ctx, b: Ctx, step: number, h: number, joint: string, each: (x: number, y: number, i: number, j: number) => void) {
  c.fillStyle = joint;
  c.fillRect(-1, -1, 3, h + 2);
  b.fillStyle = grey(60);
  b.fillRect(-1, -1, 3, h + 2);
  const n = Math.round(1 / step);
  for (let i = -n; i < 2 * n; i++) for (let j = 0; j < Math.ceil(h / step); j++) each(i * step - 0.5, j * step, ((i % n) + n) % n, j);
}
