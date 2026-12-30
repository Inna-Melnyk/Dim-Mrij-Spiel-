import * as THREE from 'three';

const FULL_HEIGHT = 2.4;
const FULL_LENGTH = 1;
const HALF_THICK = 0.075;

/**
 * How far a wall section reaches past its cell at either end (negative: it stops short), so that no two sections
 * are ever in the same place: in a line they meet edge to edge, a wall that runs into another stops at its face,
 * and a corner belongs to the horizontal one.
 */
export function wallEnds(ids: { has(id: string): boolean }, seg: { x: number; z: number; orientation: 'h' | 'v' }): [number, number] {
  const at = (vx: number, vz: number, back: string): number => {
    const isH = seg.orientation === 'h';
    const line = ids.has(back);
    const cross = isH ? [`v_${vx}_${vz}`, `v_${vx}_${vz - 1}`] : [`h_${vx}_${vz}`, `h_${vx - 1}_${vz}`];
    const n = cross.filter((id) => ids.has(id)).length;
    if (line) return n === 2 && !isH ? -HALF_THICK : 0;
    if (n === 2) return -HALF_THICK;
    return n === 1 ? (isH ? HALF_THICK : -HALF_THICK) : 0;
  };
  return seg.orientation === 'h'
    ? [at(seg.x, seg.z, `h_${seg.x - 1}_${seg.z}`), at(seg.x + 1, seg.z, `h_${seg.x + 1}_${seg.z}`)]
    : [at(seg.x, seg.z, `v_${seg.x}_${seg.z - 1}`), at(seg.x, seg.z + 1, `v_${seg.x}_${seg.z + 1}`)];
}

/** Pieces of a wall around doors and windows show their part of its pattern, not all of it squeezed */
export function fitWallPattern(walls: THREE.Object3D): void {
  for (const mesh of walls.children) {
    if (!(mesh instanceof THREE.Mesh) || !mesh.userData.wallSegId || !Array.isArray(mesh.material)) continue;
    const { position: pos, normal, uv } = mesh.geometry.attributes;
    if (!uv || !normal || pos.count !== 24) continue;
    const isH = String(mesh.userData.wallSegId).startsWith('h_');
    const along = isH ? mesh.position.x : mesh.position.z;
    const mid = Math.floor(along) + 0.5;
    for (let i = 0; i < pos.count; i++) {
      if (Math.abs(normal.getY(i)) > 0.5) continue;
      const v = (mesh.position.y + pos.getY(i)) / FULL_HEIGHT;
      const facing = isH ? normal.getZ(i) : -normal.getX(i);
      if (Math.abs(facing) < 0.5) {
        // The end of a wall carries on the pattern of the wall round the corner
        const across = isH ? mesh.position.z + pos.getZ(i) : mesh.position.x + pos.getX(i);
        uv.setXY(i, across * Math.sign(isH ? -normal.getX(i) : normal.getZ(i)), v);
        continue;
      }
      const u = (along + (isH ? pos.getX(i) : pos.getZ(i)) - mid) / FULL_LENGTH;
      uv.setXY(i, 0.5 + u * Math.sign(facing), v);
    }
  }
}
