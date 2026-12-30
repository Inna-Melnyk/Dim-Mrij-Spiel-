import { ratingsOf, speedOf } from '../data/quality';
import { CATALOG_MAP } from '../data/catalog';
import { homeWorth } from '../data/wishes';
import { FloatingFeedback, GameState, HomeMess, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { finishedAction, hasPerk, withMood } from './dailyLife';
import { awayPlace, isActionRunning } from './gameTime';
import type { SimulationStepResult } from './gameLogic';
import { createEmptySkills } from '../data/content';
import { AGE_STAGE_META, getSimAgeGroup } from './lifecycle';
import { LOT_GATE_CELL } from './lot';
import { buildNavGrid, findPathWorld, findWalkableInteractionSpot, isCellWalkable } from './pathfinding';
import { repairMinutes, skillLevel, UPKEEP_DAYS } from './skills';
import { getWeekday } from './weekdays';

/**
 * The home itself needs looking after: bills, things that break, dirt, now and then a fire in the
 * kitchen and, rarely, a burglar at night. Nothing here can take a Sim's life.
 */

const first = (s: { name: string }) => s.name.split(' ')[0];
const priceOf = (f: PlacedFurniture) => CATALOG_MAP[f.catalogId]?.price ?? 0;
const nameOf = (f: PlacedFurniture) => CATALOG_MAP[f.catalogId]?.name ?? 'Річ';
const money = (n: number) => `§${Math.round(n).toLocaleString('uk-UA')}`;
const centre = (f: PlacedFurniture) => {
  const item = CATALOG_MAP[f.catalogId];
  const turned = f.rotation % 2 === 1;
  const w = item?.width ?? 1;
  const d = item?.depth ?? 1;
  return { x: f.gridX + (turned ? d : w) / 2, z: f.gridZ + (turned ? w : d) / 2 };
};
/** Yard and garden pieces, urns and the like are never stolen, sold or broken */
const isIndoorThing = (f: PlacedFurniture) => {
  const item = CATALOG_MAP[f.catalogId];
  return (
    Boolean(item) && !item.isYardStructure && !item.isGardenBed && item.category !== 'garden' && f.catalogId !== 'memorial_urn'
  );
};

// --- Power and breakdowns ------------------------------------------------------------------------

const BREAKS =
  /toilet|shower|bathtub|vanity_sink|kitchen_sink|dishwasher|stove|fridge|tv_|computer|speaker|coffee_bar|treadmill|washing|laptop|console/;
const PLUMBING = /toilet|shower|bathtub|sink|dishwasher|washing/;
const ELECTRIC = /tv_|computer|speaker|coffee_bar|treadmill|dishwasher|stove|washing|laptop|console/;

const VITAL = /toilet|shower|bathtub|fridge|vanity_sink/;

export const isElectric = (f: PlacedFurniture): boolean => ELECTRIC.test(f.catalogId);
export const powerIsOff = (state: GameState): boolean => Boolean(state.bills?.powerOff);
/** Cannot be used right now, and why */
export const outOfOrder = (state: GameState, f: PlacedFurniture): 'fire' | 'broken' | 'power' | null =>
  state.visitingFriendId
    ? null
    : state.fire?.furnitureId === f.instanceId
      ? 'fire'
      : f.broken
        ? 'broken'
        : powerIsOff(state) && isElectric(f)
          ? 'power'
          : null;

/** The home as Sims may use it: things out of order are left out. */
export function usableHouse(state: GameState, house: HouseLayout): HouseLayout {
  if (!house.furniture.some((f) => outOfOrder(state, f))) return house;
  return { ...house, furniture: house.furniture.filter((f) => !outOfOrder(state, f)) };
}

export const masterFee = (f: PlacedFurniture): number => 60 + Math.round((priceOf(f) * 0.12) / 10) * 10;
export const FIREMEN_FEE = 100;

const canHelp = (s: SimCharacter) =>
  !s.isVisitor && AGE_STAGE_META[getSimAgeGroup(s)].canWalkFreely && getSimAgeGroup(s) !== 'toddler';
const isAdultish = (s: SimCharacter) => canHelp(s) && getSimAgeGroup(s) !== 'child';

export function repairAction(house: HouseLayout, f: PlacedFurniture, sim: SimCharacter): SimAction {
  const spot = findWalkableInteractionSpot(house, f, sim.x, sim.z);
  return {
    id: `repair_${Date.now()}`,
    label: `Ремонт: ${nameOf(f)}`,
    furnitureId: f.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: repairMinutes(sim),
    elapsedSec: 0,
    needEffects: { fun: -6, hygiene: -10 },
    skillGain: { skill: 'handiness', xp: 16 },
    animation: 'garden',
  };
}

export function fightFireAction(house: HouseLayout, f: PlacedFurniture, sim: SimCharacter): SimAction {
  const spot = findWalkableInteractionSpot(house, f, sim.x, sim.z);
  return {
    id: `fire_${Date.now()}`,
    label: 'Гасити пожежу',
    furnitureId: f.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: 60,
    elapsedSec: 0,
    needEffects: { hygiene: -30, fun: -10, energy: -8 },
    animation: 'garden',
  };
}

export function cleanAction(mess: HomeMess): SimAction {
  return {
    id: `clean_${Date.now()}`,
    label: mess.kind === 'puddle' ? 'Витерти калюжу' : mess.kind === 'ash' ? 'Прибрати попіл' : 'Прибрати',
    messId: mess.id,
    targetX: mess.x,
    targetZ: mess.z,
    durationSec: mess.kind === 'ash' ? 20 : 8,
    elapsedSec: 0,
    needEffects: { hygiene: -4 },
    animation: 'garden',
  };
}

/** A repairman comes at once and takes his fee */
export function callMaster(state: GameState, furnitureId: string): GameState {
  const f = state.house.furniture.find((x) => x.instanceId === furnitureId);
  if (!f?.broken || state.money < masterFee(f)) return state;
  return { ...state, money: state.money - masterFee(f), house: mended(state.house, furnitureId) };
}

const mended = (house: HouseLayout, furnitureId: string): HouseLayout => ({
  ...house,
  furniture: house.furniture.map((x) => (x.instanceId === furnitureId ? { ...x, broken: undefined } : x)),
});

// --- Mess ----------------------------------------------------------------------------------------

const MAX_MESS = 9;
export function addMess(house: HouseLayout, kind: HomeMess['kind'], x: number, z: number): HouseLayout {
  const list = house.mess ?? [];
  if (list.length >= MAX_MESS || list.some((m) => Math.hypot(m.x - x, m.z - z) < 0.5)) return house;
  return { ...house, mess: [...list, { id: `mess_${Date.now()}_${Math.floor(Math.random() * 1e6)}`, kind, x, z }] };
}

// --- Bills ---------------------------------------------------------------------------------------

/** Mondays and Thursdays */
const BILL_DAYS = [0, 3];
const BILL_HOUR = 8;
const POWER_OFF_DAYS = 3;
const COLLECTOR_DAYS = 6;

export const billAmount = (state: GameState): number =>
  Math.round(((state.sims.some((s) => !s.isVisitor && s.traits.includes('thrifty')) ? 0.85 : 1) * (25 + homeWorth(state) * 0.007 + 3 * state.house.furniture.filter(isElectric).length)) / 5) * 5;
/** What has to be paid now, the late fee included */
export const billDue = (state: GameState): number => {
  const due = state.bills?.due;
  return due ? Math.round(due.amount * (state.bills?.powerOff ? 1.15 : 1)) : 0;
};
export function payBill(state: GameState): GameState {
  const sum = billDue(state);
  if (!sum || state.money < sum) return state;
  return { ...state, money: state.money - sum, bills: { ...state.bills, due: undefined, powerOff: undefined } };
}
export const setAutopay = (state: GameState, on: boolean): GameState => ({
  ...state,
  bills: { ...state.bills, autopay: on || undefined },
});

// --- Fire ----------------------------------------------------------------------------------------

const FIRE_CHANCE = [0.045, 0.028, 0.014, 0.006];
export const startFire = (state: GameState, f: PlacedFurniture): GameState => ({
  ...state,
  fire: { furnitureId: f.instanceId, ...centre(f), power: 25, since: state.day * 24 + state.timeOfDay },
});
export function callFiremen(state: GameState): GameState {
  if (!state.fire || state.fire.firemenAt !== undefined) return state;
  return {
    ...state,
    money: Math.max(0, state.money - FIREMEN_FEE),
    fire: { ...state.fire, firemenAt: state.day * 24 + state.timeOfDay + 0.2 },
  };
}

// --- Burglar -------------------------------------------------------------------------------------

const BURGLAR_ID = 'burglar';
const BURGLAR_CHANCE = 0.05;
export const burglarOf = (state: GameState) => state.sims.find((s) => s.isBurglar);

function createBurglar(target: PlacedFurniture, house: HouseLayout): SimCharacter {
  const x = LOT_GATE_CELL.x + 0.5;
  const z = LOT_GATE_CELL.z + 0.5;
  const spot = findWalkableInteractionSpot(house, target, x, z);
  return {
    id: BURGLAR_ID,
    name: 'Нічний гість',
    aspiration: '',
    traits: [],
    appearance: {
      gender: 'male',
      ageGroup: 'adult',
      bodyBuild: 'slim',
      faceShape: 'angular',
      eyeColor: '#1f2937',
      eyebrowStyle: 'thick',
      lipColor: '#a8705f',
      facialHair: 'stubble',
      skinTone: '#e8b490',
      hairStyle: 'short',
      hairColor: '#1c1917',
      topColor: '#1f2937',
      bottomColor: '#111827',
      shoeColor: '#0b0f14',
      outfitStyle: 'casual',
      accessory: 'hat',
    },
    needs: { energy: 90, hunger: 90, bladder: 90, fun: 90, social: 90, hygiene: 90, comfort: 90 },
    skills: createEmptySkills(),
    x,
    z,
    rotationY: Math.PI,
    targetX: spot.x,
    targetZ: spot.z,
    path: findPathWorld(house, x, z, spot.x, spot.z),
    currentAction: {
      id: 'steal_1',
      label: 'Щось шукає',
      furnitureId: target.instanceId,
      targetX: spot.x,
      targetZ: spot.z,
      durationSec: 12,
      elapsedSec: 0,
      needEffects: {},
      animation: 'garden',
    },
    actionQueue: [],
    careerLevel: 1,
    careerTitle: 'Нічний гість',
    isVisitor: true,
    isBurglar: true,
  };
}

export const POLICE_REWARD = 150;
/** Caught red-handed: he never touches a thing */
export function callPolice(state: GameState): GameState {
  if (!burglarOf(state)) return state;
  return {
    ...state,
    money: state.money + POLICE_REWARD,
    burglar: undefined,
    sims: state.sims.filter((s) => !s.isBurglar),
  };
}

const owns = (house: HouseLayout, id: string) => house.furniture.some((f) => f.catalogId === id);

// --- The step ------------------------------------------------------------------------------------

export function homeCareStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  if (state.visitingFriendId) return res;
  const { events } = res;
  const feedbacks: FloatingFeedback[] = res.feedbacks;
  const now = state.day * 24 + state.timeOfDay;
  const was = prev.day * 24 + prev.timeOfDay;
  const minute = Math.floor(now * 60) !== Math.floor(was * 60);
  const passed = (hour: number) => Math.floor((now - hour) / 24) > Math.floor((was - hour) / 24);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  let house = state.house;
  let sims = state.sims;
  let fire = state.fire;
  let bills = state.bills;
  let cash = state.money;
  const careful = sims.some((s) => !s.isVisitor && skillLevel(s, 'handiness') >= 7) ? 0.5 : 1;
  const golden = sims.some((s) => !s.isVisitor && hasPerk(s, 'golden_hands'));
  const cheer = (emotion: 'stressed' | 'sad' | 'happy', label: string, hours: number) => {
    sims = sims.map((s) => (s.isVisitor || awayPlace(s) || !canHelp(s) ? s : withMood(s, emotion, label, now, hours)));
  };

  // One mishap at a time is plenty
  let brokenToday = house.furniture.filter((f) => f.broken).length >= 2;

  // Finished actions: wear, repairs, crumbs, cleaning
  for (const s of sims) {
    const done = finishedAction(before.get(s.id), s, dt);
    if (!done) continue;
    const f = done.furnitureId ? house.furniture.find((x) => x.instanceId === done.furnitureId) : undefined;
    if (done.messId) {
      house = { ...house, mess: (house.mess ?? []).filter((m) => m.id !== done.messId) };
      continue;
    }
    if (f && done.id.startsWith('repair_')) {
      house = mended(house, f.instanceId);
      events.push({ title: `${first(s)}: усе полагоджено`, subtitle: nameOf(f), kind: 'success' });
      continue;
    }
    if (s.isVisitor && !s.isBurglar) continue;
    if (f && s.isBurglar) {
      if (done.id.startsWith('steal_')) {
        house = { ...house, furniture: house.furniture.filter((x) => x !== f) };
        const back = Math.round(priceOf(f) * 0.4);
        cash += back;
        events.push({
          title: `Крадіжка! Зникло: ${nameOf(f)}`,
          subtitle: `Страхова компенсація +${money(back)} · сигналізація допоможе`,
          kind: 'warning',
        });
        cheer('stressed', 'Крадіжка вдома', 12);
      }
      continue;
    }
    if (done.hobbyKind === 'eat_meal' && !CATALOG_MAP[f?.catalogId ?? '']?.isYardStructure && Math.random() < 0.3) {
      house = addMess(house, 'crumbs', s.x, s.z);
    }
    if (f && !f.broken && !f.sturdy && state.day > 2 && !brokenToday && BREAKS.test(f.catalogId)) {
      const cheapness = Math.max(0.5, Math.min(1.6, 320 / Math.max(80, priceOf(f))));
      if (Math.random() < 0.011 * (s.traits.includes('clumsy') ? 3 : 1) * cheapness * (golden ? 0.15 : 1) * careful * (state.day - (f.serviced ?? -99) < UPKEEP_DAYS ? 0.25 : 1)) {
        house = { ...house, furniture: house.furniture.map((x) => (x.instanceId === f.instanceId ? { ...x, broken: true } : x)) };
        brokenToday = true;
        if (PLUMBING.test(f.catalogId)) house = addMess(house, 'puddle', s.x, s.z);
        events.push({ title: `Зламалося: ${nameOf(f)}`, subtitle: 'Торкніться, щоб полагодити', kind: 'warning' });
      }
    }
    if (f && done.hobbyKind === 'cook_stove' && !fire && state.day > 2) {
      const level = s.skills.cooking.level;
      if (Math.random() < (level >= 10 ? 0 : (FIRE_CHANCE[level - 1] ?? 0.002) / speedOf(ratingsOf(f).cook) ** 3)) {
        fire = startFire(state, f).fire;
        events.push({ title: 'Пожежа!', subtitle: `Горить: ${nameOf(f)}`, kind: 'warning' });
      }
    }
  }

  // Dirt gathers by itself, a robot takes care of it
  if (passed(9) || passed(18)) {
    const people = sims.filter((s) => !s.isVisitor).length;
    for (let i = 0; i < Math.min(3, Math.ceil(people / 2)); i++) {
      if (owns(house, 'robot_vacuum') && !bills?.powerOff) break;
      const tiles = Object.entries(house.floorTiles)
        .filter(([, v]) => !/deck|stone|bare/.test(v))
        .map(([k]) => k.split(',').map(Number));
      const t = tiles[Math.floor(Math.random() * tiles.length)];
      if (t && isCellWalkable(buildNavGrid(house), t[0], t[1])) house = addMess(house, 'dirt', t[0] + 0.5, t[1] + 0.5);
    }
    const count = house.mess?.length ?? 0;
    if (count >= 5) cheer('stressed', 'Удома безлад', 7);
  }
  if (
    minute &&
    owns(house, 'robot_vacuum') &&
    !bills?.powerOff &&
    house.mess?.some((m) => m.kind !== 'puddle') &&
    Math.random() < 0.03
  ) {
    const gone = house.mess.find((m) => m.kind !== 'puddle')!;
    house = { ...house, mess: house.mess.filter((m) => m !== gone) };
  }

  // Bills
  if (passed(BILL_HOUR) && state.day > 1) {
    const due = bills?.due;
    if (!due && BILL_DAYS.includes(getWeekday(state.day))) {
      const amount = billAmount({ ...state, house });
      if (bills?.autopay && cash >= amount) {
        cash -= amount;
        events.push({ title: `Рахунки сплачено: −${money(amount)}`, subtitle: 'Автоматично', kind: 'info' });
      } else {
        bills = { ...bills, due: { amount, sinceDay: state.day } };
        events.push({
          title: `Рахунок за дім: ${money(amount)}`,
          subtitle: `Сплатіть у поштовій скриньці або телефоні`,
          kind: 'info',
        });
      }
    } else if (due) {
      const late = state.day - due.sinceDay;
      if (late === POWER_OFF_DAYS - 1)
        events.push({ title: 'Рахунок досі не сплачено', subtitle: 'Завтра вимкнуть світло', kind: 'warning' });
      if (late >= POWER_OFF_DAYS && !bills?.powerOff) {
        bills = { ...bills, powerOff: true };
        events.push({ title: 'Світло вимкнено', subtitle: 'Сплатіть рахунок, щоб усе запрацювало', kind: 'warning' });
        cheer('stressed', 'Немає світла', 12);
      } else if (late >= COLLECTOR_DAYS) {
        const sum = billDue({ ...state, bills });
        const taken: PlacedFurniture[] = [];
        let worth = cash >= sum ? sum : 0;
        if (worth) cash -= sum;
        for (const f of [...house.furniture].filter(isIndoorThing).sort((a, b) => priceOf(b) - priceOf(a))) {
          if (worth >= sum) break;
          // Nobody is left without a bed, a toilet or a fridge
          if (/bed|crib|toilet|fridge|stove/.test(f.catalogId)) continue;
          taken.push(f);
          worth += priceOf(f) * 0.6;
        }
        house = { ...house, furniture: house.furniture.filter((f) => !taken.includes(f)) };
        bills = { ...bills, due: undefined, powerOff: undefined };
        events.push({
          title: 'Прийшов виконавець',
          subtitle: taken.length ? `Забрав за борг: ${taken.map(nameOf).join(', ')}` : `Списав борг −${money(sum)}`,
          kind: 'warning',
        });
      }
    }
  }

  // Fire
  if (fire) {
    const burning = house.furniture.find((f) => f.instanceId === fire!.furnitureId);
    if (!burning) fire = undefined;
    else {
      const fighters = sims.filter((s) => isActionRunning(s.currentAction) && s.currentAction!.id.startsWith('fire_')).length;
      let power = fire.power + dt * (fighters ? -3.2 * fighters : 1.1);
      if (minute && fire.firemenAt === undefined && owns(house, 'smoke_detector')) {
        fire = { ...fire, firemenAt: now + 0.12 };
        events.push({ title: 'Датчик диму викликав пожежників', subtitle: 'Уже їдуть', kind: 'info' });
      }
      if (fire.firemenAt !== undefined && now >= fire.firemenAt) {
        power = 0;
        events.push({ title: 'Пожежники все погасили', subtitle: nameOf(burning), kind: 'success' });
      } else if (power <= 0) events.push({ title: 'Пожежу погашено!', subtitle: 'Молодці!', kind: 'success' });
      if (power <= 0) {
        fire = undefined;
        house = { ...house, furniture: house.furniture.map((x) => (x === burning ? { ...x, broken: true } : x)) };
        cheer('stressed', 'Пережили пожежу', 6);
      } else if (power >= 100) {
        const back = Math.round(priceOf(burning) * 0.4);
        cash += back;
        house = addMess({ ...house, furniture: house.furniture.filter((x) => x !== burning) }, 'ash', fire.x, fire.z);
        events.push({ title: `Згоріло: ${nameOf(burning)}`, subtitle: `Страховка +${money(back)}`, kind: 'warning' });
        const near = house.furniture.find(
          (f) => isIndoorThing(f) && Math.hypot(centre(f).x - fire!.x, centre(f).z - fire!.z) < 1.8
        );
        fire = near && !fire.spread && Math.random() < 0.5 ? { ...startFire(state, near).fire!, spread: true } : undefined;
        cheer('sad', 'Наслідки пожежі', 12);
      } else fire = { ...fire, power };
      if (!fire) sims = sims.map((s) => (s.currentAction?.id.startsWith('fire_') ? { ...s, currentAction: null } : s));
    }
  }

  // Whoever is free lends a hand
  if (minute) {
    const taken = new Set(sims.map((s) => s.currentAction?.messId ?? s.currentAction?.furnitureId).filter(Boolean));
    const send = (s: SimCharacter, act: SimAction): SimCharacter => ({
      ...s,
      currentAction: act,
      path: findPathWorld(house, s.x, s.z, act.targetX, act.targetZ),
      targetX: act.targetX,
      targetZ: act.targetZ,
      carryingProp: null,
    });
    const burning = fire && house.furniture.find((f) => f.instanceId === fire!.furnitureId);
    if (fire && burning) {
      const helpers = sims
        .filter((s) => isAdultish(s) && !awayPlace(s) && !s.pregnancy)
        .sort((a, b) => Math.hypot(a.x - fire!.x, a.z - fire!.z) - Math.hypot(b.x - fire!.x, b.z - fire!.z))
        .slice(0, 1);
      // A short moment of panic, then they run for the extinguisher
      if (now - fire.since > 0.06)
        for (const h of helpers)
          if (!h.currentAction?.id.startsWith('fire_'))
            sims = sims.map((s) => (s.id === h.id ? send({ ...s, actionQueue: [] }, fightFireAction(house, burning, s)) : s));
    }
    sims = sims.map((s) => {
      if (fire || !canHelp(s) || s.currentAction || s.actionQueue?.length || (s.path?.length ?? 0) > 0) return s;
      const well = s.needs.bladder > 30 && s.needs.hunger > 30 && s.needs.energy > 25;
      // Without a toilet, a bath or a fridge nobody waits for long
      const handy = hasPerk(s, 'golden_hands') || skillLevel(s, 'handiness') >= 3 || s.traits.includes('genius');
      const broken =
        isAdultish(s) &&
        s.needs.energy > 15 &&
        house.furniture.find((f) => f.broken && !taken.has(f.instanceId) && (well || VITAL.test(f.catalogId)));
      if (broken && Math.random() < (VITAL.test(broken.catalogId) ? 0.12 : handy ? 0.02 : 0.004)) {
        taken.add(broken.instanceId);
        return send(s, repairAction(house, broken, s));
      }
      const mess = well && house.mess?.find((m) => !taken.has(m.id));
      if (mess && Math.random() < (s.traits.includes('neat') ? 0.25 : s.traits.includes('messy') ? 0 : s.traits.includes('lazy') ? 0.003 : 0.012)) {
        taken.add(mess.id);
        return send(s, cleanAction(mess));
      }
      return s;
    });
  }

  // Burglar
  let burglar = state.burglar;
  if (
    passed(1.5) &&
    state.day > 6 &&
    !sims.some((s) => s.isBurglar) &&
    state.day - (burglar?.lastDay ?? 0) > 5 &&
    Math.random() < BURGLAR_CHANCE
  ) {
    const loot = house.furniture
      .filter(
        (f) =>
          isIndoorThing(f) &&
          !/bed|crib|toilet|fridge|stove|sink|bath|shower|counter|wardrobe|robot|detector|alarm/.test(f.catalogId)
      )
      .filter((f) => priceOf(f) >= 120)
      .sort((a, b) => priceOf(b) - priceOf(a));
    if (loot.length) {
      sims = [...sims, createBurglar(loot[0], house)];
      burglar = { lastDay: state.day };
      events.push({ title: 'Хтось лізе в дім!', subtitle: 'Торкніться сирени, щоб викликати поліцію', kind: 'warning' });
    }
  }
  const thief = sims.find((s) => s.isBurglar);
  if (thief) {
    const act = thief.currentAction;
    const inside = act?.id.startsWith('steal_') && act.elapsedSec > 0;
    if (inside && minute) {
      const awake = sims.find((s) => isAdultish(s) && !awayPlace(s) && s.currentAction?.animation !== 'sleep');
      if (owns(house, 'alarm_sensor') && !bills?.powerOff) {
        cash += POLICE_REWARD;
        sims = sims.filter((s) => !s.isBurglar);
        events.push({
          title: 'Сигналізація спрацювала!',
          subtitle: `Злодія спіймано · подяка +${money(POLICE_REWARD)}`,
          kind: 'reward',
        });
      } else if (awake && Math.random() < 0.12) {
        sims = sims.filter((s) => !s.isBurglar);
        events.push({ title: `${first(awake)} сполохав(ла) злодія`, subtitle: 'Він утік із порожніми руками', kind: 'success' });
      }
    } else if (!act && (thief.path?.length ?? 0) === 0) {
      // Out through the gate and away
      const gx = LOT_GATE_CELL.x + 0.5;
      const gz = LOT_GATE_CELL.z + 0.5;
      const out = Math.hypot(thief.x - gx, thief.z - gz) < 1.2;
      const path = out ? [] : findPathWorld(house, thief.x, thief.z, gx, gz);
      sims =
        out || !path.length
          ? sims.filter((s) => !s.isBurglar)
          : sims.map((s) => (s.isBurglar ? { ...s, path, targetX: gx, targetZ: gz } : s));
    }
  }

  if (
    house === state.house &&
    sims === state.sims &&
    fire === state.fire &&
    bills === state.bills &&
    cash === state.money &&
    burglar === state.burglar
  )
    return res;
  state = { ...state, house, sims, fire, bills, money: cash, burglar };
  return { ...res, state, events, feedbacks };
}
