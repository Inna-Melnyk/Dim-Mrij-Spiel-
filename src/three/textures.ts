import * as THREE from 'three';
import { drawFloor, drawWall, keepsTrim } from './coverings';
import { drawPainting, PaintingLook, PaintingStage, paintingKey } from './paintings';
import { FloorStyle, ProgrammingProjectTypeId, WallStyle } from '../types/game';

const MAX_CACHE_ENTRIES = 120;
const textureCache = new Map<string, THREE.CanvasTexture>();

function cacheSet(key: string, tex: THREE.CanvasTexture) {
  if (textureCache.size >= MAX_CACHE_ENTRIES) {
    const oldestKey = textureCache.keys().next().value;
    if (oldestKey && !oldestKey.startsWith('shared_') && !oldestKey.startsWith('grass_') && !oldestKey.startsWith('soft_')) {
      textureCache.get(oldestKey)?.dispose();
      textureCache.delete(oldestKey);
    }
  }
  textureCache.set(key, tex);
}

function finalizeColorTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

function finalizeDataTexture(
  canvas: HTMLCanvasElement,
  maxAniso: number,
  repeatX = 1,
  repeatY = 1
): THREE.CanvasTexture {
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repeatX, repeatY);
  tex.anisotropy = Math.min(8, Math.max(1, maxAniso));
  tex.needsUpdate = true;
  return tex;
}

function seededRand(seed: number): () => number {
  let s = Math.abs(Math.floor(seed)) % 2147483647;
  if (s <= 0) s += 2147483646;
  return () => {
    s = (s * 16807) % 2147483647;
    return (s - 1) / 2147483646;
  };
}

function deriveAccent(hex: string, lightOffset = -0.14): string {
  const c = new THREE.Color(hex);
  const hsl = { h: 0, s: 0, l: 0 };
  c.getHSL(hsl);
  const targetL = Math.max(0.08, Math.min(0.94, hsl.l + lightOffset));
  c.setHSL(hsl.h, Math.min(1, hsl.s * 1.05), targetL);
  return `#${c.getHexString()}`;
}

export interface PBRTextureSet {
  map: THREE.CanvasTexture;
  bumpMap: THREE.CanvasTexture;
}

