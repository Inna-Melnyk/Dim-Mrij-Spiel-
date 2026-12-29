/** Colds, flu and an upset stomach: how people catch them, stay at home, are looked after and get well. Nobody dies of it. */
import { createEmptySkills } from '../data/content';
import type { GameState, HouseLayout, IllnessId, SimAction, SimCharacter, SimNeeds } from '../types/game';
import { careerLevelDef, hasActiveJob, isDayOff, isWorkDay, MISSED_AFTER_H } from './career';
import { isLeavingOrAway } from './childcare';
import { finishedAction, withMood } from './dailyLife';
import { enqueueSimActions, getRelationship, type SimulationStepResult } from './gameLogic';
import { awayPlace, isActionRunning } from './gameTime';
import { AGE_STAGE_META, getSimAgeGroup } from './lifecycle';
import { clampLotX, clampLotZ, LOT_GATE_CELL } from './lot';
import { openSpot } from './toddler';
import { isPupil, isSchoolDay, SCHOOL_MISSED_AFTER_H, schoolSchedule } from './school';
import { EXTREME, SOAKED } from './weather';
import { seasonOf } from './seasons';

interface IllnessDef {
  label: string;
  icon: string;
  hours: number;
  /** Chance a day for somebody rested and clean */
  daily: number;
  /** Chance an hour of passing it on to somebody close by */
  spreads: number;
  mood: string;
  decay: Partial<Record<keyof SimNeeds, number>>;
}

export const ILLNESSES: Record<IllnessId, IllnessDef> = {
  cold: { label: 'Застуда', icon: '🤧', hours: 48, daily: 0.026, spreads: 0.035, mood: 'Закладений ніс', decay: { energy: 1.3, comfort: 1.25, fun: 1.2 } },
  flu: { label: 'Грип', icon: '🤒', hours: 72, daily: 0.008, spreads: 0.05, mood: 'Висока температура', decay: { energy: 1.7, comfort: 1.5, fun: 1.3 } },
  tummy: { label: 'Болить живіт', icon: '🤢', hours: 24, daily: 0.005, spreads: 0, mood: 'Болить живіт', decay: { bladder: 2.2, energy: 1.3, comfort: 1.4 } },
};

export const MEDICINE_PRICE = 25;
export const DOCTOR_PRICE = 90;
const SICK_PAY = 0.7;
const TEA_H = 5;
const TEA_EVERY = 6;
const MEDICINE_EVERY = 12;
/** Healthy for a while after getting well */
const IMMUNE_H = 5 * 24;
const DOCTOR_ID = 'visitor_doctor';

const first = (s: { name: string }) => s.name.split(' ')[0];
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const stageOf = getSimAgeGroup;
const asleep = (s: SimCharacter) => isActionRunning(s.currentAction) && s.currentAction.animation === 'sleep';
const isBaby = (s: SimCharacter) => ['newborn', 'infant'].includes(stageOf(s));
/** Old enough to look after themselves */
export const minds = (s: SimCharacter): boolean => ['teen', 'young_adult', 'adult', 'elder'].includes(stageOf(s));

export const illDecay = (s: SimCharacter): Partial<Record<keyof SimNeeds, number>> => (s.ill ? ILLNESSES[s.ill.id].decay : {});

export const illTimeLeft = (s: SimCharacter, now: number): string => {
  const h = Math.max(1, Math.ceil((s.ill?.until ?? now) - now));
  return h >= 24 ? `ще ${Math.floor(h / 24)} дн.${h % 24 ? ` ${h % 24} год` : ''}` : `ще ${h} год`;
};

export function fallIll(s: SimCharacter, id: IllnessId, now: number): SimCharacter {
  const d = ILLNESSES[id];
  return withMood({ ...s, ill: { id, since: now, until: now + d.hours } }, 'sad', d.mood, now, 5);
}

// --- Getting well -----------------------------------------------------------------------------------------

export type Remedy = 'tea' | 'medicine';

const waitText = (until: number, now: number) => `Знову за ${Math.max(1, Math.ceil(until - now))} год`;

