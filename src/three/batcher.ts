import * as THREE from 'three';

/**
 * Draws the still part of the scene in a few dozen strokes instead of thousands.
 *
 * Every leg of a table is a mesh of its own, and a tablet spends its frame on asking for them one by one. Here
 * meshes that keep still are copied into large shared ones, sorted by the kind of their material; what differs
 * between materials of one kind (colour, roughness, metalness, varnish) goes into the vertices. The mesh itself stays
 * where it is for tapping and for the code that moves it, only on a layer the camera does not see.
 *
 * What walks (people, cars) is copied too, but as it was made: a texture tells the graphics card every frame where
 * each piece is now, the same way bones move a skin.
 *
 * Nothing has to announce a change: each frame every mesh is compared with what was copied, and one that moved,
 * turned a lamp on or got another colour leaves the shared mesh at once and is drawn by itself until it rests again.
 */

/** Meshes on this layer are drawn through a shared one; ray casters have to look at it too */
export const BAKED_LAYER = 2;

const MIN_REST_MS = 350;
const MAX_REST_MS = 40_000;
/** How long one frame may spend on copying */
const BUDGET_MS = 2.5;
/** So many moves in a row make a mesh one of those that walk */
const WALKS = 8;
/** Pieces that can walk at once, 4 texels each in a square texture */
const SLOT_SIDE = 80;
const SLOTS = (SLOT_SIDE * SLOT_SIDE) / 4;
/** Frames a walking piece keeps its place while hidden (a blink, a book put away) */
const HIDDEN_FRAMES = 900;

interface MatState {
  frame: number;
  changedAt: number;
  values: unknown[];
  key: string | null;
  surf: [number, number, number, number, number, number];
}
interface Range {
  batch: Batch;
  v: number;
  vn: number;
  i: number;
  inn: number;
}
interface Rec {
  seen: number;
  matrix: Float64Array;
  geometry: THREE.BufferGeometry;
  posVersion: number;
  material: THREE.Material | THREE.Material[];
  flags: number;
  changedAt: number;
  rest: number;
  parts: Range[] | null;
  moves: number;
  /** Place in the texture of the walking ones, or -1 */
  slot: number;
}
type Std = THREE.MeshPhysicalMaterial;

const VERTEX = /* glsl */ `#include <common>
attribute vec4 aSurf;
varying vec3 vSurf;`;
const FRAGMENT = /* glsl */ `#include <common>
varying vec3 vSurf;`;

class Batch {
  mesh: THREE.Mesh;
  private bone: THREE.BufferAttribute | null = null;
  private weight: THREE.BufferAttribute | null = null;
  private vCap = 0;
  private iCap = 0;
  vEnd = 0;
  iEnd = 0;
  live = 0;
  /** The graphics card knows its shader by now */
  ready = true;
  private holes: Array<{ v: number; vn: number; i: number; inn: number }> = [];
  private pos!: THREE.BufferAttribute;
  private nor!: THREE.BufferAttribute;
  private uv!: THREE.BufferAttribute;
  private col!: THREE.BufferAttribute;
  private surf!: THREE.BufferAttribute;
  private index!: THREE.BufferAttribute;

  constructor(material: THREE.Material, cast: boolean, receive: boolean, order: number, private skeleton: THREE.Skeleton | null) {
    if (skeleton) {
      const skin = new THREE.SkinnedMesh(new THREE.BufferGeometry(), material);
      skin.bind(skeleton, new THREE.Matrix4());
      skin.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
      this.mesh = skin;
    } else this.mesh = new THREE.Mesh(new THREE.BufferGeometry(), material);
    this.mesh.castShadow = cast;
    this.mesh.receiveShadow = receive;
    this.mesh.renderOrder = order;
    this.mesh.frustumCulled = false;
    this.mesh.matrixAutoUpdate = false;
    this.mesh.userData.isBatch = true;
    this.grow(2048, 6144);
  }

