import {
  CHANCE_CARDS,
  ChanceCard,
  ChanceOutcome,
  GOAL_STAGE_POINTS,
  LIFE_REWARDS,
  LifeReward,
  PerkId,
  TallyKey,
  WISHES,
  WISH_MAP,
  Wish,
  lifeGoalOf,
} from '../data/wishes';
import { GameState, SimAction, SimCharacter, SimEmotionId, SimNeeds } from '../types/game';
import { careerDef, hasActiveJob, hoursToNextShift } from './career';
import { awayPlace, isActionRunning } from './gameTime';
import { AGE_STAGE_META, getSimAgeGroup } from './lifecycle';
import { hoursToNextClasses, isPupil } from './school';
import type { SimulationStepResult } from './gameLogic';

/**
 * Everything that happens to a family by itself, on top of the plain simulation step: wishes and the
 * dream of a lifetime, what an ignored need leads to, and decisions at work. It looks at the state
 * before and after a step, so the step itself does not have to know about any of it.
 */

export const MAX_WISHES = 3;
const WISH_LIFE_DAYS = 4;
/** Hours until an empty place is filled again: long enough to see that a wish has come true */
const NEXT_WISH_H = 0.4;
const RETRY_H = 0.1;

const first = (s: { name: string }) => s.name.split(' ')[0];
const idKey = (id: string) => id.replace(/_\d+$/, '');
export const hasPerk = (s: SimCharacter, id: PerkId): boolean => Boolean(s.perks?.includes(id));

/** Need decay with the bought qualities of a Sim. */
export function perkDecay(s: SimCharacter): Partial<Record<keyof SimNeeds, number>> {
  if (!s.perks?.length) return {};
  const out: Partial<Record<keyof SimNeeds, number>> = {};
  if (hasPerk(s, 'early_bird')) out.energy = 0.67;
  if (hasPerk(s, 'light_eater')) out.hunger = 0.67;
  if (hasPerk(s, 'camel')) out.bladder = 0.55;
  if (hasPerk(s, 'spotless')) out.hygiene = 0.5;
  if (hasPerk(s, 'cheerful')) out.fun = out.social = 0.67;
  return out;
}

export function addTally(sim: SimCharacter, gains: Partial<Record<TallyKey, number>>): SimCharacter['tally'] {
  let out = sim.tally;
  for (const k of Object.keys(gains) as TallyKey[]) {
    const v = gains[k] ?? 0;
    if (v > 0) out = { ...out, [k]: (out?.[k] ?? 0) + v };
  }
  return out;
}

/**
 * What a Sim left alone sees to next, or null when all is well. The body comes before pleasure:
 * nobody sits down to a game while starving, or goes to bed hungry.
 */
export function pressingNeed(
  needs: SimNeeds,
  ctx: { night: boolean; leavesSoon: boolean; evening?: boolean; /** Night owls are not sleepy yet */ awake?: boolean }
): keyof SimNeeds | null {
  if (needs.bladder < 28) return 'bladder';
  if (needs.hunger < 28) return 'hunger';
  if (needs.energy < 12) return 'energy';
  if (ctx.leavesSoon) {
    if (needs.hunger < 62) return 'hunger';
    if (needs.bladder < 55) return 'bladder';
    if (needs.hygiene < 55) return 'hygiene';
  }
  // In the evening they hold out until bedtime instead of being wide awake at midnight
  if (needs.energy < (ctx.evening || ctx.awake ? 14 : 32) || (ctx.night && !ctx.awake && needs.energy < 85)) {
    if (needs.hunger < 50) return 'hunger';
    if (needs.bladder < 60) return 'bladder';
    if (needs.hygiene < 25) return 'hygiene';
    return 'energy';
  }
  const [key, value] = (Object.entries(needs) as Array<[keyof SimNeeds, number]>).sort((x, y) => x[1] - y[1])[0];
  return key === 'energy' ? null : value < 50 ? key : null;
}

/** Work or school starts within so many hours */
export function leavesWithin(s: SimCharacter, day: number, timeOfDay: number, hours: number): boolean {
  if (isPupil(s)) return hoursToNextClasses(s, day, timeOfDay) <= hours;
  if (s.careerOnLeave || !hasActiveJob(s, AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime)) return false;
  return hoursToNextShift(s, day, timeOfDay) <= hours;
}

