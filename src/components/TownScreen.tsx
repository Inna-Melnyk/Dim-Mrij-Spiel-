import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ChevronDown,
  ChevronRight,
  Flower2,
  Hammer,
  Home,
  Lamp,
  Leaf,
  LucideIcon,
  Maximize,
  Minimize,
  Pencil,
  Play,
  Plus,
  RotateCw,
  Settings,
  Shrub,
  Sofa,
  Split,
  Trash2,
  TreeDeciduous,
  TreePine,
  Truck,
  Undo2,
  UserPlus,
  Users,
  X,
} from 'lucide-react';
import { useFullscreen } from '../hooks/useFullscreen';
import { isTownSpotFree, NEW_FAMILY_MONEY, TOWN_DECOR_KINDS, TOWN_DECOR_LIMIT, TOWN_LOTS, TownLotDef } from '../data/town';
import { FEAST_FROM, feastRuns, invitationNow, visitProblem } from '../engine/neighbours';
import { holidayOn } from '../engine/seasons';
import { familyFunds, homeOffer, householdHouse, houseOnLot, householdSims, houseLook, isGrownUp, lotOwner, townDecor } from '../engine/town';
import { setSeason } from '../three/season';
import { TownMap } from '../three/townMap';
import { TownLotView } from '../three/townScene';
import { GameState, Household, SimCharacter, TownDecor, TownDecorKind } from '../types/game';
import { FamilyDraft, FamilyEditor } from './FamilyEditor';
import { SplitDialog } from './HousingDialog';
import { SimPortrait, usePortrait } from '../ui/hud/SimPortrait';

type TownMode = 'play' | 'build' | 'move' | 'edit';
type Tool = TownDecorKind | 'trash' | null;

interface Props {
  state: GameState;
  onPlay: (householdId: string, build?: boolean) => void;
  onVisit: (friendId: string) => void;
  onChangeDecor: (decor: TownDecor[]) => void;
  /** Moves a family into a free home, or to the reserve (null) */
  onMove: (householdId: string, lotId: string | null) => void;
  /** A new family, moved straight into a home when one was chosen */
  onCreate: (draft: FamilyDraft, lotId: string | null) => void;
  onUpdateFamily: (householdId: string, draft: FamilyDraft) => void;
  onRemoveFamily: (householdId: string) => void;
  onClearLot: (lotId: string) => void;
  onSplit: (householdId: string, leaving: string[], share: number) => void;
  /** A family that has just moved out and looks for a home */
  seeker?: string | null;
  onOpenSettings: () => void;
}

const DECOR_ICON: Record<TownDecorKind, LucideIcon> = {
  tree: TreeDeciduous,
  autumn: Leaf,
  pine: TreePine,
  bush: Shrub,
  flowers: Flower2,
  bench: Sofa,
  lamp: Lamp,
};

const MODES: Array<{ id: TownMode; icon: LucideIcon; label: string }> = [
  { id: 'play', icon: Play, label: 'Грати' },
  { id: 'build', icon: Hammer, label: 'Будівництво' },
  { id: 'move', icon: Truck, label: 'Переселити' },
  { id: 'edit', icon: Pencil, label: 'Редагувати' },
];

const PHOTO_SKIES = [
  'linear-gradient(#8fd0ea,#d7efd0)',
  'linear-gradient(#f7d9a0,#f3efe0)',
  'linear-gradient(#f3b9b0,#fbe9e2)',
  'linear-gradient(#a9c8ec,#e4ecf5)',
  'linear-gradient(#c9b8ea,#efe8f8)',
  'linear-gradient(#a8dcc4,#eaf6ee)',
];

const SUBTITLE: Record<TownMode, string> = {
  play: 'Місто твоїх мрій',
  build: 'Прикрашаємо місто',
  move: 'Оберіть родину і новий дім',
  edit: 'Змінюємо родини',
};

const money = (n: number) => `§${Math.round(n).toLocaleString('uk-UA')}`;

const Face: React.FC<{ sim: SimCharacter; size: number; left: number }> = ({ sim, size, left }) => {
  const url = usePortrait(sim.appearance);
  return url ? (
    <img
      src={url}
      alt=""
      draggable={false}
      className="absolute bottom-0 max-w-none"
      style={{ width: size, height: size, left }}
    />
  ) : null;
};

