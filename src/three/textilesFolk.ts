/** Paper cuts, prints, embroidery and rugs of the second country collection, drawn like those in textiles.ts */
type Ctx = CanvasRenderingContext2D;
type Draw = (c: Ctx, w: number, h: number, main: string) => void;
const TAU = Math.PI * 2;
const PAPER = '#f6f0e4';
const LINEN = '#efe6d6';
const OCHRE = '#d79a4a';
const RUST = '#b5532f';

const fill = (c: Ctx, w: number, h: number, col: string) => {
  c.fillStyle = col;
  c.fillRect(0, 0, w, h);
};
/** The same on both sides of the middle, like folded paper */
const both = (c: Ctx, w: number, draw: () => void) => {
  for (const s of [1, -1]) {
    c.save();
    c.translate(w / 2, 0);
    c.scale(s, 1);
    draw();
    c.restore();
  }
};
const drop = (c: Ctx, x: number, y: number, len: number, wide: number, a: number) => {
  c.save();
  c.translate(x, y);
  c.rotate(a);
  c.beginPath();
  c.moveTo(0, 0);
  c.quadraticCurveTo(wide, -len * 0.45, 0, -len);
  c.quadraticCurveTo(-wide, -len * 0.45, 0, 0);
  c.fill();
  c.restore();
};
const petals = (c: Ctx, x: number, y: number, r: number, n: number, wide = 0.5) => {
  for (let i = 0; i < n; i++) drop(c, x, y, r, r * wide, (i / n) * TAU);
};
const dot = (c: Ctx, x: number, y: number, r: number) => {
  c.beginPath();
  c.arc(x, y, r, 0, TAU);
  c.fill();
};
const bird = (c: Ctx, x: number, y: number, s: number, cut: string) => {
  const col = c.fillStyle;
  c.save();
  c.translate(x, y);
  c.scale(s, s);
  c.beginPath();
  c.moveTo(-34, 2);
  c.quadraticCurveTo(-14, -20, 6, -8);
  c.quadraticCurveTo(14, -30, 26, -22);
  c.lineTo(36, -18);
  c.lineTo(27, -14);
  c.quadraticCurveTo(24, 14, 0, 16);
  c.quadraticCurveTo(-14, 16, -20, 8);
  c.lineTo(-44, 20);
  c.lineTo(-38, 6);
  c.lineTo(-50, 2);
  c.closePath();
  c.fill();
  c.fillStyle = cut;
  drop(c, -14, 8, 22, 9, 1.1);
  dot(c, 23, -18, 2.2);
  c.restore();
  c.fillStyle = col;
};

/** A tree of life cut from folded paper */
function cutOut(c: Ctx, w: number, h: number, main: string, birds: boolean) {
  fill(c, w, h, PAPER);
  const m = w * 0.13;
  c.fillStyle = main;
  c.fillRect(m, m, w - 2 * m, h - 2 * m);
  c.fillStyle = PAPER;
  c.fillRect(m + 9, m + 9, w - 2 * m - 18, h - 2 * m - 18);
  c.fillStyle = main;
  // Teeth along the frame
  for (let i = 0; i < 12; i++) {
    const x = m + 9 + ((w - 2 * m - 18) * (i + 0.5)) / 12;
    drop(c, x, m + 8, 13, 9, Math.PI);
    drop(c, x, h - m - 8, 13, 9, 0);
  }
  for (let i = 0; i < 17; i++) {
    const y = m + 14 + ((h - 2 * m - 28) * (i + 0.5)) / 17;
    drop(c, m + 8, y, 11, 8, Math.PI / 2);
    drop(c, w - m - 8, y, 11, 8, -Math.PI / 2);
  }
  const [top, foot] = [m + h * 0.13, h - m - h * 0.08];
  c.fillRect(w / 2 - 3.5, top, 7, foot - top);
  both(c, w, () => {
    c.fillStyle = main;
    // The pot
    c.beginPath();
    c.moveTo(0, foot + 14);
    c.lineTo(24, foot + 14);
    c.quadraticCurveTo(44, foot - 14, 26, foot - 34);
    c.lineTo(34, foot - 42);
    c.lineTo(0, foot - 42);
    c.fill();
    const span = foot - 60 - top;
    for (let i = 0; i < 5; i++) {
      const y = foot - 62 - (span * i) / 5;
      const reach = [64, 72, 60, 50, 34][i];
      c.lineWidth = 5;
      c.strokeStyle = main;
      c.beginPath();
      c.moveTo(0, y);
      c.quadraticCurveTo(reach * 0.6, y + 4, reach * 0.86, y - 24);
      c.stroke();
      if (i % 2 === 0) {
        petals(c, reach * 0.88, y - 28, 17, 8, 0.55);
        c.fillStyle = PAPER;
        dot(c, reach * 0.88, y - 28, 4.5);
        c.fillStyle = main;
      } else drop(c, reach * 0.82, y - 16, 32, 20, 0.35);
      for (const t of [0.3, 0.55]) {
        drop(c, reach * t, y + 1, 20, 11, 0.5);
        drop(c, reach * t, y + 2, 15, 9, 2.5);
      }
    }
    if (birds) bird(c, -46, foot - 6, 0.8, PAPER);
  });
  c.fillStyle = main;
  petals(c, w / 2, top + 2, 30, 10, 0.5);
  c.fillStyle = PAPER;
  dot(c, w / 2, top + 2, 8);
  petals(c, w / 2, foot - 13, 17, 6, 0.5);
}

