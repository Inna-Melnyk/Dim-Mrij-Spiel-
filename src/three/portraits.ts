import * as THREE from 'three';
import { SimAppearance } from '../types/game';
import { buildSimCharacterModel } from './models';

/**
 * Renders head-and-shoulders portraits of the real 3D Sim models into small PNG images.
 * One small offscreen renderer is shared; results are cached per appearance.
 */
const SIZE = 192;
const cache = new Map<string, string>();
const pending = new Map<string, Array<(url: string | null) => void>>();
let renderer: THREE.WebGLRenderer | null = null;
let rendererFailed = false;
let queue: Promise<void> = Promise.resolve();

function getRenderer(): THREE.WebGLRenderer | null {
  if (renderer || rendererFailed) return renderer;
  try {
    const canvas = document.createElement('canvas');
    renderer = new THREE.WebGLRenderer({ canvas, alpha: true, antialias: true, preserveDrawingBuffer: true });
    renderer.setPixelRatio(1);
    renderer.setSize(SIZE, SIZE, false);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
  } catch {
    rendererFailed = true;
    renderer = null;
  }
  return renderer;
}

function disposeTree(obj: THREE.Object3D) {
  obj.traverse((child) => {
    const mesh = child as THREE.Mesh;
    if (!mesh.isMesh) return;
    mesh.geometry?.dispose();
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    mats.forEach((m) => m?.dispose());
  });
}

export function portraitKey(appearance: SimAppearance): string {
  return JSON.stringify(appearance);
}

function renderPortrait(appearance: SimAppearance): string | null {
  const r = getRenderer();
  if (!r) return null;
  const scene = new THREE.Scene();
  scene.add(new THREE.HemisphereLight('#fff7ed', '#334155', 1.5));
  const key = new THREE.DirectionalLight('#ffffff', 2.1);
  key.position.set(1.2, 2.6, 2.4);
  scene.add(key);
  const rim = new THREE.DirectionalLight('#bae6fd', 0.9);
  rim.position.set(-2, 2, -1.5);
  scene.add(rim);

  const rig = buildSimCharacterModel(appearance, 2);
  rig.plumbob.visible = false;
  scene.add(rig.root);
  rig.root.updateMatrixWorld(true);

  const head = new THREE.Vector3();
  rig.headGroup.getWorldPosition(head);
  const scale = rig.headGroup.getWorldScale(new THREE.Vector3()).y;
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  const target = head.clone().add(new THREE.Vector3(0, -0.06 * scale, 0));
  camera.position.copy(target).add(new THREE.Vector3(0.16 * scale, 0.05 * scale, 1.25 * scale));
  camera.lookAt(target);

  r.setClearColor(0x000000, 0);
  r.render(scene, camera);
  const url = r.domElement.toDataURL('image/png');
  disposeTree(rig.root);
  return url;
}

/** Returns a cached portrait, or renders it on the next idle moment. `null` = no WebGL available. */
export function requestPortrait(appearance: SimAppearance, done: (url: string | null) => void): void {
  const k = portraitKey(appearance);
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
            url = renderPortrait(appearance);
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

export function getCachedPortrait(appearance: SimAppearance): string | undefined {
  return cache.get(portraitKey(appearance));
}