/** Everyone in the family on one photo, shoulder to shoulder */
const FamilyPhoto: React.FC<{ sims: SimCharacter[]; w: number; h: number; sky: string }> = ({ sims, w, h, sky }) => {
  const shown = sims.slice(0, 6);
  const size = shown.length > 1 ? Math.min(h * 0.98, w * (shown.length > 3 ? 0.5 : 0.68)) : h;
  const step = shown.length > 1 ? (w - size) / (shown.length - 1) : 0;
  return (
    <span className="relative block overflow-hidden rounded-xl shrink-0" style={{ width: w, height: h, background: sky }}>
      {shown.map((s, i) => (
        <Face key={s.id} sim={s} size={size} left={shown.length > 1 ? i * step : (w - size) / 2} />
      ))}
    </span>
  );
};

const RoundButton: React.FC<{ label: string; icon: LucideIcon; onClick: () => void }> = ({ label, icon: Icon, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="town-panel hud-press w-12 h-12 rounded-full flex items-center justify-center text-[#1f4f86] cursor-pointer"
  >
    <Icon className="w-[22px] h-[22px]" strokeWidth={2.2} />
  </button>
);

const BigButton: React.FC<{
  icon: LucideIcon;
  label: string;
  onClick: () => void;
  color?: string;
  filled?: boolean;
  disabled?: boolean;
}> = ({ icon: Icon, label, onClick, color = '#1d9a52', filled, disabled }) => (
  <button
    type="button"
    onClick={onClick}
    disabled={disabled}
    className="hud-press flex-1 min-w-0 h-11 px-3 rounded-[14px] text-sm font-extrabold flex items-center justify-center gap-1.5 cursor-pointer disabled:opacity-50"
    style={{ background: color, color: color === '#f5b301' ? '#3b2a00' : '#fff' }}
  >
    <Icon className="w-4 h-4 shrink-0" strokeWidth={2.4} fill={filled ? 'currentColor' : 'none'} />
    <span className="truncate">{label}</span>
  </button>
);

const ToolButton: React.FC<{ icon: LucideIcon; label: string; onClick: () => void }> = ({ icon: Icon, label, onClick }) => (
  <button
    type="button"
    onClick={onClick}
    aria-label={label}
    title={label}
    className="town-tool hud-press shrink-0 w-11 h-11 rounded-[14px] flex items-center justify-center cursor-pointer"
  >
    <Icon className="w-5 h-5" strokeWidth={2.2} />
  </button>
);

/** What moving costs a family, line by line */
const MoveSum: React.FC<{ family: Household; funds: { cash: number; home: number }; price: number; onMove: () => void }> = ({
  family,
  funds,
  price,
  onMove,
}) => {
  const left = funds.cash + funds.home - price;
  const row = (label: string, value: string, strong = false) => (
    <p
      className={`flex justify-between text-[13px] ${strong ? 'font-extrabold text-slate-900' : 'font-semibold text-slate-600'}`}
    >
      <span>{label}</span>
      <span>{value}</span>
    </p>
  );
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-sm font-extrabold">Родина {family.name}</p>
      {row('Має грошей', money(funds.cash))}
      {funds.home > 0 && row('Продаж старого дому', `+ ${money(funds.home)}`)}
      {row('Ціна', `− ${money(price)}`)}
      <hr className="my-1.5 border-slate-300" />
      {left >= 0 ? row('Залишиться', money(left), true) : row('Не вистачає', money(-left), true)}
      <div className="mt-3 flex">
        <BigButton icon={Truck} label={family.lotId ? 'Переїхати сюди' : 'Оселитися тут'} disabled={left < 0} onClick={onMove} />
      </div>
    </div>
  );
};

