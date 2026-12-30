import React, { useState } from 'react';
import { COLLECTIONS, FIND_MAP, FINDS, RARITY } from '../data/finds';
import { PRODUCE } from '../data/produce';
import { MEAL_RECIPES } from '../data/recipes';
import { canLearn } from '../engine/ageRules';
import { ensureSchoolProgress, SCHOOL_PROJECTS } from '../engine/lifecycle';
import { isPupil } from '../engine/school';
import { bagItems, findsHere, inBag, sparesWorth } from '../engine/finds';
import { kgText } from '../engine/lake';
import { cropPrice, produceIn } from '../engine/pantry';
import type { CropTypeId, GameState, SchoolProjectKind, SimCharacter } from '../types/game';
import { FurnitureThumb } from '../ui/build/CatalogTile';

interface Props {
  state: GameState;
  onHomework: (simId: string) => void;
  onProject: (simId: string, kind: SchoolProjectKind) => void;
  onSell: (item: string) => void;
  onSellSpares: () => void;
  onSellCrop: (crop: CropTypeId) => void;
}

/** A pupil's notebook and project: tapped here, they sit down at their desk with it */
const Schoolbag: React.FC<{ sim: SimCharacter; onHomework: () => void; onProject: (kind: SchoolProjectKind) => void }> = ({ sim, onHomework, onProject }) => {
  const [choosing, setChoosing] = useState(false);
  const sc = ensureSchoolProgress(sim);
  const done = Boolean(sc.homeworkReady);
  const project = SCHOOL_PROJECTS.find((p) => p.id === sc.projectKind);
  const ready = Boolean(project) && sc.projectProgress >= 100;
  const row = 'hud-press w-full min-h-[52px] px-2.5 rounded-xl bg-white/8 flex items-center gap-2.5 text-left cursor-pointer disabled:opacity-60 disabled:cursor-default';
  return (
    <section>
      <h3 className="mb-1.5 px-0.5 text-[14px] font-extrabold">🎒 Шкільне: {sim.name.split(' ')[0]}</h3>
      <div className="space-y-1.5">
        <button type="button" disabled={done} onClick={onHomework} className={row}>
          <span className="w-8 text-center text-[22px]" aria-hidden>📘</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-extrabold">Зошит</span>
            <span className="block text-[12px] text-slate-300">{done ? 'Уроки зроблено, здасть у школі' : 'Зробити домашнє завдання'}</span>
          </span>
          {done && <span className="text-emerald-300 font-extrabold" aria-hidden>✓</span>}
        </button>
        <button type="button" disabled={ready} aria-expanded={project ? undefined : choosing} onClick={() => (project ? onProject(project.id) : setChoosing(!choosing))} className={row}>
          <span className="w-8 text-center text-[22px]" aria-hidden>{project?.icon ?? '🧪'}</span>
          <span className="min-w-0 flex-1">
            <span className="block text-[13px] font-extrabold">Проєкт{project ? `: ${project.label}` : ''}</span>
            <span className="block text-[12px] text-slate-300">{ready ? 'Готовий, здасть у школі' : project ? `Зроблено ${sc.projectProgress}% · продовжити` : 'Обрати тему й почати'}</span>
          </span>
        </button>
        {choosing && !project && (
          <div className="grid grid-cols-2 gap-1.5">
            {SCHOOL_PROJECTS.filter((p) => canLearn(sim, p.skill)).map((p) => (
              <button key={p.id} type="button" onClick={() => onProject(p.id)} className="hud-press min-h-[44px] px-2.5 rounded-xl bg-sky-400/20 text-[12px] font-bold text-left cursor-pointer">
                {p.icon} {p.label}
              </button>
            ))}
          </div>
        )}
      </div>
    </section>
  );
};

