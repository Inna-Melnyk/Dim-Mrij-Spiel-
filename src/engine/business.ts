/**
 * The shop at home: goods are made, somebody of the family stands behind the counter, people of the town
 * come in through the gate, look round, wait their turn, buy and leave again.
 */
import {
  AUTO_OPENS, BIZ_CLOSES, BIZ_IDS, BIZ_KINDS, BIZ_LEVELS, BIZ_OPENS, BIZ_PRICES, COUNTER_ID, ROOM, SHELF_ID, SHELF_ROOM, SIGN_ID,
  type BizKind, type BizProduct,
} from '../data/business';
import { PRODUCE_MAP } from '../data/produce';
import type { Business, CropTypeId, GameState, HouseLayout, PlacedFurniture, SimAction, SimCharacter } from '../types/game';
import { isLeavingOrAway } from './childcare';
import { finishedAction, leavesWithin } from './dailyLife';
import { sortPictures } from './gallery';
import { enqueueSimActions, getFurnitureFootprint, type SimulationStepResult } from './gameLogic';
import { getSimAgeGroup } from './lifecycle';
import { LOT_GATE_CELL } from './lot';
import { cropPrice } from './pantry';
import { findWalkableInteractionSpot, reachableFrom, reachesFurniture } from './pathfinding';
import { skillLevel } from './skills';
import { townieSim, townsfolk } from './venue';

type Spot = { x: number; z: number };
const GATE = { x: LOT_GATE_CELL.x + 0.5, z: LOT_GATE_CELL.z + 0.5 };
const FORWARD: Spot[] = [{ x: 0, z: 1 }, { x: 1, z: 0 }, { x: 0, z: -1 }, { x: -1, z: 0 }];
const first = (s: { name: string }) => s.name.split(' ')[0];
const nowOf = (g: Pick<GameState, 'day' | 'timeOfDay'>) => g.day * 24 + g.timeOfDay;
const key = (p: Spot) => `${Math.floor(p.x)},${Math.floor(p.z)}`;
const PATIENCE_H = 0.85;

// --- What the shop has ------------------------------------------------------------------------------------

export const counterOf = (house: HouseLayout): PlacedFurniture | undefined => house.furniture.find((f) => f.catalogId === COUNTER_ID);
const count = (house: HouseLayout, id: string) => house.furniture.filter((f) => f.catalogId === id).length;
export const roomFor = (house: HouseLayout) => ROOM + SHELF_ROOM * Math.min(3, count(house, SHELF_ID));

export const newBusiness = (kind: BizKind): Business => ({
  kind, open: false, price: 'normal', stock: {}, rating: 3, sold: 0, earned: 0, today: { day: 0, sold: 0, income: 0, lost: 0 },
});
export const bizLevel = (b: Business) => BIZ_LEVELS.filter((l) => b.sold >= l.sold).length;
const CROP = 'crop_';
const PRODUCTS: Record<string, BizProduct> = Object.fromEntries(BIZ_IDS.flatMap((k) => BIZ_KINDS[k].products.map((p) => [p.id, p])));

/** Everything on the shelves of the kind of shop it is now */
export function goodsOf(b: Business): Array<{ id: string; name: string; icon: string; n: number }> {
  const own = BIZ_KINDS[b.kind].products.map((p) => ({ id: p.id, name: p.name, icon: p.icon, n: b.stock[p.id] ?? 0 }));
  const crops = b.kind === 'garden' ? Object.values(PRODUCE_MAP).map((p) => ({ id: CROP + p.id, name: p.name, icon: p.icon, n: b.stock[CROP + p.id] ?? 0 })) : [];
  const art = b.kind === 'gallery' ? (b.art ?? []).map((a) => ({ id: `art_${a.id}`, name: `«${a.art.title}»`, icon: '🖼️', n: 1 })) : [];
  return [...own, ...crops, ...art].filter((g) => g.n > 0);
}
export const stockOf = (b: Business) => goodsOf(b).reduce((n, g) => n + g.n, 0);