  private grow(v: number, i: number) {
    const all = () => [this.pos, this.nor, this.uv, this.col, this.surf, this.index, ...(this.bone && this.weight ? [this.bone, this.weight] : [])];
    const old = this.vCap ? all() : null;
    this.vCap = v;
    this.iCap = i;
    const make = (array: Float32Array | Int16Array | Uint16Array | Uint8Array | Uint32Array, size: number, norm = false) => {
      const a = new THREE.BufferAttribute(array, size, norm);
      a.setUsage(THREE.DynamicDrawUsage);
      return a;
    };
    this.pos = make(new Float32Array(v * 3), 3);
    this.nor = make(new Int16Array(v * 4), 4, true);
    this.uv = make(new Float32Array(v * 2), 2);
    this.col = make(new Uint16Array(v * 4), 4, true);
    this.surf = make(new Uint8Array(v * 4), 4, true);
    this.index = make(new Uint32Array(i), 1);
    if (this.skeleton) {
      this.bone = make(new Uint16Array(v * 4), 4);
      this.weight = make(new Uint8Array(v * 4), 4, true);
    }
    old?.forEach((a, k) => (all()[k].array as Float32Array).set(a.array as Float32Array));
    // A buffer on the graphics card cannot grow: a new geometry takes over
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', this.pos);
    g.setAttribute('normal', this.nor);
    g.setAttribute('uv', this.uv);
    g.setAttribute('color', this.col);
    g.setAttribute('aSurf', this.surf);
    if (this.bone && this.weight) {
      g.setAttribute('skinIndex', this.bone);
      g.setAttribute('skinWeight', this.weight);
    }
    g.setIndex(this.index);
    g.boundingSphere = new THREE.Sphere(new THREE.Vector3(), 100);
    this.mesh.geometry.dispose();
    this.mesh.geometry = g;
    g.setDrawRange(0, this.iEnd);
  }

  private room(vn: number, inn: number): { v: number; i: number } {
    const h = this.holes.findIndex((x) => x.vn >= vn && x.inn >= inn);
    if (h >= 0) {
      const hole = this.holes[h];
      const at = { v: hole.v, i: hole.i };
      hole.v += vn;
      hole.vn -= vn;
      hole.i += inn;
      hole.inn -= inn;
      if (hole.vn < 8 || hole.inn < 12) this.holes.splice(h, 1);
      return at;
    }
    if (this.vEnd + vn > this.vCap || this.iEnd + inn > this.iCap) this.grow(Math.max(this.vCap * 2, this.vEnd + vn), Math.max(this.iCap * 2, this.iEnd + inn));
    const at = { v: this.vEnd, i: this.iEnd };
    this.vEnd += vn;
    this.iEnd += inn;
    this.mesh.geometry.setDrawRange(0, this.iEnd);
    return at;
  }

