/**
 * The last word on where a body is drawn: people who pass each other go round each other, and people who stand
 * at the same thing stand next to each other. Nobody is drawn inside somebody else.
 */
export interface Body {
  id: string;
  x: number;
  z: number;
  /** Half of what the body needs */
  r: number;
  /** Sits, lies or holds on to something: the others make room */
  fixed: boolean;
  /** On the way somewhere */
  walks: boolean;
  /** At a piece of furniture: gives way less than somebody who just stands there */
  busy: boolean;
}
type XZ = { x: number; z: number };

/** `free`: may somebody be drawn at `to` who is really at `from`? (no furniture and no wall in between) */
export function elbowRoom(me: Body, heading: number, others: Body[], free: (from: XZ, to: XZ) => boolean): XZ {
  const at = { x: me.x, z: me.z };
  if (me.fixed) return at;
  const [fx, fz] = [Math.sin(heading), Math.cos(heading)];
  for (let round = 0; round < 2; round++) {
    let pushed = false;
    for (const o of others) {
      const want = me.r + o.r;
      let [dx, dz] = [at.x - o.x, at.z - o.z];
      const d = Math.hypot(dx, dz);
      if (d >= want) continue;
      const share = o.fixed || (o.busy && !me.busy) ? 1 : me.busy && !o.busy && !o.walks ? 0.15 : o.walks && !me.walks ? 0.3 : me.walks && !o.walks ? 1 : 0.5;
      let to: XZ;
      if (me.walks) {
        // Past the other one, not back: a step to the side, each to the own right when it is head-on
        const along = dx * fx + dz * fz;
        const side = dx * -fz + dz * fx;
        const need = Math.sqrt(Math.max(0, want * want - along * along));
        const s = Math.abs(side) < 0.06 ? 1 : Math.sign(side);
        const by = (s * need - side) * share;
        to = { x: at.x - fz * by, z: at.z + fx * by };
        if (!free(me, to)) {
          const back = (-s * need - side) * share;
          to = { x: at.x - fz * back, z: at.z + fx * back };
        }
      } else {
        if (d < 0.04) {
          // On the very same spot: one to the left, one to the right of where they look
          const s = me.id < o.id ? 1 : -1;
          [dx, dz] = [-fz * s, fx * s];
        } else [dx, dz] = [dx / d, dz / d];
        const by = (want - d) * share;
        to = { x: at.x + dx * by, z: at.z + dz * by };
        for (const turn of [0.8, -0.8, 1.6, -1.6]) {
          if (free(me, to)) break;
          const [c, s] = [Math.cos(turn), Math.sin(turn)];
          to = { x: at.x + (dx * c - dz * s) * by, z: at.z + (dx * s + dz * c) * by };
        }
      }
      if (!free(me, to)) continue;
      at.x = to.x;
      at.z = to.z;
      pushed = true;
    }
    if (!pushed) break;
  }
  return at;
}
