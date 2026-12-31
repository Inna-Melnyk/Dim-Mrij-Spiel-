import * as THREE from 'three';
import { SimAppearance } from '../types/game';
import { buildSimCharacterModel } from './simModel';
import { isRealistic } from './humanData';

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

/** Face for the panels; hair and the whole figure for the wardrobe */
export type PortraitView = 'face' | 'hair' | 'body';

export function portraitKey(appearance: SimAppearance, view: PortraitView = 'face'): string {
  return view + isRealistic(appearance) + JSON.stringify({ ...appearance, outfits: undefined });
}

function renderPortrait(appearance: SimAppearance, view: PortraitView): string | null {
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
  rig.marker.visible = false;
  scene.add(rig.root);
  rig.root.updateMatrixWorld(true);

  const head = new THREE.Vector3();
  rig.headGroup.getWorldPosition(head);
  let scale = rig.headGroup.getWorldScale(new THREE.Vector3()).y;
  if (rig.portrait) {
    head.set(0, rig.portrait.y * rig.bodyGroup.scale.y, 0.02);
    scale = rig.portrait.size * rig.bodyGroup.scale.y;
  }
  const camera = new THREE.PerspectiveCamera(24, 1, 0.05, 20);
  if (view !== 'face') rig.root.rotation.y = view === 'hair' ? 0.5 : 0.3;
  const target = head.clone().add(new THREE.Vector3(0, -0.06 * scale, 0));
  camera.position.copy(target).add(new THREE.Vector3(0.16 * scale, 0.05 * scale, 1.25 * scale));
  camera.lookAt(target);
  if (view === 'hair') {
    target.y = head.y - 0.07 * scale;
    camera.position.set(target.x, target.y + 0.1 * scale, target.z + 1.5 * scale);
    camera.lookAt(target);
  } else if (view === 'body') {
    const tall = head.y + 0.2 * scale;
    camera.position.set(0, tall * 0.56, tall * 2.5);
    camera.lookAt(0, tall * 0.49, 0);
  }

  r.setClearColor(0x000000, 0);
  r.render(scene, camera);
  const url = r.domElement.toDataURL('image/png');
  disposeTree(rig.root);
  return url;
}

/** Returns a cached portrait, or renders it on the next idle moment. `null` = no WebGL available. */
export function requestPortrait(appearance: SimAppearance, done: (url: string | null) => void, view: PortraitView = 'face'): () => void {
  const k = portraitKey(appearance, view);
  // Nobody waiting any more: the picture is not drawn at all
  const forget = () => {
    const left = pending.get(k)?.filter((cb) => cb !== done);
    if (left) pending.set(k, left);
  };
  const hit = cache.get(k);
  if (hit) {
    done(hit);
    return () => {};
  }
  const waiting = pending.get(k);
  if (waiting) {
    waiting.push(done);
    return forget;
  }
  pending.set(k, [done]);
  queue = queue.then(
    () =>
      new Promise<void>((resolve) => {
        window.setTimeout(() => {
          if (!pending.get(k)?.length) {
            pending.delete(k);
            resolve();
            return;
          }
          let url: string | null = null;
          try {
            url = renderPortrait(appearance, view);
          } catch {
            url = null;
          }
          if (url) {
            if (cache.size > 300) cache.delete(cache.keys().next().value!);
            cache.set(k, url);
          }
          (pending.get(k) ?? []).forEach((cb) => cb(url));
          pending.delete(k);
          resolve();
        }, 16);
      })
  );
  return forget;
}

export function getCachedPortrait(appearance: SimAppearance, view: PortraitView = 'face'): string | undefined {
  return cache.get(portraitKey(appearance, view));
}
