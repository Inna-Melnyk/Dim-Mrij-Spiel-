import React, { useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  Archive,
  Armchair,
  Check,
  Baby,
  BedDouble,
  BedSingle,
  BookOpen,
  Coffee,
  Droplets,
  Dumbbell,
  Frame,
  LampFloor,
  Library,
  Mailbox,
  Monitor,
  Puzzle,
  Refrigerator,
  Shirt,
  ShowerHead,
  Sprout,
  Sun,
  Toilet,
  Bath,
  Bed,
  Briefcase,
  BrickWall,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eraser,
  Fence,
  Flame,
  Grid2x2,
  Home,
  Lamp,
  LayoutGrid,
  Move,
  PaintBucket,
  PaintRoller,
  Palette,
  Redo2,
  RotateCcw,
  RotateCw,
  Sofa,
  Sparkles,
  Trash2,
  Trees,
  Tv,
  Undo2,
  Utensils,
  X,
} from 'lucide-react';
import { FLOOR_STYLES, FURNITURE_CATALOG, MATERIAL_FINISHES, WALL_STYLES } from '../../data/catalog';
import {
  FurnitureCatalogItem,
  GameState,
  MaterialFinishId,
  PlacedFurniture,
  RoofShapeId,
} from '../../types/game';
import { BuildToolState } from '../../components/SceneViewport';
import { CatalogTile, FurnitureThumb, surfaceBackground } from './CatalogTile';

interface Props {
  state: GameState;
  buildTool: BuildToolState;
  onSetBuildTool: (tool: BuildToolState) => void;
  selectedFurniture: PlacedFurniture | null;
  onStartMoveSelected: () => void;
  onCancelMove: () => void;
  onDeselectFurniture: () => void;
  onRotateSelected: (delta: -1 | 1) => void;
  onNudgeSelected: (dx: number, dz: number) => void;
  onRecolorSelected: (color: string) => void;
  onChangeMaterialFinish: (finish: MaterialFinishId) => void;
  onSellSelected: () => void;
  onChangeWallStyle: (styleId: string) => void;
  onChangeWallColor: (color?: string) => void;
  onChangeDoorColor: (color: string) => void;
  onChangeWindowColor: (color: string) => void;
  onResetWallCoating: () => void;
  onFillInteriorFloors: (styleId: string, color?: string) => void;
  onChangeRoofStyle: (style: RoofShapeId) => void;
  onChangeRoofColor: (color: string) => void;
  onAutoFitRoof: () => void;
  onShowRoofView: () => void;
  canUndo: boolean;
  canRedo: boolean;
  onUndo: () => void;
  onRedo: () => void;
}

type RoomTabId = FurnitureCatalogItem['category'] | 'kids';

type BuildSection =
  | RoomTabId
  | 'floors'
  | 'walls'
  | 'openings'
  | 'roof'
  | 'paint'
  | 'fence';

type SubFilter = string;

const ROOM_TABS: { id: RoomTabId; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'living', label: 'Вітальня', icon: Sofa },
  { id: 'kitchen', label: 'Кухня', icon: Utensils },
  { id: 'bedroom', label: 'Спальня', icon: Bed },
  { id: 'kids', label: 'Дитяча', icon: Baby },
  { id: 'bath', label: 'Ванна', icon: Bath },
  { id: 'skills', label: 'Хобі', icon: Briefcase },
  { id: 'garden', label: 'Двір', icon: Trees },
];

const ARCH_TABS: { id: BuildSection; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'floors', label: 'Підлога', icon: Grid2x2 },
  { id: 'walls', label: 'Стіни', icon: BrickWall },
  { id: 'openings', label: 'Двері й вікна', icon: DoorOpen },
  { id: 'roof', label: 'Дах', icon: Home },
  { id: 'paint', label: 'Фарбування', icon: PaintRoller },
  { id: 'fence', label: 'Паркан', icon: Fence },
];


const QUICK_COLORS = [
  '#f8fafc',
  '#e7e5e4',
  '#d6c7b2',
  '#b08458',
  '#7c5335',
  '#475569',
  '#e8a598',
  '#d9e4dd',
  '#93c5fd',
  '#f5d08a',
];

const ROOF_COLORS = [
  '#475569',
  '#334155',
  '#8c3b2b',
  '#7c4a2d',
  '#2f4f4f',
  '#5b4636',
  '#64748b',
  '#1e293b',
];

const ROOF_SHAPES: { id: RoofShapeId; label: string }[] = [
  { id: 'gable', label: 'Двосхилий' },
  { id: 'hip', label: 'Чотирисхилий' },
  { id: 'flat', label: 'Плаский' },
  { id: 'none', label: 'Без даху' },
];

interface RoomSub {
  id: string;
  label: string;
  icon: LucideIcon;
  items: string[];
}

/**
 * Room catalogs split the way a player looks for things (icons only in the UI, label in the tooltip).
 * One item may live in several rooms; items no list names fall back to their catalog category.
 */
