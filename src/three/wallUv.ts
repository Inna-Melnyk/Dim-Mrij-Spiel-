import * as THREE from 'three';

const FULL_HEIGHT = 2.4;
const FULL_LENGTH = 1.06;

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
        uv.setY(i, v);
        continue;
      }
      const u = (along + (isH ? pos.getX(i) : pos.getZ(i)) - mid) / FULL_LENGTH;
      uv.setXY(i, 0.5 + u * Math.sign(facing), v);
    }
  }
}