  /** Copies the triangles `from` .. `from + count` of a geometry to where the mesh stands, or as they are for a walking one */
  add(g: THREE.BufferGeometry, from: number, count: number, world: THREE.Matrix4, st: MatState, slot: number): Range {
    const m = slot >= 0 ? _still : world;
    const gp = g.attributes.position;
    const gn = g.attributes.normal;
    const gu = g.attributes.uv;
    const gc = g.attributes.color;
    const gi = g.index;
    // Only the vertices these triangles use
    let lo = Infinity;
    let hi = -1;
    if (gi) {
      for (let k = from; k < from + count; k++) {
        const q = gi.getX(k);
        if (q < lo) lo = q;
        if (q > hi) hi = q;
      }
    } else [lo, hi] = [from, from + count - 1];
    const vn = hi - lo + 1;
    const { v, i } = this.room(vn, count);
    const e = m.elements;
    // Skins turn normals like points: stretched pieces need theirs corrected beforehand
    if (slot >= 0) _normal.setFromMatrix4(_inverse.copy(world).invert()).multiply(_normalB.getNormalMatrix(world));
    else _normal.getNormalMatrix(m);
    const n = _normal.elements;
    const P = this.pos.array as Float32Array;
    const N = this.nor.array as Int16Array;
    const U = this.uv.array as Float32Array;
    const C = this.col.array as Uint16Array;
    const S = this.surf.array as Uint8Array;
    const [r, gr, b, rough, metal, coat] = st.surf;
    const [sr, sm, sc] = [Math.round(rough * 255), Math.round(metal * 255), Math.round(coat * 255)];
    for (let k = 0; k < vn; k++) {
      const s = lo + k;
      const d = v + k;
      const x = gp.getX(s);
      const y = gp.getY(s);
      const z = gp.getZ(s);
      P[d * 3] = e[0] * x + e[4] * y + e[8] * z + e[12];
      P[d * 3 + 1] = e[1] * x + e[5] * y + e[9] * z + e[13];
      P[d * 3 + 2] = e[2] * x + e[6] * y + e[10] * z + e[14];
      if (gn) {
        const a = gn.getX(s);
        const c = gn.getY(s);
        const f = gn.getZ(s);
        const nx = n[0] * a + n[3] * c + n[6] * f;
        const ny = n[1] * a + n[4] * c + n[7] * f;
        const nz = n[2] * a + n[5] * c + n[8] * f;
        const l = 32767 / (Math.sqrt(nx * nx + ny * ny + nz * nz) || 1);
        N[d * 4] = Math.round(nx * l);
        N[d * 4 + 1] = Math.round(ny * l);
        N[d * 4 + 2] = Math.round(nz * l);
      }
      U[d * 2] = gu ? gu.getX(s) : 0;
      U[d * 2 + 1] = gu ? gu.getY(s) : 0;
      C[d * 4] = Math.min(65535, r * (gc && st.values[VC] ? gc.getX(s) : 1) * 65535);
      C[d * 4 + 1] = Math.min(65535, gr * (gc && st.values[VC] ? gc.getY(s) : 1) * 65535);
      C[d * 4 + 2] = Math.min(65535, b * (gc && st.values[VC] ? gc.getZ(s) : 1) * 65535);
      C[d * 4 + 3] = 65535;
      S[d * 4] = sr;
      S[d * 4 + 1] = sm;
      S[d * 4 + 2] = sc;
    }
    const I = this.index.array as Uint32Array;
    if (this.bone && this.weight) {
      const B = this.bone.array as Uint16Array;
      const G = this.weight.array as Uint8Array;
      for (let k = v; k < v + vn; k++) {
        B[k * 4] = slot;
        G[k * 4] = 255;
      }
      this.touch(this.bone, v * 4, vn * 4);
      this.touch(this.weight, v * 4, vn * 4);
    }
    const mirrored = world.determinant() < 0;
    for (let k = 0; k < count; k++) {
      const q = mirrored ? k - (k % 3) + [0, 2, 1][k % 3] : k;
      I[i + k] = v + (gi ? gi.getX(from + q) : from + q) - lo;
    }
    this.touch(this.pos, v * 3, vn * 3);
    this.touch(this.nor, v * 4, vn * 4);
    this.touch(this.uv, v * 2, vn * 2);
    this.touch(this.col, v * 4, vn * 4);
    this.touch(this.surf, v * 4, vn * 4);
    this.touch(this.index, i, count);
    this.live++;
    return { batch: this, v, vn, i, inn: count };
  }

  remove(r: Range) {
    (this.index.array as Uint32Array).fill(0, r.i, r.i + r.inn);
    this.touch(this.index, r.i, r.inn);
    this.live--;
    if (this.live === 0) {
      this.holes = [];
      this.vEnd = this.iEnd = 0;
      this.mesh.geometry.setDrawRange(0, 0);
    } else this.holes.push({ v: r.v, vn: r.vn, i: r.i, inn: r.inn });
  }

  dispose() {
    this.mesh.removeFromParent();
    this.mesh.geometry.dispose();
    (this.mesh.material as THREE.Material).dispose();
  }

  /** More holes than furniture in it: worth filling anew */
  get wasteful(): boolean {
    let lost = 0;
    for (const h of this.holes) lost += h.inn;
    return this.iEnd > 30_000 && lost > this.iEnd * 0.5;
  }

