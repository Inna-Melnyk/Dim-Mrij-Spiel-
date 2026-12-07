import React, { useState } from 'react';
import {
  Archive,
  Armchair,
  BedDouble,
  BedSingle,
  Coffee,
  Droplets,
  Dumbbell,
  Flame,
  Frame,
  Lamp,
  LampFloor,
  LayoutGrid,
  Library,
  Mailbox,
  Monitor,
  Puzzle,
  Refrigerator,
  Shirt,
  ShowerHead,
  Sparkles,
  Sprout,
  Sun,
  Tv,
  Utensils,
  AppWindow,
  Baby,
  Bed,
  BrickWall,
  Briefcase,
  CookingPot,
  DoorOpen,
  Eraser,
  Fence,
  Grid2x2,
  LucideIcon,
  MousePointer2,
  Move,
  PaintBucket,
  PaintRoller,
  Palette,
  Plus,
  Redo2,
  RotateCw,
  Sofa,
  Toilet,
  Trees,
  Undo2,
  X,
} from 'lucide-react';
import {
  CATALOG_MAP,
  FLOOR_STYLES,
  FURNITURE_CATALOG,
  SURFACE_COLOR_PALETTE,
  WALL_STYLES,
} from '../../data/catalog';
import { GameState, MaterialFinishId, PlacedFurniture } from '../../types/game';
import { BuildToolState } from '../../components/SceneViewport';
import { CatalogTile, FurnitureThumb, surfaceBackground } from './CatalogTile';
import { SelectionBar } from './SelectionBar';

type RoomCat = 'living' | 'kitchen' | 'bedroom' | 'kids' | 'bath' | 'office' | 'outdoor';
type Cat = RoomCat | 'walls' | 'doors' | 'windows' | 'floors' | 'paint' | 'fence';

const FENCE_IDS = ['fence_wood', 'fence_corner', 'fence_gate'];

const ROOM_CATS: Array<{ id: Cat; icon: LucideIcon; label: string }> = [
  { id: 'living', icon: Sofa, label: 'Вітальня' },
  { id: 'kitchen', icon: CookingPot, label: 'Кухня та їдальня' },
  { id: 'bedroom', icon: Bed, label: 'Спальня' },
  { id: 'kids', icon: Baby, label: 'Дитяча' },
  { id: 'bath', icon: Toilet, label: 'Ванна і туалет' },
  { id: 'office', icon: Briefcase, label: 'Офіс і хобі' },
  { id: 'outdoor', icon: Trees, label: 'Двір' },
];

const BUILD_CATS: Array<{ id: Cat; icon: LucideIcon; label: string }> = [
  { id: 'walls', icon: BrickWall, label: 'Стіни' },
  { id: 'doors', icon: DoorOpen, label: 'Двері' },
  { id: 'windows', icon: AppWindow, label: 'Вікна' },
  { id: 'floors', icon: Grid2x2, label: 'Підлога' },
  { id: 'paint', icon: PaintRoller, label: 'Фарба' },
  { id: 'fence', icon: Fence, label: 'Паркан' },
];

const CAT_LABEL: Record<Cat, string> = Object.fromEntries(
  [...ROOM_CATS, ...BUILD_CATS].map((c) => [c.id, c.label])
) as Record<Cat, string>;

interface Sub {
  id: string;
  label: string;
  icon: LucideIcon;
  items: string[];
}

