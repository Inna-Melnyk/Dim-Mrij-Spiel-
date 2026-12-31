import * as THREE from 'three';
import type { SimCharacter } from '../types/game';
import { buildSimCharacterModel } from './simModel';
import { isRealistic, whenHumansReady } from './humanData';

/** The members of a family standing side by side; tap one to choose, drag to turn them */
export class FamilyStage {
  private readonly renderer: THREE.WebGLRenderer;
  private readonly scene = new THREE.Scene();
  private readonly camera = new THREE.PerspectiveCamera(26, 1, 0.1, 60);
  private readonly people = new Map<string, { key: string; root: THREE.Group; feet: number; head: number; size: number }>();
  private focus: 'body' | 'face' = 'body';
  private shown: SimCharacter[] = [];
  private readonly forget: () => void;
  private readonly ring: THREE.Mesh<THREE.RingGeometry, THREE.MeshBasicMaterial>;
  private readonly floor: THREE.Mesh<THREE.CylinderGeometry, THREE.MeshStandardMaterial>;
  private order: string[] = [];
  private selected = '';
  private turn = 0;
  private width = 1;
  private frame = 0;
  private press: { x: number; turn: number; moved: boolean } | null = null;

  constructor(
    private readonly host: HTMLElement,
    private readonly onPick: (simId: string) => void
  ) {
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.touchAction = 'none';
    host.appendChild(renderer.domElement);
    this.renderer = renderer;

    this.scene.add(new THREE.HemisphereLight('#fff7ed', '#5b7a52', 1.6));
    const sun = new THREE.DirectionalLight('#fff3dc', 2.1);
    sun.position.set(2.5, 5, 4);
    sun.castShadow = true;
    sun.shadow.mapSize.setScalar(1024);
    Object.assign(sun.shadow.camera, { left: -5, right: 5, top: 4, bottom: -4, near: 0.5, far: 14 });
    sun.shadow.normalBias = 0.03;
    this.scene.add(sun);
    this.floor = new THREE.Mesh(
      new THREE.CylinderGeometry(1, 1.02, 0.12, 64),
      new THREE.MeshStandardMaterial({ color: '#cfe0b4', roughness: 0.9 })
    );
    this.floor.position.y = -0.06;
    this.floor.receiveShadow = true;
    this.scene.add(this.floor);
    this.ring = new THREE.Mesh(
      new THREE.RingGeometry(0.34, 0.4, 48),
      new THREE.MeshBasicMaterial({ color: '#16a34a', transparent: true, opacity: 0.9 })
    );
    this.ring.rotation.x = -Math.PI / 2;
    this.ring.position.y = 0.012;
    this.scene.add(this.ring);

    const el = renderer.domElement;
    el.addEventListener('pointerdown', this.onDown);
    el.addEventListener('pointermove', this.onMove);
    el.addEventListener('pointerup', this.onUp);
    el.addEventListener('pointercancel', this.onCancel);
    this.observer = new ResizeObserver(() => this.draw());
    this.observer.observe(host);
    this.forget = whenHumansReady(() => {
      if (this.shown.length) this.setPeople(this.shown, this.selected);
    });
  }
  private readonly observer: ResizeObserver;

  setPeople(sims: SimCharacter[], selected: string): void {
    this.shown = sims;
    this.order = sims.map((s) => s.id);
    this.selected = selected;
    for (const [id, p] of this.people) if (!this.order.includes(id)) this.drop(id, p.root);
    for (const sim of sims) {
      const key = JSON.stringify(sim.appearance) + isRealistic(sim.appearance);
      const old = this.people.get(sim.id);
      if (old?.key === key) continue;
      if (old) this.drop(sim.id, old.root);
      const rig = buildSimCharacterModel(sim.appearance, 4);
      rig.marker.visible = false;
      rig.root.traverse((o) => {
        if (o instanceof THREE.Mesh) o.castShadow = true;
      });
      const root = new THREE.Group();
      root.add(rig.root);
      this.scene.add(root);
      root.updateMatrixWorld(true);
      const feet = new THREE.Box3().setFromObject(rig.root).min.y;
      const tall = rig.bodyGroup.scale.y;
      const head = (rig.portrait ? rig.portrait.y * tall : rig.headGroup.getWorldPosition(new THREE.Vector3()).y) - feet;
      const size = rig.portrait ? rig.portrait.size * tall : rig.headGroup.getWorldScale(new THREE.Vector3()).y;
      this.people.set(sim.id, { key, root, feet, head, size });
    }
    this.draw();
  }