export function getFloorTextureSet(
  style: FloorStyle,
  maxAniso: number,
  colorOverride?: string
): PBRTextureSet {
  const baseColor = colorOverride || style.color;
  const accentColor = colorOverride
    ? style.pattern === 'checker'
      ? '#f3f1eb'
      : deriveAccent(colorOverride, -0.14)
    : style.accentColor;

  const keyMap = `floor_map_${style.id}_${baseColor}`;
  const keyBump = `floor_bump_${style.pattern}`;
  if (textureCache.has(keyMap) && textureCache.has(keyBump)) {
    return {
      map: textureCache.get(keyMap)!,
      bumpMap: textureCache.get(keyBump)!,
    };
  }

  const own = drawFloor(style.pattern, { base: baseColor, accent: accentColor, rand: seededRand(style.id.length * 977 + 5) });
  if (own) {
    const map = finalizeColorTexture(own.map, maxAniso);
    const bumpMap = textureCache.get(keyBump) ?? finalizeDataTexture(own.bump, maxAniso);
    cacheSet(keyMap, map);
    cacheSet(keyBump, bumpMap);
    return { map, bumpMap };
  }

  const size = 512;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d')!;

  const needBump = !textureCache.has(keyBump);
  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext('2d')!;

  const rand = seededRand(style.id.split('').reduce((a, ch) => a + ch.charCodeAt(0) * 31, 7));

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  if (needBump) {
    bctx.fillStyle = '#a0a0a0';
    bctx.fillRect(0, 0, size, size);
  }

  if (style.pattern === 'wood' || style.pattern === 'deck') {
    const plankH = style.pattern === 'deck' ? 85 : 64;
    for (let row = 0; row < Math.ceil(size / plankH); row++) {
      const y = row * plankH;
      const joint = style.pattern === 'deck' ? size : Math.floor(rand() * 320) + 80;
      const segments =
        style.pattern === 'deck'
          ? [[0, size]]
          : [
              [0, joint],
              [joint, size - joint],
            ];
      segments.forEach(([sx, sw]) => {
        const shade = (rand() - 0.5) * 0.12;
        const baseCol = new THREE.Color(baseColor).offsetHSL(0, 0, shade);
        ctx.fillStyle = `#${baseCol.getHexString()}`;
        ctx.fillRect(sx, y, sw, plankH);

        for (let g = 0; g < 16; g++) {
          const gy = y + rand() * plankH;
          ctx.strokeStyle = rand() > 0.5 ? accentColor : '#2c190c';
          ctx.globalAlpha = 0.09 + rand() * 0.11;
          ctx.lineWidth = 1 + rand() * 1.5;
          ctx.beginPath();
          ctx.moveTo(sx, gy);
          ctx.bezierCurveTo(
            sx + sw * 0.33,
            gy + (rand() - 0.5) * 6,
            sx + sw * 0.66,
            gy + (rand() - 0.5) * 6,
            sx + sw,
            gy + (rand() - 0.5) * 3
          );
          ctx.stroke();

          if (needBump) {
            bctx.strokeStyle = rand() > 0.5 ? '#c4c4c4' : '#7a7a7a';
            bctx.globalAlpha = 0.25;
            bctx.lineWidth = 1.2;
            bctx.beginPath();
            bctx.moveTo(sx, gy);
            bctx.lineTo(sx + sw, gy);
            bctx.stroke();
          }
        }
        ctx.globalAlpha = 1;
        bctx.globalAlpha = 1;
      });

      const grooveW = style.pattern === 'deck' ? 6 : 2.5;
      ctx.strokeStyle = style.pattern === 'deck' ? 'rgba(20, 12, 6, 0.72)' : 'rgba(32, 18, 8, 0.42)';
      ctx.lineWidth = grooveW;
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(size, y);
      if (style.pattern !== 'deck') {
        ctx.moveTo(joint, y);
        ctx.lineTo(joint, y + plankH);
      }
      ctx.stroke();

      if (needBump) {
        bctx.strokeStyle = '#202020';
        bctx.lineWidth = grooveW + 2;
        bctx.beginPath();
        bctx.moveTo(0, y);
        bctx.lineTo(size, y);
        if (style.pattern !== 'deck') {
          bctx.moveTo(joint, y);
          bctx.lineTo(joint, y + plankH);
        }
        bctx.stroke();
      }
    }
  } else if (style.pattern === 'herringbone') {
    const bw = 64;
    const bh = 128;
    for (let gx = -1; gx < 9; gx++) {
      for (let gy = -1; gy < 9; gy++) {
        const isVert = (gx + gy) % 2 === 0;
        const x = gx * bw;
        const y = gy * bw;
        const shade = (rand() - 0.5) * 0.14;
        const c = new THREE.Color(baseColor).offsetHSL(0, 0, shade);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.strokeStyle = 'rgba(30, 18, 8, 0.42)';
        ctx.lineWidth = 2;
        if (isVert) {
          ctx.fillRect(x, y, bw, bh);
          ctx.strokeRect(x, y, bw, bh);
          if (needBump) {
            bctx.fillStyle = '#bcbcbc';
            bctx.fillRect(x + 2, y + 2, bw - 4, bh - 4);
            bctx.strokeStyle = '#262626';
            bctx.lineWidth = 3;
            bctx.strokeRect(x, y, bw, bh);
          }
        } else {
          ctx.fillRect(x, y, bh, bw);
          ctx.strokeRect(x, y, bh, bw);
          if (needBump) {
            bctx.fillStyle = '#a8a8a8';
            bctx.fillRect(x + 2, y + 2, bh - 4, bw - 4);
            bctx.strokeStyle = '#262626';
            bctx.lineWidth = 3;
            bctx.strokeRect(x, y, bh, bw);
          }
        }
      }
    }
  } else if (style.pattern === 'checker') {
    const step = 128;
    for (let ix = 0; ix < 4; ix++) {
      for (let iy = 0; iy < 4; iy++) {
        const dark = (ix + iy) % 2 === 0;
        const x = ix * step;
        const y = iy * step;
        const c = new THREE.Color(dark ? baseColor : accentColor).offsetHSL(0, 0, (rand() - 0.5) * 0.04);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        if (needBump) {
          bctx.fillStyle = '#d8d8d8';
          bctx.fillRect(x + 3, y + 3, step - 6, step - 6);
        }
      }
    }
    ctx.strokeStyle = 'rgba(100,116,139,0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (style.pattern === 'tile' || style.pattern === 'terracotta') {
    const step = 128;
    for (let x = 0; x < size; x += step) {
      for (let y = 0; y < size; y += step) {
        const tone = (rand() - 0.5) * 0.06;
        const c = new THREE.Color(baseColor).offsetHSL(0, 0, tone);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x + 3, y + 3, step - 6, step - 6);

        if (needBump) {
          bctx.fillStyle = '#dcdcdc';
          bctx.fillRect(x + 3, y + 3, step - 6, step - 6);
        }

        if (style.pattern === 'tile') {
          ctx.strokeStyle = accentColor;
          ctx.globalAlpha = 0.35;
          ctx.lineWidth = 1.6;
          ctx.beginPath();
          ctx.moveTo(x + rand() * 30, y + rand() * step);
          ctx.bezierCurveTo(
            x + step * 0.4,
            y + rand() * step,
            x + step * 0.7,
            y + rand() * step,
            x + step - 4,
            y + rand() * step
          );
          ctx.stroke();
          ctx.globalAlpha = 1;
        } else {
          for (let d = 0; d < 24; d++) {
            ctx.fillStyle = d % 2 === 0 ? accentColor : '#f5d8c8';
            ctx.globalAlpha = 0.14;
            ctx.fillRect(x + 5 + rand() * (step - 10), y + 5 + rand() * (step - 10), 4, 4);
          }
          ctx.globalAlpha = 1;
        }
      }
    }
    ctx.strokeStyle = style.pattern === 'terracotta' ? '#6b3e2b' : '#94a3b8';
    ctx.lineWidth = 4;
    if (needBump) {
      bctx.strokeStyle = '#303030';
      bctx.lineWidth = 6;
    }
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
      if (needBump) {
        bctx.beginPath();
        bctx.moveTo(i, 0);
        bctx.lineTo(i, size);
        bctx.moveTo(0, i);
        bctx.lineTo(size, i);
        bctx.stroke();
      }
    }
  } else if (style.pattern === 'carpet') {
    for (let y = 0; y < size; y += 4) {
      for (let x = 0; x < size; x += 4) {
        const n = rand();
        ctx.fillStyle = n > 0.5 ? baseColor : accentColor;
        ctx.globalAlpha = 0.32;
        ctx.fillRect(x, y, 3, 3);

        if (needBump) {
          const bv = Math.floor(110 + n * 90);
          bctx.fillStyle = `rgb(${bv},${bv},${bv})`;
          bctx.fillRect(x, y, 3, 3);
        }
      }
    }
    ctx.globalAlpha = 1;
  } else if (style.pattern === 'stone') {
    ctx.fillStyle = '#5c6470';
    ctx.fillRect(0, 0, size, size);
    if (needBump) {
      bctx.fillStyle = '#282828';
      bctx.fillRect(0, 0, size, size);
    }

    const blocks = [
      [8, 8, 236, 152],
      [256, 8, 248, 236],
      [8, 172, 236, 160],
      [8, 344, 308, 160],
      [256, 256, 248, 76],
      [328, 344, 176, 160],
    ];
    blocks.forEach(([sx, sy, sw, sh], i) => {
      const c = new THREE.Color(i % 2 === 0 ? baseColor : accentColor).offsetHSL(
        0,
        0,
        (rand() - 0.5) * 0.08
      );
      ctx.fillStyle = `#${c.getHexString()}`;
      ctx.fillRect(sx, sy, sw, sh);
      if (needBump) {
        bctx.fillStyle = '#cccccc';
        bctx.fillRect(sx, sy, sw, sh);
      }
      for (let k = 0; k < 35; k++) {
        const px = sx + rand() * sw;
        const py = sy + rand() * sh;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.09)';
        ctx.fillRect(px, py, 6, 4);
        if (needBump) {
          bctx.fillStyle = rand() > 0.5 ? '#e4e4e4' : '#9c9c9c';
          bctx.fillRect(px, py, 6, 4);
        }
      }
    });
  }

  const map = finalizeColorTexture(cMap, maxAniso, 1, 1);
  cacheSet(keyMap, map);
  let bumpMap: THREE.CanvasTexture;
  if (needBump) {
    bumpMap = finalizeDataTexture(cBump, maxAniso, 1, 1);
    cacheSet(keyBump, bumpMap);
  } else {
    bumpMap = textureCache.get(keyBump)!;
  }
  return { map, bumpMap };
}

