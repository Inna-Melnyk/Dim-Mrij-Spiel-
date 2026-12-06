import React, { useState } from 'react';
import {
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  ArrowUp,
  Award,
  Calendar,
  Camera,
  Check,
  ChevronDown,
  ChevronUp,
  DoorOpen,
  Eraser,
  Flag,
  Grid2x2,
  Hammer,
  Layers,
  MousePointerClick,
  Move,
  Package,
  PaintBucket,
  Palette,
  Plus,
  Redo2,
  RotateCw,
  Trash2,
  Undo2,
  UserRoundPen,
  Users,
  X,
} from 'lucide-react';
import { FURNITURE_TYPE_TAG, FurnitureIcon } from './FurnitureIcon';
import {
  CATALOG_MAP,
  FLOOR_STYLES,
  FURNITURE_CATALOG,
  MATERIAL_FINISHES,
  NEED_META,
  SURFACE_COLOR_PALETTE,
  WALL_STYLES,
} from '../data/catalog';
import { getSimEmotion, getSimMood } from '../engine/gameLogic';
import {
  ActiveDrawer,
  BuildCategory,
  CameraPreset,
  GameMode,
  GameState,
  MaterialFinishId,
  NeedKey,
  PlacedFurniture,
  WallDisplayMode,
} from '../types/game';
import { BuildToolState } from './SceneViewport';