  private touch(a: THREE.BufferAttribute, start: number, count: number) {
    // Many small uploads cost more than one large one
    if (a.updateRanges.length > 24) {
      let lo = start;
      let hi = start + count;
      for (const u of a.updateRanges) {
        lo = Math.min(lo, u.start);
        hi = Math.max(hi, u.start + u.count);
      }
      a.clearUpdateRanges();
      a.addUpdateRange(lo, hi - lo);
    } else a.addUpdateRange(start, count);
    a.needsUpdate = true;
  }
}

const _normal = new THREE.Matrix3();
const _normalB = new THREE.Matrix3();
const _inverse = new THREE.Matrix4();
const _still = new THREE.Matrix4();
/** Place of `vertexColors` in the values of a material */
const VC = 14;

export class StaticBatcher {
  readonly group = new THREE.Group();
  private recs = new Map<THREE.Mesh, Rec>();
  private mats = new Map<THREE.Material, MatState>();
  private batches = new Map<string, Batch>();
  private frame = 0;
  private now = 0;
  private places = new Float32Array(SLOTS * 16);
  private placesTexture = new THREE.DataTexture(this.places, SLOT_SIDE, SLOT_SIDE, THREE.RGBAFormat, THREE.FloatType);
  private skeleton = new THREE.Skeleton([], []);
  private freeSlots = Array.from({ length: SLOTS }, (_, i) => SLOTS - 1 - i);
  private waiting: Array<{ mesh: THREE.Mesh; rec: Rec }> = [];

  /** `patch`: called once for every material that comes into view; `compile`: what lit materials get into their shader */
  constructor(
    private scene: THREE.Scene,
    private patch: (m: THREE.Material) => void,
    private compile: (shader: THREE.WebGLProgramParametersWithUniforms) => void,
    private ownShader: (m: THREE.Material) => boolean,
    private prepare: (mesh: THREE.Mesh) => Promise<unknown>
  ) {
    this.group.matrixAutoUpdate = false;
    this.skeleton.boneTexture = this.placesTexture;
    // The places are written below, there are no bones to ask
    this.skeleton.update = () => {};
    scene.add(this.group);
  }

  /** Once a frame, after everything has moved and the world matrices are up to date */
  update(nowMs: number, all = false) {
    this.frame++;
    this.now = nowMs;
    this.waiting.length = 0;
    for (const c of this.scene.children) if (c !== this.group) this.walk(c, true);
    for (const [mesh, rec] of this.recs)
      if (rec.seen !== this.frame) {
        if (rec.slot >= 0 && rec.seen > this.frame - HIDDEN_FRAMES) {
          if (rec.seen === this.frame - 1) this.places.fill(0, rec.slot * 16, rec.slot * 16 + 16);
          continue;
        }
        this.unbake(mesh, rec);
        this.recs.delete(mesh);
      }
    if (this.frame % 600 === 0) for (const [m, st] of this.mats) if (st.frame < this.frame - 300) this.mats.delete(m);
    const start = performance.now();
    for (const { mesh, rec } of this.waiting) {
      this.bake(mesh, rec, all);
      if (!all && performance.now() - start > BUDGET_MS) break;
    }
    this.placesTexture.needsUpdate = true;
    if (this.frame % 240 === 0) {
      const worn = [...this.batches.values()].find((b) => b.wasteful);
      if (worn) for (const [mesh, rec] of this.recs) if (rec.parts?.some((q) => q.batch === worn)) this.unbake(mesh, rec);
    }
    for (const [key, b] of this.batches) {
      b.mesh.visible = b.live > 0;
      if (b.live || !b.ready || this.frame % 900) continue;
      b.dispose();
      this.batches.delete(key);
    }
  }

  private walk(o: THREE.Object3D, shown: boolean) {
    const vis = shown && o.visible;
    const mesh = o as THREE.Mesh;
    if (mesh.isMesh) this.look(mesh, vis);
    else if ((o as THREE.Points).material) this.patchAll((o as THREE.Points).material);
    // What is not walked any more drops out of the shared meshes by itself
    if (!vis) return;
    const list = o.children;
    for (let i = 0; i < list.length; i++) this.walk(list[i], vis);
  }
  private patchAll(m: THREE.Material | THREE.Material[]) {
    if (Array.isArray(m)) for (const q of m) this.state(q);
    else this.state(m);
  }