export function getWallTextureSet(
  style: WallStyle,
  maxAniso: number,
  colorOverride?: string
): PBRTextureSet {
  const baseColor = colorOverride || style.color;
  const trimColor = colorOverride ? deriveAccent(colorOverride, -0.15) : style.trimColor;

  const keyMap = `wall_map_${style.id}_${baseColor}`;
  const keyBump = `wall_bump_${style.pattern}`;
  if (textureCache.has(keyMap) && textureCache.has(keyBump)) {
    return {
      map: textureCache.get(keyMap)!,
      bumpMap: textureCache.get(keyBump)!,
    };
  }

  const trim = keepsTrim(style.pattern) ? style.trimColor : trimColor;
  const own = drawWall(style.pattern, { base: baseColor, accent: trim, rand: seededRand(style.id.length * 977 + 5) }, trim);
  if (own) {
    const map = finalizeColorTexture(own.map, maxAniso);
    const bumpMap = textureCache.get(keyBump) ?? finalizeDataTexture(own.bump, maxAniso);
    cacheSet(keyMap, map);
    cacheSet(keyBump, bumpMap);
    return { map, bumpMap };
  }

  const size = 512;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d')!;

  const needBump = !textureCache.has(keyBump);
  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext('2d')!;

  const rand = seededRand(style.id.length * 137 + 19);

  const grad = ctx.createLinearGradient(0, 0, 0, size);
  const topCol = new THREE.Color(baseColor).offsetHSL(0, 0, 0.03);
  const botCol = new THREE.Color(baseColor).offsetHSL(0, 0, -0.05);
  grad.addColorStop(0, `#${topCol.getHexString()}`);
  grad.addColorStop(0.88, baseColor);
  grad.addColorStop(1, `#${botCol.getHexString()}`);
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, size, size);

  if (needBump) {
    bctx.fillStyle = '#a8a8a8';
    bctx.fillRect(0, 0, size, size);
  }

  if (style.pattern === 'brick') {
    const bh = 42;
    const bw = 104;
    ctx.fillStyle = '#d6cfc4';
    ctx.fillRect(0, 0, size, size);
    if (needBump) {
      bctx.fillStyle = '#303030';
      bctx.fillRect(0, 0, size, size);
    }
    for (let row = 0; row < 13; row++) {
      const y = row * bh;
      const offset = (row % 2) * (bw / 2);
      for (let x = -bw; x < size + bw; x += bw) {
        const brickCol = new THREE.Color(baseColor).offsetHSL(
          (rand() - 0.5) * 0.02,
          0,
          (rand() - 0.5) * 0.1
        );
        ctx.fillStyle = `#${brickCol.getHexString()}`;
        ctx.fillRect(x + offset + 4, y + 4, bw - 8, bh - 8);
        if (needBump) {
          bctx.fillStyle = '#dcdcdc';
          bctx.fillRect(x + offset + 4, y + 4, bw - 8, bh - 8);
        }
      }
    }
  } else if (style.pattern === 'subway') {
    const th = 36;
    const tw = 86;
    ctx.fillStyle = '#cbd5e1';
    ctx.fillRect(0, 0, size, size);
    if (needBump) {
      bctx.fillStyle = '#383838';
      bctx.fillRect(0, 0, size, size);
    }
    for (let row = 0; row < 15; row++) {
      const y = row * th;
      const off = (row % 2) * (tw / 2);
      for (let x = -tw; x < size + tw; x += tw) {
        const c = new THREE.Color(baseColor).offsetHSL(0, 0, (rand() - 0.5) * 0.03);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(x + off + 2.5, y + 2.5, tw - 5, th - 5);
        if (needBump) {
          bctx.fillStyle = '#e5e5e5';
          bctx.fillRect(x + off + 2.5, y + 2.5, tw - 5, th - 5);
        }
      }
    }
  } else if (style.pattern === 'stonewall') {
    ctx.fillStyle = '#57534e';
    ctx.fillRect(0, 0, size, size);
    if (needBump) {
      bctx.fillStyle = '#2a2a2a';
      bctx.fillRect(0, 0, size, size);
    }
    for (let row = 0; row < 10; row++) {
      const y = row * 52;
      let cx = 0;
      while (cx < size) {
        const sw = 68 + Math.floor(rand() * 75);
        const c = new THREE.Color(baseColor).offsetHSL(0, 0, (rand() - 0.5) * 0.14);
        ctx.fillStyle = `#${c.getHexString()}`;
        ctx.fillRect(cx + 3, y + 3, sw - 6, 46);
        if (needBump) {
          bctx.fillStyle = rand() > 0.5 ? '#dadada' : '#bdbdbd';
          bctx.fillRect(cx + 3, y + 3, sw - 6, 46);
        }
        cx += sw;
      }
    }
  } else if (style.pattern === 'stripes') {
    const stripeW = 42;
    const altCol = deriveAccent(baseColor, -0.07);
    for (let x = 0; x < size; x += stripeW * 2) {
      ctx.fillStyle = altCol;
      ctx.fillRect(x, 0, stripeW, size);
      ctx.fillStyle = 'rgba(255,255,255,0.22)';
      ctx.fillRect(x + stripeW - 2, 0, 2, size);
    }
  } else if (style.pattern === 'botanical') {
    const leafCol1 = deriveAccent(baseColor, -0.16);
    const leafCol2 = deriveAccent(baseColor, -0.08);
    for (let i = 0; i < 34; i++) {
      const lx = rand() * size;
      const ly = rand() * (size - 60);
      const ang = (rand() - 0.5) * 2.2;
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(ang);
      ctx.fillStyle = i % 2 === 0 ? leafCol1 : leafCol2;
      ctx.globalAlpha = 0.55;
      ctx.beginPath();
      ctx.ellipse(0, 0, 24, 10, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = 'rgba(255,255,255,0.28)';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.moveTo(-20, 0);
      ctx.lineTo(20, 0);
      ctx.stroke();
      ctx.restore();
    }
    ctx.globalAlpha = 1;
  } else if (style.pattern === 'panel') {
    for (let x = 24; x < size; x += 128) {
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 6;
      ctx.strokeRect(x, 42, 92, 340);
      ctx.strokeStyle = 'rgba(255,255,255,0.22)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 4, 46, 84, 332);

      if (needBump) {
        bctx.strokeStyle = '#ffffff';
        bctx.lineWidth = 8;
        bctx.strokeRect(x, 42, 92, 340);
      }
    }
  } else if (style.pattern === 'wood') {
    for (let x = 0; x < size; x += 48) {
      ctx.strokeStyle = trimColor;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, size);
      ctx.stroke();

      if (needBump) {
        bctx.strokeStyle = '#404040';
        bctx.lineWidth = 4;
        bctx.beginPath();
        bctx.moveTo(x, 0);
        bctx.lineTo(x, size);
        bctx.stroke();
      }
    }
  } else {
    for (let i = 0; i < 600; i++) {
      const rx = rand() * size;
      const ry = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.05)';
      ctx.fillRect(rx, ry, 14, 7);
      if (needBump) {
        bctx.fillStyle = rand() > 0.5 ? '#bababa' : '#969696';
        bctx.fillRect(rx, ry, 10, 6);
      }
    }
  }

  // Sculpted baseboard molding
  ctx.fillStyle = trimColor;
  ctx.fillRect(0, size - 44, size, 44);
  ctx.fillStyle = 'rgba(255,255,255,0.45)';
  ctx.fillRect(0, size - 44, size, 4);
  ctx.fillStyle = 'rgba(0,0,0,0.12)';
  ctx.fillRect(0, size - 48, size, 4);

  if (needBump) {
    bctx.fillStyle = '#f0f0f0';
    bctx.fillRect(0, size - 44, size, 44);
  }

  const map = finalizeColorTexture(cMap, maxAniso, 1, 1);
  cacheSet(keyMap, map);
  let bumpMap: THREE.CanvasTexture;
  if (needBump) {
    bumpMap = finalizeDataTexture(cBump, maxAniso, 1, 1);
    cacheSet(keyBump, bumpMap);
  } else {
    bumpMap = textureCache.get(keyBump)!;
  }
  return { map, bumpMap };
}