/** Why this does not help now, or null */
export function remedyLock(state: GameState, patient: SimCharacter, remedy: Remedy): string | null {
  const now = nowOf(state);
  const ill = patient.ill;
  if (!ill) return 'Здорова людина';
  if (remedy === 'tea') return (ill.teaAt ?? -99) + TEA_EVERY > now ? waitText(ill.teaAt! + TEA_EVERY, now) : null;
  if ((ill.medicineAt ?? -99) + MEDICINE_EVERY > now) return waitText(ill.medicineAt! + MEDICINE_EVERY, now);
  return state.money < MEDICINE_PRICE ? 'Бракує грошей' : null;
}

/** Where to stand beside somebody */
function besideOf(house: HouseLayout, who: SimCharacter, from: { x: number; z: number }) {
  const free = openSpot(house, who, from, 0.8);
  if (free) return free;
  const dx = from.x - who.x;
  const dz = from.z - who.z;
  const d = Math.hypot(dx, dz) || 1;
  return { x: clampLotX(who.x + (dx / d) * 0.8, 0.6), z: clampLotZ(who.z + (dz / d) * 0.8, 0.6) };
}

/** Drunk by the patient, or brought by `carer` */
export function remedyAction(patient: SimCharacter, remedy: Remedy, house: HouseLayout, carer?: SimCharacter): SimAction {
  const what = remedy === 'tea' ? 'Чай із медом' : 'Ліки';
  if (!carer || carer.id === patient.id)
    return {
      id: `ill_${remedy}_${Date.now()}`,
      label: what,
      targetX: patient.x,
      targetZ: patient.z,
      durationSec: remedy === 'tea' ? 15 : 5,
      elapsedSec: 0,
      needEffects: remedy === 'tea' ? { comfort: 16, hunger: 6 } : {},
      animation: 'eat',
    };
  const at = besideOf(house, patient, carer);
  return {
    id: `ill_give_${remedy}_${Date.now()}`,
    label: `${what} (${first(patient)})`,
    targetSimId: patient.id,
    targetX: at.x,
    targetZ: at.z,
    durationSec: 10,
    elapsedSec: 0,
    needEffects: { social: 10 },
    animation: 'talk',
  };
}

function treat(s: SimCharacter, how: Remedy | 'doctor', now: number): SimCharacter {
  if (!s.ill) return s;
  const left = Math.max(0, s.ill.until - now);
  const until = now + (how === 'tea' ? left - TEA_H : how === 'medicine' ? left * 0.6 : Math.min(left * 0.25, 8));
  return { ...s, ill: { ...s.ill, until, ...(how === 'tea' ? { teaAt: now } : { medicineAt: now }) } };
}

// --- The doctor -------------------------------------------------------------------------------------------

export function doctorLock(state: GameState, patient: SimCharacter): string | null {
  if (state.doctor) return 'Лікарка вже в дорозі';
  if (!patient.ill) return 'Здорова людина';
  if (isLeavingOrAway(patient)) return 'Не вдома';
  if (state.timeOfDay < 8 || state.timeOfDay >= 20) return 'Приходить з 8:00 до 20:00';
  return state.money < DOCTOR_PRICE ? 'Бракує грошей' : null;
}

export const callDoctor = (state: GameState, simId: string): GameState => {
  const patient = state.sims.find((s) => s.id === simId);
  if (!patient || doctorLock(state, patient)) return state;
  return { ...state, money: state.money - DOCTOR_PRICE, doctor: { simId, at: nowOf(state) + 0.7 } };
};

const gate = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };

const newDoctor = (): SimCharacter => ({
  id: DOCTOR_ID,
  name: 'Лікарка Віра',
  aspiration: 'Лікарка',
  traits: ['friendly'],
  appearance: {
    gender: 'female',
    ageGroup: 'adult',
    bodyBuild: 'average',
    faceShape: 'oval',
    eyeColor: '#3f6b5c',
    eyebrowStyle: 'natural',
    lipColor: '#b9696a',
    facialHair: 'none',
    skinTone: '#e2b08c',
    hairStyle: 'bun',
    hairColor: '#3a2a24',
    topColor: '#f8fafc',
    bottomColor: '#5b8fa8',
    shoeColor: '#f8fafc',
    outfitStyle: 'formal',
    glasses: 'round',
    accessory: 'none',
  },
  needs: { energy: 90, hunger: 90, bladder: 90, fun: 90, social: 90, hygiene: 90, comfort: 90 },
  skills: createEmptySkills(),
  ...gate,
  rotationY: Math.PI,
  targetX: gate.x,
  targetZ: gate.z,
  path: [],
  currentAction: null,
  actionQueue: [],
  careerLevel: 1,
  careerTitle: 'Лікарка',
  isVisitor: true,
  isDoctor: true,
});

