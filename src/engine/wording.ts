import { SimCharacter } from '../types/game';

type Named = Pick<SimCharacter, 'name' | 'appearance'>;

const IRREGULAR: Record<string, string> = { допоміг: 'допомогла', пішов: 'пішла', прийшов: 'прийшла', знайшов: 'знайшла' };
const STAGE: Array<[RegExp, string]> = [
  [/— тепер новонароджений/, '— тепер новонароджена'],
  [/— тепер молодий дорослий/, '— тепер молода доросла'],
  [/— тепер дорослий/, '— тепер доросла'],
  [/— тепер літній/, '— тепер літня'],
];

/** "завершив(ла)" becomes "завершила" or "завершив", whoever it is about */
export function gendered(text: string, female: boolean): string {
  let out = text.replace(/відмінником\(цею\)/g, female ? 'відмінницею' : 'відмінником');
  if (female) for (const [from, to] of STAGE) out = out.replace(from, to);
  return out.replace(/([А-Яа-яІіЇїЄєҐґ’]+)\(-?(ла|лась|лася)\)/g, (_, word: string) => {
    if (!female) return word;
    const known = IRREGULAR[word.toLowerCase()];
    if (known) return word[0] === word[0].toUpperCase() ? known[0].toUpperCase() + known.slice(1) : known;
    if (word.endsWith('вся')) return `${word.slice(0, -3)}лася`;
    return `${word.endsWith('в') ? word.slice(0, -1) : word}ла`;
  });
}

const isFemale = (s: Named) => s.appearance.gender === 'female';

/** The person a line is about: the first name mentioned in it */
export function whoIsIn(text: string, people: Named[]): Named | undefined {
  let best: { at: number; who: Named } | undefined;
  for (const who of people) {
    const at = text.indexOf(who.name.split(' ')[0]);
    if (at >= 0 && (!best || at < best.at)) best = { at, who };
  }
  return best?.who;
}

/** Puts both lines of a notice into the right form */
export function genderNotice(title: string, subtitle: string | undefined, people: Named[]): [string, string | undefined] {
  const about = whoIsIn(title, people) ?? (subtitle ? whoIsIn(subtitle, people) : undefined);
  const female = Boolean(about && isFemale(about));
  if (!subtitle) return [gendered(title, female), subtitle];
  // "Відвів(ла): Тарас" speaks about the one who comes after it
  const by = /^Відвів\(ла\): (\S+)/.exec(subtitle);
  const other = by && people.find((p) => p.name.startsWith(by[1]));
  return [gendered(title, female), gendered(subtitle, other ? isFemale(other) : female)];
}

/** Memories and moods are kept in the owner's own form */
export function genderSim<T extends SimCharacter>(sim: T, before?: T): T {
  const forms = /\(-?(ла|лась|лася|цею)\)/;
  let next = sim;
  if (sim.memories !== before?.memories && sim.memories?.some((m) => forms.test(m.text)))
    next = { ...next, memories: sim.memories.map((m) => ({ ...m, text: gendered(m.text, isFemale(sim)) })) };
  if (sim.moodlets !== before?.moodlets && sim.moodlets?.some((m) => forms.test(m.label)))
    next = { ...next, moodlets: sim.moodlets.map((m) => ({ ...m, label: gendered(m.label, isFemale(sim)) })) };
  return next;
}

/** "Щасливий" is "Щаслива" when it is said about a woman */
export function moodWord(label: string, female: boolean): string {
  return female ? label.replace(/ій$/, 'я').replace(/ий$/, 'а') : label;
}