export function getFabricBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const key = 'shared_fabric_bump';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#808080';
  ctx.fillRect(0, 0, 128, 128);
  for (let y = 0; y < 128; y += 4) {
    for (let x = 0; x < 128; x += 4) {
      const even = ((x + y) / 4) % 2 === 0;
      ctx.fillStyle = even ? '#c8c8c8' : '#585858';
      ctx.fillRect(x, y, 2, 4);
      ctx.fillStyle = even ? '#686868' : '#b8b8b8';
      ctx.fillRect(x, y, 4, 2);
    }
  }
  const tex = finalizeDataTexture(canvas, maxAniso, 5, 5);
  textureCache.set(key, tex);
  return tex;
}

export function getWoodGrainBumpTexture(maxAniso: number): THREE.CanvasTexture {
  const key = 'shared_wood_bump';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 256;
  const ctx = canvas.getContext('2d')!;
  ctx.fillStyle = '#909090';
  ctx.fillRect(0, 0, 256, 256);
  const rand = seededRand(88);
  for (let i = 0; i < 80; i++) {
    const y = rand() * 256;
    ctx.strokeStyle = rand() > 0.5 ? '#b8b8b8' : '#656565';
    ctx.lineWidth = 1 + rand() * 2.5;
    ctx.beginPath();
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(85, y + (rand() - 0.5) * 14, 170, y + (rand() - 0.5) * 14, 256, y);
    ctx.stroke();
  }
  const tex = finalizeDataTexture(canvas, maxAniso, 2, 2);
  textureCache.set(key, tex);
  return tex;
}

