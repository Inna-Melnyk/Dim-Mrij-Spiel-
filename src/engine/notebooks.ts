/**
 * The school notebook of every pupil at home. It lies on a writing desk: tapped there (or taken out of the bag)
 * it offers the homework and the project. Nobody studies at the dining table.
 */
import type { HouseLayout, PlacedFurniture, SimCharacter } from '../types/game';
import { canCode } from './ageRules';
import { isOpenDesk } from './desks';
import { isPupil } from './school';
import { roomOn } from './surfaces';
import { chairsAt, seatX } from './tables';

export const STUDY_DESK_IDS = ['school_desk', 'desk_double', 'desk_corner', 'desk_simple', 'desk_open', 'desk_wide', 'desk_computer'];

const suits = (s: SimCharacter, f: PlacedFurniture) => STUDY_DESK_IDS.includes(f.catalogId) && (f.catalogId !== 'desk_computer' || canCode(s));

/** Which desk belongs to whom: one each as long as there are enough, a double one for two */
export function desksOf(house: HouseLayout, sims: SimCharacter[]): Map<string, { desk: PlacedFurniture; seat: number }> {
  const out = new Map<string, { desk: PlacedFurniture; seat: number }>();
  const desks = house.furniture
    .filter((f) => STUDY_DESK_IDS.includes(f.catalogId))
    .sort((a, b) => STUDY_DESK_IDS.indexOf(a.catalogId) - STUDY_DESK_IDS.indexOf(b.catalogId));
  const taken = new Map<string, number>();
  const chairs = (f: PlacedFurniture) => (isOpenDesk(f.catalogId) ? chairsAt(house.furniture, f.instanceId).length : 1);
  // Standing is no way to study: an empty desk without a chair comes last
  desks.sort((a, b) => Number(!chairs(a)) - Number(!chairs(b)));
  for (const s of sims.filter(isPupil)) {
    const mine = desks.filter((f) => suits(s, f));
    const load = (f: PlacedFurniture) => Math.floor((taken.get(f.instanceId) ?? 0) / (f.catalogId === 'desk_double' ? 2 : Math.max(1, chairs(f))));
    const desk = mine.reduce<PlacedFurniture | undefined>((best, f) => (!best || load(f) < load(best) ? f : best), undefined);
    if (!desk) continue;
    const seat = taken.get(desk.instanceId) ?? 0;
    taken.set(desk.instanceId, seat + 1);
    out.set(s.id, { desk, seat });
  }
  return out;
}

export interface Notebook {
  simId: string;
  deskId: string;
  /** In the frame of the desk */
  x: number;
  y: number;
  z: number;
  /** Homework still to do: it lies open */
  open: boolean;
}

/** Where the notebooks lie now. Whoever is at school or writing in it has it with them */
export function notebooksOn(house: HouseLayout, sims: SimCharacter[]): Notebook[] {
  const out: Notebook[] = [];
  for (const [simId, { desk, seat }] of desksOf(house, sims)) {
    const sim = sims.find((s) => s.id === simId)!;
    const a = sim.currentAction;
    if (a && a.elapsedSec > 0 && /^(school_day|do_homework|school_project|outing)$/.test(a.hobbyKind ?? '')) continue;
    const double = desk.catalogId === 'desk_double';
    const seats = isOpenDesk(desk.catalogId) ? chairsAt(house.furniture, desk.instanceId) : [];
    const want = seats.length ? { x: seatX(house.furniture, desk, seats[seat % seats.length]), z: -0.05 } : double ? { x: seat % 2 ? 0.5 : -0.5, z: -0.12 } : desk.catalogId === 'desk_corner' ? { x: -0.36, z: -0.6 } : desk.catalogId === 'school_desk' ? { x: 0.3, z: 0.1 } : { x: -0.12, z: -0.12 };
    const p = roomOn(house.furniture, desk, 0.13, want.x, want.z, out.filter((n) => n.deskId === desk.instanceId).map((n) => ({ x: n.x, z: n.z, r: 0.13 })));
    if (p) out.push({ simId, deskId: desk.instanceId, ...p, open: !sim.school?.homeworkReady });
  }
  return out;
}
