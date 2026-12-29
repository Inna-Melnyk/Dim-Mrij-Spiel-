/** Children who join the family: births, twins and adoption, and a cot for everyone who needs one. */
import { SKIN_TONES, EYE_COLORS } from '../data/catalog';
import { createEmptySkills } from '../data/content';
import type { AgeGroupId, FamilyRoleId, GameState, HouseLayout, PlacedFurniture, SimCharacter } from '../types/game';
import { freePlaceFor } from './beds';
import { hasActiveJob, PARTNER_BIRTH_DAYS, VACATION, vacationLeft } from './career';
import { someTraits } from './character';
import { isLeavingOrAway } from './childcare';
import { withMood } from './dailyLife';
import { appendMemory, appendMoodlet, canPlaceFurniture, enqueueSimActions, getRelationship, type SimulationStepResult } from './gameLogic';
import { AGE_STAGE_META, buildNewbornRelationships, createNewbornSim, extractFamilySurname, getSimAgeGroup } from './lifecycle';
import { clampLotX, clampLotZ, LOT_GATE_CELL } from './lot';
import { NAMES, randomLook } from './newSim';
import { MAX_FAMILY } from './town';

const first = (s: { name: string }) => s.name.split(' ')[0];
const isGrown = (s: SimCharacter) => !s.isVisitor && ['young_adult', 'adult', 'elder'].includes(getSimAgeGroup(s));
const COT = /^baby_(bassinet|crib)$/;
const inCot = (s: SimCharacter) => !s.isVisitor && ['newborn', 'infant'].includes(getSimAgeGroup(s));

export interface NewBaby {
  firstName: string;
  gender: 'male' | 'female';
  seed: number;
}

// --- Cots ------------------------------------------------------------------------------------------------

/** The cot this baby lies in: everybody has their own as long as there are enough */
export function cotOf(furniture: PlacedFurniture[], sims: SimCharacter[], baby: SimCharacter): PlacedFurniture | undefined {
  const cots = furniture.filter((f) => COT.test(f.catalogId));
  if (cots.length < 2) return cots[0];
  const own = new Map<string, PlacedFurniture>();
  const free = new Set(cots);
  const give = (s: SimCharacter, f: PlacedFurniture | undefined) => {
    if (!f) return;
    own.set(s.id, f);
    free.delete(f);
  };
  const babies = sims.filter(inCot);
  for (const s of babies) {
    const kind = getSimAgeGroup(s) === 'newborn' ? 'baby_bassinet' : 'baby_crib';
    give(s, cots.find((f) => free.has(f) && f.catalogId === kind));
  }
  for (const s of babies) if (!own.has(s.id)) give(s, cots.find((f) => free.has(f)));
  return own.get(baby.id) ?? cots[0];
}

