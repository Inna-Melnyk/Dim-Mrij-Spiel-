/** What each age may do with furniture: the computer above all. */
import type { SimCharacter, SkillKey } from '../types/game';
import { getSimAgeGroup } from './lifecycle';
import { bedFits } from './beds';
import { isComputer } from './desks';
import { toddlerMay } from './toddler';

const LITTLE = ['newborn', 'infant', 'toddler', 'child'];
/** Code is for older pupils, students and grown-ups */
export const canCode = (s: SimCharacter): boolean => !LITTLE.includes(getSimAgeGroup(s));
export const canLearn = (s: SimCharacter, skill: SkillKey): boolean => skill !== 'programming' || canCode(s);

const PUPIL_PC = ['meet_peer', 'chat_friends', 'play_games'];
/** Is this thing to do right for the Sim's age? `auto`: when they choose it themselves */
export function ageAllows(s: SimCharacter, catalogId: string, interactionId: string, auto = false): boolean {
  const stage = getSimAgeGroup(s);
  if (/sleep|nap/.test(interactionId) && !bedFits(s, catalogId)) return false;
  if (interactionId === 'meet_peer') return !auto && (stage === 'child' || stage === 'teen');
  if (stage === 'toddler') return toddlerMay(s, catalogId, interactionId);
  return stage !== 'child' || !isComputer(catalogId) || PUPIL_PC.includes(interactionId);
}