/** The visit: in through the gate, to the patient, a look at them, and off again */
function doctorVisit(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  const { state, events } = res;
  const call = state.doctor;
  const doc = state.sims.find((s) => s.isDoctor);
  if (!call && !doc) return res;
  const now = nowOf(state);
  const without = () => state.sims.filter((s) => !s.isDoctor);
  const order = (who: SimCharacter, a: Partial<SimAction> & Pick<SimAction, 'id' | 'label' | 'targetX' | 'targetZ' | 'durationSec'>) =>
    enqueueSimActions(
      { ...who, currentAction: null, actionQueue: [], path: [], carryingProp: null },
      [{ elapsedSec: 0, needEffects: {}, animation: 'talk', ...a }],
      state.house,
      state.sims
    );
  if (!call) {
    // Finished: home again
    if (Math.hypot(doc!.x - gate.x, doc!.z - gate.z) < 0.7) return { ...res, state: { ...state, sims: without() } };
    if (doc!.currentAction) return res;
    const out = order(doc!, { id: 'doctor_out', label: 'Іде', targetX: gate.x, targetZ: gate.z, durationSec: 0.25, isWalkOnly: true });
    return { ...res, state: { ...state, sims: state.sims.map((s) => (s === doc ? out : s)) } };
  }
  if (now < call.at) return res;
  const patient = state.sims.find((s) => s.id === call.simId);
  if (!patient?.ill || isLeavingOrAway(patient)) {
    events.push({ title: 'Лікарка пішла', subtitle: patient?.ill ? 'Хворого немає вдома · гроші повернено' : 'Допомога вже не потрібна · гроші повернено', kind: 'info' });
    return { ...res, state: { ...state, doctor: undefined, money: state.money + DOCTOR_PRICE } };
  }
  if (!doc) {
    events.push({ title: 'Прийшла лікарка', subtitle: `Огляне: ${first(patient)}`, kind: 'info' });
    return { ...res, state: { ...state, sims: [...state.sims, newDoctor()] } };
  }
  const old = prev.sims.find((s) => s.isDoctor);
  const done = finishedAction(old, doc, dt);
  // Should she not get through, a word at the door has to do
  if (done?.id.startsWith('doctor_exam') || now - call.at > 2.5) {
    events.push({ title: `${first(patient)}: лікарка допомогла`, subtitle: 'Одужання вже зовсім близько', kind: 'success' });
    return {
      ...res,
      state: { ...state, doctor: undefined, sims: state.sims.map((s) => (s.id === patient.id ? withMood(treat(s.currentAction?.id === 'ill_exam' ? { ...s, currentAction: null } : s, 'doctor', now), 'happy', 'Лікарка допомогла', now, 6) : s)) },
    };
  }
  if (doc.currentAction) return res;
  const d = Math.hypot(doc.x - patient.x, doc.z - patient.z);
  const close = d < 1.05 || (d < 1.9 && Boolean(done?.id.startsWith('doctor_in')));
  const beside = besideOf(state.house, patient, doc);
  const next = order(
    doc,
    close
      ? { id: `doctor_exam_${call.simId}`, label: `Оглядає: ${first(patient)}`, targetSimId: patient.id, targetX: doc.x, targetZ: doc.z, durationSec: 15 }
      : { id: 'doctor_in', label: `Іде до хворого`, targetX: beside.x, targetZ: beside.z, durationSec: 0.25, isWalkOnly: true }
  );
  // Whoever is up holds still for it
  const wait = !asleep(patient) && !isBaby(patient) && stageOf(patient) !== 'toddler';
  const sims = state.sims.map((s) =>
    s === doc
      ? next
      : s.id === patient.id && wait
        ? order(s, { id: 'ill_exam', label: 'На огляді в лікарки', targetSimId: DOCTOR_ID, targetX: s.x, targetZ: s.z, durationSec: close ? 40 : 25, animation: 'idle' })
        : s
  );
  return { ...res, state: { ...state, sims } };
}

// --- Every day --------------------------------------------------------------------------------------------

const outdoors = (house: HouseLayout, s: SimCharacter) => !house.floorTiles[`${Math.floor(s.x)},${Math.floor(s.z)}`];

