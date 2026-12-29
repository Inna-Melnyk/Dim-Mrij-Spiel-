/** Cats and dogs of the household: what they need, what they do all day and what people do with them */
import { UP_DX } from './lot';
import { GameState, HouseLayout, Pet, PetKind, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import type { SimulationStepResult } from './gameLogic';
import { finishedAction, withMood } from './dailyLife';
import { awayPlace, isActionRunning } from './gameTime';
import { addMess } from './homeCare';
import { getSimAgeGroup } from './lifecycle';
import { OUTING_MAP } from '../data/outings';
import { outingAction } from './outings';
import { openSpot } from './toddler';
import { findPathWorld, findWalkableInteractionSpot, pickRandomWalkablePoint } from './pathfinding';

export const MAX_PETS = 3;
export const PET_PRICE: Record<PetKind, number> = { cat: 180, dog: 240 };
export const PET_FOOD_PRICE = 6;
const VET_FEE = 120;
/** Portions in a full bowl */
export const BOWL_PORTIONS = 4;

export const PET_TRICKS = ['Сидіти', 'Дати лапу', 'Покрутитися'] as const;

const COATS: Record<PetKind, Array<[string, string]>> = {
  cat: [
    ['#d98a3d', '#fff1dc'],
    ['#4b4f57', '#f4f4f2'],
    ['#26282d', '#26282d'],
    ['#eee6da', '#b98d63'],
    ['#8d8f94', '#dfe1e4'],
  ],
  dog: [
    ['#b9773e', '#fbeed9'],
    ['#2c2a2b', '#c98a4e'],
    ['#efe6d6', '#d0a26c'],
    ['#6d4a33', '#ead8c0'],
    ['#8b8d92', '#ffffff'],
  ],
};
const NAMES: Record<PetKind, string[]> = {
  cat: ['Мурко', 'Сніжка', 'Пломбір', 'Оливка', 'Хмаринка', 'Кекс', 'Марципан', 'Іскра'],
  dog: ['Бублик', 'Рудий', 'Тайга', 'Барвінок', 'Персик', 'Грім', 'Вишня', 'Компас'],
};

/** Who waits at the shelter today: the same four all day long */
export function shelterPets(day: number): Pet[] {
  let seed = Math.floor(day) * 7919 + 13;
  const rnd = (n: number) => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return Math.floor((seed / 0x7fffffff) * n) % n;
  };
  const used = new Set<string>();
  return (['dog', 'cat', 'dog', 'cat'] as PetKind[]).map((kind, i) => {
    let name = NAMES[kind][rnd(NAMES[kind].length)];
    while (used.has(name)) name = NAMES[kind][(NAMES[kind].indexOf(name) + 1) % NAMES[kind].length];
    used.add(name);
    const [coat, mark] = COATS[kind][(rnd(COATS[kind].length) + (i > 1 ? 1 : 0)) % COATS[kind].length];
    return {
      id: `pet_${day}_${i}`,
      kind,
      name,
      coat,
      mark,
      needs: { food: 60, fun: 45, love: 40, rest: 80 },
      bond: {},
      tricks: 0,
      x: 5,
      z: 8,
      rot: 0,
      path: [],
      act: null,
    };
  });
}

export function adoptProblem(state: GameState, pet: Pet): string | null {
  const pets = state.pets ?? [];
  if (pets.some((p) => p.id === pet.id)) return 'Уже вдома';
  if (pets.length >= MAX_PETS) return `Не більше ${MAX_PETS} улюбленців`;
  return state.money < PET_PRICE[pet.kind] ? 'Бракує грошей' : null;
}

export function adoptPet(state: GameState, pet: Pet, name: string): GameState {
  if (adoptProblem(state, pet)) return state;
  const spot = pickRandomWalkablePoint(state.house, 5, 7) ?? { x: 5.5, z: 8.5 };
  const now = state.day * 24 + state.timeOfDay;
  return {
    ...state,
    money: state.money - PET_PRICE[pet.kind],
    pets: [...(state.pets ?? []), { ...pet, name: name.trim().slice(0, 14) || pet.name, x: spot.x, z: spot.z }],
    sims: state.sims.map((s) => (s.isVisitor ? s : withMood(s, 'excited', 'Новий друг у домі', now, 24))),
  };
}