interface BottomDockProps {
  state: GameState;
  mode: GameMode;
  onSetMode: (m: GameMode) => void;
  wallMode: WallDisplayMode;
  onCycleWallMode: () => void;
  cameraPreset: CameraPreset;
  onCycleCamera: () => void;
  onSelectSim: (id: string) => void;
  onOpenDrawer: (drawer: ActiveDrawer) => void;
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

const BUILD_TABS: Array<{ id: BuildCategory; label: string }> = [
  { id: 'living', label: 'Вітальня' },
  { id: 'bedroom', label: 'Спальня' },
  { id: 'kitchen', label: 'Кухня' },
  { id: 'bath', label: 'Ванна' },
  { id: 'skills', label: 'Навички' },
  { id: 'garden', label: 'Сад' },
  { id: 'floors', label: 'Підлога' },
  { id: 'walls', label: 'Стіни' },
];

const WALL_MODE_LABELS: Record<WallDisplayMode, string> = {
  cutaway: 'Стіни: Зріз',
  low: 'Стіни: Низькі',
  full: 'Стіни: Повні',
  roof: 'Стіни: З дахом',
};

const CAMERA_LABELS: Record<CameraPreset, string> = {
  isometric: 'Огляд',
  closeup: 'Зблизька',
  topdown: 'Зверху',
  garden: 'Сад',
};

const OPENING_COLOR_PALETTE: Array<{ hex: string; label: string }> = [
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

export const BottomDock: React.FC<BottomDockProps> = ({
  state,
  mode,
  onSetMode,
  wallMode,
  onCycleWallMode,
  cameraPreset,
  onCycleCamera,
  onSelectSim,
  onOpenDrawer,
  buildTool,
  onSetBuildTool,
  selectedFurniture,
  onStartMoveSelected,
  onCancelMove,
  onDeselectFurniture,
  onRotateSelected,
  onNudgeSelected,
  onRecolorSelected,
  onChangeMaterialFinish,
  onSellSelected,
  onChangeWallStyle,
  onChangeWallColor,
  onChangeDoorColor,
  onChangeWindowColor,
  onResetWallCoating,
  onFillInteriorFloors,
  canUndo,
  canRedo,
  onUndo,
  onRedo,
}) => {
  const [collapsed, setCollapsed] = useState(false);
  const [buildCat, setBuildCat] = useState<BuildCategory>('living');
  const [wallPaintTarget, setWallPaintTarget] = useState<'wall' | 'door' | 'window'>('wall');

  const household = state.sims.filter((s) => !s.isVisitor);
  const activeSim = household.find((s) => s.id === state.selectedSimId) ?? household[0];
  const currentDayTime = state.day * 24 + state.timeOfDay;
  const emotion = activeSim
    ? getSimEmotion(activeSim, currentDayTime)
    : { id: 'happy', label: 'Щасливий', color: '#10b981', hint: '', score: 80 };

  const availableFurniture = FURNITURE_CATALOG.filter((item) => {
    if (item.category !== buildCat) return false;
    if (item.packId && !state.installedPackIds.includes(item.packId)) return false;
    if (item.eventRewardId && !state.unlockedRewardItemIds.includes(item.id)) return false;
    return true;
  });

  const availableFloors = FLOOR_STYLES.filter(
    (f) => !f.packId || state.installedPackIds.includes(f.packId)
  );

  const availableWalls = WALL_STYLES.filter(
    (w) => !w.packId || state.installedPackIds.includes(w.packId)
  );

  const selectedCatalogItem = selectedFurniture ? CATALOG_MAP[selectedFurniture.catalogId] : null;

  return (
    <div
      className={`fixed left-1/2 bottom-3 z-20 -translate-x-1/2 w-[min(980px,96vw)] transition-transform duration-200 ${
        collapsed ? 'translate-y-[calc(100%-36px)]' : 'translate-y-0'
      }`}
    >
      {/* Dedicated Moving Door / Window Action Bar */}
      {mode === 'build' && buildTool.movingOpening && !collapsed && (
        <div className="mb-2 px-3.5 py-2.5 rounded-2xl bg-[#102026]/98 border border-sky-400/50 shadow-2xl flex flex-wrap items-center justify-between gap-2.5 text-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-7 h-7 rounded-lg border border-white/25 flex items-center justify-center shrink-0"
              style={{
                backgroundColor:
                  buildTool.movingOpening.openingColor ??
                  (buildTool.movingOpening.opening === 'door' ? '#b8844c' : '#8f6034'),
              }}
            >
              {buildTool.movingOpening.opening === 'door' ? (
                <DoorOpen className="w-4 h-4 text-white" />
              ) : (
                <Grid2x2 className="w-4 h-4 text-white" />
              )}
            </span>
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {buildTool.movingOpening.opening === 'door'
                  ? 'Перенесення дверей'
                  : 'Перенесення вікна'}
              </div>
              <div className="text-[11px] text-sky-300">
                Торкніться іншої сторони або іншої стіни, щоб перенести сюди
              </div>
            </div>
          </div>
          <button
            type="button"
            onClick={() =>
              onSetBuildTool({ kind: 'wall', wallOpeningMode: 'move_opening', rotation: 0 })
            }
            className="min-h-[38px] px-3.5 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
          >
            <X className="w-4 h-4" />
            Скасувати
          </button>
        </div>
      )}

      {/* Dedicated Selected / Moving Furniture Action Bar (always visible above dock!) */}
      {mode === 'build' && selectedFurniture && selectedCatalogItem && !collapsed && (
        <div className="mb-2 px-3.5 py-2.5 rounded-2xl bg-[#11201e]/98 border border-emerald-400/45 shadow-2xl flex flex-wrap items-center justify-between gap-2.5 text-slate-100">
          <div className="flex items-center gap-2.5 min-w-0">
            <span
              className="w-4 h-4 rounded-full border border-white/30 shrink-0"
              style={{ backgroundColor: selectedFurniture.color }}
            />
            <div className="min-w-0">
              <div className="text-xs font-bold text-white truncate">
                {selectedCatalogItem.name}
              </div>
              <div className="text-[11px] text-emerald-300">
                {buildTool.kind === 'move'
                  ? 'Торкніться вільного місця на сітці, щоб поставити'
                  : 'Оберіть дію: перемістити, повернути або видалити'}
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {buildTool.kind === 'move' ? (
              <>
                <button
                  type="button"
                  onClick={() =>
                    onSetBuildTool({
                      ...buildTool,
                      rotation: ((buildTool.rotation + 1) % 4) as 0 | 1 | 2 | 3,
                    })
                  }
                  className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  Повернути 90°
                </button>
                <button
                  type="button"
                  onClick={onCancelMove}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Check className="w-4 h-4" />
                  Залишити тут
                </button>
              </>
            ) : (
              <>
                <button
                  type="button"
                  onClick={onStartMoveSelected}
                  className="min-h-[40px] px-3.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Move className="w-4 h-4" />
                  Перемістити
                </button>

                {/* Precise 1-cell arrow nudges for effortless tablet positioning */}
                <div className="flex items-center gap-0.5 p-0.5 rounded-xl bg-white/6 border border-white/10">
                  <button
                    type="button"
                    onClick={() => onNudgeSelected(-1, 0)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
                    title="Зсунути ліворуч"
                    aria-label="Зсунути ліворуч"
                  >
                    <ArrowLeft className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeSelected(0, -1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
                    title="Зсунути вгору"
                    aria-label="Зсунути вгору"
                  >
                    <ArrowUp className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeSelected(0, 1)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
                    title="Зсунути вниз"
                    aria-label="Зсунути вниз"
                  >
                    <ArrowDown className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => onNudgeSelected(1, 0)}
                    className="w-8 h-8 flex items-center justify-center rounded-lg hover:bg-white/15 text-slate-200 cursor-pointer"
                    title="Зсунути праворуч"
                    aria-label="Зсунути праворуч"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>

                <button
                  type="button"
                  onClick={onRotateSelected}
                  className="min-h-[40px] px-3 rounded-xl bg-white/10 hover:bg-white/18 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <RotateCw className="w-4 h-4" />
                  90°
                </button>

                <div className="flex items-center gap-1 px-1.5">
                  {selectedCatalogItem.swatches.slice(0, 5).map((sw) => (
                    <button
                      key={sw}
                      type="button"
                      onClick={() => onRecolorSelected(sw)}
                      className={`w-7 h-7 rounded-full border-2 cursor-pointer ${
                        selectedFurniture.color.toLowerCase() === sw.toLowerCase()
                          ? 'border-white scale-105'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: sw }}
                      aria-label={`Колір ${sw}`}
                    />
                  ))}
                  <label
                    className="relative w-7 h-7 rounded-full border-2 border-white/40 bg-white/10 hover:bg-white/20 flex items-center justify-center cursor-pointer"
                    title="Обрати свій колір"
                  >
                    <Palette className="w-3.5 h-3.5 text-white pointer-events-none" />
                    <input
                      type="color"
                      value={selectedFurniture.color}
                      onChange={(e) => onRecolorSelected(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      aria-label="Свій колір меблів"
                    />
                  </label>
                </div>

                <button
                  type="button"
                  onClick={onSellSelected}
                  className="min-h-[40px] px-3.5 rounded-xl bg-rose-600 hover:bg-rose-500 text-xs font-bold text-white flex items-center gap-1.5 cursor-pointer"
                >
                  <Trash2 className="w-4 h-4" />
                  Видалити (+§{Math.round(selectedCatalogItem.price * 0.75)})
                </button>

                <button
                  type="button"
                  onClick={onDeselectFurniture}
                  className="min-h-[40px] px-3 rounded-xl bg-white/12 hover:bg-white/20 text-xs font-bold text-white flex items-center gap-1 cursor-pointer"
                  aria-label="Готово"
                >
                  <Check className="w-4 h-4 text-emerald-300" />
                  Готово
                </button>
              </>
            )}
          </div>

          {/* Material Finish Selector */}
          {buildTool.kind !== 'move' && (
            <div className="w-full pt-1.5 border-t border-white/10 flex items-center gap-1.5 overflow-x-auto thin-scroll">
              <span className="text-[11px] font-semibold text-slate-400 mr-1 shrink-0">
                Матеріал:
              </span>
              {MATERIAL_FINISHES.map((mf) => {
                const active = (selectedFurniture.materialFinish ?? 'default') === mf.id;
                return (
                  <button
                    key={mf.id}
                    type="button"
                    onClick={() => onChangeMaterialFinish(mf.id)}
                    className={`min-h-[28px] px-2.5 rounded-lg text-[11px] font-semibold whitespace-nowrap shrink-0 cursor-pointer ${
                      active
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/6 hover:bg-white/14 text-slate-300'
                    }`}
                  >
                    {mf.label}
                  </button>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Collapse / Expand tab attached to top edge of dock */}
      <div className="flex justify-center mb-1.5">
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          className="flex items-center gap-1.5 px-3.5 py-1 rounded-full bg-[#101a19]/95 border border-white/12 text-[11px] font-semibold text-slate-200 hover:text-white shadow-lg cursor-pointer"
        >
          {collapsed ? <ChevronUp className="w-3.5 h-3.5" /> : <ChevronDown className="w-3.5 h-3.5" />}
          {collapsed ? 'Відкрити панель' : 'Згорнути панель'}
        </button>
      </div>

      {/* Main Dock Container (solid dark translucent, no backdrop-blur over WebGL) */}
      <div className="rounded-2xl bg-[#101a19]/95 border border-white/12 shadow-2xl overflow-hidden text-slate-100">
        {/* Top Action Toolbar */}
        <div className="flex items-center justify-between gap-2 px-3 py-2 border-b border-white/10 overflow-x-auto thin-scroll">
          {/* Mode Switch */}
          <div className="flex items-center gap-1 p-1 rounded-xl bg-white/5 shrink-0">
            <button
              type="button"
              onClick={() => onSetMode('live')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold transition-colors whitespace-nowrap cursor-pointer ${
                mode === 'live'
                  ? 'bg-emerald-600 text-white'
                  : 'text-slate-300 hover:text-white'
              }`}
            >
              Життя
            </button>
            <button
              type="button"
              disabled={!!state.visitingFriendId}
              onClick={() => onSetMode('build')}
              className={`min-h-[38px] px-3.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-colors whitespace-nowrap ${
                state.visitingFriendId
                  ? 'text-slate-500 cursor-not-allowed'
                  : mode === 'build'
                  ? 'bg-amber-500 text-slate-950 cursor-pointer'
                  : 'text-slate-300 hover:text-white cursor-pointer'
              }`}
            >
              <Hammer className="w-3.5 h-3.5" />
              Будівництво
            </button>
          </div>

          {/* Feature Drawers */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={() => onOpenDrawer('cas')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <UserRoundPen className="w-3.5 h-3.5 text-emerald-400" />
              Персонажі
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('skills')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Award className="w-3.5 h-3.5 text-sky-400" />
              Кар’єра і навички
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('events')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Calendar className="w-3.5 h-3.5 text-amber-400" />
              Події
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('social')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Users className="w-3.5 h-3.5 text-emerald-300" />
              Друзі
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('scenarios')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Flag className="w-3.5 h-3.5 text-violet-400" />
              Сценарії
            </button>
            <button
              type="button"
              onClick={() => onOpenDrawer('packs')}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-semibold text-slate-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Package className="w-3.5 h-3.5 text-lime-400" />
              Контент
            </button>
          </div>

          {/* View Controls */}
          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={onCycleWallMode}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Layers className="w-3.5 h-3.5" />
              {WALL_MODE_LABELS[wallMode]}
            </button>
            <button
              type="button"
              onClick={onCycleCamera}
              className="min-h-[38px] px-2.5 rounded-xl bg-white/5 hover:bg-white/12 text-xs font-medium text-slate-300 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
            >
              <Camera className="w-3.5 h-3.5" />
              {CAMERA_LABELS[cameraPreset]}
            </button>
          </div>
        </div>

        {/* Mode Specific Body */}
        {mode === 'live' && activeSim ? (
          <div className="px-4 py-3 flex flex-col sm:flex-row items-stretch sm:items-center gap-4">
            {/* Sim Switcher + Active Action */}
            <div className="flex items-center gap-2.5 shrink-0">
              <div className="flex items-center gap-1.5">
                {household.map((sim) => {
                  const isSel = sim.id === activeSim.id;
                  const sMood = getSimMood(sim);
                  return (
                    <button
                      key={sim.id}
                      type="button"
                      onClick={() => onSelectSim(sim.id)}
                      className={`min-h-[48px] px-2.5 py-1.5 rounded-xl border flex items-center gap-2 transition-colors cursor-pointer ${
                        isSel
                          ? 'bg-emerald-950/70 border-emerald-400/70 text-white'
                          : 'bg-white/4 border-white/10 text-slate-300 hover:bg-white/8'
                      }`}
                    >
                      <div
                        className="w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold text-white border-2 shrink-0"
                        style={{
                          backgroundColor: sim.appearance.topColor,
                          borderColor: sMood.color,
                        }}
                      >
                        {sim.name[0]}
                      </div>
                      <div className="text-left hidden md:block">
                        <div className="text-xs font-bold leading-tight">
                          {sim.name.split(' ')[0]}
                        </div>
                        <div className="text-[11px] text-slate-400 leading-tight">{sMood.label}</div>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="hidden lg:block pl-2 border-l border-white/10 min-w-[148px]">
                <div className="text-xs font-semibold text-white truncate max-w-[165px]">
                  {activeSim.currentAction ? activeSim.currentAction.label : activeSim.careerTitle}
                </div>
                <div className="mt-1 text-[11px] text-slate-400">
                  Емоція:{' '}
                  <span style={{ color: emotion.color }} className="font-semibold">
                    {emotion.label}
                  </span>
                </div>
              </div>
            </div>

            {/* 7 Daily Needs Grid (including Bladder / Туалет) */}
            <div className="flex-1 grid grid-cols-4 sm:grid-cols-7 gap-2">
              {(Object.keys(NEED_META) as NeedKey[]).map((key) => {
                const meta = NEED_META[key];
                const val = Math.round(activeSim.needs[key] ?? 85);
                const low = val < 30;
                return (
                  <div key={key} className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className={low ? 'text-rose-300 font-semibold truncate' : 'text-slate-300 truncate'}>
                        {meta.label}
                      </span>
                      <span className="font-mono-num text-slate-400">{val}</span>
                    </div>
                    <div className="h-2 rounded-full bg-white/10 overflow-hidden">
                      <div
                        className="h-full rounded-full transition-all duration-300"
                        style={{
                          width: `${val}%`,
                          backgroundColor: low ? '#ef4444' : meta.color,
                        }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        ) : (
          /* BUILD MODE BODY */
          <div className="p-3 space-y-2.5">
            {/* Build Categories + Quick Tool Controls */}
            <div className="flex items-center justify-between gap-2 overflow-x-auto thin-scroll">
              <div className="flex items-center gap-1 shrink-0">
                <button
                  type="button"
                  onClick={() => onSetBuildTool({ kind: 'select', rotation: 0 })}
                  className={`min-h-[38px] px-3 rounded-lg text-xs font-bold flex items-center gap-1.5 whitespace-nowrap cursor-pointer ${
                    buildTool.kind === 'select' || buildTool.kind === 'move'
                      ? 'bg-emerald-500 text-slate-950'
                      : 'bg-white/8 text-slate-200 hover:bg-white/15'
                  }`}
                >
                  <MousePointerClick className="w-3.5 h-3.5" />
                  Вибір / Переміщення
                </button>
                {BUILD_TABS.map((t) => {
                  const isCurrentCat = buildCat === t.id;
                  const isToolActive =
                    isCurrentCat && buildTool.kind !== 'select' && buildTool.kind !== 'move';
                  return (
                    <button
                      key={t.id}
                      type="button"
                      onClick={() => {
                        setBuildCat(t.id);
                        if (t.id === 'floors') {
                          onSetBuildTool({
                            kind: 'floor',
                            floorStyleId: buildTool.floorStyleId ?? availableFloors[0].id,
                            floorColor: buildTool.floorColor,
                            rotation: 0,
                          });
                        } else if (t.id === 'walls') {
                          onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 });
                        } else if (buildTool.kind === 'floor' || buildTool.kind === 'wall') {
                          onSetBuildTool({ kind: 'select', rotation: 0 });
                        }
                      }}
                      className={`min-h-[38px] px-3 rounded-lg text-xs font-semibold whitespace-nowrap cursor-pointer ${
                        isToolActive
                          ? 'bg-amber-500 text-slate-950'
                          : isCurrentCat
                          ? 'bg-amber-500/25 border border-amber-400/50 text-amber-200'
                          : 'bg-white/6 text-slate-300 hover:bg-white/12'
                      }`}
                    >
                      {t.label}
                    </button>
                  );
                })}
              </div>

              {/* Undo / Redo + New furniture rotation controls */}
              <div className="flex items-center gap-1.5 shrink-0">
                <button
                  type="button"
                  disabled={!canUndo}
                  onClick={onUndo}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                    canUndo
                      ? 'bg-white/10 hover:bg-white/18 text-white cursor-pointer'
                      : 'bg-white/[0.04] text-slate-500 cursor-not-allowed'
                  }`}
                  title="Крок назад (Ctrl+Z)"
                >
                  <Undo2 className="w-3.5 h-3.5" />
                  Назад
                </button>
                <button
                  type="button"
                  disabled={!canRedo}
                  onClick={onRedo}
                  className={`min-h-[38px] px-2.5 rounded-lg text-xs font-semibold flex items-center gap-1 whitespace-nowrap ${
                    canRedo
                      ? 'bg-white/10 hover:bg-white/18 text-white cursor-pointer'
                      : 'bg-white/[0.04] text-slate-500 cursor-not-allowed'
                  }`}
                  title="Крок вперед (Ctrl+Y)"
                >
                  <Redo2 className="w-3.5 h-3.5" />
                  Вперед
                </button>
                {buildTool.kind === 'furniture' && (
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        ...buildTool,
                        rotation: ((buildTool.rotation + 1) % 4) as 0 | 1 | 2 | 3,
                      })
                    }
                    className="min-h-[38px] px-3 rounded-lg bg-white/10 hover:bg-white/15 text-xs font-semibold text-white flex items-center gap-1.5 cursor-pointer"
                  >
                    <RotateCw className="w-3.5 h-3.5" />
                    Повернути 90°
                  </button>
                )}
              </div>
            </div>

            {/* Custom Color Bar for Floors & Walls */}
            {buildCat === 'floors' && (
              <div className="flex items-center justify-between gap-2 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto thin-scroll">
                <div className="flex items-center gap-1.5 shrink-0">
                  <span className="text-[11px] font-semibold text-slate-300 mr-1">
                    Колір підлоги:
                  </span>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'floor',
                        floorStyleId: buildTool.floorStyleId ?? availableFloors[0].id,
                        floorColor: undefined,
                        rotation: 0,
                      })
                    }
                    className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold cursor-pointer ${
                      !buildTool.floorColor
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/8 text-slate-300 hover:bg-white/14'
                    }`}
                  >
                    Рідний
                  </button>
                  {SURFACE_COLOR_PALETTE.map(({ hex, label }) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() =>
                        onSetBuildTool({
                          kind: 'floor',
                          floorStyleId: buildTool.floorStyleId ?? availableFloors[0].id,
                          floorColor: hex,
                          rotation: 0,
                        })
                      }
                      className={`w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${
                        buildTool.floorColor?.toLowerCase() === hex.toLowerCase()
                          ? 'border-white scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={label}
                      aria-label={`Колір підлоги: ${label}`}
                    />
                  ))}
                  <label
                    className="relative min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer shrink-0"
                    title="Обрати будь-який колір підлоги"
                  >
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    Свій
                    <input
                      type="color"
                      value={buildTool.floorColor ?? '#c89b6e'}
                      onChange={(e) =>
                        onSetBuildTool({
                          kind: 'floor',
                          floorStyleId: buildTool.floorStyleId ?? availableFloors[0].id,
                          floorColor: e.target.value,
                          rotation: 0,
                        })
                      }
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <span className="hidden md:inline text-[11px] text-emerald-300/90 whitespace-nowrap">
                    Свайп — фарбування в межах 1 кімнати
                  </span>
                  <button
                    type="button"
                    onClick={onFillInteriorFloors}
                    className="min-h-[28px] px-2.5 rounded-lg bg-amber-500/20 hover:bg-amber-500/30 border border-amber-400/40 text-[11px] font-semibold text-amber-200 flex items-center gap-1 whitespace-nowrap shrink-0 cursor-pointer"
                  >
                    <PaintBucket className="w-3.5 h-3.5" />
                    Заповнити дім
                  </button>
                </div>
              </div>
            )}

            {buildCat === 'walls' && (() => {
              const activePalette =
                wallPaintTarget === 'wall' ? SURFACE_COLOR_PALETTE : OPENING_COLOR_PALETTE;
              const currentColor =
                wallPaintTarget === 'wall'
                  ? state.house.wallColor
                  : wallPaintTarget === 'door'
                  ? state.house.doorColor
                  : state.house.windowColor;
              const defaultHex =
                wallPaintTarget === 'wall'
                  ? '#f1ece1'
                  : wallPaintTarget === 'door'
                  ? '#b8844c'
                  : '#8f6034';
              const applyColor = (hex?: string) => {
                if (wallPaintTarget === 'wall') onChangeWallColor(hex);
                else if (wallPaintTarget === 'door') onChangeDoorColor(hex);
                else onChangeWindowColor(hex);
              };
              return (
                <div className="flex items-center gap-1.5 px-2.5 py-1.5 rounded-xl bg-white/[0.04] border border-white/10 overflow-x-auto thin-scroll">
                  <div className="flex items-center gap-1 pr-2 mr-1 border-r border-white/10 shrink-0">
                    {(
                      [
                        { id: 'wall', label: 'Стіни', dot: state.house.wallColor ?? '#e7dfd0' },
                        { id: 'door', label: 'Двері', dot: state.house.doorColor ?? '#b8844c' },
                        { id: 'window', label: 'Вікна', dot: state.house.windowColor ?? '#8f6034' },
                      ] as const
                    ).map((target) => (
                      <button
                        key={target.id}
                        type="button"
                        onClick={() => setWallPaintTarget(target.id)}
                        className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold flex items-center gap-1.5 cursor-pointer ${
                          wallPaintTarget === target.id
                            ? 'bg-amber-500 text-slate-950'
                            : 'bg-white/8 text-slate-300 hover:bg-white/15'
                        }`}
                      >
                        <span
                          className="w-2.5 h-2.5 rounded-full border border-black/30 shrink-0"
                          style={{ backgroundColor: target.dot }}
                        />
                        {target.label}
                      </button>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={() => applyColor(undefined)}
                    className={`min-h-[28px] px-2 rounded-lg text-[11px] font-semibold shrink-0 cursor-pointer ${
                      !currentColor
                        ? 'bg-emerald-600 text-white'
                        : 'bg-white/8 text-slate-300 hover:bg-white/14'
                    }`}
                  >
                    Рідний
                  </button>
                  {activePalette.map(({ hex, label }) => (
                    <button
                      key={hex}
                      type="button"
                      onClick={() => applyColor(hex)}
                      className={`w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${
                        currentColor?.toLowerCase() === hex.toLowerCase()
                          ? 'border-white scale-110'
                          : 'border-white/25'
                      }`}
                      style={{ backgroundColor: hex }}
                      title={label}
                      aria-label={`Колір (${wallPaintTarget}): ${label}`}
                    />
                  ))}
                  <label
                    className="relative min-h-[28px] px-2 rounded-lg bg-white/10 hover:bg-white/18 text-[11px] font-semibold text-white flex items-center gap-1 cursor-pointer shrink-0"
                    title="Обрати будь-який колір"
                  >
                    <Palette className="w-3.5 h-3.5 text-amber-300" />
                    Свій колір
                    <input
                      type="color"
                      value={currentColor ?? defaultHex}
                      onChange={(e) => applyColor(e.target.value)}
                      className="absolute inset-0 opacity-0 cursor-pointer"
                    />
                  </label>
                </div>
              );
            })()}

            {/* Horizontal Scrollable Catalog Strip */}
            <div className="flex items-center gap-2 overflow-x-auto pb-1 thin-scroll">
              {buildCat === 'floors' ? (
                <>
                  {/* Floor tile eraser -> restores grass outdoors / removes tile */}
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({
                        kind: 'floor',
                        floorStyleId: '__erase__',
                        floorColor: undefined,
                        rotation: 0,
                      })
                    }
                    className={`min-w-[154px] p-2.5 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                      buildTool.kind === 'floor' && buildTool.floorStyleId === '__erase__'
                        ? 'bg-rose-600/30 border-rose-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-md bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                        <Eraser className="w-4 h-4 text-rose-300" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Прибрати плитку</div>
                        <div className="text-[11px] text-emerald-300">Трава / +§10</div>
                      </div>
                    </div>
                  </button>
                  {availableFloors.map((fl) => {
                    const active = buildTool.kind === 'floor' && buildTool.floorStyleId === fl.id;
                    return (
                      <button
                        key={fl.id}
                        type="button"
                        onClick={() =>
                          onSetBuildTool({
                            kind: 'floor',
                            floorStyleId: fl.id,
                            floorColor: buildTool.floorColor,
                            rotation: 0,
                          })
                        }
                        className={`min-w-[146px] p-2.5 rounded-xl border text-left transition-colors shrink-0 cursor-pointer ${
                          active
                            ? 'bg-amber-500/20 border-amber-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-7 h-7 rounded-md border border-white/20 shrink-0"
                            style={{ backgroundColor: active && buildTool.floorColor ? buildTool.floorColor : fl.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{fl.name}</div>
                            <div className="text-[11px] font-mono-num text-amber-300">
                              {fl.price === 0 ? 'Безкоштовно' : `§${fl.price} / кліт.`}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </>
              ) : buildCat === 'walls' ? (
                <>
                  <button
                    type="button"
                    onClick={() => {
                      setWallPaintTarget('wall');
                      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 });
                    }}
                    className={`min-w-[140px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                      buildTool.kind === 'wall' &&
                      (buildTool.wallOpeningMode ?? 'build') === 'build'
                        ? 'bg-amber-500/25 border-amber-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-md bg-amber-500/20 border border-amber-400/40 flex items-center justify-center shrink-0">
                        <Plus className="w-4 h-4 text-amber-300" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Звести стіну</div>
                        <div className="text-[11px] font-mono-num text-amber-300">§30 / сегмент</div>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'erase', rotation: 0 })
                    }
                    className={`min-w-[140px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'erase'
                        ? 'bg-rose-500/25 border-rose-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-md bg-rose-500/20 border border-rose-400/40 flex items-center justify-center shrink-0">
                        <Eraser className="w-4 h-4 text-rose-300" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Знести стіну</div>
                        <div className="text-[11px] font-mono-num text-emerald-300">+§20</div>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWallPaintTarget('door');
                      onSetBuildTool({
                        kind: 'wall',
                        wallOpeningMode: 'door',
                        openingColor: state.house.doorColor,
                        rotation: 0,
                      });
                    }}
                    className={`min-w-[136px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'door'
                        ? 'bg-emerald-500/25 border-emerald-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-md border border-white/25 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: state.house.doorColor ?? '#b8844c' }}
                      >
                        <DoorOpen className="w-4 h-4 text-white drop-shadow" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Двері</div>
                        <div className="text-[11px] font-mono-num text-emerald-300">§45</div>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setWallPaintTarget('window');
                      onSetBuildTool({
                        kind: 'wall',
                        wallOpeningMode: 'window',
                        openingColor: state.house.windowColor,
                        rotation: 0,
                      });
                    }}
                    className={`min-w-[136px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'window'
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span
                        className="w-7 h-7 rounded-md border border-white/25 flex items-center justify-center shrink-0"
                        style={{ backgroundColor: state.house.windowColor ?? '#8f6034' }}
                      >
                        <Grid2x2 className="w-4 h-4 text-white drop-shadow" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Вікно</div>
                        <div className="text-[11px] font-mono-num text-sky-300">§45</div>
                      </div>
                    </div>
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
                    className={`min-w-[154px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                      buildTool.kind === 'wall' && buildTool.wallOpeningMode === 'move_opening'
                        ? 'bg-sky-500/25 border-sky-400 text-white'
                        : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                    }`}
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-7 h-7 rounded-md bg-sky-500/20 border border-sky-400/40 flex items-center justify-center shrink-0">
                        <Move className="w-4 h-4 text-sky-300" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Перенести</div>
                        <div className="text-[11px] text-sky-300">Двері або вікно</div>
                      </div>
                    </div>
                  </button>
                  <button
                    type="button"
                    onClick={onResetWallCoating}
                    className="min-w-[144px] p-2.5 rounded-xl border bg-white/5 border-rose-400/30 hover:bg-rose-500/20 text-left text-slate-200 hover:text-white shrink-0 cursor-pointer"
                  >
                    <div className="flex items-center gap-2">
                      <span className="w-6 h-6 rounded-md bg-rose-500/20 flex items-center justify-center shrink-0">
                        <Eraser className="w-3.5 h-3.5 text-rose-300" />
                      </span>
                      <div className="min-w-0">
                        <div className="text-xs font-bold truncate">Зняти покриття</div>
                        <div className="text-[11px] text-slate-400">Чиста стіна</div>
                      </div>
                    </div>
                  </button>
                  {availableWalls.map((ws) => {
                    const active = state.house.wallStyleId === ws.id;
                    return (
                      <button
                        key={ws.id}
                        type="button"
                        onClick={() => onChangeWallStyle(ws.id)}
                        className={`min-w-[148px] p-2.5 rounded-xl border text-left shrink-0 cursor-pointer ${
                          active
                            ? 'bg-emerald-600/25 border-emerald-400 text-white'
                            : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                        }`}
                      >
                        <div className="flex items-center gap-2">
                          <span
                            className="w-6 h-6 rounded-md border border-white/20 shrink-0"
                            style={{ backgroundColor: active && state.house.wallColor ? state.house.wallColor : ws.color }}
                          />
                          <div className="min-w-0">
                            <div className="text-xs font-bold truncate">{ws.name}</div>
                            <div className="text-[11px] font-mono-num text-amber-300">
                              {ws.price === 0 ? 'Базова' : `§${ws.price}`}
                            </div>
                          </div>
                        </div>
                      </button>
                    );
                  })}
                </>
              ) : (
                availableFurniture.map((item) => {
                  const active =
                    buildTool.kind === 'furniture' && buildTool.catalogId === item.id;
                  const canAfford = state.money >= item.price;
                  const previewColor = active && buildTool.color ? buildTool.color : item.defaultColor;
                  const typeTag = FURNITURE_TYPE_TAG[item.id];
                  return (
                    <div
                      key={item.id}
                      onClick={() =>
                        onSetBuildTool({
                          kind: 'furniture',
                          catalogId: item.id,
                          color: item.defaultColor,
                          rotation: buildTool.catalogId === item.id ? buildTool.rotation : 0,
                        })
                      }
                      role="button"
                      tabIndex={0}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter' || e.key === ' ') {
                          onSetBuildTool({
                            kind: 'furniture',
                            catalogId: item.id,
                            color: item.defaultColor,
                            rotation: 0,
                          });
                        }
                      }}
                      className={`min-w-[188px] p-2 rounded-xl border text-left transition-colors shrink-0 cursor-pointer flex items-center gap-2.5 ${
                        active
                          ? 'bg-amber-500/20 border-amber-400 text-white'
                          : 'bg-white/5 border-white/10 text-slate-200 hover:bg-white/10'
                      }`}
                    >
                      {/* Visual Furniture Preview Icon */}
                      <div className="w-12 h-12 rounded-lg bg-[#0b1312] border border-white/10 flex items-center justify-center shrink-0">
                        <FurnitureIcon catalogId={item.id} color={previewColor} className="w-10 h-10" />
                      </div>
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-1.5">
                          <span className="text-xs font-bold truncate">{item.name}</span>
                          <span
                            className={`text-[11px] font-mono-num font-bold shrink-0 ${
                              canAfford ? 'text-amber-300' : 'text-rose-400'
                            }`}
                          >
                            {item.price === 0 ? 'Нагорода' : `§${item.price}`}
                          </span>
                        </div>
                        <div className="text-[10px] text-slate-400 truncate">
                          {typeTag ? `${typeTag} · ` : ''}
                          {item.width}×{item.depth} кліт.
                        </div>
                        <div className="mt-1 flex items-center gap-1">
                          {item.swatches.slice(0, 4).map((sw) => (
                            <button
                              key={sw}
                              type="button"
                              onClick={(e) => {
                                e.stopPropagation();
                                onSetBuildTool({
                                  kind: 'furniture',
                                  catalogId: item.id,
                                  color: sw,
                                  rotation: buildTool.catalogId === item.id ? buildTool.rotation : 0,
                                });
                              }}
                              className={`w-3.5 h-3.5 rounded-full border cursor-pointer ${
                                active && buildTool.color === sw
                                  ? 'border-white scale-110'
                                  : 'border-white/25'
                              }`}
                              style={{ backgroundColor: sw }}
                              aria-label={`Обрати колір ${sw}`}
                            />
                          ))}
                          {active && <Palette className="w-3 h-3 text-amber-300 ml-0.5" />}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
};
