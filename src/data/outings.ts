import { SimEmotionId, SimNeeds, SkillKey } from '../types/game';

export type OutingId = 'cafe' | 'cinema' | 'park' | 'lake' | 'gym' | 'library' | 'market' | 'spa';

export interface OutingDef {
  id: OutingId;
  name: string;
  about: string;
  icon: string;
  /** The player is there too (data/venues.ts); the others are only told about */
  live?: boolean;
  /** Per person */
  price: number;
  minutes: number;
  open: number;
  close: number;
  needs: Partial<SimNeeds>;
  skill?: SkillKey;
  /** Friendship between everybody who went along */
  bond: number;
  /** What may happen there; the money is for the household */
  events: Array<{ text: string; money?: number; mood?: SimEmotionId; bond?: number }>;
}

export const OUTINGS: OutingDef[] = [
  {
    id: 'cafe', name: 'Кав’ярня «Ранок»', about: 'Кава, тістечка й нові знайомі', icon: '☕', price: 0, live: true, minutes: 90, open: 8, close: 22,
    needs: { hunger: 65, fun: 25, social: 35, comfort: 25, bladder: 40 }, bond: 7,
    events: [
      { text: 'Бариста намалював серце на каві', mood: 'happy' },
      { text: 'Пиріг дня виявився найкращим у житті', mood: 'happy' },
      { text: 'Столик біля вікна й довга розмова', bond: 4 },
      { text: 'Кава пролилася просто на рукав', mood: 'stressed' },
    ],
  },
  {
    id: 'cinema', name: 'Кінотеатр «Зоря»', about: 'Новий фільм на великому екрані', icon: '🎬', price: 30, minutes: 150, open: 12, close: 23.5,
    needs: { fun: 80, social: 15, comfort: 20, bladder: 30 }, bond: 6,
    events: [
      { text: 'Фільм обговорювали всю дорогу додому', bond: 5 },
      { text: 'Комедія: досі болить живіт від сміху', mood: 'excited' },
      { text: 'Хтось попереду весь сеанс шарудів попкорном', mood: 'angry' },
      { text: 'Фінал розчулив до сліз', mood: 'excited' },
    ],
  },
  {
    id: 'park', name: 'Міський парк', about: 'Качки, гойдалки й морозиво', icon: '🌳', price: 0, live: true, minutes: 75, open: 6, close: 22,
    needs: { fun: 38, social: 22, comfort: 8 }, skill: 'fitness', bond: 5,
    events: [
      { text: 'Вуличний музикант зіграв улюблену мелодію', mood: 'excited' },
      { text: 'На алеї лежала монета. Багато монет', money: 15 },
      { text: 'Качки чекали на крихти й дочекалися', mood: 'happy' },
      { text: 'Нога натерта, зате краєвид чудовий' },
    ],
  },
  {
    id: 'lake', name: 'Озеро', about: 'Пляж, купання й риболовля', icon: '🏖️', price: 0, live: true, minutes: 90, open: 6, close: 22,
    needs: { fun: 42, social: 8, comfort: -5 }, bond: 5,
    events: [
      { text: 'Спійманий короп завбільшки з подушку', money: 85, mood: 'confident' },
      { text: 'Повне відро карасів', money: 45 },
      { text: 'Кілька окунів на вечерю сусідам', money: 25 },
      { text: 'Сьогодні клював лише старий черевик' },
      { text: 'Щука зірвалася в останню мить', mood: 'stressed' },
    ],
  },
  {
    id: 'gym', name: 'Спортзал «Імпульс»', about: 'Тренування з наставником', icon: '🏋️', price: 20, minutes: 100, open: 7, close: 22,
    needs: { fun: 18, social: 10, hygiene: 20, energy: -8 }, skill: 'fitness', bond: 3,
    events: [
      { text: 'Новий особистий рекорд!', mood: 'confident' },
      { text: 'Тренер похвалив техніку', mood: 'confident' },
      { text: 'Завтра болітиме геть усе' },
    ],
  },
  {
    id: 'library', name: 'Бібліотека', about: 'Тиша, книжки й логіка', icon: '📚', price: 0, minutes: 120, open: 9, close: 19,
    needs: { fun: 22, comfort: 18, bladder: 30 }, skill: 'logic', bond: 2,
    events: [
      { text: 'Між сторінками знайшлася стара листівка', mood: 'excited' },
      { text: 'Розділ за розділом, і вечір минув', mood: 'confident' },
      { text: 'Потрібну книжку вже хтось узяв' },
    ],
  },
  {
    id: 'market', name: 'Крамниці на площі', about: 'Покупки й приємні дрібниці', icon: '🛍️', price: 60, minutes: 100, open: 10, close: 20,
    needs: { fun: 55, social: 14, comfort: -6 }, bond: 5,
    events: [
      { text: 'Знижка просто на касі', money: 35, mood: 'happy' },
      { text: 'Обновка сидить ідеально', mood: 'confident' },
      { text: 'Черга була довша за сам список', mood: 'stressed' },
    ],
  },
  {
    id: 'spa', name: 'Лазня «Хвиля»', about: 'Пара, басейн і спокій', icon: '🧖', price: 45, minutes: 120, open: 10, close: 22,
    needs: { hygiene: 90, comfort: 60, fun: 28, energy: 15, bladder: 40 }, bond: 4,
    events: [
      { text: 'Як заново народитися', mood: 'happy' },
      { text: 'Рушники тепер пахнуть лавандою', mood: 'happy' },
      { text: 'Заснути в шезлонгу теж відпочинок' },
    ],
  },
];

export const OUTING_MAP = Object.fromEntries(OUTINGS.map((o) => [o.id, o])) as Record<OutingId, OutingDef>;
