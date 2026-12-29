import * as THREE from 'three';
import { buildFind } from './finds';
import { buildFurnitureModel } from './models';

/**
 * Small catalog pictures rendered from the real 3D furniture models (three-quarter view),
 * cached per item and colour. One offscreen renderer is shared; work is queued so the UI stays smooth.
 */
const SIZE = 128;
const cache = new Map<string, string>();
const pending = new Map<string, Array<(url: string | null) => void>>();
let renderer: THREE.WebGLRenderer | null = null;
let failed = false;
let queue: Promise<void> = Promise.resolve();

function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer || failed) return renderer;
  try {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;
  } catch {
    failed = true;
    renderer = null;
  }
  return renderer;
}

function dispose(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => m?.dispose());
  });
}

const keyOf = (catalogId: string, color: string) => `${catalogId}|${color.toLowerCase()}`;

function render(catalogId: string, color: string): string | null {
  const r = getRenderer();
  if (!r) return null;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#ffffff', '#475569', 1.7));
  const key = new THREE.DirectionalLight('#ffffff', 2.2);
  key.position.set(2.5, 4, 3);
  scene.add(key);

  const isFind = catalogId.startsWith('find:');
  const model = isFind ? buildFind(catalogId.slice(5)) : buildFurnitureModel(catalogId, color, 1);
  // Butterflies are seen from above
  if (model.userData.wings) model.rotation.set(0.75, 0.6, 0);
  // Hit boxes and invisible helpers must not affect framing
  const box = new THREE.Box3();
  model.updateMatrixWorld(true);
  model.traverse((o) => {
    const m = o as THREE.Mesh;
    if (!m.isMesh || !m.visible || m.userData.isHitBox) return;
    const mat = (Array.isArray(m.material) ? m.material[0] : m.material) as THREE.Material | undefined;
    if (mat && (mat.visible === false || (mat.transparent && mat.opacity < 0.05))) return;
    box.expandByObject(m);
  });
  if (box.isEmpty()) box.setFromObject(model);
  scene.add(model);

  const center = box.getCenter(new THREE.Vector3());
  const sphere = box.getBoundingSphere(new THREE.Sphere());
  const radius = Math.max(isFind ? 0.08 : 0.3, sphere.radius);
  const cam = new THREE.OrthographicCamera(-radius, radius, radius, -radius, 0.01, 50);
  const dir = new THREE.Vector3(1, 0.85, 1.25).normalize();
  cam.position.copy(center).addScaledVector(dir, radius * 4);
  cam.lookAt(center);
  cam.zoom = 1.08;
  cam.updateProjectionMatrix();

  r.setClearColor(0x000000, 0);
  r.render(scene, cam);
  const url = r.domElement.toDataURL('image/png');
  dispose(model);
  return url;
}

export function getCachedThumb(catalogId: string, color: string): string | undefined {
  return cache.get(keyOf(catalogId, color));
}

/** Returns a cached picture or renders it on the next idle moment. `null` = WebGL unavailable. */
export function requestThumb(catalogId: string, color: string, done: (url: string | null) => void): void {
  const k = keyOf(catalogId, color);
  const hit = cache.get(k);
  if (hit) {
    done(hit);
    return;
  }
  const waiting = pending.get(k);
  if (waiting) {
    waiting.push(done);
    return;
  }
  pending.set(k, [done]);
  queue = queue.then(
    () =>
      new Promise<void>((resolve) => {
        window.setTimeout(() => {
          let url: string | null = null;
          try {
            url = render(catalogId, color);
          } catch {
            url = null;
          }
          if (url) cache.set(k, url);
          (pending.get(k) ?? []).forEach((cb) => cb(url));
          pending.delete(k);
          resolve();
        }, 0);
      })
  );
}