/** Room catalogs split the way a player looks for things. One item may live in several rooms. */
const ROOM_SUBS: Record<RoomCat, Sub[]> = {
  living: [
    { id: 'seats', label: 'Дивани й крісла', icon: Sofa, items: ['sofa_modern', 'sofa_lshape', 'loveseat', 'armchair_fjord', 'armchair_classic', 'pouf_round'] },
    { id: 'tables', label: 'Столики', icon: Coffee, items: ['coffee_table', 'side_table'] },
    { id: 'media', label: 'ТВ і музика', icon: Tv, items: ['tv_console', 'music_speaker'] },
    { id: 'fire', label: 'Каміни', icon: Flame, items: ['living_fireplace', 'fireplace_hygge'] },
    { id: 'storage', label: 'Стелажі', icon: Library, items: ['wall_shelf_books', 'bookshelf_tall'] },
    { id: 'light', label: 'Світло', icon: LampFloor, items: ['floor_lamp', 'table_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['rug_woven', 'art_stand', 'vase_flowers', 'plant_monstera', 'festive_tree', 'golden_trophy'] },
  ],
  kitchen: [
    { id: 'cabinets', label: 'Шафки', icon: Archive, items: ['kitchen_counter', 'kitchen_island', 'kitchen_sink', 'kitchen_tall_cabinet'] },
    { id: 'appliances', label: 'Техніка', icon: Refrigerator, items: ['kitchen_stove', 'fridge_smart', 'kitchen_dishwasher', 'microwave_cabinet', 'coffee_bar'] },
    { id: 'tables', label: 'Столи', icon: Utensils, items: ['dining_table', 'dining_table_long', 'cafe_table'] },
    { id: 'chairs', label: 'Стільці', icon: Armchair, items: ['dining_chair', 'bar_stool'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['fruit_bowl', 'vase_flowers', 'garden_pot_herb', 'plant_monstera', 'art_stand'] },
  ],
  bedroom: [
    { id: 'beds', label: 'Ліжка', icon: BedDouble, items: ['bed_double', 'bed_queen', 'bed_single'] },
    { id: 'nightstands', label: 'Тумбочки', icon: Archive, items: ['nightstand_lamp', 'nightstand_simple'] },
    { id: 'storage', label: 'Шафи й комоди', icon: Shirt, items: ['wardrobe_oak', 'dresser_chest', 'dresser_vanity'] },
    { id: 'mirrors', label: 'Дзеркала', icon: Frame, items: ['mirror_floor'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['table_lamp', 'floor_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['rug_woven', 'art_stand', 'vase_flowers', 'plant_monstera'] },
  ],
  kids: [
    { id: 'beds', label: 'Ліжка', icon: BedSingle, items: ['bed_kids', 'bed_single'] },
    { id: 'play', label: 'Ігри й творчість', icon: Puzzle, items: ['toy_box', 'rocking_horse', 'kids_play_table', 'easel_art', 'chess_table'] },
    { id: 'storage', label: 'Шафи', icon: Shirt, items: ['kids_wardrobe', 'bookshelf_tall'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['table_lamp', 'floor_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['teddy_bear', 'rug_woven', 'plant_monstera'] },
  ],
  bath: [
    { id: 'bath', label: 'Ванни й душ', icon: ShowerHead, items: ['bathtub_spa', 'shower_cabin'] },
    { id: 'toilet', label: 'Туалет', icon: Toilet, items: ['toilet_modern', 'toilet_classic'] },
    { id: 'sinks', label: 'Умивальники', icon: Droplets, items: ['vanity_sink', 'double_sink', 'bath_mirror'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['towel_rack', 'laundry_basket', 'plant_monstera', 'vase_flowers'] },
  ],
  office: [
    { id: 'desk', label: 'Робоче місце', icon: Monitor, items: ['desk_computer', 'desk_simple', 'office_shelf', 'bookshelf_tall'] },
    { id: 'hobby', label: 'Хобі', icon: Palette, items: ['easel_art', 'guitar_stand', 'drum_kit', 'piano_grand', 'chess_table'] },
    { id: 'sport', label: 'Спорт', icon: Dumbbell, items: ['treadmill_pro', 'dumbbell_rack', 'yoga_mat'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['globe_stand', 'plant_monstera', 'art_stand', 'table_lamp', 'rug_woven'] },
  ],
  outdoor: [
    { id: 'plants', label: 'Рослини', icon: Sprout, items: ['garden_tree', 'garden_hedge', 'flower_bed', 'garden_planter', 'garden_pot_herb'] },
    { id: 'relax', label: 'Відпочинок', icon: Sun, items: ['outdoor_bench', 'sun_lounger', 'garden_swing', 'picnic_table', 'patio_table', 'bbq_grill', 'outdoor_pool'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['garden_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['garden_gnome', 'birdhouse', 'garden_arch', 'garden_fountain'] },
    { id: 'useful', label: 'Корисне', icon: Mailbox, items: ['mailbox', 'trash_container'] },
  ],
};

/** Where an item lands when no room list above names it (new or pack items). */
const FALLBACK_ROOM: Record<string, RoomCat> = {
  living: 'living',
  kitchen: 'kitchen',
  bedroom: 'bedroom',
  bath: 'bath',
  skills: 'office',
  garden: 'outdoor',
};
const MAPPED_IDS = new Set(Object.values(ROOM_SUBS).flatMap((subs) => subs.flatMap((sb) => sb.items)));

/** Floor and wall families; their tab shows a little swatch of the family instead of an icon. */
const FLOOR_SUBS: Array<{ id: string; label: string; patterns: string[] }> = [
  { id: 'wood', label: 'Паркет і ламінат', patterns: ['wood', 'herringbone', 'deck'] },
  { id: 'tile', label: 'Плитка', patterns: ['tile', 'checker'] },
  { id: 'stone', label: 'Камінь', patterns: ['stone', 'terracotta'] },
  { id: 'carpet', label: 'Ковролін', patterns: ['carpet'] },
];

const WALL_SUBS: Array<{ id: string; label: string; patterns: string[] }> = [
  { id: 'plaster', label: 'Фарба', patterns: ['plaster'] },
  { id: 'paper', label: 'Шпалери', patterns: ['stripes', 'botanical'] },
  { id: 'panel', label: 'Панелі й дерево', patterns: ['panel', 'wood'] },
  { id: 'brick', label: 'Цегла й камінь', patterns: ['brick', 'stonewall'] },
  { id: 'tile', label: 'Плитка', patterns: ['subway', 'tile'] },
];

const byPrice = <T extends { price: number }>(list: T[]): T[] => [...list].sort((a, b) => a.price - b.price);

interface Tab {
  id: string;
  label: string;
  icon?: LucideIcon;
  swatch?: string;
}

const isRoom = (c: Cat): c is RoomCat => c in ROOM_SUBS;

const OPENING_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#b8844c', label: 'Дуб' },
  { hex: '#5c3a21', label: 'Горіх' },
  { hex: '#f1f5f9', label: 'Білий' },
  { hex: '#e2d4be', label: 'Крем' },
  { hex: '#94a3b8', label: 'Сірий' },
  { hex: '#334155', label: 'Графіт' },
  { hex: '#1e293b', label: 'Чорний' },
  { hex: '#2f6f5e', label: 'Смарагд' },
  { hex: '#5b8db8', label: 'Небесний' },
  { hex: '#b5654d', label: 'Теракота' },
  { hex: '#7f2f39', label: 'Бордо' },
];

export interface BuildPanelProps {
  state: GameState;
  buildTool: BuildToolState;
  onSetBuildTool: (tool: BuildToolState) => void;
  selectedFurniture: PlacedFurniture | null;
  onStartMoveSelected: () => void;
  onCancelMove: () => void;
  onDeselectFurniture: () => void;
  onRotateSelected: () => void;
  onNudgeSelected: (dx: number, dz: number) => void;
  onRecolorSelected: (color: string) => void;
  onChangeMaterialFinish: (finish: MaterialFinishId) => void;
  onSellSelected: () => void;
  onChangeWallStyle: (styleId: string) => void;
  onChangeWallColor: (color?: string) => void;
  onChangeDoorColor: (color?: string) => void;
  onChangeWindowColor: (color?: string) => void;
  onResetWallCoating: () => void;
  onFillInteriorFloors: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

/** Both cards share this height; only the tab strip sticks out above the catalog. */
const PANEL_H = 160;

const iconBtn = (on: boolean) =>
  `hud-press w-10 h-10 rounded-[14px] flex items-center justify-center cursor-pointer transition-colors ${
    on ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-white/10'
  }`;

const Dot: React.FC<{ hex: string; active: boolean; label: string; onClick: () => void }> = ({ hex, active, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`hud-press w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${active ? 'border-white' : 'border-white/20'}`}
    style={{ backgroundColor: hex }}
    title={label}
    aria-label={label}
  />
);

/**
 * Build mode in the style of life-simulation games: a category card on the left (money, tools,
 * room and construction categories) and a catalog card with picture tiles and prices.
 * Walls and fences are drawn by dragging on the lot (see SceneViewport).
 */
export const BuildPanel: React.FC<BuildPanelProps> = (props) => {
  const { state, buildTool, onSetBuildTool, selectedFurniture } = props;
  const [cat, setCat] = useState<Cat>('living');
  const [paintTarget, setPaintTarget] = useState<'wall' | 'door' | 'window'>('wall');
  const [subByCat, setSubByCat] = useState<Partial<Record<Cat, string>>>({});
  const sub = subByCat[cat] ?? 'all';
  const setSub = (id: string) => setSubByCat((m) => ({ ...m, [cat]: id }));
  const house = state.house;

  const owned = FURNITURE_CATALOG.filter((item) => {
    if (item.packId && !state.installedPackIds.includes(item.packId)) return false;
    if (item.eventRewardId && !state.unlockedRewardItemIds.includes(item.id)) return false;
    return true;
  });
  const roomItems = (room: RoomCat, subId: string) => {
    const subs = ROOM_SUBS[room];
    if (subId !== 'all') {
      const ids = subs.find((sb) => sb.id === subId)?.items ?? [];
      return byPrice(ids.map((id) => owned.find((i) => i.id === id)).filter((i): i is NonNullable<typeof i> => !!i));
    }
    const ids = new Set(subs.flatMap((sb) => sb.items));
    return byPrice(owned).filter(
      (i) =>
        ids.has(i.id) ||
        (!MAPPED_IDS.has(i.id) && !FENCE_IDS.includes(i.id) && FALLBACK_ROOM[i.category] === room)
    );
  };
  const furnitureIn = (c: Cat) =>
    c === 'fence' ? byPrice(owned.filter((i) => FENCE_IDS.includes(i.id))) : isRoom(c) ? roomItems(c, sub) : [];
  const floorsAll = byPrice(FLOOR_STYLES).filter((f) => !f.packId || state.installedPackIds.includes(f.packId));
  const wallsAll = byPrice(WALL_STYLES).filter((w) => !w.packId || state.installedPackIds.includes(w.packId));
  const floorSub = FLOOR_SUBS.find((f) => f.id === sub);
  const wallSub = WALL_SUBS.find((w) => w.id === sub);
  const floors = floorSub ? floorsAll.filter((f) => floorSub.patterns.includes(f.pattern)) : floorsAll;
  const walls = wallSub ? wallsAll.filter((w) => wallSub.patterns.includes(w.pattern)) : wallsAll;

  // Tabs that stick out above the catalog card: icons (or a small swatch) instead of words
  const swatchOf = (st?: { pattern: string; color: string; accentColor?: string; trimColor?: string }) =>
    st ? surfaceBackground(st.pattern as never, st.color, st.accentColor ?? st.trimColor ?? st.color) : undefined;
  let subTabs: Tab[] = [];
  if (isRoom(cat))
    subTabs = [
      { id: 'all', label: 'Усе', icon: LayoutGrid },
      ...ROOM_SUBS[cat].filter((sb) => roomItems(cat, sb.id).length > 0).map(({ id, label, icon }) => ({ id, label, icon })),
    ];
  else if (cat === 'floors')
    subTabs = [
      { id: 'all', label: 'Усе', icon: LayoutGrid },
      ...FLOOR_SUBS.map((f) => ({ id: f.id, label: f.label, swatch: swatchOf(floorsAll.find((fl) => f.patterns.includes(fl.pattern) && fl.price > 0)) })).filter((t) => t.swatch),
    ];
  else if (cat === 'walls')
    subTabs = [
      { id: 'all', label: 'Усе', icon: LayoutGrid },
      ...WALL_SUBS.map((w) => ({ id: w.id, label: w.label, swatch: swatchOf(wallsAll.find((ws) => w.patterns.includes(ws.pattern))) })).filter((t) => t.swatch),
    ];

  const pickCat = (c: Cat) => {
    setCat(c);
    if (c === 'walls') onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 });
    else if (c === 'doors')
      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'door', openingColor: house.doorColor, rotation: 0 });
    else if (c === 'windows')
      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'window', openingColor: house.windowColor, rotation: 0 });
    else if (c === 'floors')
      onSetBuildTool({ kind: 'floor', floorStyleId: buildTool.floorStyleId ?? floors[0]?.id, floorColor: buildTool.floorColor, rotation: 0 });
    else onSetBuildTool({ kind: 'select', rotation: 0 });
  };

  const pickFurniture = (id: string, color: string) => {
    if (buildTool.kind === 'furniture' && buildTool.catalogId === id) {
      onSetBuildTool({ kind: 'select', rotation: 0 });
      return;
    }
    onSetBuildTool({ kind: 'furniture', catalogId: id, color, rotation: 0 });
  };

  // ---- Header line of the catalog: what is chosen and its options ----
  let header: React.ReactNode = null;
  let tiles: React.ReactNode = null;
  const wMode = buildTool.kind === 'wall' ? buildTool.wallOpeningMode ?? 'build' : null;

  if (cat === 'walls') {
    header = (
      <span className="text-[11px] text-slate-300">
        {wMode === 'erase' ? 'Проведіть пальцем по стіні' : wMode === 'build' ? 'Проведіть пальцем по сітці' : 'Торкніться стіни'}
      </span>
    );
    tiles = (
      <>
        {sub === 'all' && (<>
        <CatalogTile
          title="Звести стіну"
          price="§30"
          active={wMode === 'build'}
          onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 })}
        >
          <span className="relative">
            <BrickWall className="w-7 h-7 text-amber-200" />
            <Plus className="absolute -right-2 -bottom-1 w-4 h-4 text-emerald-300" strokeWidth={3} />
          </span>
        </CatalogTile>
        <CatalogTile
          title="Знести стіну"
          price="+§20"
          priceTone="good"
          active={wMode === 'erase'}
          onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'erase', rotation: 0 })}
        >
          <Eraser className="w-7 h-7 text-rose-300" />
        </CatalogTile>
        <CatalogTile title="Зняти покриття стін" onClick={props.onResetWallCoating}>
          <span className="w-9 h-9 rounded-lg bg-[#e7dfd0] border border-white/20 flex items-center justify-center">
            <Eraser className="w-4 h-4 text-slate-600" />
          </span>
        </CatalogTile>
        </>)}
        {walls.map((ws) => (
          <CatalogTile
            key={ws.id}
            title={ws.name}
            price={ws.price === 0 ? '—' : `§${ws.price}`}
            priceTone={state.money < ws.price ? 'bad' : 'normal'}
            active={house.wallStyleId === ws.id}
            onClick={() => props.onChangeWallStyle(ws.id)}
          >
            <span
              className="w-10 h-10 rounded-lg border border-black/20 shadow-inner"
              style={{ background: surfaceBackground(ws.pattern, ws.color, ws.trimColor) }}
            />
          </CatalogTile>
        ))}
      </>
    );
  } else if (cat === 'doors' || cat === 'windows') {
    const isDoor = cat === 'doors';
    const Icon = isDoor ? DoorOpen : AppWindow;
    const modeId = isDoor ? 'door' : 'window';
    header = (
      <span className="text-[11px] text-slate-300">
        {wMode === 'move_opening'
          ? 'Торкніться двері чи вікна, потім нового місця'
          : 'Торкніться стіни'}
      </span>
    );
    tiles = (
      <>
        <CatalogTile
          title="Перенести двері або вікно"
          active={wMode === 'move_opening'}
          onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'move_opening', rotation: 0 })}
        >
          <Move className="w-7 h-7 text-sky-300" />
        </CatalogTile>
        {OPENING_COLORS.map((c) => {
          const active = wMode === modeId && (buildTool.openingColor ?? '').toLowerCase() === c.hex.toLowerCase();
          return (
            <CatalogTile
              key={c.hex}
              title={`${isDoor ? 'Двері' : 'Вікно'}: ${c.label}`}
              price="§45"
              priceTone={state.money < 45 ? 'bad' : 'normal'}
              active={active}
              onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: modeId, openingColor: c.hex, rotation: 0 })}
            >
              <span
                className="w-10 h-10 rounded-lg border border-black/25 flex items-center justify-center"
                style={{ backgroundColor: c.hex }}
              >
                <Icon className="w-5 h-5 text-white drop-shadow" />
              </span>
            </CatalogTile>
          );
        })}
      </>
    );
  } else if (cat === 'floors') {
    const setFloorColor = (hex?: string) =>
      onSetBuildTool({ kind: 'floor', floorStyleId: buildTool.floorStyleId ?? floors[0]?.id, floorColor: hex, rotation: 0 });
    header = (
      <span className="flex items-center gap-1 min-w-0">
        <button
          type="button"
          onClick={() => setFloorColor(undefined)}
          className={`hud-press h-6 px-2 rounded-full text-[10px] font-bold shrink-0 cursor-pointer ${
            !buildTool.floorColor ? 'bg-white/20 text-white' : 'text-slate-300 hover:bg-white/10'
          }`}
        >
          Рідний
        </button>
        {SURFACE_COLOR_PALETTE.slice(0, 10).map(({ hex, label }) => (
          <Dot key={hex} hex={hex} label={label} active={buildTool.floorColor?.toLowerCase() === hex.toLowerCase()} onClick={() => setFloorColor(hex)} />
        ))}
        <label className="relative w-6 h-6 rounded-full border-2 border-white/30 bg-white/10 flex items-center justify-center cursor-pointer shrink-0" title="Свій колір">
          <Palette className="w-3 h-3 text-white pointer-events-none" />
          <input type="color" value={buildTool.floorColor ?? '#c89b6e'} onChange={(e) => setFloorColor(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Свій колір підлоги" />
        </label>
      </span>
    );
    tiles = (
      <>
        {sub === 'all' && <CatalogTile
          title="Прибрати плитку (трава)"
          price="+§10"
          priceTone="good"
          active={buildTool.kind === 'floor' && buildTool.floorStyleId === '__erase__'}
          onClick={() => onSetBuildTool({ kind: 'floor', floorStyleId: '__erase__', rotation: 0 })}
        >
          <Eraser className="w-7 h-7 text-rose-300" />
        </CatalogTile>}
        <CatalogTile title="Покрити підлогу в усьому домі обраним стилем" onClick={props.onFillInteriorFloors}>
          <span className="flex flex-col items-center gap-0.5 text-amber-200">
            <PaintBucket className="w-6 h-6" />
            <span className="text-[9px] font-bold leading-none">Весь дім</span>
          </span>
        </CatalogTile>
        {floors.map((fl) => {
          const active = buildTool.kind === 'floor' && buildTool.floorStyleId === fl.id;
          const color = active && buildTool.floorColor ? buildTool.floorColor : fl.color;
          return (
            <CatalogTile
              key={fl.id}
              title={`${fl.name} — проведіть пальцем у кімнаті`}
              price={fl.price === 0 ? '§0' : `§${fl.price}`}
              priceTone={state.money < fl.price ? 'bad' : 'normal'}
              active={active}
              onClick={() => onSetBuildTool({ kind: 'floor', floorStyleId: fl.id, floorColor: buildTool.floorColor, rotation: 0 })}
            >
              <span
                className="w-10 h-10 rounded-lg border border-black/20 shadow-inner"
                style={{ background: surfaceBackground(fl.pattern, color, fl.accentColor) }}
              />
            </CatalogTile>
          );
        })}
      </>
    );
  } else if (cat === 'paint') {
    const palette = paintTarget === 'wall' ? SURFACE_COLOR_PALETTE : OPENING_COLORS;
    const current = paintTarget === 'wall' ? house.wallColor : paintTarget === 'door' ? house.doorColor : house.windowColor;
    const apply = (hex?: string) =>
      paintTarget === 'wall'
        ? props.onChangeWallColor(hex)
        : paintTarget === 'door'
        ? props.onChangeDoorColor(hex)
        : props.onChangeWindowColor(hex);
    subTabs = [
      { id: 'wall', label: 'Стіни', icon: BrickWall },
      { id: 'door', label: 'Двері', icon: DoorOpen },
      { id: 'window', label: 'Вікна', icon: AppWindow },
    ];
    tiles = (
      <>
        <CatalogTile title="Рідний колір" active={!current} onClick={() => apply(undefined)}>
          <span className="w-10 h-10 rounded-lg border border-white/20 bg-[conic-gradient(#e7dfd0_0_25%,#b8844c_0_50%,#e7dfd0_0_75%,#b8844c_0)]" />
        </CatalogTile>
        {palette.map(({ hex, label }) => (
          <CatalogTile key={hex} title={label} active={current?.toLowerCase() === hex.toLowerCase()} onClick={() => apply(hex)}>
            <span className="w-10 h-10 rounded-lg border border-black/20" style={{ backgroundColor: hex }} />
          </CatalogTile>
        ))}
        <label
          className="hud-press w-[68px] h-[68px] rounded-2xl flex items-center justify-center border border-white/8 bg-white/[0.05] hover:bg-white/10 cursor-pointer relative"
          title="Свій колір"
        >
          <Palette className="w-7 h-7 text-amber-300 pointer-events-none" />
          <input type="color" value={current ?? '#e7dfd0'} onChange={(e) => apply(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" aria-label="Свій колір" />
        </label>
      </>
    );
  } else {
    const items = furnitureIn(cat);
    const chosen = buildTool.kind === 'furniture' && buildTool.catalogId ? CATALOG_MAP[buildTool.catalogId] : null;
    const chosenHere = chosen && items.some((i) => i.id === chosen.id) ? chosen : null;
    header = chosenHere ? (
      <span className="flex items-center gap-1.5 min-w-0">
        <span className="text-[12px] font-bold text-white truncate">{chosenHere.name}</span>
        <span className="text-[10px] text-slate-400 shrink-0">
          {chosenHere.width}×{chosenHere.depth}
        </span>
        <span className="flex items-center gap-1 ml-1">
          {chosenHere.swatches.slice(0, 5).map((sw) => (
            <Dot
              key={sw}
              hex={sw}
              label={`Колір ${sw}`}
              active={(buildTool.color ?? '').toLowerCase() === sw.toLowerCase()}
              onClick={() => onSetBuildTool({ ...buildTool, color: sw })}
            />
          ))}
        </span>
        <button
          type="button"
          onClick={() => onSetBuildTool({ ...buildTool, rotation: ((buildTool.rotation + 1) % 4) as 0 | 1 | 2 | 3 })}
          className="hud-press ml-1 w-8 h-8 rounded-full flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer shrink-0"
          aria-label="Повернути"
          title="Повернути"
        >
          <RotateCw className="w-4 h-4" />
        </button>
        {chosenHere.id === 'fence_wood' && (
          <span className="text-[10px] text-emerald-300 whitespace-nowrap">Проведіть пальцем</span>
        )}
      </span>
    ) : (
      cat === 'fence' ? <span className="text-[11px] text-slate-300">Оберіть секцію і проведіть пальцем</span> : null
    );
    tiles = items.map((item) => {
      const active = buildTool.kind === 'furniture' && buildTool.catalogId === item.id;
      return (
        <CatalogTile
          key={item.id}
          title={item.name}
          price={item.price === 0 ? '🏆' : `§${item.price}`}
          priceTone={state.money < item.price ? 'bad' : 'normal'}
          active={active}
          onClick={() => pickFurniture(item.id, item.defaultColor)}
        >
          <FurnitureThumb catalogId={item.id} color={item.defaultColor} size={44} />
        </CatalogTile>
      );
    });
  }

  const selItem = selectedFurniture ? CATALOG_MAP[selectedFurniture.catalogId] : null;
  const movingOpening = buildTool.movingOpening;

  const activeTab = cat === 'paint' ? paintTarget : sub;
  const onTab = (id: string) => (cat === 'paint' ? setPaintTarget(id as 'wall' | 'door' | 'window') : setSub(id));

  return (
    <div className="fixed left-3 right-3 bottom-3 z-20 flex items-end gap-2 pointer-events-none [&>*]:pointer-events-auto">
      {/* Category card: same height as the catalog card */}
      <nav
        className="hud-panel rounded-[22px] px-1.5 py-1.5 shrink-0 flex flex-col justify-between"
        style={{ height: PANEL_H }}
        aria-label="Категорії"
      >
        <div className="flex items-center gap-0.5 pb-1 border-b border-white/10">
          <span className="px-2 text-[14px] font-extrabold font-mono-num text-emerald-300 mr-auto" title="Гроші сім’ї">
            §{state.money.toLocaleString('uk-UA')}
          </span>
          <button
            type="button"
            className={iconBtn(buildTool.kind === 'select' || buildTool.kind === 'move')}
            onClick={() => onSetBuildTool({ kind: 'select', rotation: 0 })}
            aria-label="Вибрати й перемістити"
            title="Вибрати й перемістити"
          >
            <MousePointer2 className="w-[18px] h-[18px]" />
          </button>
          <button type="button" className={`${iconBtn(false)} disabled:opacity-30 disabled:cursor-not-allowed`} onClick={props.onUndo} disabled={!props.canUndo} aria-label="Скасувати" title="Скасувати (Ctrl+Z)">
            <Undo2 className="w-[18px] h-[18px]" />
          </button>
          <button type="button" className={`${iconBtn(false)} disabled:opacity-30 disabled:cursor-not-allowed`} onClick={props.onRedo} disabled={!props.canRedo} aria-label="Повторити" title="Повторити (Ctrl+Y)">
            <Redo2 className="w-[18px] h-[18px]" />
          </button>
        </div>
        {[ROOM_CATS, BUILD_CATS].map((group, gi) => (
          <div key={gi} className="grid grid-cols-7 gap-0.5">
            {group.map(({ id, icon: Icon, label }) => {
              const on = cat === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => pickCat(id)}
                  aria-pressed={on}
                  aria-label={label}
                  title={label}
                  className={`hud-press w-10 h-10 rounded-[14px] flex items-center justify-center cursor-pointer transition-colors ${
                    on ? (gi === 0 ? 'bg-emerald-400/25 ring-2 ring-emerald-300' : 'bg-amber-400/25 ring-2 ring-amber-300') : 'hover:bg-white/10'
                  }`}
                >
                  <Icon className={`w-5 h-5 ${gi === 0 ? 'text-emerald-200' : 'text-amber-200'}`} />
                </button>
              );
            })}
          </div>
        ))}
      </nav>

      {/* Catalog: the picked-object toolbar, then the tab strip sticking out above the card */}
      <div className="flex-1 min-w-0 flex flex-col items-stretch gap-1.5">
        {selectedFurniture && selItem && (
          <div className="flex justify-center min-w-0">
            <SelectionBar
              item={selItem}
              placed={selectedFurniture}
              buildTool={buildTool}
              onSetBuildTool={onSetBuildTool}
              onStartMove={props.onStartMoveSelected}
              onCancelMove={props.onCancelMove}
              onRotate={props.onRotateSelected}
              onNudge={props.onNudgeSelected}
              onRecolor={props.onRecolorSelected}
              onMaterial={props.onChangeMaterialFinish}
              onSell={props.onSellSelected}
              onDone={props.onDeselectFurniture}
            />
          </div>
        )}
        {movingOpening && (
          <div className="flex justify-center">
            <div className="hud-panel hud-fade rounded-2xl p-1 pl-3 flex items-center gap-2">
              {movingOpening.opening === 'door' ? <DoorOpen className="w-4 h-4 text-sky-300" /> : <AppWindow className="w-4 h-4 text-sky-300" />}
              <span className="text-[11px] text-sky-200">Торкніться нового місця на стіні</span>
              <button
                type="button"
                onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'move_opening', rotation: 0 })}
                className="hud-press w-9 h-9 rounded-xl flex items-center justify-center text-slate-200 hover:bg-white/10 cursor-pointer"
                aria-label="Скасувати"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>
        )}
        <div className="flex flex-col min-w-0">
          <div className="flex items-end justify-between gap-2 min-w-0">
            <div
              className="hud-panel rounded-t-[18px] rounded-b-none border-b-0 h-10 px-1.5 flex items-center gap-1 shrink-0 max-w-full overflow-x-auto thin-scroll"
              role="tablist"
              aria-label={CAT_LABEL[cat]}
            >
              {subTabs.length === 0 && (
                <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-300 shrink-0 pr-1.5">{CAT_LABEL[cat]}</span>
              )}
              {subTabs.map((tab) => {
                const on = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => onTab(tab.id)}
                    className={`hud-press w-10 h-8 rounded-full flex items-center justify-center shrink-0 cursor-pointer transition-colors ${
                      on ? 'bg-amber-400 text-slate-950' : 'text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    {Icon ? (
                      <Icon className="w-[18px] h-[18px]" />
                    ) : (
                      <span
                        className={`w-5 h-5 rounded-md border ${on ? 'border-slate-950/60' : 'border-white/25'}`}
                        style={{ background: tab.swatch }}
                      />
                    )}
                  </button>
                );
              })}
            </div>
            {header && (
              <div className="hud-panel hud-fade rounded-full h-9 mb-1 px-2 flex items-center min-w-0 overflow-x-auto thin-scroll">
                {header}
              </div>
            )}
          </div>
          <section
            className={`hud-panel rounded-[22px] rounded-tl-none overflow-hidden`}
            style={{ height: PANEL_H }}
            aria-label={CAT_LABEL[cat]}
          >
            <div
              key={`${cat}-${activeTab}`}
              className="hud-fade h-full p-2 grid grid-rows-2 grid-flow-col auto-cols-[68px] gap-1.5 overflow-x-auto overflow-y-hidden thin-scroll content-center"
            >
              {tiles}
            </div>
          </section>
        </div>
      </div>
    </div>
  );
};
