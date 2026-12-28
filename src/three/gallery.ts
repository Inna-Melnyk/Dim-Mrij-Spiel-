import * as THREE from 'three';
import type { EaselPaintingState, PaintingSizeId } from '../types/game';
import { getDynamicPaintingTexture } from './textures';

const SCALE: Record<PaintingSizeId, number> = { small: 0.62, medium: 0.95, large: 1.32 };
/** Eye height, a little lower than the middle of the wall's upper half */
export const PICTURE_Y = 1.5;

export function pictureSize(art: EaselPaintingState): { w: number; h: number } {
  const s = SCALE[art.size ?? 'medium'];
  return { w: 0.62 * s, h: 0.775 * s };
}

/** A framed picture around the origin, looking along +z; its back touches z = 0 */
export function buildFramedPicture(art: EaselPaintingState, maxAniso: number): THREE.Group {
  const g = new THREE.Group();
  const { w, h } = pictureSize(art);
  const best = art.quality === 'masterpiece';
  const rim = best ? 0.05 : 0.032;
  const frame = new THREE.MeshStandardMaterial(
    best
      ? { color: '#d4a94e', roughness: 0.46, metalness: 0.6 }
      : { color: art.quality === 'great' ? '#4a311e' : art.quality === 'nice' ? '#9f7247' : '#e7e1d6', roughness: 0.6 }
  );
  const add = (bw: number, bh: number, x: number, y: number) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(bw, bh, 0.05), frame);
    m.position.set(x, y, 0.025);
    m.castShadow = true;
    g.add(m);
  };
  add(w + rim * 2, rim, 0, h / 2 + rim / 2);
  add(w + rim * 2, rim, 0, -h / 2 - rim / 2);
  add(rim, h, -w / 2 - rim / 2, 0);
  add(rim, h, w / 2 + rim / 2, 0);
  const canvas = new THREE.Mesh(
    new THREE.BoxGeometry(w, h, 0.03),
    new THREE.MeshStandardMaterial({ map: getDynamicPaintingTexture(art, 5, maxAniso), roughness: 0.6, metalness: 0.02 })
  );
  canvas.position.z = 0.02;
  g.add(canvas);
  return g;
}

/** A glowing outline where the picture could go, with an easy-to-hit area around it */
export function buildFreeSpot(art: EaselPaintingState): THREE.Group {
  const g = new THREE.Group();
  const { w, h } = pictureSize(art);
  const glow = new THREE.Mesh(
    new THREE.PlaneGeometry(w, h),
    new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.6, depthWrite: false, toneMapped: false })
  );
  glow.position.z = 0.02;
  const edge = new THREE.Mesh(
    new THREE.PlaneGeometry(w + 0.07, h + 0.07),
    new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0.85, depthWrite: false, toneMapped: false })
  );
  edge.position.z = 0.017;
  glow.renderOrder = 1;
  const touch = new THREE.Mesh(
    new THREE.PlaneGeometry(0.98, 2.2),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false, colorWrite: false })
  );
  touch.position.set(0, 1.15 - PICTURE_Y, 0.015);
  g.add(glow, edge, touch);
  return g;
}