/** What one piece brings with today's prices */
export function sellPrice(g: GameState, id: string): number {
  const b = g.business!;
  const level = bizLevel(b);
  const base = id.startsWith(CROP)
    ? cropPrice(g, id.slice(CROP.length) as CropTypeId) * 1.35
    : id.startsWith('art_')
      ? (b.art?.find((a) => `art_${a.id}` === id)?.art.value ?? 0) * 1.2
      : (PRODUCTS[id]?.price ?? 0);
  return Math.max(1, Math.round(base * BIZ_PRICES[b.price].mult * (level >= 5 ? 1.25 : level >= 3 ? 1.1 : 1)));
}

export const maySell = (s: SimCharacter) => !s.isVisitor && !['newborn', 'infant', 'toddler', 'child'].includes(getSimAgeGroup(s));
export const sellerOf = (g: GameState) => g.sims.find((s) => s.id === g.business?.sellerId && maySell(s));

/** Where the seller stands, and where people wait their turn */
export function shopPlan(house: HouseLayout): { post: Spot; look: Spot; queue: Spot[] } | null {
  const f = counterOf(house);
  if (!f) return null;
  const { w, d } = getFurnitureFootprint(f.catalogId, f.gridX, f.gridZ, f.rotation);
  const mid = { x: f.gridX + w / 2, z: f.gridZ + d / 2 };
  const to = FORWARD[f.rotation];
  const side = { x: to.z, z: to.x };
  const cells = reachableFrom(house, GATE.x, GATE.z);
  const at = (forward: number, along: number) => ({ x: mid.x + to.x * forward + side.x * along, z: mid.z + to.z * forward + side.z * along });
  const free = (list: Spot[]) => list.filter((p) => cells.has(key(p)));
  const behind = free([at(-1, 0.5), at(-1, -0.5), at(0, 1.5), at(0, -1.5)]);
  const front = free([at(1, -0.5), at(1, 0.5), at(2, -0.5), at(2, 0.5), at(1, 1.5), at(1, -1.5), at(3, -0.5), at(3, 0.5)]);
  const post = behind[0] ?? front[0];
  const queue = front.filter((p) => p !== post);
  return post && queue.length ? { post, look: mid, queue } : null;
}

const outside = (g: GameState) => Boolean(g.visitingFriendId || g.venue);

/** Why the shop cannot open right now */
export function openLock(g: GameState, seller: SimCharacter | undefined): string | null {
  const b = g.business;
  if (!b) return 'Оберіть, що продавати';
  if (!counterOf(g.house)) return 'Поставте прилавок';
  if (outside(g)) return 'Не вдома';
  if (g.party) return 'Удома свято';
  if (g.timeOfDay < BIZ_OPENS || g.timeOfDay >= BIZ_CLOSES - 1) return `Можна з ${BIZ_OPENS}:00 до ${BIZ_CLOSES - 1}:00`;
  if (!stockOf(b)) return 'Немає товару';
  if (!seller || !maySell(seller)) return 'Потрібен дорослий або підліток';
  if (isLeavingOrAway(seller)) return `${first(seller)} не вдома`;
  if (seller.currentAction?.animation === 'sleep') return `${first(seller)} спить`;
  if (leavesWithin(seller, g.day, g.timeOfDay, 1)) return `${first(seller)} скоро йде`;
  if (!shopPlan(g.house)) return 'До прилавка не підійти';
  return null;
}

export function openShop(g: GameState, sellerId: string): GameState {
  const seller = g.sims.find((s) => s.id === sellerId);
  if (openLock(g, seller)) return g;
  const b = g.business!;
  return { ...g, business: { ...b, open: true, sellerId, today: b.today.day === g.day ? b.today : { day: g.day, sold: 0, income: 0, lost: 0 } } };
}

