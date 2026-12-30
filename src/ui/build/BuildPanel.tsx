import React, { useEffect, useMemo, useState } from 'react';
import type { LucideIcon } from 'lucide-react';
import {
  AppWindow,
  Archive,
  Armchair,
  Baby,
  Bath,
  Bed,
  BedDouble,
  BedSingle,
  BookOpen,
  BrickWall,
  Briefcase,
  Coffee,
  CookingPot,
  DoorOpen,
  Droplets,
  Dumbbell,
  Eraser,
  Fence,
  Flame,
  Frame,
  Grid2x2,
  Home,
  Lamp,
  LampFloor,
  LayoutGrid,
  Library,
  Mailbox,
  Monitor,
  Check,
  Move,
  PaintBucket,
  PaintRoller,
  Palette,
  Plus,
  Puzzle,
  Redo2,
  PanelTop,
  RectangleHorizontal,
  Refrigerator,
  PawPrint,
  ShieldCheck,
  RotateCcw,
  RotateCw,
  Shirt,
  ShowerHead,
  Sofa,
  Sparkles,
  Columns3,
  Sprout,
  Sun,
  Toilet,
  Trash2,
  Trees,
  Tv,
  Undo2,
  Utensils,
  Wand2,
  Waves,
  X,
} from 'lucide-react';
import {
  CATALOG_MAP,
  itemOf,
  FLOOR_STYLES,
  MATERIAL_FINISHES,
  FURNITURE_CATALOG,
  SURFACE_COLOR_PALETTE,
  WALL_STYLES,
} from '../../data/catalog';
import { FurnitureCatalogItem, GameState, MaterialFinishId, PlacedFurniture, RoofShapeId } from '../../types/game';
import { BuildToolState } from '../../components/SceneViewport';
import { POOL_CELL_PRICE, POOL_ID, type PoolStroke } from '../../engine/pool';
import { buildSecondFloor, hasUpper } from '../../engine/levels';
import { CatalogTile, FurnitureThumb, surfaceBackground } from './CatalogTile';
import { ItemCard } from './ItemCard';

