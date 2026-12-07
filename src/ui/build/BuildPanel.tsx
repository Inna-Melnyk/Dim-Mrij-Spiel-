import React, { useState } from 'react';
import {
  AppWindow,
  Bath,
  Bed,
  BrickWall,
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

type Cat =
  | 'living'
  | 'bedroom'
  | 'kitchen'
  | 'bath'
  | 'skills'
  | 'yard'
  | 'walls'
  | 'doors'
  | 'windows'
  | 'floors'
  | 'paint'
  | 'fence';

const FENCE_IDS = ['fence_wood', 'fence_corner', 'fence_gate'];

const ROOM_CATS: Array<{ id: Cat; icon: LucideIcon; label: string }> = [
  { id: 'living', icon: Sofa, label: 'Вітальня' },
  { id: 'bedroom', icon: Bed, label: 'Спальня' },
  { id: 'kitchen', icon: CookingPot, label: 'Кухня' },
  { id: 'bath', icon: Bath, label: 'Ванна' },
  { id: 'skills', icon: Palette, label: 'Хобі та навички' },
  { id: 'yard', icon: Trees, label: 'Двір і сад' },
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
  const house = state.house;

  const furnitureIn = (c: Cat) =>
    FURNITURE_CATALOG.filter((item) => {
      if (item.packId && !state.installedPackIds.includes(item.packId)) return false;
      if (item.eventRewardId && !state.unlockedRewardItemIds.includes(item.id)) return false;
      if (c === 'fence') return FENCE_IDS.includes(item.id);
      if (c === 'yard') return item.category === 'garden' && !FENCE_IDS.includes(item.id);
      return item.category === c;
    });
  const floors = FLOOR_STYLES.filter((f) => !f.packId || state.installedPackIds.includes(f.packId));
  const walls = WALL_STYLES.filter((w) => !w.packId || state.installedPackIds.includes(w.packId));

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
        {wMode === 'erase' ? 'Проведіть пальцем по стіні, щоб знести' : 'Проведіть пальцем по лініях сітки, щоб звести стіну'}
      </span>
    );
    tiles = (
      <>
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
          ? 'Торкніться дверей або вікна, потім нового місця на стіні'
          : `Торкніться стіни, щоб поставити ${isDoor ? 'двері' : 'вікно'}`}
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
        <button
          type="button"
          onClick={props.onFillInteriorFloors}
          className="hud-press ml-1 h-7 px-2 rounded-full bg-amber-400/15 text-amber-200 text-[10px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
          title="Покрити підлогу в усьому домі"
        >
          <PaintBucket className="w-3.5 h-3.5" />
          Весь дім
        </button>
      </span>
    );
    tiles = (
      <>
        <CatalogTile
          title="Прибрати плитку (трава)"
          price="+§10"
          priceTone="good"
          active={buildTool.kind === 'floor' && buildTool.floorStyleId === '__erase__'}
          onClick={() => onSetBuildTool({ kind: 'floor', floorStyleId: '__erase__', rotation: 0 })}
        >
          <Eraser className="w-7 h-7 text-rose-300" />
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
    header = (
      <span className="flex items-center gap-1 p-0.5 rounded-full bg-white/6">
        {(
          [
            ['wall', 'Стіни', BrickWall],
            ['door', 'Двері', DoorOpen],
            ['window', 'Вікна', AppWindow],
          ] as const
        ).map(([id, label, I]) => (
          <button
            key={id}
            type="button"
            onClick={() => setPaintTarget(id)}
            aria-pressed={paintTarget === id}
            className={`hud-press h-7 px-2.5 rounded-full text-[10px] font-bold flex items-center gap-1 cursor-pointer ${
              paintTarget === id ? 'bg-amber-400 text-slate-950' : 'text-slate-300 hover:text-white'
            }`}
          >
            <I className="w-3.5 h-3.5" />
            {label}
          </button>
        ))}
      </span>
    );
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
          <span className="text-[10px] text-emerald-300 truncate">Проведіть пальцем — паркан повернеться сам</span>
        )}
      </span>
    ) : (
      <span className="text-[11px] text-slate-400">
        {cat === 'fence' ? 'Оберіть секцію і проведіть пальцем уздовж ділянки' : 'Оберіть предмет і торкніться місця на сітці'}
      </span>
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

  return (
    <div className="fixed left-3 right-3 bottom-3 z-20 flex items-end gap-2 pointer-events-none [&>*]:pointer-events-auto">
      {/* Category card */}
      <nav className="hud-panel rounded-[22px] p-1.5 shrink-0 flex flex-col gap-1" aria-label={CAT_LABEL[cat]}>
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
          <div key={gi} className="grid grid-cols-6 gap-0.5">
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

      {/* Catalog card (+ toolbar for the picked object above it) */}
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
        <section className="hud-panel rounded-[22px] overflow-hidden flex flex-col" aria-label={CAT_LABEL[cat]}>
          <header className="h-10 px-3 flex items-center gap-2 border-b border-white/10 min-w-0 overflow-x-auto thin-scroll">
            <span className="text-[11px] font-extrabold uppercase tracking-wider text-slate-400 shrink-0">{CAT_LABEL[cat]}</span>
            <span className="w-px h-4 bg-white/10 shrink-0" />
            {header}
          </header>
          <div key={cat} className="hud-fade p-2 grid grid-rows-2 grid-flow-col auto-cols-[68px] gap-1.5 overflow-x-auto thin-scroll">
            {tiles}
          </div>
        </section>
      </div>
    </div>
  );
};
