import { NEED_META, SKILL_META } from '../../data/catalog';
import { FurnitureInteraction, NeedKey, SimNeeds, SkillKey, SocialTone } from '../../types/game';
import type { PieTone } from './PieMenu';

/** "10 хв", "1 год", "1 год 30 хв" — game time on menu pills. */
export function formatGameMinutes(minutes: number): string {
  const m = Math.max(1, Math.round(minutes));
  if (m < 60) return `${m} хв`;
  const h = Math.floor(m / 60);
  const rest = m % 60;
  return rest ? `${h} год ${rest} хв` : `${h} год`;
}

/** Tooltip text: what the action gives or takes. */
export function describeEffects(effects: Partial<SimNeeds>, skill?: SkillKey, money?: number): string {
  const parts = Object.entries(effects)
    .filter(([, v]) => typeof v === 'number' && v !== 0)
    .map(([k, v]) => `${NEED_META[k as NeedKey]?.label ?? k} ${(v as number) > 0 ? '+' : ''}${Math.round(v as number)}`);
  if (skill) parts.push(`навичка: ${SKILL_META[skill].label}`);
  if (money) parts.push(`${money > 0 ? '+' : ''}§${money}`);
  return parts.join(' · ');
}

/**
 * Order of actions in the ring, starting at the top and going clockwise:
 * 0 sleep, 1 basic needs (food, toilet, hygiene), 2 rest, 3 fun, 4 skills, 5 chores and small things.
 */
export function interactionGroup(ia: FurnitureInteraction): number {
  const e = ia.needEffects;
  if (ia.animation === 'sleep') return 0;
  if ((e.bladder ?? 0) > 0 || (e.hunger ?? 0) >= 15 || (e.hygiene ?? 0) >= 30) return 1;
  if (ia.skillGain || ia.moneyDelta) return 4;
  if ((e.fun ?? 0) >= 14) return 3;
  if (ia.animation === 'sit' || (e.comfort ?? 0) >= 20 || (e.energy ?? 0) > 0) return 2;
  return 5;
}

export const SOCIAL_CATEGORIES: Array<{ id: SocialTone; label: string; icon: string; tone: PieTone }> = [
  { id: 'friendly', label: 'Дружба', icon: '😊', tone: 'default' },
  { id: 'funny', label: 'Веселощі', icon: '🎉', tone: 'funny' },
  { id: 'romantic', label: 'Романтика', icon: '💗', tone: 'romantic' },
  { id: 'conflict', label: 'Конфлікт', icon: '⚡', tone: 'conflict' },
];
