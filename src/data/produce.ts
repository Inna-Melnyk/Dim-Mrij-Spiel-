import type { CropTypeId } from '../types/game';

/** What grows in the garden and can be eaten. Flowers are only sold */
export interface ProduceDef {
  id: CropTypeId;
  name: string;
  icon: string;
  color: string;
  color2: string;
}

export const PRODUCE: ProduceDef[] = [
  { id: 'strawberries', name: 'Полуниця', icon: '🍓', color: '#e0303a', color2: '#4d8a35' },
  { id: 'potatoes', name: 'Картопля', icon: '🥔', color: '#c79a5e', color2: '#a87b45' },
  { id: 'tomatoes', name: 'Томати', icon: '🍅', color: '#db2f22', color2: '#4d8a35' },
  { id: 'beets', name: 'Буряк', icon: '🧺', color: '#8e1f4f', color2: '#4f8a3a' },
  { id: 'cabbage', name: 'Капуста', icon: '🥬', color: '#a9cf7a', color2: '#7fb356' },
];

export const PRODUCE_MAP: Record<string, ProduceDef> = Object.fromEntries(PRODUCE.map((p) => [p.id, p]));
/** One ripe bed fills a basket: enough for this many dishes */
export const BASKET = 8;
