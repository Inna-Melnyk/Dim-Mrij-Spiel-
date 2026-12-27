export type TownLotKind = 'neighbour' | 'house' | 'empty';

export interface TownLotDef {
  id: string;
  name: string;
  kind: TownLotKind;
  /** What a family pays to move in; neighbours' homes are not for sale */
  price?: number;
  friendId?: string;
}

export const TOWN_NAME = 'Мрієво';

/** Money a newly created family starts with */
export const NEW_FAMILY_MONEY = 15000;

/** The lot of the first family: the home every game starts in */
export const FIRST_LOT_ID = 'lot_quay_2';

export const TOWN_LOTS: TownLotDef[] = [
  { id: 'lot_quay_1', name: 'Ділянка біля озера', kind: 'empty', price: 4500 },
  { id: FIRST_LOT_ID, name: 'Набережна', kind: 'empty', price: 4500 },
  { id: 'lot_quay_3', name: 'Вілла на набережній', kind: 'house', price: 31500 },
  { id: 'lot_quay_4', name: 'Дім Олени', kind: 'neighbour', friendId: 'friend_olena' },
  { id: 'lot_park_1', name: 'Дім біля парку', kind: 'house', price: 14200 },
  { id: 'lot_park_2', name: 'Дім Максима', kind: 'neighbour', friendId: 'friend_maksym' },
  { id: 'lot_field_1', name: 'Дім Софії', kind: 'neighbour', friendId: 'friend_sofiia' },
  { id: 'lot_field_2', name: 'Ділянка на пагорбі', kind: 'empty', price: 2000 },
  { id: 'lot_field_3', name: 'Ділянка біля поля', kind: 'empty', price: 1500 },
  { id: 'lot_river_1', name: 'Будиночок за річкою', kind: 'house', price: 9800 },
  { id: 'lot_river_2', name: 'Дім Дмитра', kind: 'neighbour', friendId: 'friend_dmytro' },
];