/** How easily somebody catches something right now */
function weakness(s: SimCharacter): number {
  const stage = stageOf(s);
  return (
    (s.needs.hygiene < 30 ? 1.8 : 1) *
    (s.needs.energy < 25 ? 1.8 : 1) *
    (stage === 'elder' || stage === 'toddler' ? 1.3 : 1) *
    (1 - 0.05 * Math.min(8, (s.skills.fitness?.level ?? 1) - 1))
  );
}

export function healthStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  if (res.state.visitingFriendId) return res;
  let state = res.state;
  const { events } = res;
  const now = nowOf(state);
  const was = nowOf(prev);
  const minute = Math.floor(now * 60) !== Math.floor(was * 60);
  const hour = Math.floor(now) !== Math.floor(was);
  const morning = Math.floor((now - 8) / 24) > Math.floor((was - 8) / 24);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const { day, timeOfDay } = state;
  let { sims, money, relationships } = state;
  const put = (s: SimCharacter) => (sims = sims.map((o) => (o.id === s.id ? s : o)));
  const get = (id: string) => sims.find((s) => s.id === id);
  const start = (s: SimCharacter, id: IllnessId, why: string) => {
    put(fallIll(s, id, now));
    events.push({ title: `${first(s)}: ${ILLNESSES[id].label.toLowerCase()}`, subtitle: `${why} · чай, ліки та сон допоможуть`, kind: 'warning' });
  };
  const canCatch = (s: SimCharacter) => !s.isVisitor && !isBaby(s) && !s.ill && !awayPlace(s) && day > 3 && (s.healthyUntil ?? 0) < now;

  for (const { id } of state.sims) {
    const s = get(id)!;
    const done = finishedAction(before.get(id), s, dt);
    if (!done) continue;
    // Something against it
    const give = /^ill_give_(tea|medicine)/.exec(done.id);
    const own = /^ill_(tea|medicine)/.exec(done.id);
    if (give || own) {
      const remedy = (give ?? own)![1] as Remedy;
      const patient = get(give ? (done.targetSimId ?? '') : id);
      if (patient?.ill && !remedyLock({ ...state, money }, patient, remedy)) {
        if (remedy === 'medicine') money -= MEDICINE_PRICE;
        put(give ? withMood(treat(patient, remedy, now), 'happy', 'Про мене дбають', now, 4) : treat(patient, remedy, now));
        if (give) {
          const r = getRelationship(relationships, id, patient.id);
          const next = { ...r, friendship: Math.min(100, r.friendship + 5), trust: Math.min(100, (r.trust ?? 50) + 4), lastInteractionLabel: 'Турбота під час хвороби', updatedAt: Date.now() };
          relationships = [...relationships.filter((x) => x.pairKey !== r.pairKey), next];
        }
      }
      continue;
    }
    if (!canCatch(s)) continue;
    // A kiss or a hug is shared with everything that comes along
    const other = done.socialPayload && /kiss|hug|cuddle/.test(done.socialPayload.defId ?? done.id) ? get(done.socialPayload.targetSimId) : undefined;
    if (other?.ill && ILLNESSES[other.ill.id].spreads && Math.random() < 0.15) start(s, other.ill.id, `Від ${first(other)}`);
    else if (done.hobbyKind === 'eat_meal' && !sims.some((o) => o.ill)) {
      const dirty = ((state.house.mess?.length ?? 0) >= 4 ? 0.012 : 0) + (s.needs.hygiene < 25 ? 0.012 : 0);
      if (Math.random() < dirty) start(s, 'tummy', 'Брудні руки чи безлад на кухні');
    }
  }

  if (minute) {
    for (const { id } of state.sims) {
      let s = get(id)!;
      if (s.isVisitor || !s.ill) continue;
      const def = ILLNESSES[s.ill.id];
      // Sleep is the best medicine
      if (asleep(s)) s = { ...s, ill: { ...s.ill!, until: s.ill!.until - 0.7 / 60 } };
      if (now >= s.ill!.until) {
        s = withMood({ ...s, ill: undefined, healthyUntil: now + IMMUNE_H }, 'happy', 'Знову сповнений(ла) сил', now, 8);
        events.push({ title: `${first(s)}: здоров’я повернулося`, subtitle: `${def.label} минула`.replace('Болить живіт минула', 'Живіт більше не болить').replace('Грип минула', 'Грип минув'), kind: 'success' });
        put(s);
        continue;
      }
      if (morning) s = withMood(s, 'sad', def.mood, now, 4);
      // Nobody goes to work or to school like this
      if (isPupil(s) && isSchoolDay(day) && s.sickDay !== day && timeOfDay < schoolSchedule(s).startHour + SCHOOL_MISSED_AFTER_H && s.currentAction?.hobbyKind !== 'school_day') {
        if (timeOfDay >= 5) events.push({ title: `${first(s)}: сьогодні без школи`, subtitle: `${def.label} · прогул не рахується`, kind: 'info' });
        if (timeOfDay >= 5) s = { ...s, sickDay: day };
      }
      if (hasActiveJob(s, AGE_STAGE_META[stageOf(s)].canWorkFullTime) && !s.careerOnLeave) {
        const lvl = careerLevelDef(s);
        if (
          isWorkDay(lvl, day) &&
          !isDayOff(s, day) &&
          s.lastWorkedDay !== day &&
          s.currentAction?.hobbyKind !== 'work_shift' &&
          timeOfDay >= lvl.shiftStart - 3 &&
          timeOfDay < lvl.shiftStart + MISSED_AFTER_H
        ) {
          const pay = Math.round(lvl.salary * SICK_PAY);
          money += pay;
          s = { ...s, careerDayOffDay: day, actionQueue: s.actionQueue?.filter((a) => a.hobbyKind !== 'work_shift') };
          events.push({ title: `${first(s)}: лікарняний, +§${pay}`, subtitle: `${def.label} · робота зачекає`, kind: 'info' });
        }
      }
      put(s);
      // Tea without being asked: for oneself, or from somebody of the family
      if (Math.random() < 0.02 && !asleep(s) && !isLeavingOrAway(s) && !remedyLock({ ...state, money }, s, 'tea')) {
        const free = (o: SimCharacter) => !o.isVisitor && minds(o) && !o.currentAction && !o.actionQueue?.length && !isLeavingOrAway(o);
        const coming = sims.some((o) => o.currentAction?.targetSimId === id && o.currentAction.id.startsWith('ill_give_'));
        const helper = coming || state.party ? undefined : (sims.find((o) => o.id !== id && !o.ill && free(o)) ?? (free(s) ? s : undefined));
        if (helper) put(enqueueSimActions(helper, [{ ...remedyAction(s, 'tea', state.house, helper), auto: true }], state.house, sims));
      }
    }
  }

  if (hour) {
    const winter = seasonOf(day) === 'winter';
    const cool = winter || seasonOf(day) === 'autumn';
    const wet = state.weather === 'rain' || state.weather === 'snow';
    const ill = sims.filter((s) => !s.isVisitor && s.ill && !awayPlace(s));
    for (const { id } of state.sims) {
      const s = get(id)!;
      if (!canCatch(s)) continue;
      const w = weakness(s);
      const from = ill.find((o) => ILLNESSES[o.ill!.id].spreads && Math.hypot(o.x - s.x, o.z - s.z) < 3 && Math.random() < ILLNESSES[o.ill!.id].spreads * w);
      if (from) {
        start(s, from.ill!.id, `Від ${first(from)}`);
        continue;
      }
      // One at a time from outside is enough
      if (sims.some((o) => !o.isVisitor && o.ill)) continue;
      const caughtCold = ((s.wet ?? 0) >= SOAKED || (s.warm ?? 0) <= -EXTREME) ? Math.random() < 0.07 * w : wet && outdoors(state.house, s) && Math.random() < 0.01 * w;
      if (caughtCold || Math.random() < (ILLNESSES.cold.daily / 24) * w * (cool ? 1.7 : 1)) start(s, 'cold', caughtCold ? ((s.warm ?? 0) <= -EXTREME || state.weather === 'snow' ? 'Мороз надворі' : 'Промокнути під дощем легко') : 'Ходить містом');
      else if (Math.random() < (ILLNESSES.flu.daily / 24) * w * (winter ? 2.5 : 1)) start(s, 'flu', 'Ходить містом');
    }
  }
  if (sims !== state.sims || money !== state.money) state = { ...state, sims, money, relationships };
  return doctorVisit(prev, { ...res, state }, dt);
}