export function getGrassTextureSet(maxAniso: number): PBRTextureSet {
  const keyMap = 'grass_meadow_map_v2';
  const keyBump = 'grass_meadow_bump_v2';
  if (textureCache.has(keyMap) && textureCache.has(keyBump)) {
    return {
      map: textureCache.get(keyMap)!,
      bumpMap: textureCache.get(keyBump)!,
    };
  }

  const size = 512;
  const cMap = document.createElement('canvas');
  cMap.width = size;
  cMap.height = size;
  const ctx = cMap.getContext('2d')!;

  const cBump = document.createElement('canvas');
  cBump.width = size;
  cBump.height = size;
  const bctx = cBump.getContext('2d')!;

  const rand = seededRand(404);
  // Bright sunlit spring-green lawn inspired by crisp isometric life-sim daylight
  ctx.fillStyle = '#7bb938';
  ctx.fillRect(0, 0, size, size);
  bctx.fillStyle = '#747474';
  bctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 110; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const r = 18 + rand() * 48;
    const g = ctx.createRadialGradient(x, y, 2, x, y, r);
    g.addColorStop(0, rand() > 0.45 ? 'rgba(154, 212, 72, 0.42)' : 'rgba(96, 152, 38, 0.32)');
    g.addColorStop(1, 'rgba(123, 185, 56, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  for (let i = 0; i < 3200; i++) {
    const x = rand() * size;
    const y = rand() * size;
    const len = 4 + rand() * 8;
    ctx.strokeStyle = i % 3 === 0 ? '#9ed952' : i % 3 === 1 ? '#619929' : '#89c942';
    ctx.globalAlpha = 0.6;
    ctx.lineWidth = 1.45;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + (rand() - 0.5) * 4, y - len);
    ctx.stroke();

    bctx.strokeStyle = i % 2 === 0 ? '#dfdfdf' : '#4a4a4a';
    bctx.lineWidth = 1.5;
    bctx.beginPath();
    bctx.moveTo(x, y);
    bctx.lineTo(x, y - len);
    bctx.stroke();
  }
  ctx.globalAlpha = 1;

  const map = finalizeColorTexture(cMap, maxAniso, 22, 22);
  const bumpMap = finalizeDataTexture(cBump, maxAniso, 22, 22);
  textureCache.set(keyMap, map);
  textureCache.set(keyBump, bumpMap);
  return { map, bumpMap };
}