/** Customers go home; whoever stood behind the counter is free again */
export function closeShop(g: GameState): GameState {
  const b = g.business;
  if (!b?.open) return g;
  const past = [b.today, ...(b.past ?? []).filter((d) => d.day !== b.today.day)].slice(0, 7);
  return {
    ...g,
    business: { ...b, open: false, past },
    sims: g.sims.map((s) =>
      s.customer && s.customer.phase !== 'out'
        ? { ...s, customer: { phase: 'out' as const, since: nowOf(g) }, currentAction: null, actionQueue: [], path: [] }
        : s.id === b.sellerId && s.currentAction?.id.startsWith('biz_') && !s.currentAction.biz
          ? { ...s, currentAction: null, path: [] }
          : s
    ),
  };
}

export const setBusiness = (g: GameState, kind: BizKind): GameState =>
  g.business ? { ...closeShop(g), business: { ...closeShop(g).business!, kind } } : { ...g, business: newBusiness(kind) };

// --- Filling the shelves ----------------------------------------------------------------------------------

/** The stove, easel or simply the counter */
export function stationFor(g: GameState, kind: BizKind, s: SimCharacter): PlacedFurniture | undefined {
  const { station, stationName } = BIZ_KINDS[kind];
  const cells = reachableFrom(g.house, s.x, s.z);
  const fits = (f: PlacedFurniture) => !f.broken && reachesFurniture(g.house, f, cells);
  const best = station && g.house.furniture.find((f) => station.test(f.catalogId) && fits(f));
  if (best || stationName) return best;
  const counter = counterOf(g.house);
  return counter && fits(counter) ? counter : undefined;
}

export function makeLock(g: GameState, p: BizProduct, s: SimCharacter): string | null {
  const b = g.business!;
  const def = BIZ_KINDS[b.kind];
  if (!maySell(s)) return 'Ще зарано';
  if (skillLevel(s, def.skill) < p.minSkill) return `Потрібен рівень ${p.minSkill}`;
  if (g.money < p.cost) return 'Бракує грошей';
  if (stockOf(b) + p.batch > roomFor(g.house)) return 'Полиці повні';
  return null;
}

/** The skilled lose less time */
const pace = (level: number) => (level >= 9 ? 0.7 : level >= 6 ? 0.8 : level >= 3 ? 0.9 : 1);
export const makeMinutes = (p: BizProduct, s: SimCharacter, kind: BizKind) => Math.round(p.minutes * pace(skillLevel(s, BIZ_KINDS[kind].skill)));

export function makeAction(g: GameState, p: BizProduct, s: SimCharacter): SimAction | null {
  const { kind } = g.business!;
  const def = BIZ_KINDS[kind];
  const at = stationFor(g, kind, s);
  if (!at) return null;
  const spot = findWalkableInteractionSpot(g.house, at, s.x, s.z);
  return {
    id: `biz_make_${Date.now()}`,
    label: `${def.verb}: ${p.name.toLowerCase()}`,
    furnitureId: at.instanceId,
    biz: p.id,
    targetX: spot.x,
    targetZ: spot.z,
    durationSec: makeMinutes(p, s, kind),
    elapsedSec: 0,
    needEffects: { fun: 4, energy: -5, hygiene: -4 },
    skillGain: { skill: def.skill, xp: 0 },
    animation: def.animation,
  };
}

/** The harvest from the bag goes on sale */
export function stockCrop(g: GameState, crop: CropTypeId): GameState {
  const n = Math.min(g.bag?.[crop] ?? 0, roomFor(g.house) - stockOf(g.business!));
  if (n <= 0) return g;
  const b = g.business!;
  return { ...g, bag: { ...g.bag, [crop]: g.bag![crop]! - n }, business: { ...b, stock: { ...b.stock, [CROP + crop]: (b.stock[CROP + crop] ?? 0) + n } } };
}

export const paintingsToSell = (g: GameState) => sortPictures(g.house).stored;
export function stockPicture(g: GameState, id: string): GameState {
  const pic = paintingsToSell(g).find((p) => p.id === id);
  if (!pic || stockOf(g.business!) >= roomFor(g.house)) return g;
  return {
    ...g,
    house: { ...g.house, pictures: g.house.pictures!.filter((p) => p.id !== id) },
    business: { ...g.business!, art: [...(g.business!.art ?? []), { id: pic.id, art: pic.art }] },
  };
}