/** The family's bag and the album of everything it has ever found */
export const CollectionsPage: React.FC<Props> = ({ state, onHomework, onProject, onSell, onSellSpares, onSellCrop }) => {
  const [open, setOpen] = useState<string | null>(null);
  const album = state.album ?? [];
  const spares = sparesWorth(state);
  const count = bagItems(state).reduce((n, d) => n + inBag(state, d.id), 0);
  const crops = produceIn(state);
  const lying = findsHere(state).length;

  return (
    <div className="space-y-4">
      {state.sims.filter(isPupil).map((s) => (
        <Schoolbag key={s.id} sim={s} onHomework={() => onHomework(s.id)} onProject={(kind) => onProject(s.id, kind)} />
      ))}
      <div className="rounded-xl bg-white/5 p-3">
        <div className="text-[14px] font-extrabold">{count ? `Знахідок у сумці: ${count}` : 'Знахідок у сумці немає'}</div>
        <p className="mt-0.5 text-[12px] leading-snug text-slate-300">
          {lying
            ? `Зараз надворі є що шукати: ${lying}. Торкніться горбочка землі, метелика чи знахідки на землі.`
            : 'Нові знахідки з’являються надворі вранці та після обіду.'}
        </p>
        {spares > 0 && (
          <button type="button" onClick={onSellSpares} className="hud-press mt-2.5 w-full h-11 rounded-xl bg-emerald-500 text-slate-950 text-[14px] font-extrabold cursor-pointer">
            Продати зайві · +§{spares}
          </button>
        )}
      </div>
      <section>
        <h3 className="px-0.5 text-[14px] font-extrabold">🧺 З власного городу</h3>
        <p className="mb-1.5 px-0.5 text-[12px] leading-snug text-slate-400">
          {crops.length ? 'Зі свого готують дешевше й смачніше. Риба з озера теж іде на кухню.' : `Посадіть на грядці ${PRODUCE.map((p) => p.icon).filter((i) => i !== '🧺').join(' ')} і зберіть «Для кухні».`}
        </p>
        <div className="space-y-1.5">
          {crops.map((p) => {
            const n = inBag(state, p.id);
            return (
              <div key={p.id} className="rounded-xl bg-white/8 p-2 flex items-center gap-2.5">
                <FurnitureThumb catalogId={`find:${p.id}`} color={p.color} size={40} />
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-extrabold">
                    {p.name} · {n}
                  </span>
                  <span className="block text-[12px] leading-snug text-slate-300">{MEAL_RECIPES.filter((r) => r.uses?.includes(p.id)).map((r) => r.label).slice(0, 3).join(', ')}</span>
                </span>
                <button type="button" onClick={() => onSellCrop(p.id)} aria-label={`Продати: ${p.name}`} className="hud-press shrink-0 h-11 px-3 rounded-xl bg-white/12 text-[13px] font-bold cursor-pointer">
                  Продати · §{n * cropPrice(state, p.id)}
                </button>
              </div>
            );
          })}
        </div>
      </section>
      {COLLECTIONS.map((c) => {
        const list = FINDS.filter((d) => d.set === c.id);
        const have = list.filter((d) => album.includes(d.id)).length;
        const chosen = open && FIND_MAP[open]?.set === c.id ? FIND_MAP[open] : null;
        const known = chosen && album.includes(chosen.id);
        const owned = chosen ? inBag(state, chosen.id) : 0;
        return (
          <section key={c.id}>
            <h3 className="flex items-baseline justify-between gap-2 px-0.5">
              <span className="text-[14px] font-extrabold">
                {c.icon} {c.name}
              </span>
              <span className={`text-[12px] font-bold font-mono-num ${have === list.length ? 'text-emerald-300' : 'text-slate-300'}`}>
                {have}/{list.length}
              </span>
            </h3>
            <p className="mb-1.5 px-0.5 text-[12px] leading-snug text-slate-400">{have === list.length ? 'Колекцію зібрано' : `${c.where} · премія §${c.reward}`}</p>
            {c.id === 'fish' && state.fishRecord && (
              <p className="mb-1.5 px-0.5 text-[12px] font-bold text-amber-300">
                🏆 Рекорд: {FIND_MAP[state.fishRecord.item]?.name}, {kgText(state.fishRecord.kg)} · {state.fishRecord.by}
              </p>
            )}
            <div className="grid grid-cols-6 gap-1.5">
              {list.map((d) => {
                const seen = album.includes(d.id);
                const n = inBag(state, d.id);
                return (
                  <button
                    key={d.id}
                    type="button"
                    aria-label={seen ? `${d.name}, у сумці ${n}` : 'Ще не знайдено'}
                    aria-expanded={open === d.id}
                    onClick={() => setOpen(open === d.id ? null : d.id)}
                    className={`relative aspect-square min-w-0 rounded-xl flex items-center justify-center overflow-hidden cursor-pointer ${
                      open === d.id ? 'bg-emerald-500/20 ring-2 ring-emerald-400' : seen ? 'bg-white/12' : 'bg-white/5'
                    }`}
                  >
                    <span className={seen ? (n ? '' : 'opacity-45') : 'opacity-25 brightness-0 invert'}>
                      <FurnitureThumb catalogId={`find:${d.id}`} color={d.color} size={40} />
                    </span>
                    {n > 1 && <span className="absolute right-0.5 bottom-0.5 px-1 rounded-md bg-slate-950/80 text-[11px] font-bold font-mono-num">{n}</span>}
                  </button>
                );
              })}
            </div>
            {chosen && (
              <div className="mt-1.5 rounded-xl bg-white/8 p-2.5 flex items-center gap-3">
                <span className="min-w-0 flex-1">
                  <span className="block text-[13px] font-extrabold">{known ? chosen.name : 'Ще не знайдено'}</span>
                  <span className="block text-[12px] text-slate-300">
                    {RARITY[chosen.rarity]}
                    {known ? (owned ? ` · у сумці ${owned}` : ' · зараз немає') : ''}
                  </span>
                </span>
                {owned > 0 && (
                  <button type="button" onClick={() => onSell(chosen.id)} className="hud-press h-11 px-3.5 rounded-xl bg-white/12 text-[13px] font-bold cursor-pointer">
                    Продати · §{chosen.value}
                  </button>
                )}
              </div>
            )}
          </section>
        );
      })}
    </div>
  );
};