export function getSoftShadowTexture(): THREE.CanvasTexture {
  const key = 'soft_contact_shadow';
  if (textureCache.has(key)) return textureCache.get(key)!;

  const canvas = document.createElement('canvas');
  canvas.width = 128;
  canvas.height = 128;
  const ctx = canvas.getContext('2d')!;
  const grad = ctx.createRadialGradient(64, 64, 12, 64, 64, 62);
  // Black: any other colour is not dimmed at night and would shine on a dark floor
  grad.addColorStop(0, 'rgba(0, 0, 0, 0.58)');
  grad.addColorStop(0.55, 'rgba(0, 0, 0, 0.28)');
  grad.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 128, 128);

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  textureCache.set(key, tex);
  return tex;
}

/** A picture on the easel; see three/paintings.ts */
export function getDynamicPaintingTexture(p: PaintingLook, stage: PaintingStage, maxAniso: number): THREE.CanvasTexture {
  const key = `dyn_art_${paintingKey(p, stage)}`;
  const known = textureCache.get(key);
  if (known) return known;
  const tex = finalizeColorTexture(drawPainting(p, stage), maxAniso, 1, 1);
  cacheSet(key, tex);
  return tex;
}

export function getGalleryArtTexture(accentColor: string, maxAniso: number): THREE.CanvasTexture {
  return getDynamicPaintingTexture({ style: 'abstract', skillLevel: 6, seed: accentColor.charCodeAt(1) || 3 }, 5, maxAniso);
}