  private look(mesh: THREE.Mesh, vis: boolean) {
    let rec = this.recs.get(mesh);
    // On no layer at all: a joint of a realistic person (human.ts), never drawn
    if (mesh.layers.mask === 0) {
      if (rec) {
        this.unbake(mesh, rec);
        this.recs.delete(mesh);
        mesh.layers.disableAll();
      }
      return;
    }
    const material = mesh.material;
    let changed = 0;
    if (Array.isArray(material)) {
      for (const m of material) changed = Math.max(changed, this.state(m).changedAt);
    } else changed = this.state(material).changedAt;
    const flags = (mesh.castShadow ? 1 : 0) | (mesh.receiveShadow ? 2 : 0) | (mesh.renderOrder << 2);
    const posVersion = (mesh.geometry.attributes.position as THREE.BufferAttribute | undefined)?.version ?? 0;
    const e = mesh.matrixWorld.elements;
    if (!vis) return;
    if (!rec) {
      rec = { seen: 0, matrix: new Float64Array(e), geometry: mesh.geometry, posVersion, material, flags, changedAt: 0, rest: MIN_REST_MS, parts: null, moves: 0, slot: -1 };
      this.recs.set(mesh, rec);
    } else {
      const M = rec.matrix;
      let moved = false;
      for (let i = 0; i < 15; i++) if (M[i] !== e[i]) {
        moved = true;
        break;
      }
      const other = rec.flags !== flags || rec.geometry !== mesh.geometry || rec.material !== material || rec.posVersion !== posVersion || changed > rec.changedAt;
      if (moved) {
        M.set(e);
        rec.moves++;
      }
      if (other || (moved && rec.slot < 0)) {
        // What changes again and again is left alone for longer and longer
        if (rec.parts) rec.rest = Math.min(MAX_REST_MS, rec.rest * 2);
        this.unbake(mesh, rec);
        rec.flags = flags;
        rec.geometry = mesh.geometry;
        rec.material = material;
        rec.posVersion = posVersion;
        if (other || rec.moves < WALKS) rec.changedAt = this.now;
        else if (rec.moves === WALKS) rec.rest = MIN_REST_MS;
      }
    }
    if (rec.slot >= 0) this.places.set(e, rec.slot * 16);
    rec.seen = this.frame;
    if (rec.parts) return;
    // A touch area nobody can see is not worth a stroke
    if (!Array.isArray(material) && (!material.visible || (material.transparent && material.opacity <= 0.002))) {
      mesh.layers.set(BAKED_LAYER);
      return;
    }
    if (mesh.layers.mask !== 1) mesh.layers.set(0);
    if (rec.changedAt === 0 || this.now - rec.changedAt > rec.rest) this.waiting.push({ mesh, rec });
  }

  private unbake(mesh: THREE.Mesh, rec: Rec) {
    if (!rec.parts) return;
    for (const r of rec.parts) r.batch.remove(r);
    rec.parts = null;
    if (rec.slot >= 0) {
      this.places.fill(0, rec.slot * 16, rec.slot * 16 + 16);
      this.freeSlots.push(rec.slot);
      rec.slot = -1;
    }
    mesh.layers.set(0);
  }