export const renamePet = (state: GameState, id: string, name: string): GameState => ({
  ...state,
  pets: state.pets?.map((p) => (p.id === id ? { ...p, name: name.trim().slice(0, 14) || p.name } : p)),
});

export const rehomePet = (state: GameState, id: string): GameState => ({ ...state, pets: state.pets?.filter((p) => p.id !== id) });

export const petMood = (p: Pet): string => {
  if (p.needs.food < 25) return 'Голодний погляд';
  if (p.needs.rest < 20) return 'Хоче спати';
  if (p.needs.love < 25) return 'Скучає за вами';
  if (p.needs.fun < 25) return 'Хоче гратися';
  return Object.values(p.needs).every((v) => v > 60) ? 'Щасливий хвіст' : 'Усе добре';
};

export type PetCare = 'stroke' | 'play' | 'feed' | 'train' | 'show' | 'walk';

const CARE: Record<Exclude<PetCare, 'walk'>, Pick<SimAction, 'label' | 'durationSec' | 'needEffects' | 'animation'>> = {
  stroke: { label: 'Погладити', durationSec: 10, needEffects: { fun: 12, social: 14, comfort: 6 }, animation: 'garden' },
  play: { label: 'Погратися', durationSec: 30, needEffects: { fun: 38, social: 12, energy: -4 }, animation: 'play' },
  feed: { label: 'Нагодувати з рук', durationSec: 5, needEffects: { social: 4 }, animation: 'garden' },
  train: { label: 'Вчити трюк', durationSec: 40, needEffects: { fun: 14, energy: -4 }, animation: 'talk' },
  show: { label: 'Показати трюк', durationSec: 10, needEffects: { fun: 26, social: 8 }, animation: 'talk' },
};

export function petAction(pet: Pet, care: PetCare, day: number): SimAction {
  if (care === 'walk') {
    const act = outingAction(OUTING_MAP.park, day, [], undefined);
    return { ...act, label: `Прогулянка: ${pet.name}`, durationSec: 50, pet: { id: pet.id, care } };
  }
  const { label, ...rest } = CARE[care];
  return {
    ...rest,
    id: `pet_${care}_${Date.now()}`,
    label: `${label}: ${pet.name}`,
    targetX: pet.x,
    targetZ: pet.z,
    elapsedSec: 0,
    pet: { id: pet.id, care },
  };
}

export function fillBowlAction(house: HouseLayout, bowl: PlacedFurniture, from: { x: number; z: number }): SimAction {
  const spot = findWalkableInteractionSpot(house, bowl, from.x, from.z);
  return {
    id: `pet_bowl_${Date.now()}`,
    label: 'Насипати корму',
    furnitureId: bowl.instanceId,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: 5,
    elapsedSec: 0,
    needEffects: {},
    animation: 'garden',
  };
}

const clamp = (v: number) => Math.max(0, Math.min(100, v));
const DECAY = { food: 5, fun: 6, love: 3.2, rest: 5 };
/** Cells per game minute */
const SPEED = { cat: 1.1, dog: 1.35 };
const first = (s: SimCharacter) => s.name.split(' ')[0];
const centre = (f: PlacedFurniture) => ({ x: f.gridX + 0.5, z: f.gridZ + 0.5 });