/** Takes one's own harvest or a painting back out of the shop */
export function takeBack(g: GameState, id: string): GameState {
  const b = g.business;
  if (!b) return g;
  if (id.startsWith('art_')) {
    const pic = b.art?.find((a) => `art_${a.id}` === id);
    if (!pic) return g;
    return { ...g, house: { ...g.house, pictures: [...(g.house.pictures ?? []), pic] }, business: { ...b, art: b.art!.filter((a) => a !== pic) } };
  }
  const n = b.stock[id] ?? 0;
  if (!id.startsWith(CROP) || !n) return g;
  const crop = id.slice(CROP.length);
  return { ...g, bag: { ...g.bag, [crop]: (g.bag?.[crop] ?? 0) + n }, business: { ...b, stock: { ...b.stock, [id]: 0 } } };
}

/** For the 3D model: what the shop sells, whether it is open and how full it looks */
export const shopLook = (g: GameState): string | undefined =>
  g.business && !outside(g) ? `${g.business.kind}:${g.business.open ? 1 : 0}:${Math.min(6, Math.ceil((stockOf(g.business) / ROOM) * 6))}` : undefined;

/** Somebody is standing there and nobody serves them */
export const waitingAlone = (g: GameState) =>
  Boolean(g.business?.open) &&
  g.sims.some((s) => s.customer?.phase === 'wait' && !s.path?.length && nowOf(g) - s.customer.since > 0.12) &&
  !sellerOf(g)?.currentAction?.id.startsWith('biz_');

/** Whatever the seller is busy with: customers first */
export const callSeller = (g: GameState): GameState => {
  const s = sellerOf(g);
  if (!s || isLeavingOrAway(s)) return g;
  return { ...g, sims: g.sims.map((o) => (o === s ? { ...o, currentAction: null, actionQueue: [], path: [], carryingProp: null } : o)) };
};

// --- The day behind the counter ---------------------------------------------------------------------------

const VISITS_PER_MIN = 1 / 34;
const crowdLimit = (b: Business) => [2, 2, 3, 3, 4, 4][bizLevel(b)];

function temptation(g: GameState): number {
  const b = g.business!;
  return (
    (0.5 + b.rating * 0.17) *
    (count(g.house, SIGN_ID) ? 1.25 : 1) *
    (bizLevel(b) >= 4 ? 1.25 : 1) *
    (g.weather === 'rain' || g.weather === 'snow' ? 0.65 : 1) *
    (g.timeOfDay < 9 || g.timeOfDay > 19 ? 0.6 : 1)
  );
}

/** Stars drift towards what the customer thought of it */
const rate = (b: Business, stars: number, weight: number): Business => ({ ...b, rating: Math.max(1, Math.min(5, b.rating + (stars - b.rating) * weight)) });

const drop = (s: SimCharacter): SimCharacter => ({ ...s, currentAction: null, path: [] });