const cross = (c: Ctx, cells: string[], x: number, y: number, s: number) => {
  cells.forEach((row, j) => {
    for (let i = 0; i < row.length; i++) if (row[i] === '#') c.fillRect(x + (i - row.length / 2) * s + 0.5, y + (j - cells.length / 2) * s + 0.5, s - 1, s - 1);
  });
};
/** Eight-pointed star in cross-stitch */
const STAR = ['#.....#.....#', '##...###...##', '###.#####.###', '.####.#.####.', '..###.#.###..', '.####...####.', '#####.#.#####', '.####...####.', '..###.#.###..', '.####.#.####.', '###.#####.###', '##...###...##', '#.....#.....#'];
const TWIG = ['#.#.#', '.###.', '#.#.#', '.###.', '..#..'];

const WAVE: Array<[string, number[]]> = [
  ['main', [0, 0.1, 0.18, 0.34, 0.34, 0.14, 0.5, 0.3, 0.3, 0.46, 0.12, 0.42, 0, 0.6]],
  ['ochre', [0.3, 1, 0.34, 0.72, 0.56, 0.86, 0.72, 0.68, 0.88, 0.62, 0.86, 0.92, 0.98, 1]],
  ['main', [0.42, 0.42, 0.56, 0.24, 0.7, 0.5, 0.86, 0.4, 0.98, 0.34, 0.86, 0.66, 0.7, 0.62]],
  ['ochre', [0.6, 0, 0.66, 0.16, 0.82, 0.14, 0.9, 0.24, 1, 0.3, 1, 0.1, 1, 0]],
  ['main', [0, 1, 0.02, 0.82, 0.14, 0.7, 0.24, 0.84, 0.3, 0.92, 0.2, 1, 0.1, 1]],
];