export function petsStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  if (!state.pets?.length || state.visitingFriendId) return res;
  const events = res.events;
  const feedbacks = res.feedbacks;
  const now = state.day * 24 + state.timeOfDay;
  const minute = Math.floor(now * 60) !== Math.floor((prev.day * 24 + prev.timeOfDay) * 60);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  let { house, sims, money } = state;
  let feedbackSeq = 0;
  const heart = (p: Pet, text: string, color: string) =>
    feedbacks.push({ id: `pet_${p.id}_${Math.round(now * 60)}_${feedbackSeq++}`, text, worldX: p.x, worldY: 0.9, worldZ: p.z, color, createdAt: performance.now() });
  const night = state.timeOfDay >= 22 || state.timeOfDay < 6;

  // A full bowl costs a little money
  for (const s of sims) {
    const done = finishedAction(before.get(s.id), s, dt);
    if (done?.id.startsWith('pet_bowl_') && money >= PET_FOOD_PRICE) {
      money -= PET_FOOD_PRICE;
      house = { ...house, furniture: house.furniture.map((f) => (f.instanceId === done.furnitureId ? { ...f, petFood: BOWL_PORTIONS } : f)) };
    }
  }

  const pets = state.pets.map((old): Pet => {
    const p: Pet = { ...old, needs: { ...old.needs } };
    const resting = p.act?.id === 'sleep';
    if (minute) {
      for (const k of ['food', 'fun', 'love', 'rest'] as const) p.needs[k] = clamp(p.needs[k] - (DECAY[k] / 60) * (resting && k !== 'food' ? 0.3 : 1));
      if (resting) p.needs.rest = clamp(p.needs.rest + 14 / 60);
    }

    // --- Somebody is busy with this pet --------------------------------------------------------
    const carer = sims.find((s) => s.currentAction?.pet?.id === p.id);
    for (const s of sims) {
      const done = finishedAction(before.get(s.id), s, dt);
      if (done?.pet?.id !== p.id) continue;
      const care = done.pet.care;
      const bond = clamp((p.bond[s.id] ?? 0) + { stroke: 5, play: 8, feed: 5, train: 6, show: 4, walk: 10 }[care]);
      if ((p.bond[s.id] ?? 0) < 60 && bond >= 60) {
        events.push({ title: `${p.name} і ${first(s)}: нерозлийвода`, subtitle: 'Тепер зустрічатиме біля дверей', kind: 'reward' });
      }
      p.bond = { ...p.bond, [s.id]: bond };
      p.needs.love = clamp(p.needs.love + (care === 'stroke' ? 45 : 22));
      if (care === 'play') p.needs.fun = clamp(p.needs.fun + 65);
      if (care === 'walk') p.needs.fun = 100;
      if (care === 'feed') {
        p.needs.food = 100;
        money = Math.max(0, money - PET_FOOD_PRICE);
      }
      if (care === 'train') {
        const was = Math.floor(p.tricks);
        p.tricks = Math.min(PET_TRICKS.length, p.tricks + (p.kind === 'dog' ? 0.5 : 0.34));
        if (p.tricks > PET_TRICKS.length - 0.05) p.tricks = PET_TRICKS.length;
        if (Math.floor(p.tricks) > was) events.push({ title: `${p.name}: новий трюк!`, subtitle: PET_TRICKS[was], kind: 'success' });
      }
      p.act = null;
      p.x = Math.abs(p.x - s.x) + Math.abs(p.z - s.z) > 4 ? s.x : p.x;
      p.z = p.x === s.x ? s.z : p.z;
      sims = sims.map((x) => (x.id === s.id ? withMood(x, 'happy', p.kind === 'cat' ? 'Муркотіння' : 'Вірний хвіст', now, 4) : x));
      heart(p, '♥', '#fb7185');
    }
    if (carer?.currentAction) {
      const act = carer.currentAction;
      p.away = act.pet?.care === 'walk' && isActionRunning(act);
      if (p.away) return p;
      const waitX = act.targetX;
      const waitZ = act.targetZ;
      const far = Math.hypot(p.x - waitX, p.z - waitZ);
      if (far > 1.3 && p.path.length === 0) p.path = findPathWorld(house, p.x, p.z, waitX, waitZ);
      if (far <= 1.3) p.path = [];
      if (p.path.length === 0) {
        p.rot = Math.atan2(carer.x - p.x, carer.z - p.z);
        const running = isActionRunning(act);
        p.act = { id: running && act.pet?.care === 'play' ? 'play' : running && act.pet?.care === 'show' ? 'trick' : 'sit', until: now + 0.2 };
        // Two bodies need a little room
        const d = Math.hypot(p.x - carer.x, p.z - carer.z);
        if (running && d < 0.55) {
          const a = d > 0.02 ? Math.atan2(p.x - carer.x, p.z - carer.z) : carer.rotationY;
          // Not into a wall or a cupboard
          const aside = openSpot(house, carer, { x: carer.x + Math.sin(a), z: carer.z + Math.cos(a) }, 0.6);
          if (aside) Object.assign(p, aside);
        }
        return p;
      }
    } else p.away = false;

    // --- Walking ---------------------------------------------------------------------------------
    if (p.path.length > 0) {
      let left = SPEED[p.kind] * dt;
      const path = [...p.path];
      while (left > 0 && path.length > 0) {
        const dx = path[0].x - p.x;
        const dz = path[0].z - p.z;
        const d = Math.hypot(dx, dz);
        if (Math.abs(dx) > UP_DX / 2) {
          p.x = path[0].x;
          p.z = path[0].z;
          path.shift();
          continue;
        }
        if (d > 0.01) p.rot = Math.atan2(dx, dz);
        if (d <= left) {
          p.x = path[0].x;
          p.z = path[0].z;
          left -= d;
          path.shift();
        } else {
          p.x += (dx / d) * left;
          p.z += (dz / d) * left;
          left = 0;
        }
      }
      p.path = path;
      if (path.length > 0) return p;
    }

    // --- Its own life ----------------------------------------------------------------------------
    if (p.act?.id === 'eat' && now >= p.act.until) {
      const bowl = house.furniture.find((f) => f.instanceId === p.act?.furnitureId);
      if (bowl?.petFood) {
        p.needs.food = 100;
        house = { ...house, furniture: house.furniture.map((f) => (f === bowl ? { ...f, petFood: (f.petFood ?? 1) - 1 } : f)) };
      }
      p.act = null;
    }
    if (p.act?.id === 'play' && now >= p.act.until) {
      p.needs.fun = clamp(p.needs.fun + 30);
      p.act = null;
    }
    if (p.act?.id === 'sleep' && (p.needs.rest >= 99 || p.needs.food < 8) && !(night && p.needs.food >= 8)) p.act = null;
    if (p.act && now < p.act.until) return p;
    if (!minute) return p;
    p.act = null;

    const goTo = (x: number, z: number, act: NonNullable<Pet['act']>) => {
      p.path = findPathWorld(house, p.x, p.z, x, z);
      p.act = act;
    };
    const bowl = house.furniture.find((f) => f.catalogId === 'pet_bowl' && (f.petFood ?? 0) > 0);
    if (p.needs.food < 45 && bowl) {
      const at = findWalkableInteractionSpot(house, bowl, p.x, p.z);
      goTo(at.x, at.z, { id: 'eat', until: now + 0.35, furnitureId: bowl.instanceId });
    } else if (p.needs.rest < 25 || (night && p.needs.rest < 90)) {
      const bed = house.furniture.find((f) => f.catalogId === 'pet_bed' && !state.pets!.some((o) => o.id !== p.id && o.act?.furnitureId === f.instanceId));
      const at = bed ? centre(bed) : (pickRandomWalkablePoint(house, p.x, p.z) ?? p);
      goTo(at.x, at.z, { id: 'sleep', until: now + 9, furnitureId: bed?.instanceId });
    } else {
      const roll = Math.random();
      const home = sims.filter((s) => !s.isVisitor && !awayPlace(s));
      const friend = [...home].sort((a, b) => (p.bond[b.id] ?? 0) - (p.bond[a.id] ?? 0))[0];
      const tree = p.kind === 'cat' && house.furniture.find((f) => f.catalogId === 'cat_tree');
      if (roll < 0.3 && friend) goTo(friend.x + 0.8, friend.z + 0.5, { id: 'sit', until: now + 0.6 });
      else if (roll < 0.5 && tree) {
        const at = findWalkableInteractionSpot(house, tree, p.x, p.z);
        goTo(at.x, at.z, { id: 'play', until: now + 0.6 });
      } else if (roll < 0.65) p.act = { id: 'play', until: now + 0.3 };
      else {
        const at = pickRandomWalkablePoint(house, p.x, p.z);
        if (at) goTo(at.x, at.z, { id: 'sit', until: now + 0.35 + Math.random() * 0.6 });
      }
      // Muddy paws
      if (p.kind === 'dog' && Math.random() < 0.02) house = addMess(house, 'dirt', p.x, p.z);
    }
    return p;
  });

  // --- What hunger leads to, and warm welcomes ---------------------------------------------------
  const cared = pets.map((p): Pet => {
    const was = state.pets!.find((o) => o.id === p.id)!;
    if (was.needs.food >= 20 && p.needs.food < 20)
      events.push({ title: `${p.name} просить їсти`, subtitle: 'Насипте корму в миску або нагодуйте з рук', kind: 'warning' });
    if (p.needs.food > 0) return p.hungrySince === undefined ? p : { ...p, hungrySince: undefined };
    if (p.hungrySince === undefined) return { ...p, hungrySince: now };
    if (now - p.hungrySince < 20) return p;
    const fee = Math.min(money, VET_FEE);
    money -= fee;
    events.push({ title: `${p.name}: візит ветеринарки`, subtitle: `Сили вичерпалися від голоду · −§${fee}`, kind: 'warning' });
    return { ...p, needs: { ...p.needs, food: 80 }, hungrySince: undefined };
  });

  for (const s of sims) {
    const old = before.get(s.id);
    if (s.isVisitor || !old || !awayPlace(old) || awayPlace(s) || old.currentAction?.pet) continue;
    const fan = cared.find((p) => (p.bond[s.id] ?? 0) >= 60 && p.act?.id !== 'sleep');
    if (!fan) continue;
    fan.path = findPathWorld(house, fan.x, fan.z, s.x, s.z);
    fan.act = { id: 'sit', until: now + 0.8 };
    sims = sims.map((x) => (x.id === s.id ? withMood(x, 'happy', `${fan.name} зустрічає вдома`, now, 5) : x));
  }

  // --- The family looks after them without being told ----------------------------------------------
  if (minute) {
    const taken = new Set(sims.map((s) => s.currentAction?.pet?.id).filter(Boolean));
    let filling = sims.some((s) => [s.currentAction, ...(s.actionQueue ?? [])].some((a) => a?.id.startsWith('pet_bowl_')));
    sims = sims.map((s) => {
      if (s.isVisitor || s.currentAction || s.actionQueue?.length || (s.path?.length ?? 0) > 0) return s;
      const stage = getSimAgeGroup(s);
      if (['newborn', 'infant', 'toddler'].includes(stage) || s.needs.bladder < 30 || s.needs.hunger < 30 || s.needs.energy < 20) return s;
      const start = (act: SimAction): SimCharacter => ({
        ...s,
        currentAction: act,
        path: findPathWorld(house, s.x, s.z, act.targetX, act.targetZ),
        targetX: act.targetX,
        targetZ: act.targetZ,
      });
      const empty = house.furniture.find((f) => f.catalogId === 'pet_bowl' && !f.petFood);
      if (empty && !filling && money >= PET_FOOD_PRICE && Math.random() < 0.05) {
        filling = true;
        return start(fillBowlAction(house, empty, s));
      }
      const free = cared.filter((p) => !taken.has(p.id) && !p.away && p.act?.id !== 'sleep');
      const hungry = free.find((p) => p.needs.food < 15);
      if (hungry && money >= PET_FOOD_PRICE && Math.random() < 0.08) {
        taken.add(hungry.id);
        return start(petAction(hungry, 'feed', state.day));
      }
      const dull = free.find((p) => p.needs.love < 55 || p.needs.fun < 45);
      if (dull && !night && Math.random() < 0.012) {
        taken.add(dull.id);
        return start(petAction(dull, dull.needs.fun < 45 ? 'play' : 'stroke', state.day));
      }
      return s;
    });
  }

  return { ...res, state: { ...state, house, sims, money, pets: cared } };
}