  /** `now`: do not wait for shaders (the first picture needs them anyway) */
  private bake(mesh: THREE.Mesh, rec: Rec, now: boolean) {
    const g = mesh.geometry;
    const plain = !(mesh as THREE.InstancedMesh).isInstancedMesh && !(mesh as THREE.SkinnedMesh).isSkinnedMesh && !mesh.morphTargetInfluences?.length && !mesh.customDepthMaterial;
    const mats = Array.isArray(mesh.material) ? mesh.material : [mesh.material];
    const total = g.index ? g.index.count : (g.attributes.position?.count ?? 0);
    const walks = rec.moves >= WALKS;
    const ownShader = mats.some((m) => this.ownShader(m));
    if (!plain || !total || mats.some((m) => !this.state(m).key) || (walks && (ownShader || !this.freeSlots.length))) {
      // Never to be copied as it is: ask again when it changes
      rec.changedAt = this.now;
      rec.rest = MAX_REST_MS;
      return;
    }
    const start = g.drawRange.start;
    const end = Math.min(total, start + g.drawRange.count);
    const parts = Array.isArray(mesh.material) ? g.groups.map((q) => ({ from: Math.max(start, q.start), to: Math.min(end, q.start + q.count), m: mats[q.materialIndex ?? 0] })) : [{ from: start, to: end, m: mats[0] }];
    const into: Batch[] = [];
    for (const p of parts) if (p.m) into.push(this.batchFor(mesh, p.m, walks, now));
    // A new kind of material: until its shader is made ready in the background the mesh goes on being drawn by itself
    if (into.some((b) => !b.ready)) return;
    rec.parts = [];
    if (walks) {
      rec.slot = this.freeSlots.pop()!;
      this.places.set(mesh.matrixWorld.elements, rec.slot * 16);
    }
    for (const p of parts) {
      const count = p.to - p.from - ((p.to - p.from) % 3);
      if (count <= 0 || !p.m) continue;
      rec.parts.push(this.batchFor(mesh, p.m, walks, now).add(g, p.from, count, mesh.matrixWorld, this.state(p.m), rec.slot));
    }
    if (rec.changedAt === 0) rec.changedAt = this.now;
    mesh.layers.set(BAKED_LAYER);
  }

  private batchFor(mesh: THREE.Mesh, m: THREE.Material, walks: boolean, now: boolean): Batch {
    const key = `${this.state(m).key}|${mesh.castShadow}|${mesh.receiveShadow}|${mesh.renderOrder}|${walks}`;
    let b = this.batches.get(key);
    if (!b) {
      const made = new Batch(this.family(m), mesh.castShadow, mesh.receiveShadow, mesh.renderOrder, walks ? this.skeleton : null);
      b = made;
      this.batches.set(key, b);
      this.group.add(b.mesh);
      if (!now) {
        b.ready = false;
        const done = () => {
          made.ready = true;
        };
        this.prepare(b.mesh).then(done, done);
      }
    }
    return b;
  }

  /** What a material looks like now; notes when it last changed */
  private state(material: THREE.Material): MatState {
    let st = this.mats.get(material);
    if (st?.frame === this.frame) return st;
    const m = material as Std;
    const c = m.color;
    const em = m.emissive;
    if (!st) {
      this.patch(material);
      st = { frame: 0, changedAt: 0, values: [], key: null, surf: [1, 1, 1, 1, 0, 0] };
      this.mats.set(material, st);
    }
    const fresh = st.values.length === 0;
    const V = st.values;
    const lit = em ? m.emissiveIntensity * (em.r + em.g * 2 + em.b * 4) : 0;
    let changed = false;
    const put = (i: number, v: unknown) => {
      if (V[i] !== v) {
        V[i] = v;
        changed = true;
      }
    };
    put(0, c?.r ?? 1);
    put(1, c?.g ?? 1);
    put(2, c?.b ?? 1);
    put(3, m.roughness);
    put(4, m.metalness);
    put(5, m.clearcoat);
    put(6, lit);
    put(7, m.opacity);
    put(8, m.transparent);
    put(9, m.map ?? null);
    put(10, m.bumpMap ?? null);
    put(11, m.side);
    put(12, m.visible);
    put(13, m.version);
    put(VC, m.vertexColors);
    put(15, m.depthWrite);
    st.frame = this.frame;
    if (changed) {
      if (!fresh) st.changedAt = this.now;
      st.surf = [c?.r ?? 1, c?.g ?? 1, c?.b ?? 1, m.roughness ?? 1, m.metalness ?? 0, m.clearcoat ?? 0];
      st.key = this.keyOf(m);
    }
    return st;
  }

