import { BIZ_KINDS } from '../data/business';
import { makeLock, makeMinutes, openLock, stationFor, stockOf } from '../engine/business';
import type { GameState, SimCharacter } from '../types/game';
import type { PieNode } from './hud/PieMenu';

/** What the counter of the shop offers */
export function counterNodes(state: GameState, active: SimCharacter, on: { open: () => void; close: () => void; make: (id: string) => void; page: () => void }): PieNode[] {
  const b = state.business;
  if (!b) return [{ id: 'biz_start', label: 'Почати свою справу', icon: '🏪', tone: 'money', onSelect: on.page }];
  const def = BIZ_KINDS[b.kind];
  const station = stationFor(state, b.kind, active);
  return [
    b.open
      ? { id: 'biz_close', label: 'Зачинити крамницю', icon: '🔒', onSelect: on.close }
      : { id: 'biz_open', label: 'Відчинити крамницю', icon: '🏪', tone: 'money', locked: openLock(state, active) ?? undefined, hint: `товару ${stockOf(b)}`, onSelect: on.open },
    {
      id: 'biz_make',
      label: 'Виготовити…',
      icon: def.icon,
      tone: 'skill',
      locked: station ? undefined : def.stationName ? `Потрібна справна ${def.stationName}` : 'Не підійти',
      children: def.products.map((p) => ({
        id: p.id,
        label: `${p.name} ×${p.batch}`,
        icon: p.icon,
        hint: `−§${p.cost} · ${makeMinutes(p, active, b.kind)} хв`,
        locked: makeLock(state, p, active) ?? undefined,
        onSelect: () => on.make(p.id),
      })),
    },
    { id: 'biz_page', label: 'Справи крамниці', icon: '📒', onSelect: on.page },
  ];
}
