/**
 * The way to daycare and back. A toddler never walks to the gate alone: somebody of the family walks
 * them to the bus, and when nobody is at home a daycare teacher comes to fetch them. In the evening
 * daycare keeps the toddler until somebody is home to meet them. A family with a nanny does not use
 * daycare: the toddler stays at home with her.
 */
import { DaycareTrip, SimAction, SimCharacter } from '../types/game';
import { DAYCARE, isLeavingOrAway, isLittleOne } from './childcare';
import { canPickUpBaby, getSimAgeGroup } from './lifecycle';
import { isSchoolDay } from './school';

export interface TripContext {
  day: number;
  timeOfDay: number;
  nannyOn: boolean;
  gate: { x: number; z: number };
  /** The daycare teacher, standing at the gate */
  teacher: (id: string) => SimCharacter;
  /** Starts an action at once, dropping whatever the Sim was doing */
  begin: (sim: SimCharacter, action: SimAction) => SimCharacter;
}

export interface TripResult {
  sims: SimCharacter[];
  /** Daycare fees due now */
  fees: number;
  left: Array<{ name: string; by: string | null }>;
}

/** Give up on an escort after this long and let the toddler travel the simple way */
const PATIENCE_H = 1.25;
const LEASH = 0.55;
const MEET_BEFORE_H = 0.2;
/** Daycare does not keep anybody longer than this */
const LAST_PICKUP = 22.5;

const near = (a: { x: number; z: number }, b: { x: number; z: number }, d: number) => Math.hypot(a.x - b.x, a.z - b.z) <= d;
const firstName = (s: SimCharacter) => s.name.split(' ')[0];

const step = (id: string, label: string, x: number, z: number, kid: SimCharacter, minutes = 1): SimAction => ({
  id: `escort_${id}_${kid.id}`,
  label,
  targetX: x,
  targetZ: z,
  targetSimId: kid.id,
  durationSec: minutes,
  elapsedSec: 0,
  needEffects: {},
  animation: 'idle',
  hobbyKind: 'escort',
});

const waiting = (kid: SimCharacter): SimAction => ({
  id: `escorted_${kid.id}`,
  label: 'Збирається в садочок',
  targetX: kid.x,
  targetZ: kid.z,
  durationSec: 240,
  elapsedSec: 0,
  needEffects: {},
  animation: 'idle',
  hobbyKind: 'escorted',
});

const daycareAction = (kid: SimCharacter, timeOfDay: number, byBus: boolean): SimAction => ({
  id: `daycare_${byBus ? 'bus' : 'direct'}_${kid.id}`,
  label: 'Садочок',
  targetX: kid.x,
  targetZ: kid.z,
  durationSec: Math.max(30, Math.round((DAYCARE.end - timeOfDay) * 60)),
  // Already under way: the toddler is gone from this moment on
  elapsedSec: 0.01,
  needEffects: {},
  animation: 'idle',
  hobbyKind: 'daycare',
});

const stand = (s: SimCharacter): SimCharacter => ({ ...s, path: [], targetX: s.x, targetZ: s.z });

/** Parents first, then other carers, awake ones before sleeping ones. */
function pickEscort(sims: SimCharacter[], kid: SimCharacter): SimCharacter | undefined {
  const busy = new Set(sims.map((s) => s.daycareTrip?.by).filter(Boolean));
  const rank = (s: SimCharacter) =>
    (kid.parentIds?.includes(s.id) ? 0 : 2) + (s.currentAction?.animation === 'sleep' ? 1 : 0);
  return sims
    .filter((s) => !s.isVisitor && canPickUpBaby(s) && !isLeavingOrAway(s) && !busy.has(s.id))
    .sort((a, b) => rank(a) - rank(b))[0];
}

