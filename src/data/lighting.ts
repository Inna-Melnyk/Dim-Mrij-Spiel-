/**
 * Lamps and ceiling lights a Sim can switch. In 'auto' (the default) a lamp is on after dark only
 * while an awake Sim is in its room; 'on' and 'off' are the player's manual choice.
 */
export type LightMode = 'auto' | 'on' | 'off';

export const SWITCHABLE_LIGHT_IDS: ReadonlySet<string> = new Set([
  'floor_lamp',
  'table_lamp',
  'nightstand_lamp',
  'floor_lamp_arc',
  'floor_lamp_tripod',
  'lamp_globe',
  'lamp_mushroom',
  'decor_candles',
  'decor_candle_clay',
  'decor_triitsia',
  'decor_easter',
  'sconce_brass',
  'ceiling_pendant',
  'ceiling_chandelier',
  'ceiling_flush',
  'ceiling_globes',
  'garden_lamp',
]);

/** Pools: in 'auto' the lamps under water are on after dark only while somebody is in the pool */
export const POOL_LIGHT_IDS: ReadonlySet<string> = new Set(['outdoor_pool']);

/** Outdoor lanterns light the yard all night in 'auto'; they don't wait for a Sim to walk by. */
export const ALWAYS_ON_AT_NIGHT_IDS: ReadonlySet<string> = new Set(['garden_lamp']);

/** Fireplaces: cold until somebody lights them ('on') or warms up in front of them */
export const FIREPLACE_IDS: ReadonlySet<string> = new Set(['living_fireplace', 'fireplace_hygge', 'fireplace_round']);
/** All that is lit with a match: the fire in the garden as well */
export const FIRE_IDS: ReadonlySet<string> = new Set([...FIREPLACE_IDS, 'camp_fire']);
