import React from 'react';

interface FurnitureIconProps {
  catalogId: string;
  color: string;
  className?: string;
}

export const FURNITURE_TYPE_TAG: Record<string, string> = {
  sofa_modern: 'Диван',
  sofa_lshape: 'Кутовий диван',
  tv_console: 'Телевізор',
  tv_wall: 'Телевізор',
  coffee_table: 'Столик',
  rug_woven: 'Йога',
  floor_lamp: 'Торшер',
  coffee_bar: 'Кавоварка',
  art_stand: 'Картина',
  fireplace_hygge: 'Камін',
  living_fireplace: 'Камін',
  armchair_fjord: 'Крісло',
  festive_tree: 'Ялинка',
  music_speaker: 'Колонка',
  bed_double: 'Двоспальне ліжко',
  bed_single: 'Ліжко',
  bed_child: 'Дитяче ліжко',
  kids_play_table: 'Дитячий стіл',
  nightstand_lamp: 'Тумба',
  dresser_vanity: 'Комод',
  wardrobe_oak: 'Шафа',
  kitchen_stove: 'Плита',
  fridge_smart: 'Холодильник',
  kitchen_counter: 'Кухонна тумба',
  kitchen_island: 'Острівець',
  kitchen_sink: 'Мийка',
  kitchen_dishwasher: 'Посудомийка',
  dining_table: 'Обідній стіл',
  bathtub_spa: 'Ванна',
  shower_cabin: 'Душова',
  vanity_sink: 'Умивальник',
  toilet_modern: 'Унітаз',
  bath_mirror: 'Дзеркало',
  easel_art: 'Мольберт',
  guitar_stand: 'Гітара',
  chess_table: 'Шахи',
  yoga_mat: 'Килимок йоги',
  desk_computer: 'Комп’ютерний стіл',
  bookshelf_tall: 'Книжкова шафа',
  office_shelf: 'Стелаж',
  treadmill_pro: 'Бігова доріжка',
  piano_grand: 'Рояль',
  garden_planter: 'Грядка',
  garden_pot_herb: 'Горщик',
  plant_monstera: 'Рослина',
  outdoor_bench: 'Лавка',
  sun_lounger: 'Шезлонг',
  garden_arch: 'Арка',
  bbq_grill: 'Гриль',
  garden_fountain: 'Фонтан',
  golden_trophy: 'Кубок',
  outdoor_pool: 'Басейн',
  pool_ladder: 'Драбинка',
  pool_board: 'Трамплін',
  pool_slide: 'Водна гірка',
  pool_ring: 'Надувне коло',
  pool_mattress: 'Матрац',
  pool_ball: "М'яч",
  patio_table: 'Садовий стіл',
  fence_wood: 'Паркан',
  fence_corner: 'Кут паркану',
  fence_gate: 'Хвіртка',
  mailbox: 'Поштова скринька',
  trash_container: 'Контейнер',
  garden_tree: 'Дерево',
  garden_lamp: 'Ліхтар',
};