const ROOM_SUBS: Record<RoomTabId, RoomSub[]> = {
  living: [
    { id: 'seats', label: 'Дивани й крісла', icon: Sofa, items: ['sofa_modern', 'sofa_lshape', 'loveseat', 'armchair_fjord', 'armchair_classic', 'pouf_round'] },
    { id: 'tables', label: 'Столики', icon: Coffee, items: ['coffee_table', 'side_table'] },
    { id: 'media', label: 'ТВ і музика', icon: Tv, items: ['tv_console', 'music_speaker'] },
    { id: 'fire', label: 'Каміни', icon: Flame, items: ['living_fireplace', 'fireplace_hygge'] },
    { id: 'storage', label: 'Стелажі', icon: Library, items: ['wall_shelf_books', 'bookshelf_tall'] },
    { id: 'light', label: 'Світло', icon: LampFloor, items: ['ceiling_chandelier', 'ceiling_pendant', 'ceiling_globes', 'ceiling_flush', 'floor_lamp', 'floor_lamp_arc', 'floor_lamp_tripod', 'lamp_globe', 'table_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['rug_woven', 'art_stand', 'vase_flowers', 'plant_monstera', 'festive_tree', 'golden_trophy'] },
  ],
  kitchen: [
    { id: 'cabinets', label: 'Шафки', icon: Archive, items: ['kitchen_counter', 'kitchen_island', 'kitchen_sink', 'kitchen_tall_cabinet'] },
    { id: 'appliances', label: 'Техніка', icon: Refrigerator, items: ['kitchen_stove', 'fridge_smart', 'kitchen_dishwasher', 'microwave_cabinet', 'coffee_bar'] },
    { id: 'tables', label: 'Столи', icon: Utensils, items: ['dining_table', 'dining_table_long', 'cafe_table'] },
    { id: 'chairs', label: 'Стільці', icon: Armchair, items: ['dining_chair', 'bar_stool'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_globes', 'ceiling_flush', 'ceiling_chandelier'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['fruit_bowl', 'vase_flowers', 'garden_pot_herb', 'plant_monstera', 'art_stand'] },
  ],
  bedroom: [
    { id: 'beds', label: 'Ліжка', icon: BedDouble, items: ['bed_double', 'bed_queen', 'bed_single'] },
    { id: 'nightstands', label: 'Тумбочки', icon: Archive, items: ['nightstand_lamp', 'nightstand_simple'] },
    { id: 'storage', label: 'Шафи й комоди', icon: Shirt, items: ['wardrobe_oak', 'dresser_chest', 'dresser_vanity'] },
    { id: 'mirrors', label: 'Дзеркала', icon: Frame, items: ['mirror_floor'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'ceiling_globes', 'ceiling_chandelier', 'table_lamp', 'lamp_mushroom', 'floor_lamp', 'floor_lamp_tripod', 'lamp_globe', 'floor_lamp_arc'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['rug_woven', 'art_stand', 'vase_flowers', 'plant_monstera'] },
  ],
  kids: [
    { id: 'baby', label: 'Для малюків', icon: Baby, items: ['baby_bassinet', 'baby_crib', 'toddler_potty', 'toddler_blocks'] },
    { id: 'beds', label: 'Ліжка', icon: BedSingle, items: ['bed_kids', 'bed_single'] },
    { id: 'play', label: 'Ігри й творчість', icon: Puzzle, items: ['toy_box', 'rocking_horse', 'kids_play_table', 'easel_art', 'chess_table'] },
    { id: 'study', label: 'Навчання', icon: BookOpen, items: ['school_desk', 'desk_simple'] },
    { id: 'storage', label: 'Шафи', icon: Shirt, items: ['kids_wardrobe', 'bookshelf_tall'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'ceiling_globes', 'ceiling_chandelier', 'table_lamp', 'lamp_mushroom', 'floor_lamp', 'floor_lamp_tripod', 'lamp_globe', 'floor_lamp_arc'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['teddy_bear', 'rug_woven', 'plant_monstera'] },
  ],
  bath: [
    { id: 'bath', label: 'Ванни й душ', icon: ShowerHead, items: ['bathtub_spa', 'shower_cabin'] },
    { id: 'toilet', label: 'Туалет', icon: Toilet, items: ['toilet_modern', 'toilet_classic', 'toddler_potty'] },
    { id: 'sinks', label: 'Умивальники', icon: Droplets, items: ['vanity_sink', 'double_sink', 'bath_mirror'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_flush', 'ceiling_pendant', 'ceiling_globes'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['towel_rack', 'laundry_basket', 'plant_monstera', 'vase_flowers'] },
  ],
  skills: [
    { id: 'desk', label: 'Робоче місце', icon: Monitor, items: ['desk_computer', 'desk_simple', 'school_desk', 'office_shelf', 'bookshelf_tall'] },
    { id: 'hobby', label: 'Хобі', icon: Palette, items: ['easel_art', 'guitar_stand', 'drum_kit', 'piano_grand', 'chess_table'] },
    { id: 'sport', label: 'Спорт', icon: Dumbbell, items: ['treadmill_pro', 'dumbbell_rack', 'yoga_mat'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'floor_lamp_arc', 'table_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['globe_stand', 'plant_monstera', 'art_stand', 'table_lamp', 'rug_woven'] },
  ],
  garden: [
    { id: 'plants', label: 'Рослини', icon: Sprout, items: ['garden_tree', 'garden_hedge', 'flower_bed', 'garden_planter', 'garden_pot_herb'] },
    { id: 'relax', label: 'Відпочинок', icon: Sun, items: ['outdoor_bench', 'sun_lounger', 'garden_swing', 'picnic_table', 'patio_table', 'bbq_grill', 'outdoor_pool'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['garden_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['garden_gnome', 'birdhouse', 'garden_arch', 'garden_fountain', 'memorial_urn'] },
    { id: 'useful', label: 'Корисне', icon: Mailbox, items: ['mailbox', 'trash_container'] },
  ],
};

const FENCE_IDS = ['fence_wood', 'fence_corner', 'fence_gate'];
const MAPPED_IDS = new Set(Object.values(ROOM_SUBS).flatMap((subs) => subs.flatMap((sb) => sb.items)));

const byPrice = <T extends { price: number }>(list: T[]): T[] => [...list].sort((a, b) => a.price - b.price);

export const BuildPanel: React.FC<Props> = ({
  state,
  buildTool,
  onSetBuildTool,
  selectedFurniture,
  onCancelMove,
  onDeselectFurniture,
  onRotateSelected,
  onRecolorSelected,
  onChangeMaterialFinish,
  onSellSelected,
  onChangeWallStyle,
  onChangeWallColor,
  onChangeDoorColor,
  onChangeWindowColor,
  onResetWallCoating,
  onFillInteriorFloors,
  onChangeRoofStyle,
  onChangeRoofColor,
  onAutoFitRoof,
  onShowRoofView,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const [section, setSection] = useState<BuildSection>('living');
  const [subFilter, setSubFilter] = useState<SubFilter>('all');
  const [drawerOpen, setDrawerOpen] = useState(true);
  const [paletteOpen, setPaletteOpen] = useState(false);

  const selectedCatalogItem = useMemo(
    () =>
      selectedFurniture
        ? FURNITURE_CATALOG.find((c) => c.id === selectedFurniture.catalogId) ?? null
        : null,
    [selectedFurniture]
  );

  const isRoomSection = ROOM_TABS.some((t) => t.id === section);
  const isDeleteMode = buildTool.kind === 'delete';
  const isMoveMode = buildTool.kind === 'move';
  const isPlacementMode = buildTool.kind === 'furniture';
  /** A placed object is picked (selected, not being dragged): it keeps its turn buttons until «Готово» */
  const isPicked = !!selectedFurniture && buildTool.kind === 'select';

  // Only what the player owns: installed packs and unlocked reward items
  const ownedCatalog = useMemo(
    () =>
      FURNITURE_CATALOG.filter(
        (item) =>
          (!item.packId || state.installedPackIds.includes(item.packId)) &&
          (!item.eventRewardId || state.unlockedRewardItemIds.includes(item.id))
      ),
    [state.installedPackIds, state.unlockedRewardItemIds]
  );
  const roomItems = (room: RoomTabId, sub: SubFilter) => {
    const subs = ROOM_SUBS[room];
    if (sub !== 'all') {
      const ids = subs.find((sb) => sb.id === sub)?.items ?? [];
      return byPrice(ownedCatalog.filter((i) => ids.includes(i.id)));
    }
    const ids = new Set(subs.flatMap((sb) => sb.items));
    return byPrice(
      ownedCatalog.filter(
        (i) => ids.has(i.id) || (!MAPPED_IDS.has(i.id) && !FENCE_IDS.includes(i.id) && i.category === room)
      )
    );
  };
  const itemsInSection = isRoomSection ? roomItems(section as RoomTabId, subFilter) : [];
  const roomSubTabs = isRoomSection
    ? [
        { id: 'all', label: 'Усе', icon: LayoutGrid as LucideIcon },
        ...ROOM_SUBS[section as RoomTabId].filter((sb) => roomItems(section as RoomTabId, sb.id).length > 0),
      ]
    : [];
  const fenceItems = byPrice(ownedCatalog.filter((i) => FENCE_IDS.includes(i.id)));
  const floorsOwned = byPrice(FLOOR_STYLES).filter((f) => !f.packId || state.installedPackIds.includes(f.packId));
  const wallsOwned = byPrice(WALL_STYLES).filter((w) => !w.packId || state.installedPackIds.includes(w.packId));

  const handleSelectSection = (next: BuildSection) => {
    setSection(next);
    setDrawerOpen(true);
    setSubFilter('all');
    if (next === 'floors') {
      const style = FLOOR_STYLES[0];
      onSetBuildTool({
        kind: 'floor',
        floorStyleId: buildTool.floorStyleId ?? style.id,
        floorColor: buildTool.floorColor,
        rotation: 0,
      });
    } else if (next === 'walls') {
      onSetBuildTool({
        kind: 'wall',
        wallOpeningMode: 'build',
        rotation: 0,
      });
    } else if (next === 'openings') {
      onSetBuildTool({
        kind: 'wall',
        wallOpeningMode: 'door',
        openingColor: buildTool.openingColor ?? state.house.doorColor ?? '#7c4a2d',
        rotation: 0,
      });
    } else if (next === 'roof') {
      onShowRoofView();
      onSetBuildTool({
        kind: 'roof',
        roofToolMode: 'add',
        roofShape:
          buildTool.roofShape ??
          (state.house.roofStyle && state.house.roofStyle !== 'none' ? state.house.roofStyle : 'gable'),
        roofColor: buildTool.roofColor ?? state.house.roofColor ?? '#475569',
        roofOrientation: buildTool.roofOrientation ?? 'x',
        rotation: 0,
      });
    } else if (next === 'paint') {
      onSetBuildTool({
        kind: 'wall_paint',
        wallStyleId: buildTool.wallStyleId ?? state.house.wallStyleId ?? WALL_STYLES[0].id,
        wallColor: buildTool.wallColor ?? state.house.wallColor,
        rotation: 0,
      });
    } else if (next === 'fence') {
      const fenceItem = FURNITURE_CATALOG.find((c) => /fence|hedge|garden_lamp|garden_arch/.test(c.id));
      if (fenceItem) {
        onSetBuildTool({
          kind: 'furniture',
          catalogId: fenceItem.id,
          color: fenceItem.swatches[0],
          rotation: 0,
        });
      }
    }
  };

  const formattedMoney = `§${state.money.toLocaleString('uk-UA')}`;
  const activeRoofShape = state.house.roofStyle ?? 'gable';
  const activeRoofColor = buildTool.roofColor ?? state.house.roofColor ?? '#475569';

  return (
    <div className="fixed inset-x-2 bottom-2 z-20 pointer-events-none flex flex-col items-stretch gap-2 pb-[env(safe-area-inset-bottom)]">
      {/* Compact floating rotate/confirm pill: while placing a new object, while dragging one, and
          for as long as a placed object stays picked, so it can still be turned after a move */}
      {(isMoveMode || isPlacementMode || isPicked) && (
        <div className="self-center pointer-events-auto hud-panel rounded-full px-3 py-1.5 flex items-center gap-2">
          <span className="text-[12px] font-semibold text-emerald-300 whitespace-nowrap">
            {isMoveMode
              ? 'Перетягніть або торкніться клітинки'
              : isPlacementMode
              ? 'Торкніться клітинки для розміщення'
              : `${selectedCatalogItem?.name ?? 'Предмет'}: перетягніть, щоб перемістити`}
          </span>
          <button
            type="button"
            onClick={() => onRotateSelected(-1)}
            className="hud-press w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            title="Повернути ліворуч"
            aria-label="Повернути ліворуч"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() => onRotateSelected(1)}
            className="hud-press w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            title="Повернути праворуч"
            aria-label="Повернути праворуч"
          >
            <RotateCw className="w-4 h-4" />
          </button>
          {isPicked ? (
            <button
              type="button"
              onClick={() => {
                setPaletteOpen(false);
                onDeselectFurniture();
              }}
              className="hud-press h-8 px-3 rounded-full bg-emerald-600 hover:bg-emerald-500 flex items-center gap-1 text-white text-[12px] font-bold cursor-pointer"
              title="Готово: залишити тут"
              aria-label="Готово"
            >
              <Check className="w-4 h-4" />
              Готово
            </button>
          ) : (
            <button
              type="button"
              onClick={() => {
                if (isMoveMode) onCancelMove();
                else onSetBuildTool({ kind: 'select', rotation: 0 });
              }}
              className="hud-press w-8 h-8 rounded-full bg-rose-500/25 hover:bg-rose-500/40 flex items-center justify-center text-rose-200 cursor-pointer"
              title="Скасувати"
              aria-label="Скасувати"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>
      )}

      {/* Design/Palette popover for selected furniture (opened via the palette icon beside money) */}
      {paletteOpen && selectedFurniture && selectedCatalogItem && (
        <div className="self-start sm:self-center pointer-events-auto hud-panel rounded-2xl px-3 py-2 flex flex-wrap items-center gap-2 max-w-[min(96vw,680px)]">
          <span className="text-[12px] font-bold text-white pr-1">{selectedCatalogItem.name}</span>
          <div className="flex items-center gap-1.5">
            {selectedCatalogItem.swatches.map((sw) => (
              <button
                key={sw}
                type="button"
                onClick={() => onRecolorSelected(sw)}
                className={`hud-press w-6 h-6 rounded-full border-2 cursor-pointer ${
                  selectedFurniture.color.toLowerCase() === sw.toLowerCase()
                    ? 'border-white scale-110'
                    : 'border-white/25'
                }`}
                style={{ backgroundColor: sw }}
                aria-label={`Колір ${sw}`}
              />
            ))}
            <label
              className="relative w-6 h-6 rounded-full border-2 border-white/30 bg-white/10 flex items-center justify-center cursor-pointer"
              title="Свій колір"
            >
              <Palette className="w-3 h-3 text-white pointer-events-none" />
              <input
                type="color"
                value={selectedFurniture.color}
                onChange={(e) => onRecolorSelected(e.target.value)}
                className="absolute inset-0 opacity-0 cursor-pointer"
                aria-label="Свій колір"
              />
            </label>
          </div>
          <select
            value={selectedFurniture.materialFinish ?? 'default'}
            onChange={(e) => onChangeMaterialFinish(e.target.value as MaterialFinishId)}
            className="h-8 px-2 rounded-xl bg-white/10 border border-white/10 text-[11px] text-slate-100 cursor-pointer focus:outline-none"
            aria-label="Матеріал"
          >
            {MATERIAL_FINISHES.map((mf) => (
              <option key={mf.id} value={mf.id} className="bg-[#101b1a]">
                {mf.label}
              </option>
            ))}
          </select>
          <button
            type="button"
            onClick={() => onRotateSelected(1)}
            className="hud-press h-8 px-2.5 rounded-xl bg-white/10 hover:bg-white/20 text-white text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
          >
            <RotateCw className="w-3.5 h-3.5" />
            Повернути
          </button>
          <button
            type="button"
            onClick={() => {
              setPaletteOpen(false);
              onDeselectFurniture();
            }}
            className="hud-press w-7 h-7 rounded-lg bg-white/8 hover:bg-white/16 flex items-center justify-center text-slate-300 cursor-pointer"
            aria-label="Закрити"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}

      {/* Main bottom dock: Left tools card + Right catalog card */}
      <div className="flex flex-col sm:flex-row items-stretch sm:items-end gap-2 max-w-full">
        {/* Left Compact Control Card: Money + Palette + Trash/Delete + Undo/Redo + Category Tabs */}
        <div className="pointer-events-auto hud-panel rounded-[22px] p-2 flex flex-col gap-1.5 shrink-0 sm:w-[292px]">
          <div className="flex items-center justify-between gap-1.5 px-1">
            <span className="text-[14px] font-extrabold text-emerald-300 font-mono-num">
              {formattedMoney}
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                onClick={() => {
                  if (selectedFurniture) {
                    setPaletteOpen((v) => !v);
                  } else {
                    onSetBuildTool({ kind: 'select', rotation: 0 });
                    setPaletteOpen((v) => !v);
                  }
                }}
                className={`hud-press w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  paletteOpen
                    ? 'bg-amber-400 text-slate-950'
                    : selectedFurniture
                    ? 'bg-emerald-500/25 text-emerald-200 hover:bg-emerald-500/35'
                    : 'bg-white/8 text-slate-200 hover:bg-white/15'
                }`}
                title="Змінити дизайн / колір обраного предмета"
                aria-label="Дизайн предмета"
              >
                <Palette className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => {
                  if (selectedFurniture) {
                    onSellSelected();
                    setPaletteOpen(false);
                  } else if (isDeleteMode) {
                    onSetBuildTool({ kind: 'select', rotation: 0 });
                  } else {
                    onSetBuildTool({ kind: 'delete', rotation: 0 });
                  }
                }}
                className={`hud-press w-8 h-8 rounded-xl flex items-center justify-center cursor-pointer transition-colors ${
                  isDeleteMode
                    ? 'bg-rose-500 text-white'
                    : selectedFurniture
                    ? 'bg-rose-500/25 text-rose-200 hover:bg-rose-500/40'
                    : 'bg-white/8 text-slate-200 hover:bg-white/15'
                }`}
                title={selectedFurniture ? 'Видалити обраний предмет' : 'Режим видалення предметів'}
                aria-label="Видалити предмет"
              >
                <Trash2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onUndo}
                disabled={!canUndo}
                className="hud-press w-8 h-8 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-35 flex items-center justify-center text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                title="Скасувати дію"
                aria-label="Назад"
              >
                <Undo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={onRedo}
                disabled={!canRedo}
                className="hud-press w-8 h-8 rounded-xl bg-white/8 hover:bg-white/15 disabled:opacity-35 flex items-center justify-center text-slate-200 cursor-pointer disabled:cursor-not-allowed"
                title="Повернути дію"
                aria-label="Вперед"
              >
                <Redo2 className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() => setDrawerOpen((v) => !v)}
                className="hud-press w-8 h-8 rounded-xl bg-white/8 hover:bg-white/15 flex items-center justify-center text-slate-300 cursor-pointer"
                title={drawerOpen ? 'Згорнути каталог' : 'Розгорнути каталог'}
                aria-label="Перемкнути каталог"
              >
                {drawerOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronUp className="w-4 h-4" />}
              </button>
            </div>
          </div>

          {/* Room categories row */}
          <div className="grid grid-cols-7 gap-1">
            {ROOM_TABS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectSection(id)}
                  title={label}
                  aria-label={label}
                  className={`hud-press h-9 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                    active
                      ? 'bg-emerald-500/20 border-emerald-400 text-emerald-200'
                      : 'bg-white/[0.04] border-transparent text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>

          {/* Architecture & surfaces row (Floors, Walls, Doors/Windows, Roof, Paint, Yard) */}
          <div className="grid grid-cols-6 gap-1">
            {ARCH_TABS.map(({ id, label, icon: Icon }) => {
              const active = section === id;
              return (
                <button
                  key={id}
                  type="button"
                  onClick={() => handleSelectSection(id)}
                  title={label}
                  aria-label={label}
                  className={`hud-press h-9 rounded-xl flex items-center justify-center border transition-colors cursor-pointer ${
                    active
                      ? 'bg-amber-400/20 border-amber-300 text-amber-200'
                      : 'bg-white/[0.04] border-transparent text-slate-300 hover:bg-white/10'
                  }`}
                >
                  <Icon className="w-4 h-4" />
                </button>
              );
            })}
          </div>
        </div>

        {/* Right Catalog / Tool Drawer */}
        {drawerOpen && (
          <div className="pointer-events-auto flex-1 min-w-0 hud-panel rounded-[22px] p-2 flex flex-col gap-1.5 overflow-hidden">
            {/* Room Furniture Catalog */}
            {isRoomSection && (
              <>
                <div className="flex items-center gap-1 overflow-x-auto thin-scroll pb-0.5">
                  {roomSubTabs.map(({ id, label, icon: Icon }) => {
                    const active = subFilter === id;
                    return (
                      <button
                        key={id}
                        type="button"
                        onClick={() => setSubFilter(id)}
                        title={label}
                        className={`hud-press h-7 px-2 rounded-lg flex items-center gap-1 text-[11px] font-semibold shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/6 text-slate-300 hover:bg-white/12'
                        }`}
                      >
                        <Icon className="w-3.5 h-3.5" />
                      </button>
                    );
                  })}
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-0.5">
                  {itemsInSection.map((item) => {
                    const active =
                      buildTool.kind === 'furniture' && buildTool.catalogId === item.id;
                    const canAfford = state.money >= item.price;
                    return (
                      <div key={item.id} className="shrink-0">
                        <CatalogTile
                          active={active}
                          disabled={!canAfford}
                          price={`§${item.price}`}
                          priceTone={canAfford ? 'normal' : 'bad'}
                          title={item.name}
                          onClick={() =>
                            onSetBuildTool({
                              kind: 'furniture',
                              catalogId: item.id,
                              color: item.swatches[0],
                              rotation: 0,
                            })
                          }
                        >
                          <FurnitureThumb catalogId={item.id} color={item.swatches[0]} size={42} />
                        </CatalogTile>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Floors Catalog */}
            {section === 'floors' && (
              <>
                <div className="flex items-center justify-between gap-2 overflow-x-auto thin-scroll">
                  <button
                    type="button"
                    onClick={() =>
                      onFillInteriorFloors(
                        buildTool.floorStyleId ?? FLOOR_STYLES[0].id,
                        buildTool.floorColor
                      )
                    }
                    className="hud-press h-8 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold flex items-center gap-1.5 shrink-0 cursor-pointer"
                  >
                    <PaintBucket className="w-3.5 h-3.5" />
                    Весь дім
                  </button>
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() =>
                        onSetBuildTool({
                          ...buildTool,
                          kind: 'floor',
                          floorStyleId: buildTool.floorStyleId ?? FLOOR_STYLES[0].id,
                          floorColor: undefined,
                        })
                      }
                      className={`hud-press h-7 px-2 rounded-lg text-[10px] font-semibold cursor-pointer ${
                        !buildTool.floorColor
                          ? 'bg-white/20 text-white'
                          : 'bg-white/6 text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      Рідний
                    </button>
                    {QUICK_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() =>
                          onSetBuildTool({
                            ...buildTool,
                            kind: 'floor',
                            floorStyleId: buildTool.floorStyleId ?? FLOOR_STYLES[0].id,
                            floorColor: c,
                          })
                        }
                        className={`hud-press w-6 h-6 rounded-full border-2 cursor-pointer ${
                          buildTool.floorColor === c ? 'border-amber-300 scale-110' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Колір підлоги ${c}`}
                      />
                    ))}
                  </div>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-0.5">
                  {floorsOwned.map((st) => {
                    const active = buildTool.kind === 'floor' && buildTool.floorStyleId === st.id;
                    return (
                      <div key={st.id} className="shrink-0">
                        <CatalogTile
                          active={active}
                          price={`§${st.price}`}
                          title={st.name}
                          onClick={() =>
                            onSetBuildTool({
                              kind: 'floor',
                              floorStyleId: st.id,
                              floorColor: buildTool.floorColor,
                              rotation: 0,
                            })
                          }
                        >
                          <div
                            className="w-10 h-10 rounded-xl border border-white/20"
                            style={{
                              background: surfaceBackground(
                                st.pattern,
                                buildTool.floorColor ?? st.color,
                                st.accentColor
                              ),
                            }}
                          />
                        </CatalogTile>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Walls Build / Erase */}
            {section === 'walls' && (
              <div className="flex flex-wrap items-center gap-2 py-1">
                <button
                  type="button"
                  onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 })}
                  className={`hud-press h-10 px-3.5 rounded-xl text-[12px] font-bold flex items-center gap-2 cursor-pointer ${
                    buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'build'
                      ? 'bg-amber-400 text-slate-950'
                      : 'bg-white/8 text-slate-200 hover:bg-white/14'
                  }`}
                >
                  <BrickWall className="w-4 h-4" />
                  Будувати стіну
                </button>
                <button
                  type="button"
                  onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'erase', rotation: 0 })}
                  className={`hud-press h-10 px-3.5 rounded-xl text-[12px] font-bold flex items-center gap-2 cursor-pointer ${
                    buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'erase'
                      ? 'bg-rose-500 text-white'
                      : 'bg-white/8 text-slate-200 hover:bg-white/14'
                  }`}
                >
                  <Eraser className="w-4 h-4" />
                  Знести стіну
                </button>
                <span className="text-[11px] text-slate-300 px-1">
                  Торкніться або проведіть по лінії сітки, щоб побудувати чи прибрати стіну
                </span>
              </div>
            )}

            {/* Doors & Windows (strictly on existing walls) */}
            {section === 'openings' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'wall',
                        wallOpeningMode: 'door',
                        openingColor: state.house.doorColor ?? '#7c4a2d',
                        rotation: 0,
                      })
                    }
                    className={`hud-press h-9 px-3 rounded-xl text-[12px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'door'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/8 text-slate-200 hover:bg-white/14'
                    }`}
                  >
                    <DoorOpen className="w-4 h-4" />
                    Двері (§65)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'wall',
                        wallOpeningMode: 'window',
                        openingColor: state.house.windowColor ?? '#f8fafc',
                        rotation: 0,
                      })
                    }
                    className={`hud-press h-9 px-3 rounded-xl text-[12px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'window'
                        ? 'bg-amber-400 text-slate-950'
                        : 'bg-white/8 text-slate-200 hover:bg-white/14'
                    }`}
                  >
                    <Grid2x2 className="w-4 h-4" />
                    Вікно (§55)
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'wall',
                        wallOpeningMode: 'move_opening',
                        rotation: 0,
                      })
                    }
                    className={`hud-press h-9 px-3 rounded-xl text-[12px] font-bold flex items-center gap-1.5 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'move_opening'
                        ? 'bg-emerald-400 text-slate-950'
                        : 'bg-white/8 text-slate-200 hover:bg-white/14'
                    }`}
                  >
                    <Move className="w-4 h-4" />
                    Перенести
                  </button>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll">
                  <span className="text-[11px] text-slate-400 shrink-0">Колір рами:</span>
                  {QUICK_COLORS.map((c) => {
                    const isWin = buildTool.wallOpeningMode === 'window';
                    const active =
                      (buildTool.openingColor ??
                        (isWin ? state.house.windowColor : state.house.doorColor)) === c;
                    return (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          if (isWin) onChangeWindowColor(c);
                          else onChangeDoorColor(c);
                          onSetBuildTool({
                            ...buildTool,
                            kind: 'wall',
                            wallOpeningMode: buildTool.wallOpeningMode ?? 'door',
                            openingColor: c,
                          });
                        }}
                        className={`hud-press w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${
                          active ? 'border-amber-300 scale-110' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Колір ${c}`}
                      />
                    );
                  })}
                </div>
              </div>
            )}

            {/* Roof Builder Category («Дах») */}
            {section === 'roof' && (
              <div className="flex flex-col gap-1.5">
                <div className="flex flex-wrap items-center gap-1.5">
                  {ROOF_SHAPES.map((rs) => {
                    const active =
                      buildTool.kind === 'roof' && buildTool.roofToolMode === 'add'
                        ? buildTool.roofShape === rs.id
                        : activeRoofShape === rs.id;
                    return (
                      <button
                        key={rs.id}
                        type="button"
                        onClick={() => {
                          onChangeRoofStyle(rs.id);
                          onShowRoofView();
                          if (rs.id !== 'none') {
                            onSetBuildTool({
                              kind: 'roof',
                              roofToolMode: 'add',
                              roofShape: rs.id,
                              roofColor: activeRoofColor,
                              roofOrientation: buildTool.roofOrientation ?? 'x',
                              rotation: 0,
                            });
                          }
                        }}
                        className={`hud-press h-8 px-2.5 rounded-xl text-[11px] font-bold cursor-pointer ${
                          active
                            ? 'bg-amber-400 text-slate-950'
                            : 'bg-white/8 text-slate-200 hover:bg-white/14'
                        }`}
                      >
                        {rs.label}
                      </button>
                    );
                  })}
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'roof',
                        roofToolMode: 'add',
                        roofShape: buildTool.roofShape ?? 'gable',
                        roofColor: activeRoofColor,
                        roofOrientation: buildTool.roofOrientation === 'x' ? 'z' : 'x',
                        rotation: 0,
                      })
                    }
                    className="hud-press h-8 px-2.5 rounded-xl bg-white/8 hover:bg-white/15 text-slate-200 text-[11px] font-semibold flex items-center gap-1 cursor-pointer"
                    title="Повернути скат даху"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Повернути
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'roof',
                        roofToolMode: 'erase',
                        roofShape: buildTool.roofShape ?? 'gable',
                        roofColor: activeRoofColor,
                        roofOrientation: buildTool.roofOrientation ?? 'x',
                        rotation: 0,
                      })
                    }
                    className={`hud-press h-8 px-2.5 rounded-xl text-[11px] font-bold flex items-center gap-1 cursor-pointer ${
                      buildTool.kind === 'roof' && buildTool.roofToolMode === 'erase'
                        ? 'bg-rose-500 text-white'
                        : 'bg-white/8 text-slate-200 hover:bg-white/14'
                    }`}
                  >
                    <Eraser className="w-3.5 h-3.5" />
                    Стерти
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      onAutoFitRoof();
                      onShowRoofView();
                    }}
                    className="hud-press h-8 px-2.5 rounded-xl bg-emerald-500/20 hover:bg-emerald-500/30 border border-emerald-400/40 text-emerald-200 text-[11px] font-bold cursor-pointer"
                  >
                    Авто-дах
                  </button>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll">
                  <span className="text-[11px] text-slate-400 shrink-0">Черепиця:</span>
                  {ROOF_COLORS.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => {
                        onChangeRoofColor(c);
                        onSetBuildTool({
                          ...buildTool,
                          kind: 'roof',
                          roofToolMode: buildTool.roofToolMode ?? 'add',
                          roofShape: buildTool.roofShape ?? 'gable',
                          roofColor: c,
                        });
                      }}
                      className={`hud-press w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${
                        activeRoofColor.toLowerCase() === c.toLowerCase()
                          ? 'border-amber-300 scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: c }}
                      aria-label={`Колір даху ${c}`}
                    />
                  ))}
                  <span className="text-[10px] text-slate-400 ml-1 whitespace-nowrap">
                    Проведіть по клітинках, щоб додати секцію даху
                  </span>
                </div>
              </div>
            )}

            {/* Wall Paint / Wallpaper (room-scoped & exterior-scoped) */}
            {section === 'paint' && (
              <>
                <div className="flex items-center justify-between gap-2 overflow-x-auto thin-scroll">
                  <div className="flex items-center gap-1 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        onChangeWallColor(undefined);
                        onSetBuildTool({
                          kind: 'wall_paint',
                          wallStyleId: buildTool.wallStyleId ?? state.house.wallStyleId,
                          wallColor: undefined,
                          rotation: 0,
                        });
                      }}
                      className={`hud-press h-7 px-2 rounded-lg text-[10px] font-semibold cursor-pointer ${
                        !buildTool.wallColor
                          ? 'bg-white/20 text-white'
                          : 'bg-white/6 text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      Рідний
                    </button>
                    {QUICK_COLORS.map((c) => (
                      <button
                        key={c}
                        type="button"
                        onClick={() => {
                          onSetBuildTool({
                            kind: 'wall_paint',
                            wallStyleId: buildTool.wallStyleId ?? state.house.wallStyleId,
                            wallColor: c,
                            rotation: 0,
                          });
                        }}
                        className={`hud-press w-6 h-6 rounded-full border-2 cursor-pointer ${
                          buildTool.wallColor === c ? 'border-amber-300 scale-110' : 'border-white/25'
                        }`}
                        style={{ backgroundColor: c }}
                        aria-label={`Колір стін ${c}`}
                      />
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onResetWallCoating}
                    className="hud-press h-7 px-2 rounded-lg bg-white/8 hover:bg-white/15 text-[10px] text-slate-300 shrink-0 cursor-pointer"
                  >
                    Скинути
                  </button>
                </div>
                <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-0.5">
                  {wallsOwned.map((ws) => {
                    const active =
                      buildTool.kind === 'wall_paint' &&
                      (buildTool.wallStyleId ?? state.house.wallStyleId) === ws.id;
                    return (
                      <div key={ws.id} className="shrink-0">
                        <CatalogTile
                          active={active}
                          price={`§${ws.price}`}
                          title={ws.name}
                          onClick={() => {
                            onChangeWallStyle(ws.id);
                            onSetBuildTool({
                              kind: 'wall_paint',
                              wallStyleId: ws.id,
                              wallColor: buildTool.wallColor,
                              rotation: 0,
                            });
                          }}
                        >
                          <div
                            className="w-10 h-10 rounded-xl border border-white/20"
                            style={{
                              background: surfaceBackground(
                                ws.pattern,
                                buildTool.wallColor ?? ws.color,
                                ws.trimColor
                              ),
                            }}
                          />
                        </CatalogTile>
                      </div>
                    );
                  })}
                </div>
              </>
            )}

            {/* Yard & Fence items */}
            {section === 'fence' && (
              <div className="flex items-center gap-1.5 overflow-x-auto thin-scroll pb-0.5">
                {fenceItems.map((item) => {
                  const active =
                    buildTool.kind === 'furniture' && buildTool.catalogId === item.id;
                  const canAfford = state.money >= item.price;
                  return (
                    <div key={item.id} className="shrink-0">
                      <CatalogTile
                        active={active}
                        disabled={!canAfford}
                        price={`§${item.price}`}
                        priceTone={canAfford ? 'normal' : 'bad'}
                        title={item.name}
                        onClick={() =>
                          onSetBuildTool({
                            kind: 'furniture',
                            catalogId: item.id,
                            color: item.swatches[0],
                            rotation: 0,
                          })
                        }
                      >
                        <FurnitureThumb catalogId={item.id} color={item.swatches[0]} size={42} />
                      </CatalogTile>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