/** Puts up cots until every baby has one; the free place nearest to `near`, indoors if possible */
function withCots(house: HouseLayout, needed: number, kind: 'baby_bassinet' | 'baby_crib', near: { x: number; z: number }, colors: string[]) {
  let next = house;
  let added = 0;
  while (next.furniture.filter((f) => COT.test(f.catalogId)).length < needed) {
    const clear = freePlaceFor(next, kind, near, true);
    let best: { x: number; z: number; d: number } | null = clear;
    for (let x = 0; !clear && x < next.gridSize; x++)
      for (let z = 0; z < next.gridSize; z++) {
        const d = Math.hypot(x - near.x, z - near.z) + (next.floorTiles[`${x},${z}`] ? 0 : 12);
        if ((!best || d < best.d) && canPlaceFurniture(next, kind, x, z, 0)) best = { x, z, d };
      }
    if (!best) break;
    const cot: PlacedFurniture = {
      instanceId: `cot_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      catalogId: kind,
      gridX: best.x,
      gridZ: best.z,
      rotation: clear?.rotation ?? 0,
      color: colors[added % colors.length],
    };
    next = { ...next, furniture: [...next.furniture, cot] };
    added++;
  }
  return { house: next, added };
}

// --- Birth -----------------------------------------------------------------------------------------------

/** One child in eight comes with a brother or a sister, when there is room for both */
const TWINS = 0.12;
export const expectsTwins = (familySize: number): boolean => familySize + 2 <= MAX_FAMILY && Math.random() < TWINS;
export const babiesExpected = (s: SimCharacter): number => (s.pregnancy ? (s.pregnancy.babies ?? 1) : 0);

export function bearChildren(state: GameState, motherId: string, babies: NewBaby[]): { state: GameState; names: string[]; cots: number } {
  const mother = state.sims.find((s) => s.id === motherId && !s.isVisitor);
  if (!mother?.pregnancy || !babies.length) return { state, names: [], cots: 0 };
  const partner = state.sims.find((s) => s.id === mother.pregnancy!.partnerId);
  const colors = babies.map((b) => (b.gender === 'female' ? '#f5d0de' : '#d8c3a5'));
  const put = withCots(state.house, state.sims.filter(inCot).length + babies.length, 'baby_bassinet', mother, colors);

  let sims = state.sims;
  let relationships = state.relationships;
  const born: SimCharacter[] = [];
  for (const b of babies) {
    let baby = createNewbornSim({
      firstName: b.firstName,
      gender: b.gender,
      mother,
      partner,
      day: state.day,
      spawnX: clampLotX(mother.x + 0.65, 0.5),
      spawnZ: clampLotZ(mother.z + 0.45, 0.5),
      seed: b.seed,
      emptySkills: createEmptySkills(),
    });
    const cot = cotOf(put.house.furniture, [...sims, baby], baby);
    if (cot) {
      const x = clampLotX(cot.gridX + 0.5, 0.5);
      const z = clampLotZ(cot.gridZ + 0.5, 0.5);
      baby = { ...baby, x, z, targetX: x, targetZ: z };
    }
    relationships = buildNewbornRelationships(baby, mother, partner, sims, relationships);
    sims = [...sims, baby];
    born.push(baby);
  }

  const now = state.day * 24 + state.timeOfDay;
  const names = born.map((b) => b.name);
  const called = born.map(first).join(' і ');
  const happy = (s: SimCharacter): SimCharacter => ({
    ...s,
    moodlets: appendMoodlet(s.moodlets, 'excited', `Щасливе батьківство (${called})`, now, 12),
    memories: appendMemory(s.memories, state.day, `${born.length > 1 ? 'Народження двійні' : 'Народження дитини'}: ${names.join(' і ')}`, 'excited'),
  });
  sims = sims.map((s) => {
    if (s.id === mother.id) return { ...happy(s), pregnancy: undefined };
    if (s.id !== partner?.id) return s;
    const works = hasActiveJob(s, AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime);
    const days = vacationLeft(s);
    return { ...happy(s), ...(works ? { careerVacationDays: Math.max(days, Math.min(VACATION.max, days + PARTNER_BIRTH_DAYS)) } : {}) };
  });
  return { state: { ...state, house: put.house, sims, relationships }, names, cots: put.added };
}

// --- Adoption --------------------------------------------------------------------------------------------

export const ADOPTION_FEE = 400;
/** New children are waiting every so many days */
const ROUND_DAYS = 3;
const ARRIVAL_HOUR = 11;

/** Children looking for a family; the same ones for everybody who looks on the same days */
export function waitingChildren(day: number): SimCharacter[] {
  const round = Math.floor(day / ROUND_DAYS);
  let seed = (round * 48271 + 911) & 0x7fffffff;
  const rnd = () => {
    seed = (seed * 1103515245 + 12345) & 0x7fffffff;
    return (seed >>> 8) / 0x800000;
  };
  for (let i = 0; i < 4; i++) rnd();
  const used = new Set<string>();
  return (['infant', 'toddler', 'child', 'teen'] as AgeGroupId[]).map((ageGroup, i) => {
    const gender = rnd() < 0.5 ? 'female' : 'male';
    const list = NAMES[gender].filter((n) => !used.has(n));
    const name = list[Math.floor(rnd() * list.length)];
    used.add(name);
    const look = randomLook(
      {
        gender,
        ageGroup,
        bodyBuild: 'average',
        faceShape: 'oval',
        eyeColor: EYE_COLORS[0],
        eyebrowStyle: 'natural',
        lipColor: '#d98a82',
        facialHair: 'none',
        skinTone: SKIN_TONES[0],
        hairStyle: 'short',
        hairColor: '#4a3222',
        topColor: '#93c5fd',
        bottomColor: '#475569',
        shoeColor: '#f8fafc',
        outfitStyle: 'casual',
        accessory: 'none',
      },
      rnd
    );
    const little = ageGroup === 'infant' || ageGroup === 'toddler';
    const appearance = {
      ...look,
      bodyBuild: 'average' as const,
      ...(little ? { outfitStyle: 'casual' as const, bottomColor: look.topColor, glasses: 'none' as const, details: [] } : {}),
    };
    const learnt = (level: number) => ({ level, xp: 0 });
    return {
      id: `adopt_${round}_${i}`,
      name,
      aspiration: little ? 'Щасливе дитинство' : 'Пізнавати світ',
      traits: someTraits(little ? 2 : 3, [], rnd),
      appearance,
      naturalHairColor: appearance.hairColor,
      needs: { energy: 80, hunger: 70, bladder: 85, fun: 60, social: 50, hygiene: 85, comfort: 75 },
      skills: createEmptySkills(),
      ...(ageGroup === 'toddler'
        ? { toddlerSkills: { walking: learnt(3), talking: learnt(2), potty: learnt(1), thinking: learnt(1), imagination: learnt(2) } }
        : {}),
      ...(ageGroup === 'infant' ? { infantMilestones: ['hold_head' as const] } : {}),
      x: 0,
      z: 0,
      rotationY: 0,
      targetX: 0,
      targetZ: 0,
      path: [],
      currentAction: null,
      actionQueue: [],
      careerLevel: 1,
      careerTitle: AGE_STAGE_META[ageGroup].label,
      careerPerformance: 0,
      moodlets: [],
      memories: [],
      ageDays: 0,
    } satisfies SimCharacter;
  });
}

/** Why this child cannot join now, or null */
export function adoptionProblem(state: GameState): string | null {
  if (state.adoption) return 'Одна дитина вже їде до вас';
  const who = state.sims.find((s) => s.id === state.selectedSimId);
  if (!who || !isGrown(who)) return 'Усиновити може лише дорослий';
  const home = state.sims.filter((s) => !s.isVisitor);
  if (home.length + home.reduce((n, s) => n + babiesExpected(s), 0) >= MAX_FAMILY) return `У родині не більше ${MAX_FAMILY} людей`;
  if (state.money < ADOPTION_FEE) return 'Бракує грошей';
  return null;
}

export function applyForAdoption(state: GameState, child: SimCharacter): GameState {
  if (adoptionProblem(state)) return state;
  return {
    ...state,
    money: state.money - ADOPTION_FEE,
    adoption: { child, parentId: state.selectedSimId, at: (state.day + 1) * 24 + ARRIVAL_HOUR },
  };
}

export const cancelAdoption = (state: GameState): GameState =>
  state.adoption ? { ...state, adoption: undefined, money: state.money + ADOPTION_FEE } : state;

const FIRST_BOND: Partial<Record<AgeGroupId, number>> = { infant: 50, toddler: 42, child: 30, teen: 18 };

/** The day has come: the child moves in */
export function adoptionStep(prev: GameState, res: SimulationStepResult): SimulationStepResult {
  const { state } = res;
  const due = state.adoption;
  if (!due || state.visitingFriendId) return res;
  const now = state.day * 24 + state.timeOfDay;
  if (now < due.at || Math.floor(now * 60) === Math.floor((prev.day * 24 + prev.timeOfDay) * 60)) return res;
  const home = state.sims.filter((s) => !s.isVisitor);
  if (home.length >= MAX_FAMILY || !home.some(isGrown)) {
    res.events.push({ title: `${first(due.child)} не приїде`, subtitle: `Удома бракує місця · §${ADOPTION_FEE} повернено`, kind: 'warning' });
    return { ...res, state: cancelAdoption(state) };
  }
  // Somebody grown up has to open the door
  const host = home.find((s) => s.id === due.parentId && isGrown(s) && !isLeavingOrAway(s)) ?? home.find((s) => isGrown(s) && !isLeavingOrAway(s));
  if (!host || state.timeOfDay < 8 || state.timeOfDay > 20) return res;
  const parent = home.find((s) => s.id === due.parentId && isGrown(s)) ?? host;
  const spouse = home.find((s) => s.id !== parent.id && getRelationship(state.relationships, parent.id, s.id).familyRole === 'spouse');

  const stage = getSimAgeGroup(due.child);
  const baby = stage === 'infant';
  const walks = !baby && stage !== 'toddler';
  const put = baby
    ? withCots(state.house, home.filter(inCot).length + 1, 'baby_crib', host, ['#d8c3a5'])
    : { house: state.house, added: 0 };
  let at = walks ? { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 } : { x: clampLotX(host.x + 0.5, 0.5), z: clampLotZ(host.z + 0.3, 0.5) };
  let kid: SimCharacter = {
    ...due.child,
    id: `sim_${due.child.id}_${Math.floor(now)}`,
    name: `${due.child.name} ${extractFamilySurname(parent, spouse)}`,
    parentIds: [parent.id, ...(spouse ? [spouse.id] : [])],
    generation: Math.max(parent.generation ?? 1, spouse?.generation ?? 1) + 1,
    adopted: true,
    bornOnDay: state.day,
    memories: appendMemory([], state.day, 'Нова родина і новий дім', 'excited'),
  };
  if (baby) {
    const cot = cotOf(put.house.furniture, [...state.sims, kid], kid);
    if (cot) at = { x: cot.gridX + 0.5, z: cot.gridZ + 0.5 };
  }
  kid = withMood({ ...kid, x: at.x, z: at.z, targetX: at.x, targetZ: at.z }, 'excited', 'Нова родина', now, 24);

  const bond = FIRST_BOND[stage] ?? 30;
  const relationships = buildNewbornRelationships(kid, parent, spouse, state.sims, state.relationships).map((r) => {
    if (r.simAId !== kid.id && r.simBId !== kid.id) return r;
    const parental = r.familyRole === ('parent' as FamilyRoleId);
    return { ...r, friendship: parental ? bond : Math.round(bond * 0.6), trust: parental ? 45 : 40, lastInteractionLabel: 'Усиновлення' };
  });
  const sims = state.sims.map((s) => {
    if (s.isVisitor) return s;
    const glad = withMood(s, 'excited', `У родині поповнення: ${first(kid)}`, now, 12);
    return kid.parentIds!.includes(s.id) ? { ...glad, memories: appendMemory(glad.memories, state.day, `Усиновлення: ${kid.name}`, 'excited') } : glad;
  });
  if (walks)
    kid = enqueueSimActions(
      kid,
      [
        {
          id: `adopt_in_${kid.id}`,
          label: 'Знайомиться з домом',
          targetX: host.x,
          targetZ: host.z,
          durationSec: 2,
          elapsedSec: 0,
          needEffects: {},
          animation: 'talk',
        },
      ],
      put.house,
      sims
    );
  res.events.push({
    title: `Ласкаво просимо, ${first(kid)}!`,
    subtitle: put.added ? 'Дитяче ліжечко вже стоїть у домі' : baby ? 'Малюк уже в ліжечку' : 'Познайомтеся ближче й подбайте про ліжко',
    kind: 'reward',
  });
  return { ...res, celebrated: true, state: { ...state, house: put.house, sims: [...sims, kid], relationships, adoption: undefined } };
}