/**
 * Progressive computer monitor display reflecting software project development progress (0..100%).
 */
export function getDynamicComputerScreenTexture(
  projectType: ProgrammingProjectTypeId | undefined,
  progress: number,
  skillLevel: number,
  maxAniso: number
): THREE.CanvasTexture {
  const pctBucket = progress >= 100 ? 100 : Math.floor(progress / 10) * 10;
  const key = `pc_screen_${projectType ?? 'idle'}_${pctBucket}_${Math.min(10, Math.floor(skillLevel))}`;
  if (textureCache.has(key)) return textureCache.get(key)!;

  const w = 256;
  const h = 152;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d')!;

  // Dark sleek IDE / OS background
  const bg = ctx.createLinearGradient(0, 0, w, h);
  bg.addColorStop(0, '#0b1220');
  bg.addColorStop(1, '#152238');
  ctx.fillStyle = bg;
  ctx.fillRect(0, 0, w, h);

  // Top window title bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(0, 0, w, 18);
  ['#ef4444', '#f59e0b', '#10b981'].forEach((c, i) => {
    ctx.fillStyle = c;
    ctx.beginPath();
    ctx.arc(12 + i * 11, 9, 3.2, 0, Math.PI * 2);
    ctx.fill();
  });

  if (!projectType || progress <= 0) {
    // Calm desktop wallpaper with subtle glowing horizon
    const orb = ctx.createRadialGradient(128, 86, 10, 128, 86, 75);
    orb.addColorStop(0, 'rgba(56, 189, 248, 0.45)');
    orb.addColorStop(1, 'rgba(15, 23, 42, 0)');
    ctx.fillStyle = orb;
    ctx.fillRect(0, 18, w, h - 18);
    ctx.fillStyle = 'rgba(255,255,255,0.22)';
    ctx.fillRect(88, 126, 80, 14);
    const tex = finalizeColorTexture(canvas, maxAniso, 1, 1);
    cacheSet(key, tex);
    return tex;
  }

  const accentByType: Record<ProgrammingProjectTypeId, string> = {
    landing_page: '#38bdf8',
    mobile_app: '#34d399',
    indie_game: '#f472b6',
    ai_assistant: '#a78bfa',
    tech_startup: '#fbbf24',
  };
  const accent = accentByType[projectType];

  // Left sidebar explorer
  ctx.fillStyle = '#0f172a';
  ctx.fillRect(0, 18, 44, h - 18);
  for (let f = 0; f < 6; f++) {
    ctx.fillStyle = f === 1 ? accent : '#334155';
    ctx.fillRect(8, 28 + f * 14, 28, 6);
  }

  // Syntax-highlighted code lines filling up with progress!
  const linesToDraw = Math.max(2, Math.round((Math.min(100, progress) / 100) * 11));
  const syntaxCols = ['#38bdf8', '#a78bfa', '#34d399', '#fbbf24', '#f472b6'];
  for (let i = 0; i < linesToDraw; i++) {
    const ly = 28 + i * 8.5;
    const indent = (i % 3) * 10;
    ctx.fillStyle = syntaxCols[i % syntaxCols.length];
    ctx.fillRect(52 + indent, ly, 24 + ((i * 19) % 28), 4.5);
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(52 + indent + 56, ly, 28 + ((i * 23) % 44), 4.5);
  }

  // Right preview panel showing app UI taking shape
  ctx.fillStyle = '#111827';
  ctx.fillRect(172, 24, 76, 88);
  ctx.strokeStyle = accent;
  ctx.lineWidth = 1.5;
  ctx.strokeRect(172, 24, 76, 88);
  if (progress >= 25) {
    ctx.fillStyle = accent;
    ctx.fillRect(178, 30, 64, 14);
  }
  if (progress >= 55) {
    ctx.fillStyle = '#334155';
    ctx.fillRect(178, 50, 30, 26);
    ctx.fillRect(212, 50, 30, 26);
  }
  if (progress >= 85) {
    ctx.fillStyle = '#10b981';
    ctx.fillRect(178, 82, 64, 22);
  }

  // Bottom build progress bar
  ctx.fillStyle = '#1e293b';
  ctx.fillRect(52, 126, 194, 14);
  ctx.fillStyle = progress >= 100 ? '#10b981' : accent;
  ctx.fillRect(52, 126, Math.round((194 * Math.min(100, progress)) / 100), 14);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 10px monospace';
  ctx.fillText(progress >= 100 ? 'BUILD 100% READY' : `DEV ${Math.round(progress)}%`, 58, 136);

  const tex = finalizeColorTexture(canvas, maxAniso, 1, 1);
  cacheSet(key, tex);
  return tex;
}