interface Props {
  state: GameState;
  level: 1 | 2;
  onLevel: (level: 1 | 2) => void;
  onAddFloor: () => void;
  onRemoveFloor: () => void;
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
type Cat = RoomTabId | 'walls' | 'doors' | 'windows' | 'floors' | 'paint' | 'roof' | 'fence';

/** Furniture categories: green icons */
const ROOM_CATS: { id: RoomTabId; label: string; icon: LucideIcon }[] = [
  { id: 'living', label: 'Вітальня', icon: Sofa },
  { id: 'kitchen', label: 'Кухня', icon: CookingPot },
  { id: 'bedroom', label: 'Спальня', icon: Bed },
  { id: 'kids', label: 'Дитяча', icon: Baby },
  { id: 'bath', label: 'Ванна', icon: Bath },
  { id: 'skills', label: 'Хобі', icon: Briefcase },
  { id: 'garden', label: 'Двір', icon: Trees },
];

/** Construction categories: amber icons */
const BUILD_CATS: { id: Cat; label: string; icon: LucideIcon }[] = [
  { id: 'walls', label: 'Стіни, поверх і сходи', icon: BrickWall },
  { id: 'doors', label: 'Двері', icon: DoorOpen },
  { id: 'windows', label: 'Вікна', icon: AppWindow },
  { id: 'floors', label: 'Підлога', icon: Grid2x2 },
  { id: 'paint', label: 'Покриття стін', icon: PaintRoller },
  { id: 'roof', label: 'Дах', icon: Home },
  { id: 'fence', label: 'Паркан і колони', icon: Fence },
];

const CAT_LABEL = Object.fromEntries([...ROOM_CATS, ...BUILD_CATS].map((c) => [c.id, c.label])) as Record<Cat, string>;
const isRoom = (c: Cat): c is RoomTabId => ROOM_CATS.some((r) => r.id === c);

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

const ROOF_COLORS: Array<{ hex: string; label: string }> = [
  { hex: '#475569', label: 'Сланець' },
  { hex: '#334155', label: 'Графіт' },
  { hex: '#8c3b2b', label: 'Червона черепиця' },
  { hex: '#7c4a2d', label: 'Коричнева' },
  { hex: '#2f4f4f', label: 'Темно-зелена' },
  { hex: '#5b4636', label: 'Кавова' },
  { hex: '#64748b', label: 'Сіра' },
  { hex: '#1e293b', label: 'Чорна' },
];

/** Floor and wall families; their tab shows a little swatch of the family instead of a word. */
const FLOOR_SUBS: Array<{ id: string; label: string; patterns: string[] }> = [
  { id: 'wood', label: 'Паркет і ламінат', patterns: ['wood', 'herringbone', 'deck', 'parquet', 'plank', 'chevron', 'diagonal', 'inlay', 'cork'] },
  { id: 'tile', label: 'Плитка', patterns: ['tile', 'checker', 'hexclay', 'ethnotile', 'claytile', 'folktile', 'medallion'] },
  { id: 'stone', label: 'Камінь', patterns: ['stone', 'terracotta', 'terrazzo', 'pebble', 'cement'] },
  { id: 'carpet', label: 'Ковролін і плетене', patterns: ['carpet', 'linen', 'rush', 'hemp'] },
];

const WALL_SUBS: Array<{ id: string; label: string; patterns: string[] }> = [
  { id: 'plaster', label: 'Фарба й штукатурка', patterns: ['plaster', 'clay', 'rosettes', 'painted', 'mural'] },
  { id: 'paper', label: 'Шпалери', patterns: ['stripes', 'botanical', 'arches', 'lozenges', 'stitchpaper'] },
  { id: 'panel', label: 'Панелі й дерево', patterns: ['panel', 'wood', 'slats', 'flutes', 'wainscot', 'carvedslats', 'linenpanel', 'shingles', 'reed'] },
  { id: 'folk', label: 'Етнопанелі', patterns: ['h_stitch', 'h_carved', 'h_two', 'h_ceramic', 'h_three', 'h_inlay', 'h_vytynanka', 'h_terra', 'h_frames', 'v_carved', 'v_stitch', 'v_two', 'v_ceramic', 'v_three', 'v_inlay', 'v_vytynanka', 'v_terra'] },
  { id: 'brick', label: 'Цегла й камінь', patterns: ['brick', 'stonewall', 'claybrick', 'whitebrick'] },
  { id: 'tile', label: 'Плитка', patterns: ['subway', 'tile', 'relief'] },
];

/** Little roof silhouettes over a wall box, so the shape reads without words. */
const RoofIcon: React.FC<{ shape: RoofShapeId }> = ({ shape }) => (
  <svg viewBox="0 0 32 32" className="w-9 h-9" aria-hidden>
    <rect x="7" y="18" width="18" height="10" rx="1" fill="#e7dfd0" stroke="#0f172a" strokeOpacity="0.35" />
    <rect x="14" y="22" width="4" height="6" fill="#b8844c" />
    {shape === 'gable' && <path d="M4 19 L16 6 L28 19 Z" fill="#c2410c" stroke="#7c2d12" strokeLinejoin="round" />}
    {shape === 'hip' && <path d="M4 19 L10 9 H22 L28 19 Z" fill="#c2410c" stroke="#7c2d12" strokeLinejoin="round" />}
    {shape === 'flat' && <rect x="5" y="14" width="22" height="4" rx="1" fill="#64748b" stroke="#334155" />}
    {shape === 'none' && (
      <path d="M5 15 H27" stroke="#f87171" strokeWidth="2" strokeDasharray="3 2" />
    )}
  </svg>
);

/** A house with its upper floor marked: to be built, or to be taken away */
const FloorIcon: React.FC<{ gone?: boolean }> = ({ gone }) => (
  <svg viewBox="0 0 32 32" className="w-9 h-9" aria-hidden>
    <rect x="6" y="18" width="20" height="10" rx="1" fill="#e7dfd0" stroke="#0f172a" strokeOpacity="0.35" />
    <rect
      x="6"
      y="7"
      width="20"
      height="10"
      rx="1"
      fill={gone ? 'none' : '#fbbf24'}
      stroke={gone ? '#fb7185' : '#b45309'}
      strokeWidth="1.6"
      strokeDasharray={gone ? '3 2' : undefined}
    />
    <path d="M10 21h4v4h-4z M18 21h4v4h-4z" fill="#5b8db8" />
    {gone ? (
      <path d="M12 9 L20 15 M20 9 L12 15" stroke="#fb7185" strokeWidth="2.2" strokeLinecap="round" />
    ) : (
      <path d="M16 9v6 M13 12h6" stroke="#1f2937" strokeWidth="2.2" strokeLinecap="round" />
    )}
  </svg>
);

/** Ridge direction of the next roof section: a gable seen along or across */
const RidgeIcon: React.FC<{ along: boolean }> = ({ along }) => (
  <svg viewBox="0 0 32 32" className="w-9 h-9" aria-hidden>
    {along ? (
      <>
        <path d="M5 22 L11 10 H27 L21 22 Z" fill="#c2410c" stroke="#7c2d12" strokeLinejoin="round" />
        <path d="M11 10 L5 22" stroke="#fde68a" strokeWidth="1.5" />
      </>
    ) : (
      <>
        <path d="M6 22 L16 8 L26 22 Z" fill="#c2410c" stroke="#7c2d12" strokeLinejoin="round" />
      </>
    )}
    <path d="M24 4 a6 6 0 0 1 4 7" fill="none" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
    <path d="M28 11 l-3 -1 m3 1 l1 -3" stroke="#e2e8f0" strokeWidth="1.8" strokeLinecap="round" />
  </svg>
);

const iconBtn = (on: boolean, tone: 'amber' | 'rose' = 'amber') =>
  `hud-press w-10 h-10 rounded-[14px] flex items-center justify-center cursor-pointer transition-colors disabled:opacity-30 disabled:cursor-not-allowed ${
    on ? (tone === 'rose' ? 'bg-rose-500 text-white' : 'bg-amber-400 text-slate-950') : 'text-slate-200 hover:bg-white/10'
  }`;

const Dot: React.FC<{ hex: string; active: boolean; label: string; onClick: () => void }> = ({ hex, active, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`hud-press w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer ${active ? 'border-white scale-110' : 'border-white/20'}`}
    style={{ backgroundColor: hex }}
    title={label}
    aria-label={label}
  />
);

/** «Own colour» of a finish: a two-tone dot instead of a word */
const NativeDot: React.FC<{ active: boolean; onClick: () => void }> = ({ active, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    className={`hud-press w-6 h-6 rounded-full border-2 shrink-0 cursor-pointer bg-[conic-gradient(#e7dfd0_0_25%,#b8844c_0_50%,#e7dfd0_0_75%,#b8844c_0)] ${
      active ? 'border-white scale-110' : 'border-white/20'
    }`}
    title="Рідний колір"
    aria-label="Рідний колір"
  />
);

const ColorPicker: React.FC<{ value: string; label: string; onChange: (hex: string) => void }> = ({ value, label, onChange }) => (
  <label
    className="relative w-6 h-6 rounded-full border-2 border-white/30 bg-white/10 flex items-center justify-center cursor-pointer shrink-0"
    title={label}
  >
    <Palette className="w-3 h-3 text-white pointer-events-none" />
    <input type="color" value={value} onChange={(e) => onChange(e.target.value)} className="absolute inset-0 opacity-0 cursor-pointer" aria-label={label} />
  </label>
);

interface Tab {
  id: string;
  label: string;
  icon?: LucideIcon;
  swatch?: string;
}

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
    { id: 'seats', label: 'Дивани й крісла', icon: Sofa, items: ['sofa_modern', 'sofa_lshape', 'loveseat', 'armchair_fjord', 'armchair_classic', 'pouf_round', 'outdoor_bench'] },
    { id: 'tables', label: 'Столики', icon: Coffee, items: ['coffee_table', 'side_table', 'console_ethno', 'sideboard_carved', 'trunk_iron'] },
    { id: 'media', label: 'ТВ і музика', icon: Tv, items: ['tv_console', 'tv_wall', 'music_speaker'] },
    { id: 'fire', label: 'Каміни', icon: Flame, items: ['living_fireplace', 'fireplace_hygge', 'fireplace_round'] },
    { id: 'storage', label: 'Стелажі', icon: Library, items: ['wall_shelf_books', 'bookshelf_tall'] },
    { id: 'light', label: 'Світло', icon: LampFloor, items: ['ceiling_chandelier', 'ceiling_pendant', 'ceiling_globes', 'ceiling_flush', 'floor_lamp', 'floor_lamp_arc', 'floor_lamp_tripod', 'lamp_globe', 'table_lamp', 'sconce_brass'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['vase_flowers', 'decor_candles', 'decor_frame', 'decor_clock', 'decor_books', 'decor_cactus', 'decor_ivy', 'decor_cat', 'decor_radio', 'decor_fish', 'decor_ship', 'art_stand', 'plant_monstera', 'festive_tree', 'golden_trophy', 'decor_wheat', 'decor_geranium', 'decor_trailing', 'decor_sansevieria', 'decor_vases_clay', 'decor_sheaf', 'decor_candle_clay', 'decor_triitsia', 'decor_easter', 'decor_willow', 'decor_laptop', 'basket_wicker', 'cushions_ethno', 'cushions_stitch', 'cushions_tassel', 'plant_hang_ivy', 'plant_hang_white', 'hang_pavuk'] },
    { id: 'rugs', label: 'Килими', icon: RectangleHorizontal, items: ['rug_cozy', 'rug_ethno', 'rug_waves', 'rug_throw', 'rug_runner'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['tv_wall', 'wall_kilim', 'wall_kilim_small', 'wall_kilim_tri', 'wall_rushnyk', 'wall_landscape', 'wall_cutouts', 'wall_prints', 'wall_mirror_sun', 'wall_mirror_arch', 'wall_clock_clay', 'wall_clock_folk', 'wall_plates', 'wall_wreath', 'wall_wreath_small', 'wall_wheat', 'shelf_wall_vases', 'shelf_wall_candles', 'shelf_wall_books', 'curtain_linen'] },
    { id: 'pets', label: 'Для тварин', icon: PawPrint, items: ['pet_bowl', 'pet_bed', 'cat_tree'] },
    { id: 'safe', label: 'Безпека й чистота', icon: ShieldCheck, items: ['smoke_detector', 'alarm_sensor', 'robot_vacuum'] },
  ],
  kitchen: [
    { id: 'cabinets', label: 'Шафки', icon: Archive, items: ['kitchen_counter', 'counter_corner', 'kitchen_corner', 'kitchen_sink', 'kitchen_sink_corner', 'kitchen_island', 'kitchen_tall_cabinet'] },
    { id: 'upper', label: 'Верхні шафки', icon: PanelTop, items: ['cab_doors', 'cab_arch', 'cab_open', 'cab_glass', 'cab_corner', 'cab_corner_glass', 'cab_end', 'cab_jugs'] },
    { id: 'appliances', label: 'Техніка', icon: Refrigerator, items: ['kitchen_stove', 'fridge_smart', 'kitchen_dishwasher', 'microwave_cabinet', 'coffee_bar', 'decor_espresso', 'decor_kettle', 'decor_toaster', 'decor_microwave', 'decor_blender'] },
    { id: 'tables', label: 'Столи', icon: Utensils, items: ['table_round', 'table_round_big', 'table_square', 'table_rect', 'table_rect_long', 'table_marble', 'table_glass', 'dining_table', 'dining_table_long', 'cafe_table', 'cafe_set'] },
    { id: 'chairs', label: 'Стільці', icon: Armchair, items: ['dining_chair', 'bar_stool', 'outdoor_bench'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_globes', 'ceiling_flush', 'ceiling_chandelier', 'sconce_brass'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['fruit_bowl', 'vase_flowers', 'decor_tea', 'decor_candles', 'decor_cactus', 'decor_ivy', 'decor_radio', 'decor_cat', 'garden_pot_herb', 'plant_monstera', 'art_stand', 'decor_jug_tall', 'decor_jug_small', 'decor_pot_wide', 'decor_bowl_clay', 'decor_bowls', 'decor_boards', 'decor_spoons', 'decor_pot_lid', 'decor_pot_white', 'decor_cup', 'decor_mugs', 'decor_fruit_basket', 'decor_wheat', 'decor_geranium', 'plant_hang_ivy', 'plant_hang_white', 'hang_pavuk'] },
    { id: 'rugs', label: 'Килими', icon: RectangleHorizontal, items: ['rug_cozy', 'rug_ethno', 'rug_waves', 'rug_throw', 'rug_runner'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['tv_wall', 'wall_plates', 'wall_clock_clay', 'wall_clock_folk', 'wall_wreath', 'wall_wreath_small', 'wall_wheat', 'wall_kilim_small', 'wall_rushnyk', 'wall_cutouts', 'shelf_wall_vases', 'shelf_wall_candles', 'curtain_linen'] },
    { id: 'safe', label: 'Безпека й чистота', icon: ShieldCheck, items: ['smoke_detector', 'alarm_sensor', 'robot_vacuum'] },
  ],
  bedroom: [
    { id: 'beds', label: 'Ліжка', icon: BedDouble, items: ['bed_double', 'bed_queen', 'bed_single', 'outdoor_bench'] },
    { id: 'nightstands', label: 'Тумбочки', icon: Archive, items: ['nightstand_lamp', 'nightstand_simple'] },
    { id: 'storage', label: 'Шафи й комоди', icon: Shirt, items: ['wardrobe_oak', 'dresser_chest', 'dresser_vanity', 'trunk_iron', 'sideboard_carved'] },
    { id: 'mirrors', label: 'Дзеркала', icon: Frame, items: ['mirror_floor', 'wall_mirror_sun', 'wall_mirror_arch'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'ceiling_globes', 'ceiling_chandelier', 'table_lamp', 'lamp_mushroom', 'floor_lamp', 'floor_lamp_tripod', 'lamp_globe', 'floor_lamp_arc', 'sconce_brass'] },
    { id: 'rugs', label: 'Килими', icon: RectangleHorizontal, items: ['rug_cozy', 'rug_ethno', 'rug_waves', 'rug_throw', 'rug_runner'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['tv_wall', 'wall_kilim', 'wall_kilim_small', 'wall_kilim_tri', 'wall_rushnyk', 'wall_landscape', 'wall_cutouts', 'wall_prints', 'wall_mirror_sun', 'wall_mirror_arch', 'wall_clock_clay', 'wall_clock_folk', 'wall_plates', 'wall_wreath', 'wall_wreath_small', 'wall_wheat', 'shelf_wall_vases', 'shelf_wall_candles', 'shelf_wall_books', 'curtain_linen'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['vase_flowers', 'decor_jewels', 'decor_frame', 'decor_clock', 'decor_books', 'decor_candles', 'decor_ivy', 'decor_cat', 'art_stand', 'plant_monstera', 'decor_wheat', 'decor_geranium', 'decor_trailing', 'decor_sansevieria', 'decor_vases_clay', 'decor_candle_clay', 'decor_triitsia', 'decor_easter', 'decor_willow', 'basket_wicker', 'cushions_ethno', 'cushions_stitch', 'cushions_tassel', 'plant_hang_ivy', 'plant_hang_white', 'hang_pavuk'] },
  ],
  kids: [
    { id: 'baby', label: 'Для малюків', icon: Baby, items: ['baby_bassinet', 'baby_crib', 'bed_child', 'toddler_potty', 'toddler_blocks'] },
    { id: 'beds', label: 'Ліжка', icon: BedSingle, items: ['bed_single'] },
    { id: 'play', label: 'Ігри й творчість', icon: Puzzle, items: ['toy_box', 'doll_house', 'rocking_horse', 'kids_play_table', 'easel_art', 'chess_table'] },
    { id: 'study', label: 'Навчання', icon: BookOpen, items: ['desk_open', 'desk_wide', 'school_desk', 'desk_simple', 'desk_double', 'desk_corner', 'dining_chair', 'decor_computer', 'decor_laptop'] },
    { id: 'storage', label: 'Шафи', icon: Shirt, items: ['kids_wardrobe', 'bookshelf_tall', 'nightstand_simple'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'ceiling_globes', 'ceiling_chandelier', 'table_lamp', 'lamp_mushroom', 'floor_lamp', 'floor_lamp_tripod', 'lamp_globe', 'floor_lamp_arc', 'sconce_brass'] },
    { id: 'rugs', label: 'Килими', icon: RectangleHorizontal, items: ['rug_cozy', 'rug_ethno', 'rug_waves', 'rug_throw', 'rug_runner'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['tv_wall', 'wall_clock_clay', 'wall_clock_folk', 'wall_kilim', 'wall_kilim_small', 'wall_kilim_tri', 'wall_prints', 'wall_cutouts', 'wall_landscape', 'shelf_wall_books', 'curtain_linen'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['teddy_bear', 'toy_dolls', 'toy_animals', 'toy_cart', 'toy_rainbow', 'toy_castle', 'books_kids', 'decor_fish', 'decor_ship', 'decor_clock', 'decor_books', 'plant_monstera', 'basket_wicker', 'cushions_ethno', 'cushions_stitch', 'cushions_tassel', 'decor_sansevieria'] },
  ],
  bath: [
    { id: 'bath', label: 'Ванни й душ', icon: ShowerHead, items: ['bathtub_spa', 'shower_cabin'] },
    { id: 'toilet', label: 'Туалет', icon: Toilet, items: ['toilet_modern', 'toilet_classic', 'toddler_potty'] },
    { id: 'sinks', label: 'Умивальники', icon: Droplets, items: ['vanity_sink', 'double_sink', 'bath_mirror'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_flush', 'ceiling_pendant', 'ceiling_globes', 'sconce_brass'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['wall_mirror_sun', 'wall_mirror_arch', 'shelf_wall_vases', 'wall_wreath_small', 'curtain_linen'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['towel_rack', 'laundry_basket', 'plant_monstera', 'vase_flowers', 'decor_candles', 'decor_ivy', 'basket_wicker', 'decor_sansevieria', 'decor_candle_clay', 'decor_triitsia', 'decor_easter', 'decor_willow', 'plant_hang_white', 'hang_pavuk'] },
  ],
  skills: [
    { id: 'desk', label: 'Робоче місце', icon: Monitor, items: ['desk_open', 'desk_wide', 'dining_chair', 'decor_computer', 'decor_laptop', 'desk_computer', 'desk_simple', 'desk_double', 'desk_corner', 'school_desk', 'office_shelf', 'bookshelf_tall'] },
    { id: 'hobby', label: 'Хобі', icon: Palette, items: ['easel_art', 'guitar_stand', 'drum_kit', 'piano_grand', 'chess_table'] },
    { id: 'sport', label: 'Спорт', icon: Dumbbell, items: ['treadmill_pro', 'dumbbell_rack', 'yoga_mat', 'rug_woven'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['ceiling_pendant', 'ceiling_flush', 'floor_lamp_arc', 'table_lamp'] },
    { id: 'rugs', label: 'Килими', icon: RectangleHorizontal, items: ['rug_cozy', 'rug_ethno', 'rug_waves', 'rug_throw', 'rug_runner'] },
    { id: 'wall', label: 'На стіну', icon: Frame, items: ['tv_wall', 'wall_clock_clay', 'wall_clock_folk', 'wall_kilim', 'wall_kilim_small', 'wall_kilim_tri', 'wall_prints', 'wall_cutouts', 'wall_landscape', 'shelf_wall_books', 'shelf_wall_vases', 'curtain_linen'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['decor_books', 'decor_frame', 'decor_clock', 'decor_cactus', 'decor_ship', 'globe_stand', 'plant_monstera', 'art_stand', 'table_lamp', 'decor_sansevieria', 'decor_vases_clay'] },
  ],
  garden: [
    { id: 'plants', label: 'Рослини', icon: Sprout, items: ['garden_tree', 'garden_hedge', 'flower_bed', 'garden_planter', 'garden_pot_herb'] },
    { id: 'relax', label: 'Відпочинок', icon: Sun, items: ['outdoor_bench', 'sun_lounger', 'garden_swing', 'picnic_table', 'patio_table', 'bbq_grill', 'cafe_set'] },
    { id: 'kids', label: 'Дитячий майданчик', icon: Puzzle, items: ['play_swing', 'kids_slide', 'sandbox'] },
    { id: 'pool', label: 'Басейн', icon: Waves, items: ['pool_ladder', 'pool_board', 'pool_slide', 'pool_ring', 'pool_mattress', 'pool_ball'] },
    { id: 'columns', label: 'Колони для альтанки', icon: Columns3, items: ['column_wood', 'column_brick', 'column_classic'] },
    { id: 'light', label: 'Світло', icon: Lamp, items: ['garden_lamp'] },
    { id: 'decor', label: 'Декор', icon: Sparkles, items: ['garden_gnome', 'birdhouse', 'garden_arch', 'garden_fountain', 'memorial_urn'] },
    { id: 'useful', label: 'Корисне', icon: Mailbox, items: ['mailbox', 'trash_container'] },
  ],
};


/** Ways to draw a pool */
const POOL_SHAPES: Array<{ id: PoolStroke; label: string }> = [
  { id: 'rect', label: 'Прямокутний басейн: проведіть пальцем від кута до кута. Торкніться — готовий басейн' },
  { id: 'oval', label: 'Округлий басейн: проведіть пальцем від краю до краю. Торкніться — готовий басейн' },
  { id: 'brush', label: 'Вільна форма: малюйте басейн пальцем, клітинка за клітинкою' },
  { id: 'erase', label: 'Засипати: проведіть по воді' },
];

const PoolIcon: React.FC<{ shape: PoolStroke; color: string }> = ({ shape, color }) => {
  const rim = { fill: color, stroke: '#f1ede3', strokeWidth: 2.4, strokeLinejoin: 'round' as const };
  return (
    <svg viewBox="0 0 36 32" className="w-10 h-9" aria-hidden>
      {shape === 'rect' && <rect x="3" y="7" width="30" height="18" rx="1.5" {...rim} />}
      {shape === 'oval' && <ellipse cx="18" cy="16" rx="15" ry="10" {...rim} />}
      {shape === 'brush' && <path d="M5 11 C8 3 17 6 20 9 C24 12 33 8 32 17 C31 26 21 22 17 24 C11 28 1 21 5 11 Z" {...rim} />}
      {shape === 'erase' && (
        <>
          <rect x="3" y="7" width="30" height="18" rx="1.5" fill="#5f7f4a" stroke="#f1ede3" strokeWidth="2.4" strokeDasharray="4 3" />
          <path d="M13 11 L23 21 M23 11 L13 21" stroke="#fb7185" strokeWidth="3" strokeLinecap="round" />
        </>
      )}
      {shape !== 'erase' && <path d="M10 15 q2.5 -2 5 0 t5 0 M15 20 q2.5 -2 5 0 t5 0" fill="none" stroke="#fff" strokeOpacity="0.75" strokeWidth="1.5" />}
    </svg>
  );
};

const STAIRS_IDS = ['stairs_classic', 'stairs_modern'];
const FENCE_IDS = ['fence_wood', 'fence_corner', 'fence_gate', 'column_wood', 'column_brick', 'column_classic'];
const MAPPED_IDS = new Set([POOL_ID, ...STAIRS_IDS, ...Object.values(ROOM_SUBS).flatMap((subs) => subs.flatMap((sb) => sb.items))]);

const byPrice = <T extends { price: number }>(list: T[]): T[] => [...list].sort((a, b) => a.price - b.price);

/**
 * Build mode: a category card on the left (money, tools, green furniture rooms and amber
 * construction) and a catalog card of the same height with two rows of picture tiles, cheapest first.
 * Only the icon tab strip sticks out above the catalog. Words live in tooltips, not on the panel.
 */
export const BuildPanel: React.FC<Props> = (props) => {
  const { state, buildTool, onSetBuildTool, selectedFurniture } = props;
  const [cat, setCat] = useState<Cat>('living');
  /** Palette mode: tap an object to change its colour and material */
  const [paletteOn, setPaletteOn] = useState(false);
  const [subByCat, setSubByCat] = useState<Partial<Record<Cat, string>>>({});
  const sub = subByCat[cat] ?? 'all';
  const setSub = (id: string) => setSubByCat((m) => ({ ...m, [cat]: id }));
  const house = state.house;
  const twoFloors = hasUpper(house);
  const newFloor = useMemo(
    () => (cat === 'walls' && !twoFloors ? buildSecondFloor(house) : null),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [cat, twoFloors, house.walls, house.floorTiles]
  );
  const [askRemove, setAskRemove] = useState(false);
  // Pictures of the coverings are drawn one by one while the player looks around, not all when the tab opens
  useEffect(() => {
    const all = [...WALL_STYLES.map((w) => [w.pattern, w.color, w.trimColor] as const), ...FLOOR_STYLES.map((f) => [f.pattern, f.color, f.accentColor] as const)];
    let i = 0;
    const timer = window.setInterval(() => {
      if (i >= all.length) window.clearInterval(timer);
      else {
        const [pattern, color, accent] = all[i++];
        surfaceBackground(pattern, color, accent);
      }
    }, 60);
    return () => window.clearInterval(timer);
  }, []);

  const owned = FURNITURE_CATALOG.filter(
    (item) =>
      (!item.packId || state.installedPackIds.includes(item.packId)) &&
      (!item.eventRewardId || state.unlockedRewardItemIds.includes(item.id))
  );
  const roomItems = (room: RoomTabId, subId: string) => {
    const subs = ROOM_SUBS[room];
    if (subId !== 'all') {
      const ids = subs.find((sb) => sb.id === subId)?.items ?? [];
      return byPrice(owned.filter((i) => ids.includes(i.variantOf ?? i.id)));
    }
    const ids = new Set(subs.flatMap((sb) => sb.items));
    return byPrice(
      owned.filter(
        (i) => ids.has(i.variantOf ?? i.id) || (!MAPPED_IDS.has(i.variantOf ?? i.id) && !FENCE_IDS.includes(i.id) && i.category === room)
      )
    );
  };
  const floorsAll = byPrice(FLOOR_STYLES).filter((f) => !f.packId || state.installedPackIds.includes(f.packId));
  const wallsAll = byPrice(WALL_STYLES).filter((w) => !w.packId || state.installedPackIds.includes(w.packId));
  const floorSub = FLOOR_SUBS.find((f) => f.id === sub);
  const wallSub = WALL_SUBS.find((w) => w.id === sub);
  const floors = floorSub ? floorsAll.filter((f) => floorSub.patterns.includes(f.pattern)) : floorsAll;
  const walls = wallSub ? wallsAll.filter((w) => wallSub.patterns.includes(w.pattern)) : wallsAll;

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
  else if (cat === 'paint')
    subTabs = [
      { id: 'all', label: 'Усе', icon: LayoutGrid },
      ...WALL_SUBS.map((w) => ({ id: w.id, label: w.label, swatch: swatchOf(wallsAll.find((ws) => w.patterns.includes(ws.pattern))) })).filter((t) => t.swatch),
    ];

  const roofColor = buildTool.roofColor ?? house.roofColor ?? '#475569';
  const roofShape = buildTool.roofShape ?? (house.roofStyle && house.roofStyle !== 'none' ? house.roofStyle : 'gable');
  const roofTool = (patch: Partial<BuildToolState>): BuildToolState => ({
    kind: 'roof',
    roofToolMode: 'add',
    roofShape,
    roofColor,
    roofOrientation: buildTool.roofOrientation ?? 'x',
    rotation: 0,
    ...patch,
  });

  const pickCat = (c: Cat) => {
    setCat(c);
    if (c === 'walls') onSetBuildTool({ kind: 'wall', wallOpeningMode: 'build', rotation: 0 });
    else if (c === 'doors')
      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'door', openingColor: house.doorColor ?? '#7c4a2d', rotation: 0 });
    else if (c === 'windows')
      onSetBuildTool({ kind: 'wall', wallOpeningMode: 'window', openingColor: house.windowColor ?? '#f8fafc', rotation: 0 });
    else if (c === 'floors')
      onSetBuildTool({ kind: 'floor', floorStyleId: buildTool.floorStyleId ?? FLOOR_STYLES[0].id, floorColor: buildTool.floorColor, rotation: 0 });
    else if (c === 'paint')
      onSetBuildTool({
        kind: 'wall_paint',
        wallStyleId: buildTool.wallStyleId ?? house.wallStyleId ?? WALL_STYLES[0].id,
        wallColor: buildTool.wallColor,
        rotation: 0,
      });
    else if (c === 'roof') {
      props.onShowRoofView();
      onSetBuildTool(roofTool({}));
    } else onSetBuildTool({ kind: 'select', rotation: 0 });
  };

  const pickFurniture = (id: string, color: string) => {
    if (buildTool.kind === 'furniture' && buildTool.catalogId === id) {
      onSetBuildTool({ kind: 'select', rotation: 0 });
      return;
    }
    onSetBuildTool({ kind: 'furniture', catalogId: id, color, rotation: 0 });
  };

  // ---- Catalog content: an optional pill of colour dots above, and the tiles ----
  let header: React.ReactNode = null;
  let tiles: React.ReactNode = null;
  const wMode = buildTool.kind === 'wall' ? buildTool.wallOpeningMode ?? 'build' : null;

  if (cat === 'walls') {
    tiles = (
      <>
        <CatalogTile
          title="Звести стіну: торкніться місця, тоді ведіть по лінії сітки"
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
          title="Знести стіну: торкніться її, тоді ведіть далі"
          price="+§20"
          priceTone="good"
          active={wMode === 'erase'}
          onClick={() => onSetBuildTool({ kind: 'wall', wallOpeningMode: 'erase', rotation: 0 })}
        >
          <span className="relative">
            <BrickWall className="w-7 h-7 text-slate-400" />
            <X className="absolute -right-2 -bottom-1 w-4 h-4 text-rose-400" strokeWidth={3} />
          </span>
        </CatalogTile>
        {twoFloors ? (
          <CatalogTile
            title={askRemove ? 'Торкніться ще раз: зникне весь другий поверх із меблями' : 'Прибрати другий поверх'}
            price={askRemove ? 'Точно?' : undefined}
            priceTone="bad"
            active={askRemove}
            onClick={() => {
              setAskRemove(!askRemove);
              if (askRemove) props.onRemoveFloor();
            }}
          >
            <FloorIcon gone />
          </CatalogTile>
        ) : (
          <CatalogTile
            title="Другий поверх: над усіма кімнатами, зі стінами й вікнами"
            price={newFloor ? `§${newFloor.cost.toLocaleString('uk-UA')}` : undefined}
            priceTone={newFloor && state.money < newFloor.cost ? 'bad' : 'normal'}
            onClick={props.onAddFloor}
          >
            <FloorIcon />
          </CatalogTile>
        )}
        {STAIRS_IDS.map((id) => {
          const it = CATALOG_MAP[id];
          return (
            <CatalogTile
              key={id}
              title={twoFloors ? it.name : `${it.name} — спершу додайте другий поверх`}
              price={`§${it.price}`}
              priceTone={state.money < it.price ? 'bad' : 'normal'}
              active={buildTool.kind === 'furniture' && buildTool.catalogId === id}
              onClick={() => {
                if (props.level === 2) props.onLevel(1);
                pickFurniture(id, it.defaultColor);
              }}
            >
              <FurnitureThumb catalogId={id} color={it.defaultColor} size={52} />
            </CatalogTile>
          );
        })}
      </>
    );
  } else if (cat === 'doors' || cat === 'windows') {
    const isDoor = cat === 'doors';
    const Icon = isDoor ? DoorOpen : AppWindow;
    const modeId = isDoor ? 'door' : 'window';
    const price = isDoor ? 65 : 55;
    tiles = (
      <>
        <CatalogTile
          title={isDoor ? 'Перенести двері' : 'Перенести вікно'}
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
              price={`§${price}`}
              priceTone={state.money < price ? 'bad' : 'normal'}
              active={active}
              onClick={() => {
                if (isDoor) props.onChangeDoorColor(c.hex);
                else props.onChangeWindowColor(c.hex);
                onSetBuildTool({ kind: 'wall', wallOpeningMode: modeId, openingColor: c.hex, rotation: 0 });
              }}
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
    const styleId = buildTool.floorStyleId && buildTool.floorStyleId !== '__erase__' ? buildTool.floorStyleId : FLOOR_STYLES[0].id;
    const setFloorColor = (hex?: string) =>
      onSetBuildTool({ kind: 'floor', floorStyleId: styleId, floorColor: hex, rotation: 0 });
    header = (
      <>
        <NativeDot active={!buildTool.floorColor} onClick={() => setFloorColor(undefined)} />
        {SURFACE_COLOR_PALETTE.slice(0, 10).map(({ hex, label }) => (
          <Dot key={hex} hex={hex} label={label} active={buildTool.floorColor?.toLowerCase() === hex.toLowerCase()} onClick={() => setFloorColor(hex)} />
        ))}
        <ColorPicker value={buildTool.floorColor ?? '#c89b6e'} label="Свій колір підлоги" onChange={setFloorColor} />
      </>
    );
    tiles = (
      <>
        {sub === 'all' && (
          <CatalogTile
            title="Прибрати плитку"
            price="+§10"
            priceTone="good"
            active={buildTool.kind === 'floor' && buildTool.floorStyleId === '__erase__'}
            onClick={() => onSetBuildTool({ kind: 'floor', floorStyleId: '__erase__', rotation: 0 })}
          >
            <span className="relative">
              <Grid2x2 className="w-7 h-7 text-slate-400" />
              <X className="absolute -right-2 -bottom-1 w-4 h-4 text-rose-400" strokeWidth={3} />
            </span>
          </CatalogTile>
        )}
        <CatalogTile title="Покрити підлогу в усьому домі" price="§80" onClick={() => props.onFillInteriorFloors(styleId, buildTool.floorColor)}>
          <span className="relative">
            <Home className="w-7 h-7 text-amber-200" />
            <PaintBucket className="absolute -right-2 -bottom-1 w-4 h-4 text-emerald-300" strokeWidth={2.5} />
          </span>
        </CatalogTile>
        {floors.map((fl) => {
          const active = buildTool.kind === 'floor' && buildTool.floorStyleId === fl.id;
          return (
            <CatalogTile
              key={fl.id}
              title={fl.name}
              price={`§${fl.price}`}
              priceTone={state.money < fl.price ? 'bad' : 'normal'}
              active={active}
              onClick={() => onSetBuildTool({ kind: 'floor', floorStyleId: fl.id, floorColor: buildTool.floorColor, rotation: 0 })}
            >
              <span
                className="w-10 h-10 rounded-lg border border-black/20 shadow-inner"
                style={{ background: surfaceBackground(fl.pattern, buildTool.floorColor ?? fl.color, fl.accentColor) }}
              />
            </CatalogTile>
          );
        })}
      </>
    );
  } else if (cat === 'paint') {
    const paintColor = buildTool.kind === 'wall_paint' ? buildTool.wallColor : undefined;
    const paintStyle = buildTool.kind === 'wall_paint' ? buildTool.wallStyleId : undefined;
    header = (
      <>
        <NativeDot active={!paintColor} onClick={() => props.onChangeWallColor(undefined)} />
        {SURFACE_COLOR_PALETTE.slice(0, 10).map(({ hex, label }) => (
          <Dot key={hex} hex={hex} label={label} active={paintColor?.toLowerCase() === hex.toLowerCase()} onClick={() => props.onChangeWallColor(hex)} />
        ))}
        <ColorPicker value={paintColor ?? '#e7dfd0'} label="Свій колір стін" onChange={(hex) => props.onChangeWallColor(hex)} />
      </>
    );
    tiles = (
      <>
        {sub === 'all' && (
          <CatalogTile title="Зняти покриття" active={paintStyle === '__reset__'} onClick={props.onResetWallCoating}>
            <span className="relative w-10 h-10 rounded-lg bg-[#e7dfd0] border border-white/20 flex items-center justify-center">
              <Eraser className="w-5 h-5 text-slate-600" />
            </span>
          </CatalogTile>
        )}
        {walls.map((ws) => (
          <CatalogTile
            key={ws.id}
            title={ws.name}
            price={`§${ws.price}`}
            priceTone={state.money < ws.price ? 'bad' : 'normal'}
            active={paintStyle === ws.id}
            onClick={() => props.onChangeWallStyle(ws.id)}
          >
            <span
              className="w-10 h-10 rounded-lg border border-black/20 shadow-inner"
              style={{ background: surfaceBackground(ws.pattern, paintColor ?? ws.color, ws.trimColor) }}
            />
          </CatalogTile>
        ))}
      </>
    );
  } else if (cat === 'roof') {
    const adding = buildTool.kind === 'roof' && (buildTool.roofToolMode ?? 'add') === 'add';
    const along = (buildTool.roofOrientation ?? 'x') === 'z';
    header = (
      <>
        {ROOF_COLORS.map((c) => (
          <Dot
            key={c.hex}
            hex={c.hex}
            label={c.label}
            active={roofColor.toLowerCase() === c.hex.toLowerCase()}
            onClick={() => {
              props.onChangeRoofColor(c.hex);
              onSetBuildTool(roofTool({ roofToolMode: buildTool.roofToolMode ?? 'add', roofColor: c.hex }));
            }}
          />
        ))}
      </>
    );
    const shapes: Array<{ id: Exclude<RoofShapeId, 'none'>; label: string }> = [
      { id: 'gable', label: 'Двосхилий дах: проведіть по клітинках' },
      { id: 'hip', label: 'Чотирисхилий дах: проведіть по клітинках' },
      { id: 'flat', label: 'Плаский дах: проведіть по клітинках' },
    ];
    tiles = (
      <>
        <CatalogTile
          title="Дах автоматично над усім домом"
          onClick={() => {
            props.onAutoFitRoof();
            props.onShowRoofView();
          }}
        >
          <span className="relative">
            <Home className="w-7 h-7 text-amber-200" />
            <Wand2 className="absolute -right-2 -bottom-1 w-4 h-4 text-emerald-300" strokeWidth={2.5} />
          </span>
        </CatalogTile>
        {shapes.map((rs) => (
          <CatalogTile
            key={rs.id}
            title={rs.label}
            active={adding && roofShape === rs.id}
            onClick={() => {
              // With no roof the shape only picks what the next drawn section becomes;
              // otherwise it restyles the existing sections too
              if (house.roofStyle !== 'none') props.onChangeRoofStyle(rs.id);
              props.onShowRoofView();
              onSetBuildTool(roofTool({ roofShape: rs.id }));
            }}
          >
            <RoofIcon shape={rs.id} />
          </CatalogTile>
        ))}
        <CatalogTile
          title="Повернути гребінь даху"
          onClick={() => onSetBuildTool(roofTool({ roofOrientation: along ? 'x' : 'z' }))}
        >
          <RidgeIcon along={along} />
        </CatalogTile>
        <CatalogTile
          title="Прибрати секцію даху: торкніться її"
          active={buildTool.kind === 'roof' && buildTool.roofToolMode === 'erase'}
          onClick={() => onSetBuildTool(roofTool({ roofToolMode: 'erase' }))}
        >
          <span className="relative">
            <Home className="w-7 h-7 text-slate-400" />
            <X className="absolute -right-2 -bottom-1 w-4 h-4 text-rose-400" strokeWidth={3} />
          </span>
        </CatalogTile>
        <CatalogTile
          title="Без даху"
          active={house.roofStyle === 'none'}
          onClick={() => props.onChangeRoofStyle('none')}
        >
          <RoofIcon shape="none" />
        </CatalogTile>
      </>
    );
  } else {
    const items = cat === 'fence' ? byPrice(owned.filter((i) => FENCE_IDS.includes(i.id))) : isRoom(cat) ? roomItems(cat, sub) : [];
    const chosen = buildTool.kind === 'furniture' && buildTool.catalogId ? CATALOG_MAP[buildTool.catalogId] : null;
    const chosenHere = chosen && items.some((i) => i.id === chosen.id) ? chosen : null;
    header = chosenHere ? (
      <>
        {chosenHere.swatches.slice(0, 6).map((sw) => (
          <Dot
            key={sw}
            hex={sw}
            label={`Колір ${sw}`}
            active={(buildTool.color ?? '').toLowerCase() === sw.toLowerCase()}
            onClick={() => onSetBuildTool({ ...buildTool, color: sw })}
          />
        ))}
      </>
    ) : null;
    const atPool = cat === 'garden' && (sub === 'pool' || sub === 'all');
    const poolColor = buildTool.poolColor ?? CATALOG_MAP[POOL_ID].defaultColor;
    if (buildTool.kind === 'pool' && atPool)
      header = (
        <>
          {CATALOG_MAP[POOL_ID].swatches.map((sw) => (
            <Dot key={sw} hex={sw} label="Колір води" active={poolColor === sw} onClick={() => onSetBuildTool({ ...buildTool, poolColor: sw })} />
          ))}
          <ColorPicker value={poolColor} label="Свій колір води" onChange={(hex) => onSetBuildTool({ ...buildTool, poolColor: hex })} />
        </>
      );
    const poolTiles = atPool
      ? POOL_SHAPES.map((s) => (
          <CatalogTile
            key={s.id}
            title={s.label}
            price={s.id === 'erase' ? `+§${Math.round(POOL_CELL_PRICE * 0.75)}` : `§${POOL_CELL_PRICE}/▦`}
            priceTone={s.id === 'erase' ? 'good' : 'normal'}
            active={buildTool.kind === 'pool' && (buildTool.poolMode ?? 'rect') === s.id}
            onClick={() => {
              const same = buildTool.kind === 'pool' && buildTool.poolMode === s.id;
              onSetBuildTool(same ? { kind: 'select', rotation: 0 } : { kind: 'pool', poolMode: s.id, poolColor, rotation: 0 });
              setSub('pool');
            }}
          >
            <PoolIcon shape={s.id} color={poolColor} />
          </CatalogTile>
        ))
      : [];
    tiles = items.map((item) => (
      <CatalogTile
        key={item.id}
        title={item.name}
        price={item.price === 0 ? '🏆' : `§${item.price}`}
        priceTone={state.money < item.price ? 'bad' : 'normal'}
        active={buildTool.kind === 'furniture' && buildTool.catalogId === item.id}
        onClick={() => pickFurniture(item.id, item.swatches[0] ?? item.defaultColor)}
      >
        <FurnitureThumb catalogId={item.id} color={item.swatches[0] ?? item.defaultColor} size={44} />
      </CatalogTile>
    ));
    if (poolTiles.length)
      tiles = (
        <>
          {sub === 'pool' ? poolTiles : poolTiles.slice(0, 1)}
          {tiles}
        </>
      );
  }

  const selItem = selectedFurniture ? itemOf(selectedFurniture) ?? null : null;
  const isPlacing = buildTool.kind === 'furniture';
  const placingItem = isPlacing && buildTool.catalogId ? CATALOG_MAP[buildTool.catalogId] : null;
  const isDeleteMode = buildTool.kind === 'delete';
  const isMoving = buildTool.kind === 'move';
  const designOn = paletteOn && (buildTool.kind === 'select' || isMoving);
  const movingOpening = buildTool.movingOpening;

  return (
    <div className="fixed left-2 right-2 bottom-2 sm:left-3 sm:right-3 sm:bottom-3 z-20 flex flex-col-reverse sm:flex-row items-stretch sm:items-end gap-1.5 sm:gap-2 pointer-events-none pb-[env(safe-area-inset-bottom)] [&>*]:pointer-events-auto">
      {/* Category card: same height as the catalog card */}
      <nav
        className="hud-panel rounded-[22px] px-1.5 py-1.5 shrink-0 flex flex-col justify-between gap-1 h-auto sm:h-[160px]"
        aria-label="Категорії"
      >
        <div className="flex items-center gap-0.5 pb-1 border-b border-white/10">
          <span className="px-2 text-[14px] font-extrabold font-mono-num text-emerald-300 mr-auto" title="Гроші сім’ї">
            §{state.money.toLocaleString('uk-UA')}
          </span>
          <button
            type="button"
            className={iconBtn(designOn)}
            onClick={() => {
              if (designOn) {
                setPaletteOn(false);
                return;
              }
              setPaletteOn(true);
              if (buildTool.kind !== 'select' && !isMoving) onSetBuildTool({ kind: 'select', rotation: 0 });
            }}
            aria-label="Дизайн предмета"
            aria-pressed={designOn}
            title="Дизайн: торкніться предмета, щоб змінити колір"
          >
            <Palette className="w-[18px] h-[18px]" />
          </button>
          <button
            type="button"
            className={iconBtn(isDeleteMode, 'rose')}
            onClick={() => {
              setPaletteOn(false);
              onSetBuildTool({ kind: isDeleteMode ? 'select' : 'delete', rotation: 0 });
            }}
            aria-label="Молоток: прибрати"
            aria-pressed={isDeleteMode}
            title="Молоток: торкніться предмета, стіни, дверей, вікна, даху чи плитки, щоб прибрати"
          >
            <Trash2 className="w-[18px] h-[18px]" />
          </button>
          <button type="button" className={iconBtn(false)} onClick={props.onUndo} disabled={!props.canUndo} aria-label="Скасувати" title="Скасувати (Ctrl+Z)">
            <Undo2 className="w-[18px] h-[18px]" />
          </button>
          <button type="button" className={iconBtn(false)} onClick={props.onRedo} disabled={!props.canRedo} aria-label="Повторити" title="Повторити (Ctrl+Y)">
            <Redo2 className="w-[18px] h-[18px]" />
          </button>
        </div>
        {[ROOM_CATS as { id: Cat; label: string; icon: LucideIcon }[], BUILD_CATS].map((group, gi) => (
          <div key={gi} className="grid grid-cols-7 gap-0.5 justify-items-center sm:justify-items-stretch">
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
        {/* Colour and material of the picked object (palette mode) */}
        {designOn && selectedFurniture && selItem && (
          <div className="flex justify-center min-w-0">
            <div className="hud-panel hud-fade rounded-2xl p-1.5 flex items-center gap-1.5 max-w-full overflow-x-auto thin-scroll">
              {selItem.swatches.map((sw) => (
                <Dot
                  key={sw}
                  hex={sw}
                  label={`Колір ${sw}`}
                  active={selectedFurniture.color.toLowerCase() === sw.toLowerCase()}
                  onClick={() => props.onRecolorSelected(sw)}
                />
              ))}
              <ColorPicker value={selectedFurniture.color} label="Свій колір" onChange={props.onRecolorSelected} />
              <select
                value={selectedFurniture.materialFinish ?? 'default'}
                onChange={(e) => props.onChangeMaterialFinish(e.target.value as MaterialFinishId)}
                className="h-8 px-2 rounded-xl bg-white/8 border border-white/10 text-[11px] text-slate-100 shrink-0 cursor-pointer focus:outline-none"
                aria-label="Матеріал"
                title="Матеріал"
              >
                {MATERIAL_FINISHES.map((mf) => (
                  <option key={mf.id} value={mf.id} className="bg-[#101b1a]">
                    {mf.label}
                  </option>
                ))}
              </select>
            </div>
          </div>
        )}
        {/* Turn buttons: while placing a new object, dragging one, or while one stays picked */}
        {(isPlacing || isMoving || (selectedFurniture && buildTool.kind === 'select')) && (
          <div className="flex justify-center items-end flex-wrap gap-1.5">
            {placingItem && <ItemCard item={placingItem} color={buildTool.color ?? placingItem.defaultColor} money={state.money} />}
            <div className="hud-panel hud-fade rounded-2xl p-1 flex items-center gap-0.5">
              <button type="button" className={iconBtn(false)} onClick={() => props.onRotateSelected(-1)} aria-label="Повернути ліворуч" title="Повернути ліворуч">
                <RotateCcw className="w-4 h-4" />
              </button>
              <button type="button" className={iconBtn(false)} onClick={() => props.onRotateSelected(1)} aria-label="Повернути праворуч" title="Повернути праворуч">
                <RotateCw className="w-4 h-4" />
              </button>
              {selectedFurniture && !isMoving ? (
                <button
                  type="button"
                  className="hud-press w-10 h-10 rounded-[14px] flex items-center justify-center bg-emerald-600 hover:bg-emerald-500 text-white cursor-pointer"
                  onClick={props.onDeselectFurniture}
                  aria-label="Готово"
                  title="Готово"
                >
                  <Check className="w-4 h-4" />
                </button>
              ) : (
                <button
                  type="button"
                  className="hud-press w-10 h-10 rounded-[14px] flex items-center justify-center text-rose-200 hover:bg-rose-500/25 cursor-pointer"
                  onClick={() => (isMoving ? props.onCancelMove() : onSetBuildTool({ kind: 'select', rotation: 0 }))}
                  aria-label="Скасувати"
                  title="Скасувати"
                >
                  <X className="w-4 h-4" />
                </button>
              )}
            </div>
          </div>
        )}
        {movingOpening && (
          <div className="flex justify-center">
            <div className="hud-panel hud-fade rounded-2xl p-1 pl-3 flex items-center gap-2">
              {movingOpening.opening === 'door' ? <DoorOpen className="w-4 h-4 text-sky-300" /> : <AppWindow className="w-4 h-4 text-sky-300" />}
              <Move className="w-4 h-4 text-sky-300" />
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
              {subTabs.length === 0 && (() => {
                const CatIcon = [...ROOM_CATS, ...BUILD_CATS].find((c) => c.id === cat)?.icon ?? LayoutGrid;
                return (
                  <span className="w-10 h-8 flex items-center justify-center text-amber-200" title={CAT_LABEL[cat]}>
                    <CatIcon className="w-[18px] h-[18px]" />
                  </span>
                );
              })()}
              {subTabs.map((tab) => {
                const on = sub === tab.id;
                const Icon = tab.icon;
                return (
                  <button
                    key={tab.id}
                    type="button"
                    role="tab"
                    aria-selected={on}
                    aria-label={tab.label}
                    title={tab.label}
                    onClick={() => setSub(tab.id)}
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
              <div className="hud-panel hud-fade rounded-full h-9 mb-1 px-2 flex items-center gap-1 min-w-0 overflow-x-auto thin-scroll">
                {header}
              </div>
            )}
          </div>
          <section
            className="hud-panel rounded-[22px] rounded-tl-none overflow-hidden h-[150px] sm:h-[160px]"
            aria-label={CAT_LABEL[cat]}
          >
            <div
              key={`${cat}-${sub}`}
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