export const FurnitureIcon: React.FC<FurnitureIconProps> = ({
  catalogId,
  color,
  className = 'w-11 h-11',
}) => {
  const c = color || '#64748b';
  const wood = '#b78452';
  const dark = '#1e293b';
  const light = '#e2e8f0';

  const renderShape = () => {
    switch (catalogId) {
      case 'sofa_modern':
        return (
          <>
            <rect x="6" y="16" width="36" height="14" rx="4" fill={c} stroke="#fff" strokeOpacity="0.3" strokeWidth="1" />
            <rect x="4" y="21" width="6" height="13" rx="2.5" fill={c} filter="brightness(0.88)" />
            <rect x="38" y="21" width="6" height="13" rx="2.5" fill={c} filter="brightness(0.88)" />
            <rect x="10" y="24" width="28" height="10" rx="2" fill={c} filter="brightness(1.12)" />
            <line x1="24" y1="24" x2="24" y2="34" stroke="#000" strokeOpacity="0.2" strokeWidth="1" />
            <rect x="9" y="34" width="3" height="5" rx="1" fill={wood} />
            <rect x="36" y="34" width="3" height="5" rx="1" fill={wood} />
          </>
        );
      case 'sofa_lshape':
        return (
          <>
            <rect x="6" y="12" width="36" height="13" rx="3" fill={c} />
            <rect x="6" y="20" width="16" height="19" rx="3" fill={c} filter="brightness(1.1)" />
            <rect x="22" y="20" width="20" height="9" rx="2" fill={c} filter="brightness(1.12)" />
            <rect x="8" y="39" width="3" height="4" fill={wood} />
            <rect x="38" y="29" width="3" height="4" fill={wood} />
          </>
        );
      case 'armchair_fjord':
        return (
          <>
            <rect x="11" y="13" width="26" height="16" rx="5" fill={c} />
            <rect x="8" y="21" width="6" height="13" rx="2.5" fill={c} filter="brightness(0.86)" />
            <rect x="34" y="21" width="6" height="13" rx="2.5" fill={c} filter="brightness(0.86)" />
            <rect x="14" y="24" width="20" height="10" rx="2" fill={c} filter="brightness(1.12)" />
            <rect x="13" y="34" width="3" height="6" fill={wood} />
            <rect x="32" y="34" width="3" height="6" fill={wood} />
          </>
        );
      case 'tv_wall':
        return (
          <>
            <rect x="5" y="11" width="38" height="24" rx="2" fill={dark} stroke={c} strokeWidth="1.6" />
            <rect x="8" y="14" width="32" height="18" rx="1" fill="#38bdf8" fillOpacity="0.4" />
          </>
        );
      case 'tv_console':
        return (
          <>
            <rect x="8" y="8" width="32" height="18" rx="2" fill={dark} stroke="#94a3b8" strokeWidth="1.2" />
            <rect x="10.5" y="10.5" width="27" height="13" rx="1" fill="#38bdf8" fillOpacity="0.4" />
            <rect x="22" y="26" width="4" height="3" fill="#64748b" />
            <rect x="6" y="29" width="36" height="10" rx="2" fill={c} />
            <line x1="18" y1="29" x2="18" y2="39" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
            <line x1="30" y1="29" x2="30" y2="39" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
          </>
        );
      case 'coffee_table':
        return (
          <>
            <rect x="7" y="20" width="34" height="6" rx="2" fill={c} />
            <rect x="11" y="26" width="3" height="12" rx="1" fill={wood} />
            <rect x="34" y="26" width="3" height="12" rx="1" fill={wood} />
            <rect x="12" y="31" width="24" height="2.5" fill={c} fillOpacity="0.7" />
          </>
        );
      case 'rug_woven':
      case 'rug_cozy':
      case 'rug_ethno':
      case 'rug_runner':
        return (
          <>
            <rect x="6" y="12" width="36" height="24" rx="2" fill={c} stroke="#fff" strokeOpacity="0.35" strokeWidth="1.2" />
            <rect x="10" y="16" width="28" height="16" rx="1" fill="none" stroke="#fff" strokeOpacity="0.45" strokeWidth="1.4" strokeDasharray="3 2" />
            <circle cx="24" cy="24" r="4" fill="#fff" fillOpacity="0.35" />
          </>
        );
      case 'floor_lamp':
        return (
          <>
            <polygon points="15,20 33,20 29,9 19,9" fill={c} stroke="#fff" strokeOpacity="0.3" strokeWidth="1" />
            <line x1="24" y1="20" x2="24" y2="39" stroke="#cbd5e1" strokeWidth="2.5" />
            <ellipse cx="24" cy="40" rx="8" ry="2.5" fill={dark} />
          </>
        );
      case 'coffee_bar':
        return (
          <>
            <rect x="10" y="24" width="28" height="16" rx="2" fill={wood} />
            <rect x="14" y="10" width="14" height="14" rx="2" fill={c} />
            <rect x="17" y="17" width="8" height="5" rx="1" fill={dark} />
            <rect x="31" y="18" width="5" height="6" rx="1" fill="#f8fafc" />
          </>
        );
      case 'art_stand':
        return (
          <>
            <rect x="9" y="8" width="30" height="32" rx="2" fill={wood} />
            <rect x="12" y="11" width="24" height="26" fill={c} />
            <circle cx="29" cy="18" r="4" fill="#fde047" />
            <polygon points="12,37 21,23 28,31 32,27 36,37" fill="#1e293b" fillOpacity="0.45" />
          </>
        );
      case 'fireplace_hygge':
      case 'living_fireplace':
        return (
          <>
            <rect x="7" y="10" width="34" height="30" rx="2" fill={c} />
            <rect x="5" y="10" width="38" height="4" rx="1" fill={wood} />
            <rect x="14" y="21" width="20" height="19" rx="3" fill="#0f172a" />
            <path d="M24 25 C20 30 19 35 24 38 C29 35 28 30 24 25 Z" fill="#f97316" />
            <path d="M24 29 C22 32 22 35 24 37 C26 35 26 32 24 29 Z" fill="#fde047" />
          </>
        );
      case 'festive_tree':
        return (
          <>
            <polygon points="24,6 10,35 38,35" fill="#15803d" />
            <polygon points="24,10 13,27 35,27" fill="#22c55e" />
            <rect x="21" y="35" width="6" height="6" fill={wood} />
            <circle cx="24" cy="7" r="2.5" fill="#fde047" />
            <circle cx="19" cy="22" r="1.8" fill="#ef4444" />
            <circle cx="28" cy="27" r="1.8" fill="#38bdf8" />
          </>
        );
      case 'music_speaker':
        return (
          <>
            <rect x="13" y="8" width="22" height="32" rx="3" fill={c} stroke="#fff" strokeOpacity="0.25" strokeWidth="1" />
            <circle cx="24" cy="17" r="4" fill={dark} stroke="#94a3b8" strokeWidth="1.2" />
            <circle cx="24" cy="30" r="6.5" fill={dark} stroke="#94a3b8" strokeWidth="1.2" />
            <circle cx="24" cy="30" r="2" fill="#94a3b8" />
          </>
        );
      case 'bed_double':
        return (
          <>
            <rect x="6" y="11" width="36" height="10" rx="2" fill={wood} />
            <rect x="6" y="19" width="36" height="17" rx="3" fill={c} />
            <rect x="9" y="14" width="13" height="7" rx="2" fill="#f8fafc" />
            <rect x="26" y="14" width="13" height="7" rx="2" fill="#f8fafc" />
            <rect x="6" y="34" width="36" height="5" rx="1" fill={wood} />
          </>
        );
      case 'bed_single':
        return (
          <>
            <rect x="11" y="10" width="26" height="9" rx="2" fill={wood} />
            <rect x="11" y="18" width="26" height="18" rx="3" fill={c} />
            <rect x="15" y="13" width="18" height="7" rx="2" fill="#f8fafc" />
            <rect x="11" y="34" width="26" height="5" rx="1" fill={wood} />
          </>
        );
      case 'bed_child':
        return (
          <>
            <polyline points="10,22 24,8 38,22" fill="none" stroke={wood} strokeWidth="2.5" />
            <line x1="11" y1="21" x2="11" y2="39" stroke={wood} strokeWidth="2.5" />
            <line x1="37" y1="21" x2="37" y2="39" stroke={wood} strokeWidth="2.5" />
            <rect x="12" y="25" width="24" height="12" rx="2" fill={c} />
            <rect x="14" y="22" width="10" height="5" rx="1.5" fill="#fef08a" />
          </>
        );
      case 'kids_play_table':
        return (
          <>
            <rect x="9" y="20" width="30" height="5" rx="2" fill={c} />
            <rect x="13" y="25" width="3" height="13" fill={wood} />
            <rect x="32" y="25" width="3" height="13" fill={wood} />
            <rect x="15" y="14" width="6" height="6" rx="1" fill="#ef4444" />
            <rect x="23" y="15" width="5" height="5" rx="1" fill="#3b82f6" />
          </>
        );
      case 'nightstand_lamp':
        return (
          <>
            <polygon points="18,16 30,16 28,9 20,9" fill="#fde68a" />
            <line x1="24" y1="16" x2="24" y2="22" stroke="#cbd5e1" strokeWidth="2" />
            <rect x="12" y="22" width="24" height="17" rx="2" fill={c} />
            <line x1="12" y1="30" x2="36" y2="30" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
            <circle cx="24" cy="26" r="1.4" fill="#fde047" />
            <circle cx="24" cy="34" r="1.4" fill="#fde047" />
          </>
        );
      case 'dresser_vanity':
        return (
          <>
            <ellipse cx="24" cy="14" rx="8" ry="6" fill="#bae6fd" stroke={wood} strokeWidth="2" />
            <rect x="8" y="22" width="32" height="17" rx="2" fill={c} />
            <line x1="8" y1="30" x2="40" y2="30" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
            <rect x="21" y="25" width="6" height="2" rx="1" fill={light} />
            <rect x="21" y="33" width="6" height="2" rx="1" fill={light} />
          </>
        );
      case 'wardrobe_oak':
        return (
          <>
            <rect x="10" y="7" width="28" height="34" rx="2" fill={c} />
            <line x1="24" y1="7" x2="24" y2="41" stroke="#000" strokeOpacity="0.3" strokeWidth="1.2" />
            <rect x="20" y="21" width="2" height="6" rx="1" fill="#fde047" />
            <rect x="26" y="21" width="2" height="6" rx="1" fill="#fde047" />
          </>
        );
      case 'kitchen_stove':
        return (
          <>
            <rect x="10" y="13" width="28" height="27" rx="2" fill={c} />
            <rect x="10" y="10" width="28" height="5" rx="1" fill={dark} />
            <circle cx="17" cy="12.5" r="2" fill="#f97316" />
            <circle cx="31" cy="12.5" r="2" fill="#f97316" />
            <rect x="14" y="21" width="20" height="14" rx="1.5" fill={dark} stroke="#94a3b8" strokeWidth="1" />
            <line x1="15" y1="18" x2="33" y2="18" stroke={light} strokeWidth="1.6" />
          </>
        );
      case 'fridge_smart':
        return (
          <>
            <rect x="12" y="6" width="24" height="36" rx="3" fill={c} stroke="#fff" strokeOpacity="0.3" strokeWidth="1" />
            <line x1="12" y1="22" x2="36" y2="22" stroke="#000" strokeOpacity="0.25" strokeWidth="1.2" />
            <rect x="31" y="12" width="2" height="7" rx="1" fill="#94a3b8" />
            <rect x="31" y="25" width="2" height="10" rx="1" fill="#94a3b8" />
            <rect x="16" y="11" width="6" height="8" rx="1" fill="#38bdf8" fillOpacity="0.55" />
          </>
        );
      case 'kitchen_counter':
      case 'kitchen_island':
        return (
          <>
            <rect x="6" y="16" width="36" height="5" rx="1.5" fill="#f1f5f9" />
            <rect x="8" y="21" width="32" height="19" rx="1.5" fill={c} />
            <line x1="24" y1="21" x2="24" y2="40" stroke="#000" strokeOpacity="0.25" strokeWidth="1" />
            <rect x="19" y="27" width="3" height="2" rx="1" fill={light} />
            <rect x="26" y="27" width="3" height="2" rx="1" fill={light} />
          </>
        );
      case 'kitchen_sink':
        return (
          <>
            <path d="M24 16 L24 10 C24 8 28 8 28 11" fill="none" stroke="#cbd5e1" strokeWidth="2.2" />
            <rect x="7" y="16" width="34" height="5" rx="1.5" fill="#f1f5f9" />
            <rect x="14" y="16.5" width="20" height="3.5" rx="1" fill="#94a3b8" />
            <rect x="9" y="21" width="30" height="19" rx="1.5" fill={c} />
          </>
        );
      case 'kitchen_dishwasher':
        return (
          <>
            <rect x="10" y="11" width="28" height="29" rx="2" fill={c} />
            <rect x="10" y="11" width="28" height="6" rx="1" fill={dark} />
            <circle cx="32" cy="14" r="1.5" fill="#34d399" />
            <line x1="15" y1="20" x2="33" y2="20" stroke={light} strokeWidth="2" />
          </>
        );
      case 'dining_table':
        return (
          <>
            <rect x="7" y="18" width="34" height="5" rx="1.5" fill={c} />
            <rect x="11" y="23" width="3" height="15" fill={wood} />
            <rect x="34" y="23" width="3" height="15" fill={wood} />
            <rect x="4" y="22" width="5" height="15" rx="1" fill="#94a3b8" fillOpacity="0.7" />
            <rect x="39" y="22" width="5" height="15" rx="1" fill="#94a3b8" fillOpacity="0.7" />
          </>
        );
      case 'bathtub_spa':
        return (
          <>
            <path d="M7 22 L41 22 L38 35 C37 38 35 39 32 39 L16 39 C13 39 11 38 10 35 Z" fill={c} stroke="#fff" strokeOpacity="0.4" strokeWidth="1" />
            <rect x="5" y="19" width="38" height="4" rx="2" fill="#f8fafc" />
            <path d="M36 19 L36 13 C36 11 33 11 33 14" fill="none" stroke="#cbd5e1" strokeWidth="2" />
          </>
        );
      case 'shower_cabin':
        return (
          <>
            <rect x="10" y="8" width="28" height="31" rx="2" fill="#bae6fd" fillOpacity="0.3" stroke="#cbd5e1" strokeWidth="1.5" />
            <rect x="10" y="34" width="28" height="6" rx="1.5" fill="#f8fafc" />
            <line x1="24" y1="8" x2="24" y2="14" stroke="#cbd5e1" strokeWidth="2" />
            <ellipse cx="24" cy="14" rx="5" ry="2" fill="#cbd5e1" />
            <line x1="20" y1="18" x2="19" y2="25" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="24" y1="18" x2="24" y2="27" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="2 2" />
            <line x1="28" y1="18" x2="29" y2="25" stroke="#38bdf8" strokeWidth="1.2" strokeDasharray="2 2" />
          </>
        );
      case 'vanity_sink':
        return (
          <>
            <rect x="15" y="6" width="18" height="11" rx="2" fill="#bae6fd" fillOpacity="0.6" stroke={light} strokeWidth="1.2" />
            <rect x="10" y="20" width="28" height="4" rx="1.5" fill="#f8fafc" />
            <rect x="12" y="24" width="24" height="16" rx="2" fill={c} />
          </>
        );
      case 'toilet_modern':
        return (
          <>
            <rect x="15" y="8" width="18" height="14" rx="2" fill={c} />
            <ellipse cx="24" cy="27" rx="10" ry="6" fill={c} stroke="#cbd5e1" strokeWidth="1" />
            <rect x="18" y="31" width="12" height="9" rx="2" fill={c} />
          </>
        );
      case 'bath_mirror':
        return (
          <>
            <rect x="13" y="7" width="22" height="32" rx="3" fill="#bae6fd" fillOpacity="0.7" stroke={c} strokeWidth="2.5" />
            <line x1="16" y1="11" x2="16" y2="35" stroke="#fde047" strokeWidth="1.5" />
            <line x1="32" y1="11" x2="32" y2="35" stroke="#fde047" strokeWidth="1.5" />
          </>
        );
      case 'easel_art':
        return (
          <>
            <line x1="24" y1="7" x2="12" y2="41" stroke={wood} strokeWidth="2.5" />
            <line x1="24" y1="7" x2="36" y2="41" stroke={wood} strokeWidth="2.5" />
            <rect x="14" y="13" width="20" height="17" rx="1" fill="#f8fafc" stroke={wood} strokeWidth="1.5" />
            <rect x="12" y="30" width="24" height="2.5" fill={wood} />
          </>
        );
      case 'guitar_stand':
        return (
          <>
            <rect x="22.5" y="6" width="3" height="16" fill={wood} />
            <circle cx="24" cy="26" r="6" fill={c} />
            <circle cx="24" cy="33" r="8" fill={c} />
            <circle cx="24" cy="29" r="2.5" fill={dark} />
          </>
        );
      case 'chess_table':
        return (
          <>
            <rect x="10" y="17" width="28" height="7" rx="1.5" fill={c} />
            <rect x="15" y="18" width="18" height="5" fill="#f8fafc" />
            <rect x="15" y="18" width="6" height="2.5" fill={dark} />
            <rect x="27" y="18" width="6" height="2.5" fill={dark} />
            <rect x="21" y="20.5" width="6" height="2.5" fill={dark} />
            <rect x="21" y="24" width="6" height="14" fill={wood} />
            <rect x="15" y="37" width="18" height="3" rx="1" fill={wood} />
          </>
        );
      case 'yoga_mat':
        return (
          <>
            <rect x="6" y="17" width="36" height="14" rx="4" fill={c} />
            <circle cx="10" cy="24" r="4" fill={c} filter="brightness(1.2)" stroke="#fff" strokeOpacity="0.4" strokeWidth="1" />
          </>
        );
      case 'desk_computer':
        return (
          <>
            <rect x="15" y="8" width="18" height="12" rx="1.5" fill={dark} stroke="#94a3b8" strokeWidth="1.2" />
            <rect x="17" y="10" width="14" height="8" fill="#38bdf8" fillOpacity="0.7" />
            <rect x="22" y="20" width="4" height="3" fill="#94a3b8" />
            <rect x="7" y="23" width="34" height="4" rx="1" fill={c} />
            <rect x="9" y="27" width="3" height="13" fill={dark} />
            <rect x="36" y="27" width="3" height="13" fill={dark} />
          </>
        );
      case 'bookshelf_tall':
      case 'office_shelf':
        return (
          <>
            <rect x="11" y="7" width="26" height="34" rx="2" fill={c} />
            <rect x="14" y="11" width="20" height="6" fill={dark} fillOpacity="0.4" />
            <rect x="15" y="12" width="4" height="5" fill="#ef4444" />
            <rect x="20" y="12" width="3" height="5" fill="#38bdf8" />
            <rect x="24" y="12" width="4" height="5" fill="#facc15" />
            <rect x="14" y="20" width="20" height="6" fill={dark} fillOpacity="0.4" />
            <rect x="16" y="21" width="5" height="5" fill="#10b981" />
            <rect x="22" y="21" width="4" height="5" fill="#a855f7" />
            <rect x="14" y="29" width="20" height="8" fill={dark} fillOpacity="0.4" />
          </>
        );
      case 'treadmill_pro':
        return (
          <>
            <rect x="7" y="31" width="34" height="6" rx="2" fill={dark} />
            <line x1="34" y1="31" x2="30" y2="12" stroke={c} strokeWidth="3" />
            <rect x="24" y="10" width="12" height="5" rx="1.5" fill={c} />
            <line x1="12" y1="34" x2="36" y2="34" stroke="#64748b" strokeWidth="2" />
          </>
        );
      case 'piano_grand':
        return (
          <>
            <path d="M10 12 C28 10 38 16 38 25 L10 25 Z" fill={c} />
            <rect x="10" y="24" width="28" height="6" fill="#f8fafc" stroke={dark} strokeWidth="1" />
            <rect x="13" y="24" width="2" height="3.5" fill={dark} />
            <rect x="18" y="24" width="2" height="3.5" fill={dark} />
            <rect x="25" y="24" width="2" height="3.5" fill={dark} />
            <rect x="30" y="24" width="2" height="3.5" fill={dark} />
            <rect x="12" y="30" width="3" height="10" fill={c} />
            <rect x="33" y="30" width="3" height="10" fill={c} />
          </>
        );
      case 'garden_planter':
        return (
          <>
            <rect x="7" y="24" width="34" height="14" rx="2" fill={wood} />
            <rect x="10" y="22" width="28" height="4" fill="#5c4033" />
            <circle cx="16" cy="18" r="4.5" fill="#22c55e" />
            <circle cx="24" cy="16" r="5.5" fill="#16a34a" />
            <circle cx="32" cy="18" r="4.5" fill="#4ade80" />
            <circle cx="24" cy="15" r="2" fill="#f43f5e" />
          </>
        );
      case 'garden_pot_herb':
      case 'plant_monstera':
        return (
          <>
            <polygon points="16,25 32,25 29,39 19,39" fill={c} />
            <ellipse cx="18" cy="17" rx="5" ry="7" fill="#16a34a" transform="rotate(-22 18 17)" />
            <ellipse cx="30" cy="17" rx="5" ry="7" fill="#22c55e" transform="rotate(22 30 17)" />
            <ellipse cx="24" cy="14" rx="5" ry="8" fill="#4ade80" />
          </>
        );
      case 'outdoor_bench':
        return (
          <>
            <rect x="8" y="15" width="32" height="8" rx="1.5" fill={c} />
            <rect x="6" y="25" width="36" height="5" rx="1.5" fill={c} filter="brightness(1.1)" />
            <rect x="10" y="30" width="3" height="9" fill={dark} />
            <rect x="35" y="30" width="3" height="9" fill={dark} />
          </>
        );
      case 'sun_lounger':
        return (
          <>
            <line x1="8" y1="29" x2="36" y2="29" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="34" y1="29" x2="40" y2="17" stroke={c} strokeWidth="4.5" strokeLinecap="round" />
            <line x1="12" y1="30" x2="10" y2="38" stroke={light} strokeWidth="2.5" />
            <line x1="34" y1="30" x2="36" y2="38" stroke={light} strokeWidth="2.5" />
          </>
        );
      case 'garden_arch':
        return (
          <>
            <path d="M11 40 L11 20 C11 10 37 10 37 20 L37 40" fill="none" stroke={c} strokeWidth="4" />
            <circle cx="16" cy="14" r="3" fill="#22c55e" />
            <circle cx="24" cy="11" r="3.5" fill="#fb7185" />
            <circle cx="32" cy="14" r="3" fill="#22c55e" />
          </>
        );
      case 'bbq_grill':
        return (
          <>
            <path d="M12 20 L36 20 C36 29 31 32 24 32 C17 32 12 29 12 20 Z" fill={c} />
            <path d="M13 18 C15 11 33 11 35 18 Z" fill={c} filter="brightness(1.18)" />
            <line x1="17" y1="31" x2="14" y2="40" stroke="#94a3b8" strokeWidth="2.2" />
            <line x1="31" y1="31" x2="34" y2="40" stroke="#94a3b8" strokeWidth="2.2" />
          </>
        );
      case 'garden_fountain':
        return (
          <>
            <ellipse cx="24" cy="35" rx="16" ry="5" fill="#94a3b8" />
            <ellipse cx="24" cy="34" rx="13" ry="3.5" fill="#38bdf8" />
            <rect x="21" y="18" width="6" height="16" fill="#cbd5e1" />
            <ellipse cx="24" cy="21" rx="9" ry="3" fill="#cbd5e1" />
            <path d="M24 10 C19 13 17 17 17 20 M24 10 C29 13 31 17 31 20" fill="none" stroke="#7dd3fc" strokeWidth="1.8" />
          </>
        );
      case 'golden_trophy':
        return (
          <>
            <path d="M15 11 L33 11 L30 24 C29 27 19 27 18 24 Z" fill="#facc15" />
            <rect x="22" y="26" width="4" height="7" fill="#eab308" />
            <rect x="16" y="33" width="16" height="5" rx="1" fill={dark} />
          </>
        );
      case 'outdoor_pool':
        return (
          <>
            <rect x="5" y="12" width="38" height="24" rx="4" fill="#e2e8f0" />
            <rect x="8" y="15" width="32" height="18" rx="2.5" fill={c} />
            <circle cx="17" cy="24" r="4" fill="none" stroke="#fb7185" strokeWidth="2.5" />
            <path d="M26 21 Q30 19 34 21 M25 27 Q30 25 35 27" fill="none" stroke="#fff" strokeOpacity="0.6" strokeWidth="1.4" />
          </>
        );
      case 'patio_table':
        return (
          <>
            <polygon points="24,7 7,19 41,19" fill={c} />
            <line x1="24" y1="19" x2="24" y2="39" stroke={wood} strokeWidth="2.5" />
            <rect x="12" y="27" width="24" height="3.5" rx="1" fill={wood} />
            <rect x="17" y="38" width="14" height="2.5" rx="1" fill={dark} />
          </>
        );
      case 'column_wood':
      case 'column_brick':
      case 'column_classic':
        return (
          <>
            <rect x="14" y="7" width="20" height="5" rx="1" fill={c} filter="brightness(0.85)" />
            <rect x="19" y="12" width="10" height="24" fill={c} />
            <rect x="14" y="36" width="20" height="5" rx="1" fill={c} filter="brightness(0.85)" />
          </>
        );
      case 'fence_wood':
      case 'fence_corner':
        return (
          <>
            {[8, 17, 26, 35].map((x) => (
              <path key={x} d={`M${x} 40 L${x} 14 L${x + 3} 10 L${x + 6} 14 L${x + 6} 40 Z`} fill={c} />
            ))}
            <rect x="5" y="19" width="38" height="3.5" rx="1" fill={c} filter="brightness(0.8)" />
            <rect x="5" y="31" width="38" height="3.5" rx="1" fill={c} filter="brightness(0.8)" />
          </>
        );
      case 'fence_gate':
        return (
          <>
            <rect x="6" y="10" width="5" height="30" rx="1" fill={c} />
            <rect x="37" y="10" width="5" height="30" rx="1" fill={c} />
            <path d="M11 16 L24 20 L24 38 L11 36 Z" fill={c} filter="brightness(1.15)" />
            <rect x="4" y="8" width="40" height="3" rx="1" fill={c} filter="brightness(0.8)" />
          </>
        );
      case 'mailbox':
        return (
          <>
            <rect x="22" y="24" width="4" height="17" fill={wood} />
            <path d="M12 26 L12 16 C12 9 36 9 36 16 L36 26 Z" fill={c} />
            <rect x="15" y="15" width="10" height="9" rx="1" fill="#fff" fillOpacity="0.35" />
            <rect x="34" y="8" width="2.5" height="12" fill="#dc2626" />
            <rect x="36" y="8" width="5" height="4" fill="#dc2626" />
          </>
        );
      case 'trash_container':
        return (
          <>
            <rect x="7" y="16" width="34" height="20" rx="3" fill={c} />
            <rect x="5" y="12" width="38" height="5" rx="1.5" fill={c} filter="brightness(0.8)" />
            <rect x="17" y="21" width="14" height="2.5" rx="1" fill="#fff" fillOpacity="0.4" />
            <circle cx="12" cy="38" r="3" fill={dark} />
            <circle cx="36" cy="38" r="3" fill={dark} />
          </>
        );
      case 'garden_tree':
        return (
          <>
            <rect x="15" y="35" width="18" height="6" rx="1" fill={wood} />
            <rect x="22" y="22" width="4" height="14" fill="#6b4a2f" />
            <circle cx="24" cy="16" r="10" fill={c} />
            <circle cx="16" cy="21" r="6" fill={c} filter="brightness(0.9)" />
            <circle cx="32" cy="21" r="6" fill={c} filter="brightness(1.1)" />
          </>
        );
      case 'garden_lamp':
        return (
          <>
            <rect x="22.5" y="16" width="3" height="24" fill={c} />
            <rect x="19" y="39" width="10" height="3" rx="1" fill={c} />
            <path d="M18 9 L30 9 L28 17 L20 17 Z" fill="#fde68a" />
            <path d="M17 9 L24 4 L31 9 Z" fill={c} />
          </>
        );
      default:
        return (
          <>
            <rect x="10" y="14" width="28" height="22" rx="4" fill={c} />
            <rect x="14" y="18" width="20" height="6" rx="2" fill="#fff" fillOpacity="0.25" />
          </>
        );
    }
  };

  return (
    <svg
      viewBox="0 0 48 48"
      className={className}
      aria-hidden="true"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
    >
      {renderShape()}
    </svg>
  );
};
