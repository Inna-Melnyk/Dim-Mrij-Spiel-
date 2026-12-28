/** Menu entries for teenagers and for their parents */
import { CAREERS, SKILL_META } from '../data/catalog';
import { CLUB_DAYS, CURFEWS, TEEN_CLUBS, TEEN_PLACES, TEEN_TRIPS, type TeenClubId, type TeenTripId } from '../data/teen';
import type { CareerId, GameState, SimCharacter, SocialInteractionDef, TeenLife } from '../types/game';
import { clubOf, clubRank, curfewOf, guardiansOf, homeBy, isGrounded, lateChance, TEEN_TALKS, tripLock, trustIn, type TeenTalkId } from '../engine/teen';
import { formatDays } from '../engine/weekdays';
import type { PieNode } from './hud/PieMenu';

export interface TeenMenuActions {
  go: (id: TeenTripId, sneaky?: boolean) => void;
  change: (simId: string, patch: Partial<TeenLife>, note: string) => void;
  talk: (targetId: string, def: SocialInteractionDef) => void;
  unground: (simId: string) => void;
}

const length = (min: number) => (min % 60 ? `${Math.floor(min / 60)} год ${min % 60} хв`.replace(/^0 год /, '') : `${min / 60} год`);

/** The teenager's own affairs: out with friends, the club, plans for later */
export function teenNodes(state: GameState, teen: SimCharacter, on: TeenMenuActions): PieNode[] {
  const now = state.day * 24 + state.timeOfDay;
  const club = clubOf(teen);
  const visits = teen.teen?.club?.visits ?? 0;
  const nodes: PieNode[] = [
    {
      id: 'teen_out',
      label: 'Піти гуляти…',
      icon: '🛹',
      children: TEEN_PLACES.map((id) => {
        const trip = TEEN_TRIPS[id];
        return {
          id: `teen_${id}`,
          label: trip.label,
          icon: trip.icon,
          hint: trip.price ? `−§${trip.price}` : length(trip.minutes),
          title: `${length(trip.minutes)}${trip.skill ? ` · ${SKILL_META[trip.skill].label}` : ''}`,
          locked: tripLock(state, teen, id) ?? undefined,
          onSelect: () => on.go(id),
        };
      }),
    },
    {
      id: 'teen_club',
      label: club ? `Гурток: ${club.label}` : 'Обрати гурток…',
      icon: club?.icon ?? '⭐',
      tone: 'skill',
      hint: club ? club.ranks[clubRank(visits)] : formatDays(CLUB_DAYS),
      children: [
        ...TEEN_CLUBS.filter((c) => c.id !== club?.id).map((c) => ({
          id: `club_${c.id}`,
          label: c.label,
          icon: c.icon,
          hint: SKILL_META[c.skill].label,
          tone: 'skill' as const,
          title: `${formatDays(CLUB_DAYS)} 15:00–17:00`,
          onSelect: () => on.change(teen.id, { club: { id: c.id as TeenClubId, visits: 0 } }, `Гурток: ${c.label}`),
        })),
        ...(club ? [{ id: 'club_leave', label: 'Покинути гурток', tone: 'danger' as const, onSelect: () => on.change(teen.id, { club: undefined }, 'Гурток покинуто') }] : []),
      ],
    },
    {
      id: 'teen_dream',
      label: 'Ким стати…',
      icon: '🧭',
      tone: 'skill',
      hint: CAREERS.find((c) => c.id === teen.teen?.dream)?.name ?? 'Після школи',
      children: CAREERS.map((c) => ({
        id: `dream_${c.id}`,
        label: c.name,
        hint: teen.teen?.dream === c.id ? 'обрано' : SKILL_META[c.primarySkill].label,
        title: `${SKILL_META[c.primarySkill].label} росте на 25% швидше, після школи одразу ця робота`,
        onSelect: () => on.change(teen.id, { dream: c.id as CareerId }, `Мрія: ${c.name.toLowerCase()}`),
      })),
    },
  ];
  // Only when the front door is closed for tonight
  if (guardiansOf(state.sims, teen).length && !tripLock(state, teen, 'party', true) && (isGrounded(teen, now) || now + 1 > homeBy(state, teen)))
    nodes.push({
      id: 'teen_sneak',
      label: 'Втекти нишком',
      icon: '🤫',
      tone: 'danger',
      title: 'Батьки можуть помітити: тоді арешт і менше довіри',
      onSelect: () => on.go('party', true),
    });
  return nodes;
}

const talkDef = (id: TeenTalkId): SocialInteractionDef => {
  const t = TEEN_TALKS[id];
  return {
    id,
    label: t.label,
    tone: t.tone,
    durationSec: 5,
    friendshipDelta: t.friendship,
    romanceDelta: 0,
    trustDelta: t.trust,
    needEffects: t.tone === 'conflict' ? { fun: -4 } : { social: 24, fun: 6 },
    charismaXp: 12,
    animation: t.animation,
  };
};

/** Between a parent and a teenager; `active` is the one who starts */
export function teenFamilyNodes(state: GameState, active: SimCharacter, other: SimCharacter, on: TeenMenuActions): PieNode[] {
  const now = state.day * 24 + state.timeOfDay;
  const talk = (id: TeenTalkId, extra: Partial<PieNode> = {}): PieNode => ({
    id,
    label: TEEN_TALKS[id].label,
    icon: TEEN_TALKS[id].icon,
    tone: TEEN_TALKS[id].tone === 'conflict' ? 'conflict' : 'default',
    onSelect: () => on.talk(other.id, talkDef(id)),
    ...extra,
  });
  const has = (grown: SimCharacter, teen: SimCharacter) => guardiansOf(state.sims, teen).some((p) => p.id === grown.id);

  if (active.appearance.ageGroup === 'teen') {
    if (!has(other, active)) return [];
    return [
      talk('teen_ask_late', {
        hint: `${Math.round(lateChance(state, active) * 100)}%`,
        title: 'Дозвіл бути вдома до півночі, лише на сьогодні',
        locked: isGrounded(active, now)
          ? 'Домашній арешт'
          : (active.teen?.lateUntil ?? 0) > now
          ? 'Уже дозволили'
          : active.teen?.askedDay === state.day
          ? 'Завтра знову'
          : undefined,
      }),
      talk('teen_heart'),
    ];
  }
  if (other.appearance.ageGroup !== 'teen' || !has(active, other)) return [];
  const grounded = isGrounded(other, now);
  return [
    {
      id: 'teen_raise',
      label: 'Виховання…',
      icon: '🏠',
      hint: `довіра ${trustIn(state, other)}`,
      children: [
        talk('teen_heart'),
        talk('teen_praise'),
        talk('teen_scold'),
        grounded
          ? { id: 'teen_unground', label: 'Скасувати арешт', icon: '🔓', onSelect: () => on.unground(other.id) }
          : talk('teen_ground', { title: 'До 20:00 завтра без прогулянок' }),
        {
          id: 'teen_curfew',
          label: 'Бути вдома о…',
          icon: '🕘',
          hint: `${curfewOf(other)}:00`,
          children: CURFEWS.map((h) => ({
            id: `curfew_${h}`,
            label: `${h}:00`,
            hint: h === curfewOf(other) ? 'зараз' : undefined,
            onSelect: () => on.change(other.id, { curfew: h }, `Вдома о ${h}:00`),
          })),
        },
      ],
    },
  ];
}