  private keyOf(m: Std): string | null {
    const std = m.isMeshStandardMaterial;
    const basic = (m as unknown as THREE.MeshBasicMaterial).isMeshBasicMaterial;
    if ((!std && !basic) || m.transparent || !m.visible || m.wireframe || m.alphaTest > 0 || !m.colorWrite || !m.depthWrite || !m.depthTest) return null;
    if ((this.ownShader(m) && !m.userData.canBatch) || m.lightMap || m.aoMap || m.displacementMap || m.alphaMap || m.envMap || m.clippingPlanes?.length || m.flatShading) return null;
    // Brighter than white cannot go into the vertices
    if (m.color.r > 1 || m.color.g > 1 || m.color.b > 1) return null;
    const t = (x?: THREE.Texture | null) => x?.id ?? '';
    const base = [m.type, this.ownShader(m) ? m.customProgramCacheKey() : '', m.side, m.shadowSide ?? '', t(m.map), m.fog, m.toneMapped, m.polygonOffset ? `${m.polygonOffsetFactor},${m.polygonOffsetUnits}` : ''];
    if (!std) return base.join('/');
    base.push(t(m.bumpMap), m.bumpMap ? m.bumpScale : '', t(m.normalMap), m.normalMap ? `${m.normalScale.x},${m.normalScale.y}` : '', t(m.roughnessMap), t(m.metalnessMap), t(m.emissiveMap));
    base.push(m.emissiveIntensity * (m.emissive.r + m.emissive.g + m.emissive.b) > 0 ? `${m.emissive.getHex()}*${m.emissiveIntensity}` : '', m.envMapIntensity);
    if (m.isMeshPhysicalMaterial) {
      if (m.transmission > 0 || m.iridescence > 0 || m.anisotropy > 0 || m.clearcoatMap || m.clearcoatNormalMap || m.sheenColorMap) return null;
      base.push(m.clearcoat > 0 ? m.clearcoatRoughness : '', m.sheen > 0 ? `${m.sheen},${m.sheenRoughness},${m.sheenColor.getHex()}` : '', m.ior, m.specularIntensity);
    }
    return base.join('/');
  }

  /** One material for all of its kind; what differs comes from the vertices */
  private family(src: THREE.Material): THREE.Material {
    const m = src.clone() as Std;
    m.color.setRGB(1, 1, 1);
    m.vertexColors = true;
    if (m.isMeshStandardMaterial) {
      const coat = m.isMeshPhysicalMaterial && m.clearcoat > 0;
      m.roughness = 1;
      m.metalness = 1;
      if (coat) m.clearcoat = 1;
      const own = this.ownShader(src);
      const compile = own ? src.onBeforeCompile : this.compile;
      const kind = own ? src.customProgramCacheKey() : '';
      m.onBeforeCompile = (shader) => {
        compile.call(m, shader, null as never);
        shader.vertexShader = shader.vertexShader.replace('#include <common>', VERTEX).replace('#include <begin_vertex>', '#include <begin_vertex>\nvSurf = aSurf.xyz;');
        shader.fragmentShader = shader.fragmentShader
          .replace('#include <common>', FRAGMENT)
          .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor *= vSurf.x;')
          .replace('#include <metalnessmap_fragment>', '#include <metalnessmap_fragment>\nmetalnessFactor *= vSurf.y;')
          .replace('#include <lights_physical_fragment>', coat ? `${THREE.ShaderChunk.lights_physical_fragment.replace('material.clearcoat = clearcoat;', 'material.clearcoat = clearcoat * vSurf.z;')}` : '#include <lights_physical_fragment>');
      };
      m.customProgramCacheKey = () => `batch-${coat}-${kind}`;
    }
    return m;
  }

  stats() {
    let baked = 0;
    for (const r of this.recs.values()) if (r.parts) baked++;
    return { batches: this.batches.size, meshes: this.recs.size, baked };
  }

  dispose() {
    for (const b of this.batches.values()) b.dispose();
    this.batches.clear();
    this.placesTexture.dispose();
    this.recs.clear();
    this.mats.clear();
    this.group.removeFromParent();
  }
}