  /** The whole family, or the face of the chosen one */
  setFocus(focus: 'body' | 'face'): void {
    if (focus === this.focus) return;
    this.focus = focus;
    this.draw();
  }

  dispose(): void {
    cancelAnimationFrame(this.frame);
    this.forget();
    this.observer.disconnect();
    for (const [id, p] of this.people) this.drop(id, p.root);
    this.floor.geometry.dispose();
    this.floor.material.dispose();
    this.ring.geometry.dispose();
    this.ring.material.dispose();
    this.renderer.dispose();
    this.renderer.forceContextLoss();
    this.renderer.domElement.remove();
  }

  private drop(id: string, root: THREE.Group): void {
    this.scene.remove(root);
    root.traverse((o) => {
      if (!(o instanceof THREE.Mesh)) return;
      o.geometry.dispose();
      for (const m of [o.material].flat() as THREE.Material[]) m.dispose();
    });
    this.people.delete(id);
  }

  /** Nothing moves by itself, so one frame is drawn after every change */
  private draw(): void {
    cancelAnimationFrame(this.frame);
    this.frame = requestAnimationFrame(() => {
      const w = this.host.clientWidth;
      const h = this.host.clientHeight;
      if (!w || !h) return;
      const step = 0.95;
      const n = this.order.length;
      this.width = n === 1 ? 1.1 : Math.max(2, n * step + 0.5);
      this.order.forEach((id, i) => {
        const p = this.people.get(id)!;
        const x = (i - (n - 1) / 2) * step;
        p.root.position.set(x, -p.feet, 0);
        p.root.rotation.y = this.turn;
        if (id === this.selected) this.ring.position.set(x, 0.012, 0);
      });
      this.floor.scale.set(this.width / 2 + 0.25, 1, 1);
      this.renderer.setSize(w, h);
      this.camera.aspect = w / h;
      const half = Math.tan(THREE.MathUtils.degToRad(this.camera.fov / 2));
      const dist = Math.max((n === 1 ? 2.05 : 2.5) / 2 / half, (this.width + (n === 1 ? 0 : 0.4)) / 2 / half / this.camera.aspect);
      const chosen = this.people.get(this.selected);
      if (this.focus === 'face' && chosen) {
        const x = chosen.root.position.x;
        const y = chosen.head - 0.03 * chosen.size;
        // Room for the longest hair and the shoulders, in tall and in wide frames
        const far = (0.36 * chosen.size) / half / Math.min(1, this.camera.aspect);
        this.camera.position.set(x + far * 0.12, y + far * 0.05, far + 0.1);
        this.camera.lookAt(x, y, 0);
      } else {
        this.camera.position.set(0, 1.25, dist + 0.4);
        this.camera.lookAt(0, 0.92, 0);
      }
      this.camera.updateProjectionMatrix();
      this.renderer.render(this.scene, this.camera);
    });
  }

  private readonly onDown = (e: PointerEvent): void => {
    this.press = { x: e.clientX, turn: this.turn, moved: false };
    this.renderer.domElement.setPointerCapture(e.pointerId);
  };

  private readonly onMove = (e: PointerEvent): void => {
    if (!this.press) return;
    const dx = e.clientX - this.press.x;
    if (!this.press.moved && Math.abs(dx) < 8) return;
    this.press.moved = true;
    this.turn = this.press.turn + dx * 0.012;
    this.draw();
  };

  private readonly onUp = (e: PointerEvent): void => {
    const p = this.press;
    this.press = null;
    if (!p || p.moved || this.order.length === 0) return;
    // The nearest person across the screen: easier to hit than the body itself
    const r = this.renderer.domElement.getBoundingClientRect();
    const px = ((e.clientX - r.left) / r.width) * 2 - 1;
    const v = new THREE.Vector3();
    const near = [...this.order].sort((a, b) => {
      const at = (id: string) => Math.abs(v.copy(this.people.get(id)!.root.position).project(this.camera).x - px);
      return at(a) - at(b);
    });
    this.onPick(near[0]);
  };

  private readonly onCancel = (): void => {
    this.press = null;
  };
}
