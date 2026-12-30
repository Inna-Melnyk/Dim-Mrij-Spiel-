/**
 * Writing desks that come empty: a loose chair is pushed under them, a computer or a laptop is put on top.
 * No imports here: everybody may ask.
 */
/** How far the top reaches towards the chair, from the middle of the cell */
export const DESK_FRONT: Record<string, number> = { desk_open: 0.14, desk_wide: 0.2 };
export const isOpenDesk = (id: string) => id in DESK_FRONT;

/** Something with a screen one works and plays at */
export const isComputer = (id: string | undefined) => !!id && /^(desk_computer|decor_computer|decor_laptop)$/.test(id);
