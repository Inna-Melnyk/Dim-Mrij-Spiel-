import React, { useMemo, useState } from 'react';
import {
  Armchair,
  Baby,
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
  onRotateSelected: () => void;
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

type SubFilter = 'all' | 'seating' | 'tables' | 'electronics' | 'fire' | 'storage' | 'lighting' | 'decor';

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

const SUB_FILTERS: { id: SubFilter; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'all', label: 'Усе', icon: LayoutGrid },
  { id: 'seating', label: 'Сидіння', icon: Armchair },
  { id: 'tables', label: 'Столи', icon: Utensils },
  { id: 'electronics', label: 'Техніка', icon: Tv },
  { id: 'fire', label: 'Каміни', icon: Flame },
  { id: 'storage', label: 'Шафи', icon: BrickWall },
  { id: 'lighting', label: 'Освітлення', icon: Lamp },
  { id: 'decor', label: 'Декор', icon: Sparkles },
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

function matchesSubFilter(catalogId: string, sub: SubFilter): boolean {
  if (sub === 'all') return true;
  if (sub === 'seating') return /sofa|armchair|loveseat|chair|stool|pouf|bench|swing|lounger/.test(catalogId);
  if (sub === 'tables') return /table|desk|counter|bar|island/.test(catalogId);
  if (sub === 'electronics') return /tv|computer|fridge|stove|stereo|console|piano/.test(catalogId);
  if (sub === 'fire') return /fireplace|grill/.test(catalogId);
  if (sub === 'storage') return /wardrobe|bookshelf|dresser|cabinet|shelf|toy_box|changing/.test(catalogId);
  if (sub === 'lighting') return /lamp|lantern|tree/.test(catalogId);
  return /rug|plant|vase|art|easel|mirror|clock|teddy|decor|pool|fountain|arch|planter|mailbox|trash/.test(catalogId);
}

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

  const itemsInSection = useMemo(() => {
    if (!isRoomSection) return [];
    const base =
      section === 'kids'
        ? FURNITURE_CATALOG.filter((item) =>
            /baby|kids|toddler|teddy|toy_box|rocking_horse|high_chair|changing/.test(item.id)
          )
        : FURNITURE_CATALOG.filter((item) => item.category === section);
    return base.filter((item) => matchesSubFilter(item.id, subFilter));
  }, [isRoomSection, section, subFilter]);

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
      {/* Compact floating rotate/confirm pill while placing or moving an object */}
      {(isMoveMode || isPlacementMode) && (
        <div className="self-center pointer-events-auto hud-panel rounded-full px-3 py-1.5 flex items-center gap-2">
          <span className="text-[12px] font-semibold text-emerald-300 whitespace-nowrap">
            {isMoveMode ? 'Перетягніть або торкніться клітинки' : 'Торкніться клітинки для розміщення'}
          </span>
          <button
            type="button"
            onClick={() =>
              onSetBuildTool({
                ...buildTool,
                rotation: ((buildTool.rotation + 3) % 4) as 0 | 1 | 2 | 3,
              })
            }
            className="hud-press w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            title="Повернути ліворуч"
            aria-label="Повернути ліворуч"
          >
            <RotateCcw className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={() =>
              onSetBuildTool({
                ...buildTool,
                rotation: ((buildTool.rotation + 1) % 4) as 0 | 1 | 2 | 3,
              })
            }
            className="hud-press w-8 h-8 rounded-full bg-white/10 hover:bg-white/20 flex items-center justify-center text-white cursor-pointer"
            title="Повернути праворуч"
            aria-label="Повернути праворуч"
          >
            <RotateCw className="w-4 h-4" />
          </button>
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
            onClick={onRotateSelected}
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
                  {SUB_FILTERS.map(({ id, label, icon: Icon }) => {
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
                        <span className="hidden md:inline">{label}</span>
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
                  {FLOOR_STYLES.map((st) => {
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
                  {WALL_STYLES.map((ws) => {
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
                {FURNITURE_CATALOG.filter((item) => item.category === 'garden').map((item) => {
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
