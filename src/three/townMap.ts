import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import type { TownDecor } from '../types/game';
import { buildTownBase, buildTownDecor, buildTownLots, TownLotView } from './townScene';
import { TwoFingers, type Finger } from './twoFingers';

export interface TownMapEvents {
  /** The view moved: pins have to follow */
  onView: () => void;
  /** Tap on the ground, with the thing standing there, if any */
  onTap: (x: number, z: number, decorId: string | null, clientX: number, clientY: number) => void;
  /** Whether a drag that starts on this thing moves it instead of the map */
  canDrag: (decorId: string) => boolean;
  /** Something is being dragged; answers whether it could stand here */
  onDrag: (decorId: string, x: number, z: number) => boolean;
  onDrop: (decorId: string, x: number, z: number) => void;
}

const DECOR_HEIGHT: Record<TownDecor['kind'], number> = {
  tree: 1.9,
  autumn: 1.9,
  pine: 1.8,
  bush: 0.4,
  flowers: 0.3,
  bench: 0.6,
  lamp: 1.6,
};

function disposeTree(root: THREE.Object3D): void {
  root.traverse((o) => {
    if (!(o instanceof THREE.Mesh)) return;
    if (o instanceof THREE.InstancedMesh) o.dispose();
    o.geometry.dispose();
    const m = o.material as THREE.MeshStandardMaterial;
    m.map?.dispose();
    m.dispose();
  });
}

/** The 3D map of the town. It is a still picture until touched, so it draws only when something changed. */
export class TownMap {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera: THREE.PerspectiveCamera;
  private readonly controls: OrbitControls;
  private readonly env: THREE.Texture;
  private readonly sky: THREE.CanvasTexture;
  private readonly marker: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private lots: THREE.Group | null = null;
  private decorGroup: THREE.Group | null = null;
  private ghost: THREE.Group | null = null;
  private decor: TownDecor[] = [];
  private shift = { x: 0, y: 0 };
  private dirty = true;
  private frame = 0;
  private press: { id: number; x: number; y: number; moved: boolean; drag: TownDecor | null; dx: number; dz: number } | null =
    null;
  private touches = 0;
  private readonly fingers = new Map<number, Finger>();
  private two: TwoFingers | null = null;
  private twoMoved = false;