/** The town: the first screen of the game, from which every family is played */
export const TownScreen: React.FC<Props> = ({
  state,
  onPlay,
  onVisit,
  onChangeDecor,
  onMove,
  onCreate,
  onUpdateFamily,
  onRemoveFamily,
  onClearLot,
  onSplit,
  seeker,
  onOpenSettings,
}) => {
  const full = useFullscreen();
  const town = state.town!;
  const hostRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<TownMap | null>(null);
  const pinRefs = useRef(new Map<string, HTMLElement>());
  const [narrow, setNarrow] = useState(() => window.innerWidth < 700);
  const [mode, setMode] = useState<TownMode>(seeker ? 'move' : 'play');
  const [panelOpen, setPanelOpen] = useState(true);
  const [openFamily, setOpenFamily] = useState(seeker ?? town.activeId);
  const [openLot, setOpenLot] = useState<string | null>(null);
  /** Open family editor: an existing family, or a new one with the home chosen for it */
  const [editing, setEditing] = useState<{ id?: string; lotId?: string } | null>(null);
  const [splitting, setSplitting] = useState<string | null>(null);
  const [removing, setRemoving] = useState<string | null>(null);
  const [tool, setTool] = useState<Tool>(null);
  const [picked, setPicked] = useState<string | null>(null);
  const [undo, setUndo] = useState<TownDecor[][]>([]);
  const [hint, setHint] = useState<string | null>(null);

  const feast = invitationNow(state);
  const holiday = holidayOn(state.day);
  const decor = townDecor(state);
  const lots = useMemo(
    () =>
      TOWN_LOTS.map((lot) => {
        const owner = lotOwner(town, lot.id);
        const friend = lot.friendId ? state.friends.find((f) => f.id === lot.friendId) : undefined;
        const offer = homeOffer(town, lot);
        return { lot, owner, friend, offer, look: houseLook(houseOnLot(state, lot)) };
      }),
    [state, town]
  );

  const looksKey = JSON.stringify(lots.map((l) => l.look));

  const live = { mode, tool, decor, picked, undo };
  const liveRef = useRef(live);
  liveRef.current = live;
  const dayRef = useRef(state.day);

  const say = useCallback((text: string) => {
    setHint(text);
    window.setTimeout(() => setHint((h) => (h === text ? null : h)), 2200);
  }, []);

  const change = (next: TownDecor[]) => {
    setUndo((u) => [...u.slice(-29), liveRef.current.decor]);
    onChangeDecor(next);
  };
  const changeRef = useRef(change);
  changeRef.current = change;

  const placePins = useCallback(() => {
    const map = mapRef.current;
    if (!map) return;
    for (const lot of TOWN_LOTS) {
      const el = pinRefs.current.get(lot.id);
      if (!el) continue;
      const at = map.project(lot.x, Number(el.dataset.height), lot.z);
      el.style.visibility = at ? 'visible' : 'hidden';
      if (at) el.style.transform = `translate(${at.x}px, ${at.y}px) translate(-50%, -100%)`;
    }
  }, []);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    setSeason(dayRef.current, false);
    const map = new TownMap(host, {
      onView: placePins,
      canDrag: () => liveRef.current.mode === 'build' && liveRef.current.tool === null,
      onDrag: (id, x, z) => isTownSpotFree(x, z, liveRef.current.decor, id),
      onDrop: (id, x, z) => {
        const { decor: items } = liveRef.current;
        const ok = isTownSpotFree(x, z, items, id);
        if (ok) {
          changeRef.current(items.map((d) => (d.id === id ? { ...d, x, z } : d)));
        } else {
          map.setDecor(items);
          say('Тут не можна поставити');
        }
        setPicked(id);
        const back = items.find((d) => d.id === id);
        map.setMarker(ok ? { x, z } : (back ?? null));
      },
      onTap: (x, z, id, px, py) => {
        const { mode: m, tool: t, decor: items } = liveRef.current;
        if (m !== 'build') {
          // Fingers go through the signs to the map, so that they never get in the way of moving it
          const sign = [...pinRefs.current].reverse().find(([, el]) => {
            const r = el.getBoundingClientRect();
            return el.style.visibility !== 'hidden' && px >= r.left && px <= r.right && py >= r.top && py <= r.bottom;
          });
          if (sign) return sign[1].click();
          setOpenLot(null);
          return;
        }
        if (t === 'trash') {
          if (id) changeRef.current(items.filter((d) => d.id !== id));
          return;
        }
        if (t === null) {
          setPicked(id);
          return;
        }
        if (items.length >= TOWN_DECOR_LIMIT) {
          say('Місто вже повне: спершу щось приберіть');
        } else if (!isTownSpotFree(x, z, items)) {
          say('Тут не можна поставити');
        } else {
          const plant = t === 'tree' || t === 'autumn' || t === 'pine';
          changeRef.current([
            ...items,
            {
              id: `t${Date.now().toString(36)}${items.length}`,
              kind: t,
              x,
              z,
              ...(plant ? { size: 0.7 + Math.random() * 0.3 } : {}),
            },
          ]);
        }
      },
    });
    mapRef.current = map;
    const onResize = () => setNarrow(window.innerWidth < 700);
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('resize', onResize);
      mapRef.current = null;
      map.dispose();
    };
  }, [placePins, say]);

  useEffect(() => {
    const views: TownLotView[] = lots.map(({ lot, look }) => ({ lot, look }));
    mapRef.current?.setLots(views);
    // `looksKey` stands for everything of `lots` the map shows
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [looksKey]);

  useEffect(() => mapRef.current?.setDecor(decor), [decor]);

  useEffect(() => {
    const item = mode === 'build' && picked ? decor.find((d) => d.id === picked) : undefined;
    mapRef.current?.setMarker(item ?? null);
  }, [mode, picked, decor]);

  const panelShown = mode !== 'build' && panelOpen;
  useEffect(() => {
    mapRef.current?.setShift(panelShown && !narrow ? 165 : 0, panelShown && narrow ? 130 : 0);
    placePins();
  }, [panelShown, narrow, placePins]);
  useEffect(placePins);

  const switchMode = (next: TownMode) => {
    setMode(next);
    setTool(null);
    setPicked(null);
    setUndo([]);
    setOpenLot(null);
    setRemoving(null);
    setPanelOpen(true);
  };

  // On a phone the list is short: the open family has to be in sight
  const openCard = useCallback((el: HTMLElement | null) => el?.scrollIntoView({ block: 'nearest' }), []);

  const pickedItem = decor.find((d) => d.id === picked);
  const pickedKind = pickedItem && TOWN_DECOR_KINDS.find((k) => k.id === pickedItem.kind);
  // A family that has just been created is the one the player wants to go on with
  const familyCount = useRef(town.households.length);
  useEffect(() => {
    if (town.households.length > familyCount.current) setOpenFamily(town.households[town.households.length - 1].id);
    familyCount.current = town.households.length;
  }, [town.households]);

  const lotOpen = lots.find((l) => l.lot.id === openLot);
  const chosen = town.households.find((h) => h.id === openFamily) ?? town.households[0];
  const homeless = town.households.filter((h) => !h.lotId);
  const splitFrom = town.households.find((h) => h.id === splitting);
  const editedFamily = editing?.id ? town.households.find((h) => h.id === editing.id) : undefined;

  const tapLot = (lot: TownLotDef, owner?: Household) => {
    if (owner) {
      setOpenFamily(owner.id);
      setPanelOpen(true);
      setOpenLot(null);
      setRemoving(null);
    } else setOpenLot(lot.id);
  };

  return (
    <div className="absolute inset-0 overflow-hidden text-slate-900 select-none">
      <div ref={hostRef} className="absolute inset-0" />

      {/* Pins */}
      {mode !== 'build' &&
        lots.map(({ lot, owner, friend, offer, look }) => {
          const people = owner ? householdSims(state, owner) : friend ? [friend] : null;
          const playing = owner?.id === town.activeId;
          const label = owner ? (householdHouse(state, owner)?.name ?? owner.name) : offer ? money(offer.price) : null;
          return (
            <button
              key={lot.id}
              type="button"
              ref={(el) => {
                if (el) pinRefs.current.set(lot.id, el);
                else pinRefs.current.delete(lot.id);
              }}
              data-height={look ? 6 : 1.2}
              onClick={() => tapLot(lot, owner)}
              aria-label={owner ? `Родина ${owner.name}` : lot.name}
              className="absolute left-0 top-0 z-10 flex flex-col items-center cursor-pointer pointer-coarse:pointer-events-none"
              style={{ visibility: 'hidden', opacity: mode === 'move' && friend ? 0.55 : 1 }}
            >
              {label && (
                <span className="mb-1 px-2 py-0.5 rounded-full bg-[#101b1a]/90 text-[11px] font-extrabold text-white whitespace-nowrap max-w-[150px] truncate">
                  {label}
                </span>
              )}
              <span
                className={`relative flex items-center justify-center rounded-full bg-white shadow-xl p-1 ${
                  playing ? 'ring-4 ring-emerald-400' : openLot === lot.id ? 'ring-4 ring-sky-400' : ''
                }`}
              >
                {friend && feast?.friend.id === friend.id && (
                  <span className="absolute -top-2.5 -right-2.5 w-7 h-7 rounded-full bg-amber-300 shadow flex items-center justify-center text-[15px]" aria-label="Тут свято">
                    {feast.invite.icon}
                  </span>
                )}
                {people ? (
                  <span className="flex -space-x-3">
                    {people.slice(0, 3).map((p) => (
                      <SimPortrait key={p.id} appearance={p.appearance} name={p.name} size={36} />
                    ))}
                  </span>
                ) : (
                  <span
                    className="w-9 h-9 rounded-full flex items-center justify-center text-white"
                    style={{ background: offer?.house ? '#3f6fa8' : '#8fa9c9' }}
                  >
                    {offer?.house ? <Home className="w-5 h-5" strokeWidth={2.5} /> : <Plus className="w-5 h-5" strokeWidth={3} />}
                  </span>
                )}
              </span>
              <span className="-mt-[3px] w-0 h-0 border-x-[7px] border-x-transparent border-t-[11px] border-t-white" />
            </button>
          );
        })}

      {/* Name of the town */}
      <header
        className={`absolute top-4 z-10 text-white pointer-events-none town-title ${narrow ? 'left-4' : 'inset-x-0 text-center'}`}
      >
        <h1 className={`leading-none font-black ${narrow ? 'text-[32px]' : 'text-[44px]'}`}>{town.name}</h1>
        <p className="mt-1.5 text-sm font-bold">{mode !== 'build' && mode !== 'move' && holiday ? `${holiday.icon} Сьогодні ${holiday.name}` : SUBTITLE[mode]}</p>
      </header>

      <div className="absolute top-3 right-3 z-20 flex gap-2">
        {mode !== 'build' && !panelOpen && <RoundButton label="Мої сім’ї" icon={Users} onClick={() => setPanelOpen(true)} />}
        {full.can && !narrow && <RoundButton label={full.on ? 'Вийти з повного екрана' : 'На весь екран'} icon={full.on ? Minimize : Maximize} onClick={full.toggle} />}
        <RoundButton label="Налаштування" icon={Settings} onClick={onOpenSettings} />
      </div>

      {/* Families */}
      {panelShown && (
        <aside
          className="town-families town-panel hud-pop absolute z-20 flex flex-col rounded-3xl overflow-hidden"
          style={
            narrow
              ? { left: 10, right: 10, bottom: 88, maxHeight: '48vh' }
              : { right: 14, top: 72, width: 326, maxHeight: 'calc(100vh - 160px)' }
          }
        >
          <div className="flex items-center pl-[18px] pr-3.5 pt-3 pb-2">
            <h2 className="flex-1 text-lg font-extrabold text-[#1f4f86]">Мої сім’ї</h2>
            <button
              type="button"
              aria-label="Згорнути"
              onClick={() => setPanelOpen(false)}
              className="hud-press w-10 h-10 rounded-full bg-[#1f4f86]/10 text-[#1f4f86] flex items-center justify-center cursor-pointer"
            >
              {narrow ? <ChevronDown className="w-5 h-5" /> : <ChevronRight className="w-5 h-5" />}
            </button>
          </div>
          <div
            className="flex-1 min-h-0 overflow-y-auto thin-scroll flex flex-col gap-2 px-2.5 pb-2.5"
            style={{ touchAction: 'pan-y' }}
          >
            {town.households.map((h, i) => {
              const sims = householdSims(state, h);
              const house = householdHouse(state, h);
              const sky = PHOTO_SKIES[i % PHOTO_SKIES.length];
              const cash = h.parked?.money ?? state.money;
              const where = <span className={house ? 'text-slate-600' : 'text-amber-700'}>{house?.name ?? 'Ще без дому'}</span>;
              if (h !== chosen)
                return (
                  <button
                    key={h.id}
                    type="button"
                    onClick={() => {
                      setOpenFamily(h.id);
                      setRemoving(null);
                    }}
                    className="flex items-center gap-2.5 p-1.5 rounded-2xl bg-white/70 text-left cursor-pointer"
                  >
                    <FamilyPhoto sims={sims} w={58} h={52} sky={sky} />
                    <span className="flex-1 min-w-0">
                      <span className="block text-sm font-extrabold leading-tight truncate">{h.name}</span>
                      <span className="block text-xs font-bold truncate">{where}</span>
                    </span>
                    <span className="pr-2 text-[13px] font-extrabold text-green-700">{money(cash)}</span>
                  </button>
                );
              return (
                <section key={h.id} ref={openCard} className="rounded-[18px] bg-white p-2 shadow-[0_2px_10px_rgba(20,50,60,.14)]">
                  <div className="flex items-center gap-3">
                    <FamilyPhoto sims={sims} w={104} h={80} sky={sky} />
                    <div className="flex-1 min-w-0">
                      <h3 className="text-[15px] font-extrabold leading-tight truncate">Родина {h.name}</h3>
                      <p className="mt-0.5 text-xs font-bold truncate">{where}</p>
                      <p className="mt-0.5 text-[15px] font-extrabold text-green-700">{money(cash)}</p>
                    </div>
                  </div>
                  {mode === 'play' && (
                    <div className="mt-2 flex gap-2">
                      {house ? (
                        <>
                          <BigButton icon={Play} filled label="Грати" onClick={() => onPlay(h.id)} />
                          <ToolButton icon={Hammer} label="Будувати дім" onClick={() => onPlay(h.id, true)} />
                        </>
                      ) : (
                        <BigButton icon={Home} label="Обрати дім" color="#f5b301" onClick={() => switchMode('move')} />
                      )}
                      <ToolButton icon={Pencil} label="Редагувати родину" onClick={() => setEditing({ id: h.id })} />
                      {house && <ToolButton icon={Truck} label="Переселити родину" onClick={() => switchMode('move')} />}
                    </div>
                  )}
                  {mode === 'move' && (
                    <>
                      <p className="mt-2 px-1 text-[13px] font-semibold text-slate-600">
                        Торкніться вільного дому або ділянки на карті.
                        {house && ` За свій дім родина отримає ${money(familyFunds(state, h).home)}.`}
                      </p>
                      {house && (
                        <div className="mt-2 flex">
                          <BigButton
                            icon={Truck}
                            label="Виселити без нового дому"
                            color="#c2620c"
                            onClick={() => onMove(h.id, null)}
                          />
                        </div>
                      )}
                    </>
                  )}
                  {mode === 'edit' && (
                    <div className="mt-2 flex gap-2">
                      {removing === h.id ? (
                        <>
                          <BigButton
                            icon={Trash2}
                            label="Видалити назавжди"
                            color="#be123c"
                            onClick={() => {
                              setRemoving(null);
                              onRemoveFamily(h.id);
                            }}
                          />
                          <ToolButton icon={X} label="Не видаляти" onClick={() => setRemoving(null)} />
                        </>
                      ) : (
                        <>
                          <BigButton icon={Pencil} label="Редагувати" onClick={() => setEditing({ id: h.id })} />
                          {sims.filter(isGrownUp).length > 1 && (
                            <ToolButton icon={Split} label="Роз’їхатися" onClick={() => setSplitting(h.id)} />
                          )}
                          {town.households.length > 1 && (
                            <ToolButton icon={Trash2} label="Видалити родину" onClick={() => setRemoving(h.id)} />
                          )}
                        </>
                      )}
                    </div>
                  )}
                </section>
              );
            })}
          </div>
          {mode !== 'move' && (
            <button
              type="button"
              onClick={() => setEditing({})}
              className="hud-press mx-2.5 mb-2.5 h-12 shrink-0 rounded-2xl bg-white text-[#1f4f86] text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer"
            >
              <UserPlus className="w-5 h-5" />
              Нова сім’я
            </button>
          )}
        </aside>
      )}

      {/* A lot nobody of the player's lives on */}
      {mode !== 'build' && lotOpen && (
        <aside
          className="town-panel hud-pop absolute z-30 rounded-3xl p-4"
          style={narrow ? { left: 10, right: 10, bottom: 88 } : { left: 14, bottom: 84, width: 320 }}
        >
          <div className="flex items-start gap-3">
            {lotOpen.friend && <SimPortrait appearance={lotOpen.friend.appearance} name={lotOpen.friend.name} size={56} />}
            <div className="flex-1 min-w-0">
              <h3 className="text-base font-extrabold leading-tight">{lotOpen.friend?.name ?? lotOpen.lot.name}</h3>
              <p className="mt-0.5 text-[13px] text-slate-600">
                {lotOpen.friend?.tagline ??
                  (town.vacant?.[lotOpen.lot.id]
                    ? 'Дім стоїть порожній після переїзду, з меблями'
                    : (lotOpen.lot.about ?? 'Порожня ділянка для власного дому'))}
              </p>
              {lotOpen.offer && <p className="mt-1 text-[15px] font-extrabold text-green-700">{money(lotOpen.offer.price)}</p>}
              {lotOpen.friend && (
                <p className="mt-1 text-[13px] font-bold text-[#1f4f86]">Дружба {Math.round(lotOpen.friend.friendship)}</p>
              )}
              {lotOpen.friend && feast?.friend.id === lotOpen.friend.id && (
                <p className="mt-1 text-[13px] font-bold text-rose-700">
                  {feast.invite.icon} {feast.invite.name}: гостей чекають о {FEAST_FROM}:00
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Закрити"
              onClick={() => setOpenLot(null)}
              className="hud-press w-10 h-10 -mt-1 -mr-1 rounded-full flex items-center justify-center text-slate-500 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
          {lotOpen.offer && mode === 'move' && (
            <MoveSum
              family={chosen}
              funds={familyFunds(state, chosen)}
              price={lotOpen.offer.price}
              onMove={() => {
                onMove(chosen.id, lotOpen.lot.id);
                switchMode('play');
              }}
            />
          )}
          {lotOpen.offer && mode !== 'move' && (
            <div className="mt-3 flex flex-col gap-2">
              {homeless.map((h) => {
                const short = lotOpen.offer!.price - familyFunds(state, h).cash;
                return (
                  <div key={h.id} className="flex">
                    <BigButton
                      icon={Home}
                      label={short > 0 ? `${h.name}: не вистачає ${money(short)}` : `Оселити: ${h.name}`}
                      color="#f5b301"
                      disabled={short > 0}
                      onClick={() => {
                        onMove(h.id, lotOpen.lot.id);
                        setOpenFamily(h.id);
                        setOpenLot(null);
                      }}
                    />
                  </div>
                );
              })}
              <div className="flex gap-2">
                <BigButton
                  icon={UserPlus}
                  label={
                    lotOpen.offer.price > NEW_FAMILY_MONEY ? `Нова сім’я має лише ${money(NEW_FAMILY_MONEY)}` : 'Нова сім’я сюди'
                  }
                  disabled={lotOpen.offer.price > NEW_FAMILY_MONEY}
                  onClick={() => setEditing({ lotId: lotOpen.lot.id })}
                />
                {lotOpen.lot.kind === 'empty' && lotOpen.offer.house && (
                  <ToolButton
                    icon={Trash2}
                    label="Знести дім"
                    onClick={() => {
                      onClearLot(lotOpen.lot.id);
                      setOpenLot(null);
                    }}
                  />
                )}
              </div>
            </div>
          )}
          {lotOpen.friend && mode !== 'move' && (
            <button
              type="button"
              disabled={Boolean(visitProblem(state))}
              onClick={() => onVisit(lotOpen.friend!.id)}
              className="hud-press mt-3 w-full h-11 rounded-[14px] bg-[#1d9a52] text-white text-sm font-extrabold cursor-pointer disabled:bg-slate-300 disabled:text-slate-600 disabled:cursor-default"
            >
              {visitProblem(state) ?? (feast?.friend.id === lotOpen.friend.id && feastRuns(state) ? 'Піти на свято' : 'Піти в гості')}
            </button>
          )}
        </aside>
      )}

      {hint && (
        <p
          role="status"
          className="hud-pop absolute z-30 left-1/2 -translate-x-1/2 bottom-40 px-4 py-2 rounded-full bg-[#101b1a]/92 text-white text-[13px] font-bold whitespace-nowrap"
        >
          {hint}
        </p>
      )}

      {/* Bottom bar: modes, or the things to set out */}
      <nav
        className="town-panel absolute z-20 bottom-3 left-1/2 -translate-x-1/2 rounded-[20px] p-1.5 flex flex-wrap items-center justify-center gap-1 max-w-[calc(100vw-20px)]"
        style={
          narrow
            ? { width: mode === 'build' ? 'calc(100vw - 20px)' : 'max-content' }
            : { flexWrap: 'nowrap', width: 'max-content' }
        }
      >
        {mode !== 'build' ? (
          MODES.map(({ id, icon: Icon, label }) => (
            <button
              key={id}
              type="button"
              aria-pressed={mode === id}
              onClick={() => switchMode(id)}
              className={`hud-press rounded-[14px] font-extrabold flex items-center justify-center cursor-pointer ${
                narrow ? 'h-[52px] w-[84px] flex-col gap-0.5 text-[11px]' : 'h-11 px-4 gap-2 text-sm'
              } ${mode === id ? 'bg-[#1d9a52] text-white' : 'text-[#1f4f86]'}`}
            >
              <Icon className="w-[18px] h-[18px]" strokeWidth={2.4} />
              {label}
            </button>
          ))
        ) : (
          <>
            <div className={`flex items-center gap-1 ${narrow ? 'w-full' : ''}`}>
              {TOWN_DECOR_KINDS.map(({ id, label }) => {
                const Icon = DECOR_ICON[id];
                const on = tool === id;
                return (
                  <button
                    key={id}
                    type="button"
                    aria-pressed={on}
                    onClick={() => {
                      setTool(on ? null : id);
                      setPicked(null);
                    }}
                    className={`hud-press ${narrow ? 'flex-1 min-w-0' : 'w-[58px]'} h-[52px] rounded-[14px] flex flex-col items-center justify-center gap-0.5 text-[11px] font-bold cursor-pointer ${
                      on ? 'bg-[#1d9a52] text-white' : 'text-[#1f4f86]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    {label}
                  </button>
                );
              })}
            </div>
            {!narrow && <span className="w-px h-8 bg-slate-300 mx-0.5 shrink-0" />}
            {pickedItem && pickedKind?.turns && (
              <button
                type="button"
                aria-label="Повернути"
                title="Повернути"
                onClick={() => change(decor.map((d) => (d.id === picked ? { ...d, angle: (d.angle ?? 0) + Math.PI / 4 } : d)))}
                className="town-tool hud-press shrink-0 w-11 h-11 rounded-[14px] flex items-center justify-center cursor-pointer"
              >
                <RotateCw className="w-5 h-5" />
              </button>
            )}
            <button
              type="button"
              aria-label={pickedItem ? 'Прибрати вибране' : 'Прибирати торканням'}
              title={pickedItem ? 'Прибрати вибране' : 'Прибирати торканням'}
              aria-pressed={tool === 'trash'}
              onClick={() => {
                if (pickedItem) {
                  change(decor.filter((d) => d.id !== picked));
                  setPicked(null);
                } else setTool(tool === 'trash' ? null : 'trash');
              }}
              className={`hud-press shrink-0 w-11 h-11 rounded-[14px] flex items-center justify-center cursor-pointer ${
                tool === 'trash' ? 'bg-rose-600 text-white' : 'town-tool'
              }`}
            >
              <Trash2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              aria-label="Скасувати останню зміну"
              title="Скасувати останню зміну"
              disabled={undo.length === 0}
              onClick={() => {
                onChangeDecor(undo[undo.length - 1]);
                setUndo(undo.slice(0, -1));
                setPicked(null);
              }}
              className="town-tool hud-press shrink-0 w-11 h-11 rounded-[14px] flex items-center justify-center cursor-pointer disabled:opacity-40"
            >
              <Undo2 className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => switchMode('play')}
              className="hud-press shrink-0 h-11 px-4 rounded-[14px] bg-[#1d9a52] text-white text-sm font-extrabold cursor-pointer"
            >
              Готово
            </button>
          </>
        )}
      </nav>

      {splitFrom && (
        <SplitDialog
          members={householdSims(state, splitFrom)}
          chosen={[]}
          cash={familyFunds(state, splitFrom).cash}
          onBack={() => setSplitting(null)}
          onConfirm={(leaving, share) => {
            onSplit(splitFrom.id, leaving, share);
            setSplitting(null);
            switchMode('move');
          }}
        />
      )}

      {editing && (
        <FamilyEditor
          key={editing.id ?? 'new'}
          initial={
            editedFamily && {
              name: editedFamily.name,
              sims: householdSims(state, editedFamily),
              relationships: editedFamily.parked?.relationships ?? state.relationships,
            }
          }
          note={editing.id ? undefined : `Родина почне з ${money(NEW_FAMILY_MONEY)}`}
          onCancel={() => setEditing(null)}
          onDone={(draft) => {
            if (editing.id) onUpdateFamily(editing.id, draft);
            else onCreate(draft, editing.lotId ?? null);
            setEditing(null);
            setOpenLot(null);
          }}
        />
      )}
    </div>
  );
};