export function businessStep(prev: GameState, res: SimulationStepResult, dt: number): SimulationStepResult {
  let state = res.state;
  if (outside(state) || (!state.business && !state.sims.some((s) => s.customer))) return res;
  const { events } = res;
  const feedbacks = [...res.feedbacks];
  let celebrated = res.celebrated;
  const now = nowOf(state);
  const before = new Map(prev.sims.map((s) => [s.id, s]));
  const set = (s: SimCharacter) => (state = { ...state, sims: state.sims.map((o) => (o.id === s.id ? s : o)) });
  const get = (id: string) => state.sims.find((s) => s.id === id);
  const send = (s: SimCharacter, a: Partial<SimAction> & Pick<SimAction, 'id' | 'label' | 'targetX' | 'targetZ' | 'durationSec'>) =>
    set(enqueueSimActions(drop(s), [{ elapsedSec: 0, needEffects: {}, animation: 'idle', ...a }], state.house, state.sims));
  const float = (s: Spot, text: string, color: string) =>
    feedbacks.push({ id: `biz_${Math.round(now * 100)}_${Math.random().toString(36).slice(2, 7)}`, worldX: s.x, worldY: 2.2, worldZ: s.z, text, color, createdAt: performance.now() });
  const shut = (why: string) => {
    const t = state.business!.today;
    state = closeShop(state);
    events.push({ title: `Крамницю зачинено: ${why}`, subtitle: t.sold ? `Сьогодні продано ${t.sold} на §${t.income}` : 'Сьогодні без продажів', kind: t.sold ? 'reward' : 'info' });
  };

  // Goods that have just been finished
  if (state.business)
    for (const s of state.sims) {
      if (s.isVisitor) continue;
      const done = finishedAction(before.get(s.id), s, dt);
      const made = done?.biz ? PRODUCTS[done.biz] : undefined;
      if (!made) continue;
      const b = state.business!;
      const n = Math.min(made.batch, roomFor(state.house) - stockOf({ ...b, kind: BIZ_IDS.find((k) => BIZ_KINDS[k].products.includes(made))! }));
      if (n <= 0 || state.money < made.cost) {
        events.push({ title: n <= 0 ? 'Полиці повні' : 'Бракує грошей на матеріали', subtitle: `${first(s)}: ${made.name.toLowerCase()} не вийшли`, kind: 'warning' });
        continue;
      }
      state = { ...state, money: state.money - made.cost, business: { ...b, stock: { ...b.stock, [made.id]: (b.stock[made.id] ?? 0) + n } } };
      float(s, `+${n} ${made.icon}`, '#6ee7b7');
      events.push({ title: `Готово: ${made.name.toLowerCase()} ×${n}`, subtitle: `Матеріали −§${made.cost}`, kind: 'success' });
    }

  // A shop that opens by itself in the morning
  if (state.business?.auto && !state.business.open && prev.timeOfDay < AUTO_OPENS && state.timeOfDay >= AUTO_OPENS) {
    const old = sellerOf(state);
    const ready = [...(old ? [old] : []), ...state.sims.filter(maySell)].find((s) => !openLock(state, s) && !leavesWithin(s, state.day, state.timeOfDay, 3) && !s.ill);
    if (ready) {
      state = openShop(state, ready.id);
      events.push({ title: 'Крамницю відчинено', subtitle: `За прилавком: ${first(ready)}`, kind: 'info' });
    }
  }

  const seller = sellerOf(state);
  if (state.business?.open) {
    const why = !counterOf(state.house)
      ? 'немає прилавка'
      : state.party
        ? 'починається свято'
        : state.timeOfDay >= BIZ_CLOSES || state.timeOfDay < BIZ_OPENS
          ? 'кінець дня'
          : !seller || isLeavingOrAway(seller)
            ? 'продавець пішов'
            : seller.currentAction?.animation === 'sleep' && !seller.path?.length
              ? 'продавець заснув'
              : leavesWithin(seller, state.day, state.timeOfDay, 0.5)
                ? `${first(seller)} скоро йде`
                : !stockOf(state.business)
                  ? 'усе розпродано'
                  : null;
    if (why) shut(why);
  }

  const open = Boolean(state.business?.open);
  let plan: ReturnType<typeof shopPlan> | undefined;
  const places = () => (plan === undefined ? (plan = shopPlan(state.house)) : plan);
  if (open && state.sims.some((s) => s.customer || s.id === seller?.id) && !counterOf(state.house)) plan = null;

  // --- Customers ---
  for (const { id } of state.sims.filter((s) => s.customer)) {
    const s = get(id)!;
    const c = s.customer!;
    const turn = (phase: 'look' | 'wait' | 'out', extra: Partial<NonNullable<SimCharacter['customer']>> = {}) => ({ ...drop(s), customer: { ...c, phase, since: now, ...extra } });
    if (c.phase === 'out' || !open) {
      const near = Math.hypot(s.x - GATE.x, s.z - GATE.z) < 0.9;
      if (near || (c.phase === 'out' && now - c.since > 1.2)) state = { ...state, sims: state.sims.filter((o) => o.id !== id) };
      else if (c.phase !== 'out') set(turn('out'));
      else if (!s.currentAction) send(s, { id: `bizc_out_${id}`, label: 'Іде додому', targetX: GATE.x, targetZ: GATE.z, durationSec: 0.2, isWalkOnly: true });
      continue;
    }
    if (c.phase === 'wait') {
      const patient = PATIENCE_H * (s.id.length % 2 ? 1 : 1.2);
      if (now - c.since > patient) {
        const b = state.business!;
        state = { ...state, business: rate({ ...b, today: { ...b.today, lost: b.today.lost + 1 } }, 1, 0.09) };
        float(s, 'Не дочекались…', '#fca5a5');
        set(turn('out'));
      } else if (!s.currentAction) {
        const at = places();
        send(s, { id: `bizc_wait_${id}`, label: 'Чекає біля прилавка', targetX: c.x ?? s.x, targetZ: c.z ?? s.z, durationSec: 240, lookAt: at?.look });
      }
      continue;
    }
    if (s.currentAction) {
      if (now - c.since > 1.5) set(turn('out'));
      continue;
    }
    const at = places();
    if (!at) {
      set(turn('out'));
      continue;
    }
    const taken = new Set(state.sims.filter((o) => o.customer && o.id !== id && o.customer.x !== undefined && o.customer.phase !== 'out').map((o) => `${o.customer!.x},${o.customer!.z}`));
    const place = at.queue.find((q) => !taken.has(`${q.x},${q.z}`));
    if (!place) {
      set(turn('out'));
      continue;
    }
    if (c.phase === 'in') {
      // Shelves first, if there are any
      const shelves = state.house.furniture.filter((f) => f.catalogId === SHELF_ID);
      const shelf = shelves[Math.floor(Math.random() * shelves.length)];
      const to = shelf ? findWalkableInteractionSpot(state.house, shelf, s.x, s.z) : place;
      set({ ...turn('look', shelf ? {} : { x: place.x, z: place.z }) });
      send(get(id)!, {
        id: `bizc_look_${id}`, label: 'Роздивляється', targetX: to.x, targetZ: to.z, durationSec: 5 + Math.random() * 6,
        lookAt: shelf ? undefined : at.look, furnitureId: shelf?.instanceId,
      });
      continue;
    }
    // Looked round: is there something for them?
    const b = state.business!;
    const goods = goodsOf(b);
    const pickOne = goods[Math.floor(Math.random() * goods.length)];
    const charm = seller ? skillLevel(seller, 'charisma') : 1;
    const buys = pickOne && Math.random() < Math.min(0.97, BIZ_PRICES[b.price].buys + (charm - 1) * 0.015 + (b.rating - 3) * 0.04);
    if (!buys) {
      if (b.price === 'high') float(s, 'Задорого…', '#fcd34d');
      set(turn('out'));
      continue;
    }
    const n = pickOne.id.startsWith('art_') ? 1 : Math.min(pickOne.n, 1 + (Math.random() < 0.35 ? 1 : 0) + (Math.random() < 0.1 ? 1 : 0));
    set(turn('wait', { want: pickOne.id, n, x: place.x, z: place.z }));
  }

  if (!open) return { ...res, state, feedbacks, celebrated };

  // --- Behind the counter ---
  const me = get(seller!.id)!;
  const done = finishedAction(before.get(me.id), me, dt);
  if (done?.id.startsWith('biz_serve') && done.targetSimId) {
    const buyer = get(done.targetSimId);
    const c = buyer?.customer;
    const b = state.business!;
    const good = c?.phase === 'wait' && c.want ? (goodsOf(b).find((g) => g.id === c.want) ?? goodsOf(b)[0]) : undefined;
    if (buyer && good) {
      const n = Math.min(good.n, good.id.startsWith('art_') ? 1 : (c!.n ?? 1));
      const charm = skillLevel(me, 'charisma');
      const tip = charm >= 5 && Math.random() < 0.3 ? 1.2 : 1;
      const sum = Math.round(n * sellPrice(state, good.id) * tip);
      const stars = Math.max(1, Math.min(5, 2.7 + skillLevel(me, BIZ_KINDS[b.kind].skill) * 0.2 + charm * 0.08 + BIZ_PRICES[b.price].stars - (now - c!.since > 0.5 ? 0.6 : 0)));
      const level = bizLevel(b);
      const sold: Business = {
        ...rate(b, stars, 0.07),
        stock: good.id.startsWith('art_') ? b.stock : { ...b.stock, [good.id]: good.n - n },
        art: good.id.startsWith('art_') ? b.art!.filter((a) => `art_${a.id}` !== good.id) : b.art,
        sold: b.sold + n,
        earned: b.earned + sum,
        today: { ...b.today, sold: b.today.sold + n, income: b.today.income + sum },
      };
      state = { ...state, business: sold, money: state.money + sum, stats: { ...state.stats, moneyEarned: state.stats.moneyEarned + sum } };
      float(buyer, `${good.icon} +§${sum}`, '#34d399');
      set({ ...drop(buyer), customer: { phase: 'out', since: now } });
      if (bizLevel(sold) > level) {
        celebrated = true;
        events.push({ title: `Крамниця: рівень ${bizLevel(sold)}!`, subtitle: BIZ_LEVELS[bizLevel(sold) - 1].perk, kind: 'reward' });
      }
    }
  }

  const at = places();
  const sellerNow = get(me.id)!;
  const a = sellerNow.currentAction;
  const tending = a?.id.startsWith('biz_tend');
  // The player has something else in mind
  if (tending && sellerNow.actionQueue?.length) set(drop(sellerNow));
  else if (at && (!a || tending) && !sellerNow.actionQueue?.length) {
    const lowest = Math.min(...Object.values(sellerNow.needs));
    const next = state.sims
      .filter((s) => s.customer?.phase === 'wait' && !s.path?.length && s.currentAction)
      .sort((p, q) => p.customer!.since - q.customer!.since)[0];
    const there = Math.hypot(sellerNow.x - at.post.x, sellerNow.z - at.post.z) < 0.45;
    if (next && lowest > 8 && (!tending || (there && !sellerNow.path?.length)))
      send(sellerNow, {
        id: `biz_serve_${Math.round(now * 100)}`, label: `Обслуговує: ${first(next)}`, targetSimId: next.id, targetX: at.post.x, targetZ: at.post.z,
        durationSec: skillLevel(sellerNow, 'charisma') >= 5 ? 4 : 6, animation: 'talk', lookAt: { x: next.x, z: next.z }, needEffects: { social: 4 }, skillGain: { skill: 'charisma', xp: 0 },
      });
    else if (!a && lowest > 22)
      send(sellerNow, { id: `biz_tend_${Math.round(now * 100)}`, label: 'За прилавком', targetX: at.post.x, targetZ: at.post.z, durationSec: 20, lookAt: at.queue[0], auto: true });
  }

  // --- Somebody new at the gate ---
  const b = state.business!;
  const here = state.sims.filter((s) => s.customer && s.customer.phase !== 'out').length;
  if (state.timeOfDay < BIZ_CLOSES - 0.7 && here < crowdLimit(b) && here < Math.max(1, at?.queue.length ?? 0) && Math.random() < dt * VISITS_PER_MIN * temptation(state)) {
    const folk = townsfolk(state);
    const busy = new Set(state.sims.map((s) => s.id));
    const people = folk.map(townieSim).filter((s) => !busy.has(s.id) && getSimAgeGroup(s) !== 'child');
    const who = people[Math.floor(Math.random() * people.length)];
    if (who) state = { ...state, townsfolk: folk, sims: [...state.sims, { ...who, careerTitle: 'Покупець', customer: { phase: 'in', since: now } }] };
  }
  return { ...res, state, feedbacks, celebrated };
}