  constructor(
    private readonly host: HTMLElement,
    private readonly events: TownMapEvents
  ) {
    const w = host.clientWidth || window.innerWidth;
    const h = host.clientHeight || window.innerHeight;
    const touch = window.matchMedia?.('(pointer: coarse)').matches ?? false;
    const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, touch ? 1.75 : 2));
    renderer.setSize(w, h);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    // Nothing moves by itself, so shadows are drawn again only after a change
    renderer.shadowMap.autoUpdate = false;
    renderer.shadowMap.needsUpdate = true;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    host.appendChild(renderer.domElement);
    renderer.domElement.style.touchAction = 'none';
    this.renderer = renderer;

    const canvas = document.createElement('canvas');
    canvas.width = 4;
    canvas.height = 256;
    const ctx = canvas.getContext('2d')!;
    const grad = ctx.createLinearGradient(0, 0, 0, 256);
    grad.addColorStop(0, '#5fa6d8');
    grad.addColorStop(0.32, '#b9dbea');
    grad.addColorStop(1, '#d9eaf0');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 4, 256);
    this.sky = new THREE.CanvasTexture(canvas);
    this.sky.colorSpace = THREE.SRGBColorSpace;
    this.scene.background = this.sky;
    this.scene.fog = new THREE.Fog('#c3dbe6', 120, 420);

    const pmrem = new THREE.PMREMGenerator(renderer);
    this.env = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
    pmrem.dispose();
    this.scene.environment = this.env;
    this.scene.environmentIntensity = 0.35;
    this.scene.add(new THREE.HemisphereLight('#dcecff', '#7da548', 0.8));
    const sun = new THREE.DirectionalLight('#ffedcb', 2.1);
    sun.position.set(-30, 70, 62);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(touch ? 2048 : 4096);
    Object.assign(sun.shadow.camera, { left: -72, right: 62, top: 60, bottom: -52, near: 5, far: 200 });
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.06;
    this.scene.add(sun);
    this.scene.add(buildTownBase());

    this.marker = new THREE.Mesh(
      new THREE.RingGeometry(0.95, 1.25, 40),
      new THREE.MeshBasicMaterial({ color: '#22c55e', transparent: true, opacity: 0.95, depthTest: false })
    );
    this.marker.rotation.x = -Math.PI / 2;
    this.marker.position.y = 0.25;
    this.marker.renderOrder = 5;
    this.marker.visible = false;
    this.scene.add(this.marker);

    const narrow = w < 700;
    this.camera = new THREE.PerspectiveCamera(narrow ? 46 : 34, w / h, 1, 700);
    this.camera.position.set(...((narrow ? [62, 58, 66] : [83, 49, 84]) as [number, number, number]));
    const controls = new OrbitControls(this.camera, renderer.domElement);
    controls.target.set(...((narrow ? [4, 0, 6] : [9, 8.5, 0]) as [number, number, number]));
    controls.enableDamping = true;
    controls.dampingFactor = 0.09;
    controls.screenSpacePanning = false;
    controls.mouseButtons = { LEFT: THREE.MOUSE.PAN, MIDDLE: THREE.MOUSE.DOLLY, RIGHT: THREE.MOUSE.ROTATE };
    controls.touches = { ONE: THREE.TOUCH.PAN, TWO: null };
    controls.minDistance = 30;
    controls.maxDistance = 130;
    controls.minPolarAngle = 0.35;
    controls.maxPolarAngle = 1.24;
    // The town is built to be seen from the lake
    controls.minAzimuthAngle = -0.35;
    controls.maxAzimuthAngle = 1.6;
    controls.addEventListener('change', () => {
      const t = controls.target;
      const x = THREE.MathUtils.clamp(t.x, -52, 46);
      const z = THREE.MathUtils.clamp(t.z, -28, 28);
      this.camera.position.x += x - t.x;
      this.camera.position.z += z - t.z;
      t.x = x;
      t.z = z;
      this.dirty = true;
    });
    controls.update();
    this.controls = controls;

    const el = renderer.domElement;
    // Capture: a drag of a thing has to win over the map controls
    el.addEventListener('pointerdown', this.onDown, true);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointercancel', this.onCancel);
    window.addEventListener('resize', this.onResize);
    this.frame = requestAnimationFrame(this.loop);
  }

  setLots(views: TownLotView[]): void {
    this.lots = this.swap(this.lots, buildTownLots(views));
  }

  setDecor(items: TownDecor[]): void {
    this.decor = items;
    this.dropGhost();
    this.decorGroup = this.swap(this.decorGroup, buildTownDecor(items));
  }

  /** Ring around the chosen thing */
  setMarker(spot: { x: number; z: number } | null, ok = true): void {
    this.marker.visible = Boolean(spot);
    if (spot) this.marker.position.set(spot.x, 0.25, spot.z);
    this.marker.material.color.set(ok ? '#22c55e' : '#ef4444');
    this.dirty = true;
  }

  /** Moves the middle of the picture out from under a side panel (in pixels) */
  setShift(x: number, y: number): void {
    this.shift = { x, y };
    this.applyShift();
  }

  /** Where a point of the map is on screen, or null when it is out of sight */
  project(x: number, y: number, z: number): { x: number; y: number } | null {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    if (v.z > 1 || Math.abs(v.x) > 1.15 || Math.abs(v.y) > 1.15) return null;
    return { x: ((v.x + 1) / 2) * this.host.clientWidth, y: ((1 - v.y) / 2) * this.host.clientHeight };
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    const el = this.renderer.domElement;
    el.removeEventListener('pointerdown', this.onDown, true);
    el.removeEventListener('pointermove', this.onMove);
    el.removeEventListener('pointerup', this.onUp);
    el.removeEventListener('pointercancel', this.onCancel);
    window.removeEventListener('resize', this.onResize);
    this.controls.dispose();
    this.env.dispose();
    this.sky.dispose();
    disposeTree(this.scene);
    this.renderer.dispose();
    // Safari keeps only a few WebGL contexts alive, so this one is given back at once
    this.renderer.forceContextLoss();
    el.remove();
  }

  private swap(old: THREE.Group | null, next: THREE.Group): THREE.Group {
    if (old) {
      this.scene.remove(old);
      disposeTree(old);
    }
    this.scene.add(next);
    this.renderer.shadowMap.needsUpdate = true;
    this.dirty = true;
    return next;
  }

  private dropGhost(): void {
    if (!this.ghost) return;
    this.scene.remove(this.ghost);
    disposeTree(this.ghost);
    this.ghost = null;
    this.dirty = true;
  }

  private applyShift(): void {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (this.shift.x || this.shift.y) this.camera.setViewOffset(w, h, this.shift.x, this.shift.y, w, h);
    else this.camera.clearViewOffset();
    this.camera.updateProjectionMatrix();
    this.dirty = true;
  }

  private readonly loop = (): void => {
    this.frame = requestAnimationFrame(this.loop);
    this.moveByTwo();
    this.controls.update();
    if (!this.dirty) return;
    this.dirty = false;
    this.renderer.render(this.scene, this.camera);
    this.events.onView();
  };

  private readonly onResize = (): void => {
    const w = this.host.clientWidth;
    const h = this.host.clientHeight;
    if (!w || !h) return;
    this.camera.aspect = w / h;
    this.renderer.setSize(w, h);
    this.applyShift();
  };

  private ground(e: PointerEvent): THREE.Vector3 | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    const ndc = new THREE.Vector2(((e.clientX - r.left) / r.width) * 2 - 1, 1 - ((e.clientY - r.top) / r.height) * 2);
    const ray = new THREE.Raycaster();
    ray.setFromCamera(ndc, this.camera);
    return ray.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), new THREE.Vector3());
  }

  /** The nearest thing under the finger, measured on screen: tall trees are hit by their crown */
  private pick(e: PointerEvent): TownDecor | null {
    const r = this.renderer.domElement.getBoundingClientRect();
    let best: TownDecor | null = null;
    let bestDist = 30;
    for (const d of this.decor) {
      const at = this.project(d.x, DECOR_HEIGHT[d.kind] * (d.size ?? 0.8), d.z);
      if (!at) continue;
      const dist = Math.hypot(at.x - (e.clientX - r.left), at.y - (e.clientY - r.top));
      if (dist < bestDist) {
        bestDist = dist;
        best = d;
      }
    }
    return best;
  }

  private readonly onDown = (e: PointerEvent): void => {
    // A finger whose lifting never got here would turn every next one into a second finger
    if (e.pointerType === 'touch' && e.isPrimary && this.touches > 0) {
      this.touches = 0;
      this.fingers.clear();
      this.press = null;
      this.controls.enabled = true;
      this.controls.disconnect();
      this.controls.connect(this.renderer.domElement);
    }
    this.touches++;
    if (e.pointerType === 'touch') {
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.startTwo();
    }
    if (this.touches > 1 || (e.pointerType === 'mouse' && e.button !== 0)) {
      if (this.press) this.press.moved = true;
      return;
    }
    const hit = this.pick(e);
    const drag = hit && this.events.canDrag(hit.id) ? hit : null;
    const at = drag && this.ground(e);
    this.press = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      moved: false,
      drag,
      dx: at ? drag!.x - at.x : 0,
      dz: at ? drag!.z - at.z : 0,
    };
    if (drag) {
      this.controls.enabled = false;
      this.renderer.domElement.setPointerCapture(e.pointerId);
    }
  };

  private startTwo(): void {
    const [a, b] = [...this.fingers.values()];
    this.two = a && b && !this.press?.drag ? new TwoFingers(a, b) : null;
  }

  private moveByTwo(): void {
    if (!this.twoMoved) return;
    this.twoMoved = false;
    const [a, b] = [...this.fingers.values()];
    if (a && b) this.two?.move(a, b, this.camera, this.controls);
  }

  private lift(e: PointerEvent): void {
    this.touches = Math.max(0, this.touches - 1);
    this.moveByTwo();
    if (this.fingers.delete(e.pointerId)) this.startTwo();
  }

  private readonly onMove = (e: PointerEvent): void => {
    if (this.fingers.has(e.pointerId)) {
      this.fingers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      this.twoMoved = this.two !== null;
    }
    const p = this.press;
    if (!p || p.id !== e.pointerId) return;
    if (!p.moved && Math.hypot(e.clientX - p.x, e.clientY - p.y) < 9) return;
    if (!p.moved && p.drag) {
      const { id } = p.drag;
      this.decorGroup = this.swap(this.decorGroup, buildTownDecor(this.decor.filter((d) => d.id !== id)));
      this.ghost = buildTownDecor([{ ...p.drag, x: 0, z: 0 }]);
      this.scene.add(this.ghost);
    }
    p.moved = true;
    if (!p.drag) return;
    const at = this.ground(e);
    if (!at) return;
    const x = at.x + p.dx;
    const z = at.z + p.dz;
    this.ghost?.position.set(x, 0, z);
    this.setMarker({ x, z }, this.events.onDrag(p.drag.id, x, z));
  };

  private readonly onUp = (e: PointerEvent): void => {
    this.lift(e);
    const p = this.press;
    if (!p || p.id !== e.pointerId) return;
    this.press = null;
    this.controls.enabled = true;
    const at = this.ground(e);
    if (p.moved) {
      if (!p.drag) return;
      this.dropGhost();
      if (at) this.events.onDrop(p.drag.id, at.x + p.dx, at.z + p.dz);
      return;
    }
    if (at) this.events.onTap(at.x, at.z, (p.drag ?? this.pick(e))?.id ?? null, e.clientX, e.clientY);
  };

  private readonly onCancel = (e: PointerEvent): void => {
    this.lift(e);
    if (this.press?.id !== e.pointerId) return;
    const { drag, moved } = this.press;
    this.press = null;
    this.controls.enabled = true;
    if (drag && moved) this.events.onDrop(drag.id, drag.x, drag.z);
  };
}