export function updateDaycareTrips(input: SimCharacter[], ctx: TripContext): TripResult {
  let sims = input;
  let fees = 0;
  const left: TripResult['left'] = [];
  /** Lets a grown-up go: family members are free again, the teacher is gone */
  const release = (s: SimCharacter | undefined) => {
    if (!s) return;
    if (s.isDaycareTeacher) sims = sims.filter((o) => o.id !== s.id);
    else if (s.currentAction?.hobbyKind === 'escort') put({ ...stand(s), currentAction: null });
  };
  const put = (next: SimCharacter) => {
    sims = sims.map((s) => (s.id === next.id ? next : s));
  };
  const get = (id: string | undefined) => sims.find((s) => s.id === id);
  const escorting = (s: SimCharacter | undefined): s is SimCharacter =>
    s?.currentAction?.hobbyKind === 'escort' || Boolean(s?.actionQueue?.some((a) => a.hobbyKind === 'escort'));

  const leave = (kid: SimCharacter, by: SimCharacter | null, home: { x: number; z: number }) => {
    fees += DAYCARE.price;
    left.push({ name: firstName(kid), by: by ? firstName(by) : null });
    put({
      ...stand(kid),
      currentAction: daycareAction(kid, ctx.timeOfDay, by !== null),
      actionQueue: [],
      daycareTrip: { phase: 'there', homeX: home.x, homeZ: home.z, since: ctx.timeOfDay },
    });
  };

  // The toddler trails a step behind whoever holds their hand
  const follow = (kid: SimCharacter, grown: SimCharacter) => {
    const dx = grown.x - kid.x;
    const dz = grown.z - kid.z;
    const dist = Math.hypot(dx, dz);
    if (dist <= LEASH) return put(stand(kid));
    const k = (dist - LEASH) / dist;
    const x = kid.x + dx * k;
    const z = kid.z + dz * k;
    // A target just ahead keeps the walking animation going
    put({ ...kid, x, z, rotationY: Math.atan2(dx, dz), path: [], targetX: x + (dx / dist) * 0.2, targetZ: z + (dz / dist) * 0.2 });
  };

  for (const { id } of input.filter((s) => isLittleOne(s) || s.daycareTrip)) {
    const kid = get(id)!;
    const trip = kid.daycareTrip;
    const isToddler = getSimAgeGroup(kid) === 'toddler';

    if (!trip) {
      const due =
        isToddler &&
        !ctx.nannyOn &&
        Boolean(kid.daycare) &&
        !kid.ill &&
        kid.daycareDay !== ctx.day &&
        isSchoolDay(ctx.day) &&
        ctx.timeOfDay >= DAYCARE.start - DAYCARE.departBefore &&
        ctx.timeOfDay < DAYCARE.lastCall;
      if (!due) continue;
      const home = { x: kid.x, z: kid.z };
      let grown = pickEscort(sims, kid);
      if (!grown) {
        grown = ctx.teacher(`daycare_teacher_${kid.id}`);
        sims = [...sims.filter((o) => o.id !== grown!.id), grown];
      }
      put({
        ...stand(kid),
        currentAction: waiting(kid),
        actionQueue: [],
        carryingProp: null,
        daycareDay: ctx.day,
        daycareTrip: { phase: 'fetch', by: grown.id, homeX: home.x, homeZ: home.z, since: ctx.timeOfDay },
      });
      put(ctx.begin(grown, step('fetch', `Зібрати в садочок (${firstName(kid)})`, kid.x, kid.z, kid, 30)));
      continue;
    }

    const home = { x: trip.homeX, z: trip.homeZ };
    const grown = get(trip.by);
    const next = (patch: Partial<DaycareTrip>, base: SimCharacter = get(id)!) =>
      put({ ...base, daycareTrip: { ...trip, ...patch } });

    if (trip.phase === 'fetch' || trip.phase === 'toGate') {
      // The player gave the toddler something else to do: no daycare today
      if (kid.currentAction?.hobbyKind !== 'escorted') {
        put({ ...kid, daycareTrip: undefined });
        release(grown);
        continue;
      }
      if (!escorting(grown) || ctx.timeOfDay - trip.since > PATIENCE_H) {
        release(grown);
        leave(kid, null, home);
        continue;
      }
      if (trip.phase === 'fetch') {
        if (near(grown, kid, 1.3)) {
          put(ctx.begin(grown, step('gate', `Відвести в садочок (${firstName(kid)})`, ctx.gate.x, ctx.gate.z, kid, 30)));
          next({ phase: 'toGate' });
        }
        continue;
      }
      follow(kid, grown);
      if (near(grown, ctx.gate, 0.7)) {
        leave(get(id)!, grown, home);
        // The teacher gets on the bus with the toddler; a parent walks back home
        if (grown.isDaycareTeacher) release(grown);
        else put(ctx.begin(grown, { ...step('back', 'Повернутися додому', home.x, home.z, kid), isWalkOnly: true }));
      }
      continue;
    }

    if (trip.phase === 'there') {
      const byBus = kid.currentAction?.id.startsWith('daycare_bus') ?? false;
      if (kid.currentAction?.hobbyKind === 'daycare') {
        // Near closing time somebody walks to the gate; until anybody is home, daycare keeps the toddler
        const act = kid.currentAction;
        if (!trip.by && ctx.timeOfDay >= DAYCARE.end - MEET_BEFORE_H) {
          const meet = pickEscort(sims, kid);
          const waits = meet || ctx.timeOfDay < LAST_PICKUP;
          if (meet && byBus) {
            put(ctx.begin(meet, step('meet', `Зустріти із садочка (${firstName(kid)})`, ctx.gate.x, ctx.gate.z, kid, 60)));
          }
          if (waits) {
            // With somebody on the way the bus needs a few more minutes, otherwise wait on
            const minutes = Math.max(MEET_BEFORE_H * 60, act.durationSec - act.elapsedSec);
            next({ by: meet?.id }, { ...get(id)!, currentAction: { ...act, durationSec: act.elapsedSec + minutes } });
          }
        }
        continue;
      }
      // Back from daycare
      if (escorting(grown) && near(grown, ctx.gate, 2.5)) {
        put(ctx.begin(grown, step('home', `Відвести додому (${firstName(kid)})`, home.x, home.z, kid, 30)));
        put({
          ...stand(kid),
          x: ctx.gate.x,
          z: ctx.gate.z,
          currentAction: { ...waiting(kid), label: 'Іде додому' },
          daycareTrip: { ...trip, phase: 'toHome', since: ctx.timeOfDay },
        });
      } else {
        release(grown);
        put({ ...kid, x: home.x, z: home.z, targetX: home.x, targetZ: home.z, path: [], daycareTrip: undefined });
      }
      continue;
    }

    // toHome
    if (!escorting(grown) || kid.currentAction?.hobbyKind !== 'escorted' || ctx.timeOfDay - trip.since > PATIENCE_H) {
      put({ ...kid, x: home.x, z: home.z, targetX: home.x, targetZ: home.z, path: [], currentAction: null, daycareTrip: undefined });
      release(grown);
      continue;
    }
    follow(kid, grown);
    if (near(grown, home, 0.8)) {
      put({ ...stand(get(id)!), currentAction: null, daycareTrip: undefined });
      put({ ...stand(grown), currentAction: null });
    }
  }
  // No teacher stays behind once her toddler is on the way
  const needed = new Set(sims.map((s) => s.daycareTrip?.by).filter(Boolean));
  if (sims.some((s) => s.isDaycareTeacher && !needed.has(s.id))) {
    sims = sims.filter((s) => !s.isDaycareTeacher || needed.has(s.id));
  }
  return { sims, fees, left };
}