export const withMood = (s: SimCharacter, emotion: SimEmotionId, label: string, now: number, hours: number): SimCharacter => ({
  ...s,
  moodlets: [
    { id: `mood_${label}_${Math.round(now * 100)}`, emotion, label, expiresAtDayTime: now + hours },
    ...(s.moodlets ?? []).filter((m) => m.label !== label),
  ].slice(0, 5),
});

/** Little ones have no wishes yet, and guests keep theirs to themselves. */
export const hasWishes = (s: SimCharacter): boolean =>
  !s.isVisitor && !['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(s));

export function newWish(sim: SimCharacter, state: GameState, random = Math.random): Wish | null {
  // A draw can hit something that is already so
  for (let i = 0; i < 6; i++) {
    const w = drawWish(sim, state, random);
    if (w) return w;
  }
  return null;
}

function drawWish(sim: SimCharacter, state: GameState, random: () => number): Wish | null {
  const taken = new Set((sim.wishes ?? []).map((w) => w.defId));
  const options = WISHES.filter((d) => !taken.has(d.id))
    .map((d) => ({ d, w: d.weight(sim, state) }))
    .filter((x) => x.w > 0);
  let roll = random() * options.reduce((a, x) => a + x.w, 0);
  for (const { d, w } of options) {
    roll -= w;
    if (roll > 0) continue;
    const about = d.subject?.(sim, state);
    if (d.subject && !about) return null;
    const wish: Wish = {
      id: `${d.id}_${state.day}_${Math.floor(random() * 1e6)}`,
      defId: d.id,
      subject: about?.id,
      subjectName: about?.name,
      progress: 0,
      target: d.target ?? 1,
      sinceDay: state.day,
    };
    // Something that is already so is no wish
    return d.met?.(sim, state, wish) ? null : wish;
  }
  return null;
}

export function dropWish(state: GameState, simId: string, wishId: string): GameState {
  const now = state.day * 24 + state.timeOfDay;
  return {
    ...state,
    sims: state.sims.map((s) =>
      s.id === simId ? { ...s, wishes: (s.wishes ?? []).filter((w) => w.id !== wishId), nextWishAt: now + RETRY_H } : s
    ),
  };
}

/** Lengths of a Sim's current dream that are done, 0..4 */
export const goalStage = (s: SimCharacter): number => s.goalStages?.[lifeGoalOf(s).id] ?? 0;

export function rewardProblem(s: SimCharacter, r: LifeReward): string | null {
  if (!r.once && s.perks?.includes(r.id as PerkId)) return 'Уже є';
  if ((s.lifePoints ?? 0) < r.cost) return `Бракує ${r.cost - (s.lifePoints ?? 0)}`;
  const stage = getSimAgeGroup(s);
  if (r.id === 'youth' && stage !== 'young_adult' && stage !== 'adult' && stage !== 'elder') return 'Для дорослих';
  return null;
}

export function buyReward(state: GameState, simId: string, rewardId: string): GameState {
  const r = LIFE_REWARDS.find((x) => x.id === rewardId);
  if (!r) return state;
  return {
    ...state,
    sims: state.sims.map((s) => {
      if (s.id !== simId || rewardProblem(s, r)) return s;
      const next = { ...s, lifePoints: (s.lifePoints ?? 0) - r.cost };
      if (r.id === 'boost_energy') return { ...next, needs: { ...s.needs, energy: 100 } };
      if (r.id === 'boost_all')
        return { ...next, needs: { energy: 100, hunger: 100, bladder: 100, fun: 100, social: 100, hygiene: 100, comfort: 100 } };
      if (r.id === 'youth') return { ...next, ageDays: 0 };
      return { ...next, perks: [...(s.perks ?? []), r.id] };
    }),
  };
}

const cardOf = (id?: string): ChanceCard | undefined => CHANCE_CARDS.find((c) => c.id === id);
export const pendingCard = (state: GameState) => {
  const card = cardOf(state.chance?.cardId);
  const sim = state.sims.find((s) => s.id === state.chance?.simId);
  return card && sim ? { card, sim } : null;
};

/** The player has decided; the career skill helps the luck a little. */
export function decideChance(
  state: GameState,
  option: 0 | 1,
  roll = Math.random()
): { state: GameState; outcome: ChanceOutcome | null } {
  const p = pendingCard(state);
  if (!p) return { state: { ...state, chance: undefined }, outcome: null };
  const { card, sim } = p;
  const skill = sim.skills[careerDef(sim.careerId).primarySkill].level;
  const o = card.options[option];
  const outcome = roll < Math.min(0.95, o.chance + skill * 0.02) || o.chance >= 1 ? o.good : o.bad;
  const now = state.day * 24 + state.timeOfDay;
  return {
    outcome,
    state: {
      ...state,
      chance: undefined,
      money: Math.max(0, state.money + (outcome.money ?? 0)),
      stats: { ...state.stats, moneyEarned: state.stats.moneyEarned + Math.max(0, outcome.money ?? 0) },
      sims: state.sims.map((s) => {
        if (s.id !== sim.id) return s;
        let next: SimCharacter = {
          ...s,
          careerPerformance: Math.max(0, Math.min(100, (s.careerPerformance ?? 25) + (outcome.performance ?? 0))),
          tally: addTally(s, { money: Math.max(0, outcome.money ?? 0) }),
        };
        if (outcome.vacation)
          next = { ...next, careerVacationDays: Math.min(14, (s.careerVacationDays ?? 2) + outcome.vacation) };
        if (outcome.mood) next = withMood(next, outcome.mood.id, outcome.mood.label, now, 8);
        return next;
      }),
    },
  };
}

/** The action a Sim was busy with has just been finished in this step. */
export function finishedAction(before: SimCharacter | undefined, after: SimCharacter, dt: number): SimAction | null {
  const a = before?.currentAction;
  if (!isActionRunning(a) || after.currentAction?.id === a.id) return null;
  return a.elapsedSec + dt >= a.durationSec - 1e-6 ? a : null;
}

/** Time to get up: slept enough, something urgent, or breakfast before work */
const rested = (s: SimCharacter, g: GameState): boolean =>
  (s.needs.energy >= 99.5 && g.timeOfDay >= 5.5 && g.timeOfDay < 21) ||
  s.needs.bladder < 8 ||
  s.needs.hunger < 10 ||
  (s.needs.energy >= 45 && leavesWithin(s, g.day, g.timeOfDay, 1.5));

const CHANCE_PER_SHIFT = 0.22;
/** Hours without food until neighbours call the doctor */
const STARVING_H = 18;
const DOCTOR_FEE = 250;

export function dailyLifeStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  const events = res.events;
  const feedbacks = res.feedbacks;
  let celebrated = res.celebrated;
  const now = state.day * 24 + state.timeOfDay;
  const minute = Math.floor(now * 60) !== Math.floor((prev.day * 24 + prev.timeOfDay) * 60);
  let money = state.money;
  let chance = state.chance;
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const say = (s: SimCharacter, text: string, color: string) =>
    feedbacks.push({
      id: `life_${s.id}_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      worldX: s.x,
      worldY: 2.2,
      worldZ: s.z,
      text,
      color,
      createdAt: performance.now(),
    });

  const finishedTalks = state.sims.flatMap((x) => {
    const talk = finishedAction(before.get(x.id), x, dt)?.socialPayload;
    return talk ? [{ from: x.id, to: talk.targetSimId, tone: talk.tone }] : [];
  });

  const sims = state.sims.map((sim) => {
    if (sim.isVisitor) return sim;
    let s = sim;
    const old = before.get(s.id);
    const done = finishedAction(old, s, dt);
    const stage = getSimAgeGroup(s);
    const baby = stage === 'newborn' || stage === 'infant' || stage === 'toddler';

    // --- What an ignored need leads to -------------------------------------------------------
    if (minute && !baby && !awayPlace(s)) {
      const act = s.currentAction;
      const asleep = isActionRunning(act) && act.animation === 'sleep';
      // Up as soon as rested, or when it is urgent
      if (asleep && !act.id.startsWith('collapse_') && rested(s, state)) {
        if (act.elapsedSec < act.durationSec) s = { ...s, currentAction: { ...act, elapsedSec: act.durationSec } };
      }
      // No film is worth a mishap: a pastime ends early when it is urgent
      else if (
        isActionRunning(act) &&
        s.needs.bladder < 7 &&
        !act.hobbyKind &&
        !act.socialPayload &&
        !act.moneyDelta &&
        (act.needEffects.bladder ?? 0) <= 0 &&
        act.elapsedSec < act.durationSec
      )
        s = { ...s, currentAction: { ...act, elapsedSec: act.durationSec } };
      const relieving = isActionRunning(act) && (act.needEffects.bladder ?? 0) > 0;
      if (s.needs.bladder <= 0.5 && !relieving) {
        s = {
          ...s,
          needs: {
            ...s.needs,
            bladder: 70,
            hygiene: Math.max(0, s.needs.hygiene - 45),
            comfort: Math.max(0, s.needs.comfort - 20),
          },
        };
        s = withMood(s, 'sad', 'Прикра незручність', now, 5);
        events.push({ title: `${first(s)}: не встиг(ла) до туалету`, subtitle: 'Час помитися', kind: 'warning' });
      }
      if (s.needs.energy <= 0.5 && !asleep) {
        s = withMood(
          {
            ...s,
            path: [],
            targetX: s.x,
            targetZ: s.z,
            actionQueue: [],
            carryingProp: null,
            currentAction: {
              id: `collapse_${Date.now()}`,
              label: 'Заснув(ла) від утоми',
              targetX: s.x,
              targetZ: s.z,
              durationSec: 150,
              elapsedSec: 0.01,
              needEffects: { energy: 32, comfort: -25 },
              animation: 'sleep',
            },
          },
          'stressed',
          'Геть без сил',
          now,
          6
        );
        events.push({ title: `${first(s)}: заснув(ла) просто на підлозі`, subtitle: 'Енергія скінчилася', kind: 'warning' });
      }
      if (s.needs.hunger > 0.5) {
        if (s.starvingSince !== undefined) s = { ...s, starvingSince: undefined };
      } else if (s.starvingSince === undefined) {
        s = withMood({ ...s, starvingSince: now }, 'stressed', 'Дуже голодно', now, 8);
        events.push({ title: `${first(s)} голодує`, subtitle: 'Терміново потрібна їжа', kind: 'warning' });
      } else if (now - s.starvingSince >= STARVING_H) {
        const fee = Math.min(money, DOCTOR_FEE);
        money -= fee;
        s = withMood(
          { ...s, starvingSince: undefined, needs: { ...s.needs, hunger: 65, energy: Math.max(s.needs.energy, 45) } },
          'sad',
          'Візит лікарки',
          now,
          12
        );
        events.push({
          title: `До ${first(s)} приїхала лікарка`,
          subtitle: `Сили вичерпалися від голоду · −§${fee}`,
          kind: 'warning',
        });
      }
    }

    // --- Decisions at work --------------------------------------------------------------------
    const work = s.currentAction;
    if (
      !chance &&
      work?.hobbyKind === 'work_shift' &&
      old?.currentAction?.id === work.id &&
      work.elapsedSec >= work.durationSec * 0.4 &&
      old.currentAction.elapsedSec < work.durationSec * 0.4 &&
      Math.random() < CHANCE_PER_SHIFT
    ) {
      const cards = CHANCE_CARDS.filter((c) => !c.careers || c.careers.includes(s.careerId!));
      // A card of the own profession is more likely to come up
      const own = cards.filter((c) => c.careers);
      const from = own.length && Math.random() < 0.35 ? own : cards;
      chance = { simId: s.id, cardId: from[Math.floor(Math.random() * from.length)].id };
    }

    // --- Wishes and the dream of a lifetime ---------------------------------------------------
    if (!hasWishes(s)) return s;
    let points = 0;
    if (s.wishes?.length) {
      // Conversations count for both, whoever began
      const talks = [
        ...(done?.socialPayload ? [{ who: done.socialPayload.targetSimId, tone: done.socialPayload.tone }] : []),
        ...finishedTalks.filter((t) => t.to === s.id).map((t) => ({ who: t.from, tone: t.tone })),
      ].map((t) => ({ ...t, guest: state.sims.find((x) => x.id === t.who)?.visitorFriendId }));
      const granted: NonNullable<SimCharacter['wishesDone']> = [];
      const left: Wish[] = [];
      let changed = false;
      for (const w of s.wishes) {
        const d = WISH_MAP[w.defId];
        if (!d) {
          changed = true;
          continue;
        }
        let progress = w.progress;
        if (d.tally) progress += (s.tally?.[d.tally] ?? 0) - (old?.tally?.[d.tally] ?? 0);
        if (done && d.actions?.includes(idKey(done.id))) progress += 1;
        if (d.social)
          for (const t of talks)
            if (w.subject && (w.subject === t.who || w.subject === t.guest))
              if (d.social === 'any' ? t.tone !== 'conflict' : t.tone === 'romantic') progress += 1;
        if (minute && d.met?.(s, state, w)) progress = w.target;
        if (progress >= w.target) {
          changed = true;
          points += d.points;
          granted.push({ id: w.id, icon: d.icon, label: d.label(w), points: d.points });
          s = withMood(s, 'happy', 'Бажання здійснилося', now, 5);
          events.push({
            title: `${first(s)}: бажання здійснилося`,
            subtitle: `${d.icon} ${d.label(w)} · +${d.points} ★`,
            kind: 'success',
          });
          say(s, `+${d.points} ★`, '#fbbf24');
        } else if (minute && state.day - w.sinceDay >= WISH_LIFE_DAYS) {
          changed = true;
        } else {
          if (progress !== w.progress) changed = true;
          left.push(progress === w.progress ? w : { ...w, progress });
        }
      }
      if (changed) s = { ...s, wishes: left, nextWishAt: left.length < s.wishes!.length ? now + NEXT_WISH_H : s.nextWishAt };
      if (granted.length) s = { ...s, wishesDone: [...(s.wishesDone ?? []), ...granted].slice(-MAX_WISHES) };
    }
    if (minute && (s.wishes?.length ?? 0) < MAX_WISHES && (now >= (s.nextWishAt ?? 0) || s.nextWishAt! > now + NEXT_WISH_H)) {
      const w = newWish(s, state);
      // The first three come at once, later ones one after another
      s = {
        ...s,
        wishes: w ? [...(s.wishes ?? []), w] : (s.wishes ?? []),
        wishesDone: w ? s.wishesDone?.slice(1) : s.wishesDone,
        nextWishAt: s.nextWishAt === undefined && (s.wishes?.length ?? 0) + 1 < MAX_WISHES ? undefined : now + RETRY_H,
      };
    }

    if (minute && ['teen', 'young_adult', 'adult', 'elder'].includes(stage)) {
      const goal = lifeGoalOf(s);
      const at = s.goalStages?.[goal.id] ?? 0;
      const step = goal.stages[at];
      if (step?.every((r) => r.now(s, state) >= r.target)) {
        const gain = GOAL_STAGE_POINTS[at];
        const last = at + 1 === goal.stages.length;
        points += gain;
        celebrated = true;
        s = withMood(
          { ...s, goalStages: { ...s.goalStages, [goal.id]: at + 1 } },
          'excited',
          last ? 'Мрія життя здійснилася' : 'Крок до мрії',
          now,
          last ? 48 : 12
        );
        s = {
          ...s,
          memories: [
            {
              id: `mem_goal_${now}`,
              day: state.day,
              text: last ? `Мрія життя здійснилася: «${goal.id}»` : `Крок ${at + 1} до мрії «${goal.id}»`,
              emotion: 'excited' as const,
            },
            ...(s.memories ?? []),
          ].slice(0, 20),
        };
        events.push({
          title: last ? `${first(s)}: мрія життя здійснилася!` : `${first(s)}: ще крок до мрії`,
          subtitle: `${goal.icon} ${goal.id} · ${at + 1}/${goal.stages.length} · +${gain} ★`,
          kind: 'reward',
        });
      }
    }
    if (points) s = { ...s, lifePoints: (s.lifePoints ?? 0) + points };
    return s;
  });

  state = { ...state, sims, money, chance };
  return { ...res, state, events, feedbacks, celebrated };
}
