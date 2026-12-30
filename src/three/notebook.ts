import * as THREE from 'three';
import { addPart, makeStandard } from './models';

const COVERS = ['#e5484d', '#3b82f6', '#16a34a', '#a855f7', '#f59e0b'];

/** A pupil's notebook with a pencil: open while there is homework to do, closed when it is done */
export function buildNotebook(no: number, open: boolean): THREE.Group {
  const g = new THREE.Group();
  const cover = makeStandard(COVERS[no % COVERS.length], 0.6);
  const paper = makeStandard('#fffdf5', 0.9);
  const line = makeStandard('#9db4d6', 0.9);
  const box = (w: number, h: number, d: number) => new THREE.BoxGeometry(w, h, d);
  if (open) {
    addPart(g, box(0.31, 0.007, 0.205), cover, 0, 0.004, 0);
    [-1, 1].forEach((s) => {
      addPart(g, box(0.146, 0.012, 0.19), paper, s * 0.075, 0.012, 0).rotation.z = s * 0.045;
      for (let i = 0; i < 6; i++) addPart(g, box(0.112, 0.002, 0.003), line, s * 0.075, 0.0195, -0.066 + i * 0.026, false).rotation.z = s * 0.045;
    });
  } else {
    addPart(g, box(0.158, 0.014, 0.208), paper, 0.003, 0.012, 0);
    addPart(g, box(0.165, 0.005, 0.215), cover, 0, 0.0215, 0);
    addPart(g, box(0.165, 0.005, 0.215), cover, 0, 0.0025, 0);
    addPart(g, box(0.085, 0.002, 0.05), paper, 0, 0.025, -0.045, false);
  }
  const x = open ? 0.1 : 0.03;
  const pencil = addPart(g, new THREE.CylinderGeometry(0.0055, 0.0055, 0.13, 7), makeStandard('#facc15', 0.5), x, open ? 0.027 : 0.031, 0.045);
  const tip = addPart(g, new THREE.ConeGeometry(0.0055, 0.018, 7), makeStandard('#3f2d1d', 0.7), 0, 0.074, 0);
  pencil.add(tip);
  pencil.rotation.set(Math.PI / 2, 0, 0.5);
  // Easy to meet with a finger
  const touch = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.16, 0.32), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
  touch.position.y = 0.06;
  g.add(touch);
  g.rotation.y = 0.14;
  return g;
}