export const FOLK_KINDS: Record<string, [number, number, Draw]> = {
  cutA: [288, 400, (c, w, h, main) => cutOut(c, w, h, main, false)],
  cutB: [288, 400, (c, w, h, main) => cutOut(c, w, h, main, true)],
  printSun: [256, 340, (c, w, h) => {
    fill(c, w, h, PAPER);
    c.fillStyle = OCHRE;
    for (let i = 0; i < 18; i++) drop(c, w / 2, h / 2, i % 2 ? 84 : 98, 24, (i / 18) * TAU);
    dot(c, w / 2, h / 2, 48);
  }],
  printTree: [256, 340, (c, w, h, main) => {
    fill(c, w, h, PAPER);
    c.fillStyle = main;
    c.fillRect(w / 2 - 3, 60, 6, 216);
    c.beginPath();
    c.moveTo(w / 2 - 46, 290);
    c.lineTo(w / 2, 232);
    c.lineTo(w / 2 + 46, 290);
    c.fill();
    both(c, w, () => {
      c.strokeStyle = main;
      c.fillStyle = main;
      c.lineWidth = 5;
      for (const [y, r] of [[222, 70], [168, 76], [116, 52]]) {
        c.beginPath();
        c.moveTo(0, y);
        c.lineTo(r, y - r * 0.62);
        c.stroke();
        c.save();
        c.translate(r, y - r * 0.62);
        c.rotate(0.6);
        c.fillStyle = main;
        for (const q of [-1, 0, 1]) drop(c, 0, 0, 25, 13, q * 0.6);
        c.restore();
        c.fillStyle = OCHRE;
        drop(c, r * 0.5, y - r * 0.31, 20, 13, 2.2);
        c.fillStyle = main;
      }
      for (const y of [80, 136, 260]) dot(c, 88, y, 4);
    });
    c.fillStyle = main;
    for (const q of [-1, 0, 1]) drop(c, w / 2, 70, 34, 18, q * 0.6);
  }],
  printBird: [256, 340, (c, w, h) => {
    fill(c, w, h, PAPER);
    const brown = '#8a6844';
    both(c, w, () => {
      c.fillStyle = brown;
      // Wings up and down, tail and head on the middle line
      for (const [y, up] of [[158, 1], [182, -1]] as const) {
        c.beginPath();
        c.moveTo(0, y);
        c.bezierCurveTo(20, y - up * 8, 76, y - up * 6, 74, y - up * 84);
        c.bezierCurveTo(50, y - up * 74, 12, y - up * 60, 0, y - up * 34);
        c.fill();
      }
      c.beginPath();
      c.moveTo(0, 60);
      c.lineTo(20, 52);
      c.lineTo(8, 108);
      c.lineTo(8, 290);
      c.lineTo(16, 300);
      c.lineTo(0, 304);
      c.fill();
      c.strokeStyle = PAPER;
      c.lineWidth = 2.4;
      for (const r of [28, 42, 56]) for (const [y, up] of [[150, 1], [190, -1]]) {
        c.beginPath();
        c.moveTo(9, y - up * r * 0.72);
        c.quadraticCurveTo(r * 0.8, y - up * r * 0.9, r + 10, y - up * (r + 6));
        c.stroke();
      }
    });
  }],
  landscape: [512, 340, (c, w, h) => {
    const sky = c.createLinearGradient(0, 0, 0, h * 0.62);
    sky.addColorStop(0, '#9fb8bd');
    sky.addColorStop(0.7, '#e9dcb8');
    sky.addColorStop(1, '#f0d9a4');
    c.fillStyle = sky;
    c.fillRect(0, 0, w, h);
    const r = (i: number) => {
      const v = Math.sin(i * 78.233) * 43758.5;
      return v - Math.floor(v);
    };
    c.globalAlpha = 0.35;
    for (let i = 0; i < 26; i++) {
      c.fillStyle = '#fbf3df';
      c.beginPath();
      c.ellipse(r(i) * w, 24 + r(i + 40) * 90, 30 + r(i + 80) * 50, 6 + r(i + 9) * 9, 0, 0, TAU);
      c.fill();
    }
    c.globalAlpha = 1;
    const hill = (y: number, a: number, k: number, col: string) => {
      c.fillStyle = col;
      c.beginPath();
      c.moveTo(0, h);
      for (let x = 0; x <= w; x += 8) c.lineTo(x, y + Math.sin(x * k + a) * 11 + Math.sin(x * k * 2.3) * 5);
      c.lineTo(w, h);
      c.fill();
    };
    hill(168, 1, 0.012, '#8fa08a');
    hill(186, 3, 0.016, '#7c8f5c');
    // The river
    c.fillStyle = '#c3cfc4';
    c.beginPath();
    c.moveTo(w, 192);
    c.bezierCurveTo(360, 196, 330, 214, 380, 236);
    c.bezierCurveTo(440, 262, 420, 300, 330, h);
    c.lineTo(w, h);
    c.fill();
    hill(262, 5, 0.01, 'rgba(118,128,66,0.55)');
    // The path to the house
    c.fillStyle = '#c9ab74';
    c.beginPath();
    c.moveTo(176, 214);
    c.bezierCurveTo(230, 240, 130, 280, 190, h);
    c.lineTo(290, h);
    c.bezierCurveTo(200, 280, 270, 240, 192, 212);
    c.fill();
    // A white house under straw
    c.fillStyle = '#f3ead6';
    c.fillRect(140, 176, 92, 38);
    c.fillStyle = '#b98f4e';
    c.beginPath();
    c.moveTo(126, 180);
    c.lineTo(150, 146);
    c.lineTo(222, 146);
    c.lineTo(246, 180);
    c.fill();
    c.fillStyle = '#5b7f8d';
    for (const x of [152, 204]) c.fillRect(x, 186, 13, 13);
    c.fillStyle = '#7b5533';
    c.fillRect(178, 186, 14, 28);
    const tree = (x: number, y: number, s: number, cols: string[]) => {
      c.fillStyle = '#5f4630';
      c.fillRect(x - 3 * s, y - 40 * s, 6 * s, 44 * s);
      for (let i = 0; i < 90; i++) {
        c.fillStyle = cols[i % cols.length];
        const a = r(i + x) * TAU;
        const d = Math.sqrt(r(i * 3 + x)) * 34 * s;
        c.beginPath();
        c.ellipse(x + Math.cos(a) * d, y - 62 * s + Math.sin(a) * d * 0.95, 6 * s, 4 * s, a, 0, TAU);
        c.fill();
      }
    };
    tree(84, 226, 1.5, ['#6d7d3a', '#8a8f42', '#5a6a34', '#b08a3a']);
    tree(284, 210, 0.7, ['#76864a', '#62743c', '#94924c']);
    tree(20, 214, 0.9, ['#5a6a34', '#76864a', '#a5823c']);
    for (let i = 0; i < 260; i++) {
      c.fillStyle = ['rgba(210,180,90,0.5)', 'rgba(80,98,48,0.5)', 'rgba(190,90,50,0.45)'][i % 3];
      const x = r(i + 200) * w * 0.7;
      const y = 236 + r(i + 500) * 100;
      if (c.getImageData(Math.floor(x), Math.floor(y), 1, 1).data[0] < 175) c.fillRect(x, y, 2, 5);
    }
  }],
  // An embroidered towel: bands at the ends, a tree in each half
  rushnyk: [256, 704, (c, w, h, main) => {
    fill(c, w, h, LINEN);
    for (const flip of [0, 1]) {
      c.save();
      if (flip) {
        c.translate(w, h);
        c.rotate(Math.PI);
      }
      c.fillStyle = main;
      for (const [y, t] of [[8, 8], [22, 3], [64, 3], [72, 8]]) c.fillRect(0, y, w, t);
      for (let i = 0; i < 8; i++) {
        c.fillStyle = i % 2 ? OCHRE : main;
        petals(c, 16 + i * 32, 45, 14, 8, 0.5);
      }
      const y0 = 318;
      c.fillStyle = main;
      c.fillRect(w / 2 - 2, 120, 4, y0 - 120);
      both(c, w, () => {
        for (let i = 0; i < 6; i++) {
          const y = y0 - 18 - i * 31;
          const r = [66, 84, 78, 62, 44, 28][i];
          c.fillStyle = i % 2 ? OCHRE : main;
          for (let q = 0; q < 4; q++) drop(c, 6 + (r * q) / 5, y - q * 5, 40 - q * 3, 13, 0.85 + q * 0.1);
          c.fillStyle = i % 2 ? main : '#6b4636';
          dot(c, r + 12, y - 34, 6);
        }
      });
      c.fillStyle = main;
      petals(c, w / 2, 116, 26, 10, 0.5);
      c.restore();
    }
    c.fillStyle = main;
    for (let i = 0; i < 9; i++) petals(c, 16 + i * 28, h / 2, 9, 4, 0.7);
    for (const x of [3, w - 9]) for (let y = 0; y < h; y += 12) c.fillRect(x, y, 6, 6);
  }],
  // White linen with a red star in cross-stitch
  stitchRed: [256, 256, (c, w, h, main) => {
    fill(c, w, h, LINEN);
    c.fillStyle = main;
    cross(c, STAR, w / 2, h / 2, 8);
    for (const [x, y] of [[w / 2, 44], [w / 2, h - 44], [44, h / 2], [w - 44, h / 2]]) cross(c, TWIG, x, y, 6);
    for (const [x, y] of [[58, 58], [w - 58, 58], [58, h - 58], [w - 58, h - 58]]) cross(c, ['.#.', '###', '.#.'], x, y, 7);
  }],
  stitchBand: [256, 256, (c, w, h, main) => {
    fill(c, w, h, LINEN);
    for (const x of [66, w - 66]) {
      c.fillStyle = main;
      for (const q of [-24, 21]) c.fillRect(x + q, 0, 3, h);
      for (let i = 0; i < 7; i++) {
        c.fillStyle = i % 2 ? OCHRE : main;
        cross(c, ['..#..', '.###.', '##.##', '.###.', '..#..'], x, 18 + i * 37, 6);
      }
    }
  }],
  stitchPlain: [256, 256, (c, w, h) => {
    fill(c, w, h, '#f3ede1');
    c.strokeStyle = 'rgba(150,130,100,0.5)';
    c.lineWidth = 3;
    for (let i = -8; i < 16; i++) for (const s of [1, -1]) {
      c.beginPath();
      c.moveTo(i * 32, 0);
      c.lineTo(i * 32 + s * h, h);
      c.stroke();
    }
    c.fillStyle = 'rgba(160,140,110,0.5)';
    for (let x = 0; x <= 8; x++) for (let y = 0; y <= 8; y++) dot(c, x * 32, y * 32 + 16, 4);
  }],
  patchwork: [384, 512, (c, w, h, main) => {
    const cols = [main, LINEN, OCHRE, '#dcb48c', '#f4ecdf', '#c98563'];
    for (let y = 0; y < 8; y++) for (let x = 0; x < 6; x++) {
      c.fillStyle = cols[(x * 5 + y * 7 + ((x * y) % 3)) % 6];
      c.fillRect(x * 64, y * 64, 64, 64);
      c.strokeStyle = 'rgba(90,60,40,0.28)';
      c.setLineDash([5, 4]);
      c.lineWidth = 1.5;
      c.strokeRect(x * 64 + 4, y * 64 + 4, 56, 56);
      c.setLineDash([]);
      c.strokeStyle = 'rgba(60,40,25,0.25)';
      c.strokeRect(x * 64, y * 64, 64, 64);
    }
  }],
  // Big soft shapes
  waves: [768, 512, (c, w, h, main) => {
    fill(c, w, h, '#f1e8d8');
    for (const [col, p] of WAVE) {
      const n = p.length / 2;
      const sum = (odd: number) => p.reduce((t, v, i) => t + (i % 2 === odd ? v : 0), 0) / n;
      const [cx, cy] = [sum(0), sum(1)];
      // The curve runs inside its points, so they stand further out
      const at = (i: number): [number, number] => [(cx + (p[i * 2] - cx) * 1.55) * w, (cy + (p[i * 2 + 1] - cy) * 1.55) * h];
      c.fillStyle = col === 'main' ? main : OCHRE;
      c.beginPath();
      const mid = (i: number): [number, number] => {
        const [a, b] = [at(i % n), at((i + 1) % n)];
        return [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
      };
      c.moveTo(...mid(0));
      for (let i = 1; i <= n; i++) c.quadraticCurveTo(...at(i % n), ...mid(i));
      c.fill();
    }
    c.lineCap = 'round';
    for (const [col, t, y, a] of [[OCHRE, 7, 0.2, 60], ['#8f3f24', 5, 0.55, -48], ['#f1e8d8', 6, 0.78, 40]] as Array<[string, number, number, number]>) {
      c.strokeStyle = col;
      c.lineWidth = t;
      c.beginPath();
      c.moveTo(w * 0.08, y * h);
      c.bezierCurveTo(w * 0.35, y * h - a * 2, w * 0.55, y * h + a * 2, w * 0.94, y * h - a);
      c.stroke();
    }
  }],
  // A light rug with thin patterned stripes
  lightrug: [512, 256, (c, w, h, main) => {
    fill(c, w, h, LINEN);
    const bands: Array<[number, number, string]> = [[14, 8, main], [30, 26, main], [66, 5, OCHRE], [84, 20, '#8a5a44'], [114, 28, main], [152, 20, '#8a5a44'], [185, 5, OCHRE], [200, 26, main], [234, 8, main]];
    for (const [y, t, col] of bands) {
      c.fillStyle = col;
      if (t < 10) c.fillRect(0, y, w, t);
      else for (let i = 0; i < 16; i++) cross(c, t > 22 ? ['..#..', '.###.', '##.##', '.###.', '..#..'] : ['#.#', '.#.', '#.#'], 16 + i * 32, y + t / 2, t > 22 ? 5.6 : 6);
    }
  }],
  knit: [128, 128, (c, w, h) => {
    fill(c, w, h, '#b9b0a6');
    for (let x = 0; x < 4; x++) for (let y = -1; y < 9; y++) for (const s of [-1, 1]) {
      const g = c.createLinearGradient(0, y * 16, 0, y * 16 + 22);
      g.addColorStop(0, '#ffffff');
      g.addColorStop(1, '#cfc7bd');
      c.fillStyle = g;
      c.save();
      c.translate(16 + x * 32 + s * 7.5, y * 16 + 8);
      c.rotate(s * -0.55);
      c.beginPath();
      c.ellipse(0, 0, 6.5, 13, 0, 0, TAU);
      c.fill();
      c.restore();
    }
  }],
  roman: [256, 256, (c, w, h) => {
    fill(c, w, h, '#f2e9d8');
    c.strokeStyle = '#4a3426';
    c.lineWidth = 2;
    for (const r of [118, 84]) {
      c.beginPath();
      c.arc(w / 2, h / 2, r, 0, TAU);
      c.stroke();
    }
    c.fillStyle = '#3c2a1e';
    c.font = 'bold 25px Georgia, serif';
    c.textAlign = 'center';
    c.textBaseline = 'middle';
    ['XII', 'I', 'II', 'III', 'IV', 'V', 'VI', 'VII', 'VIII', 'IX', 'X', 'XI'].forEach((t, i) => {
      c.save();
      c.translate(w / 2, h / 2);
      c.rotate((i / 12) * TAU);
      c.fillText(t, 0, -100);
      c.restore();
    });
    c.fillStyle = RUST;
    petals(c, w / 2, h / 2, 34, 8, 0.45);
  }],
};
