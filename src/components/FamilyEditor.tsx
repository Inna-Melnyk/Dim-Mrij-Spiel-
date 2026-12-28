import React, { useEffect, useRef, useState } from 'react';
import { Check, X } from 'lucide-react';
import { memberRelationship } from '../engine/town';
import { createNewSim } from '../engine/newSim';
import { AGE_STAGE_META, getSimAgeGroup } from '../engine/lifecycle';
import { soundEngine } from '../audio/soundEngine';
import { FamilyStage } from '../three/familyStage';
import { SimCharacter, SimRelationship } from '../types/game';
import { dressed } from '../engine/wardrobe';
import { CasDrawer, CasView } from './CasDrawer';

export interface FamilyDraft {
  name: string;
  sims: SimCharacter[];
  relationships: SimRelationship[];
}

interface Props {
  /** The family to change; without it a new one is created */
  initial?: FamilyDraft;
  note?: string;
  onDone: (draft: FamilyDraft) => void;
  onCancel: () => void;
}

const surname = (name: string) => {
  const words = name.trim().split(/\s+/);
  return words.length > 1 ? words[words.length - 1] : '';
};

/** Full-screen editor of a family: who belongs to it, how they look and what they are like */
export const FamilyEditor: React.FC<Props> = ({ initial, note, onDone, onCancel }) => {
  const [sims, setSims] = useState<SimCharacter[]>(() => (initial?.sims.length ? initial.sims : [createNewSim([])]));
  const [bonds, setBonds] = useState<SimRelationship[]>(() => initial?.relationships ?? []);
  const [selected, setSelected] = useState(() => sims[0].id);
  // Until the player types a family name it follows the surname of the first member
  const [typedName, setTypedName] = useState<string | null>(initial?.name ?? null);
  const name = typedName ?? surname(sims[0]?.name ?? '');
  const hostRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<FamilyStage | null>(null);

  useEffect(() => {
    soundEngine.setCreating(true);
    return () => soundEngine.setCreating(false);
  }, []);
  useEffect(() => {
    if (!hostRef.current) return;
    const stage = new FamilyStage(hostRef.current, setSelected);
    stageRef.current = stage;
    return () => {
      stageRef.current = null;
      stage.dispose();
    };
  }, []);
  const [view, setView] = useState<CasView>({ focus: 'body', slot: 'day' });
  useEffect(() => {
    stageRef.current?.setPeople(
      sims.map((s) => (s.id === selected ? { ...s, appearance: dressed(s.appearance, view.slot) } : s)),
      selected
    );
    stageRef.current?.setFocus(view.focus);
  }, [sims, selected, view]);

  const hasGrownUp = sims.some((s) => AGE_STAGE_META[getSimAgeGroup(s)].canWorkFullTime || getSimAgeGroup(s) === 'elder');
  const nameless = sims.some((s) => !s.name.trim());
  const problem = !hasGrownUp ? 'У родині має бути хоча б один дорослий' : nameless ? 'Дайте ім’я кожному' : null;

  return (
    <div className="family-editor absolute inset-0 z-40 text-slate-900">
      <div ref={hostRef} className="absolute left-0 top-[118px] right-0 bottom-[56%] sm:right-[380px] sm:bottom-[84px]" />

      <header className="absolute left-4 right-4 top-4 sm:right-[396px]">
        <h1 className="text-[26px] leading-none font-black text-[#1f4f86]">{initial ? 'Редагування родини' : 'Нова сім’я'}</h1>
        <label className="mt-2.5 flex items-center gap-2 max-w-[340px]">
          <span className="text-sm font-bold text-slate-600">Родина</span>
          <input
            type="text"
            value={name}
            maxLength={24}
            onChange={(e) => setTypedName(e.target.value)}
            aria-label="Прізвище родини"
            className="flex-1 min-w-0 h-11 px-3.5 rounded-[14px] bg-white border border-[#c7d6e4] text-base font-extrabold focus:outline-none focus:border-[#1d9a52]"
          />
        </label>
      </header>

      <CasDrawer
        sims={sims}
        selectedSimId={selected}
        onView={setView}
        frame="absolute left-2 right-2 top-[45%] bottom-[68px] sm:left-auto sm:right-3 sm:top-3 sm:bottom-3 sm:w-[364px]"
        onSelectSim={setSelected}
        onUpdateSim={(sim) => setSims((all) => all.map((s) => (s.id === sim.id ? sim : s)))}
        onAddSim={(sim, role) => {
          setSims((all) => [...all, sim]);
          if (role && role !== 'none') setBonds((all) => [...all, memberRelationship(selected, sim.id, role)]);
          setSelected(sim.id);
        }}
        onRemoveSim={(id) => {
          const rest = sims.filter((s) => s.id !== id);
          setSims(rest);
          setBonds((all) => all.filter((r) => r.simAId !== id && r.simBId !== id));
          setSelected(rest[0].id);
        }}
      />

      <footer className="absolute left-2 right-2 bottom-3 sm:left-4 sm:right-[396px] flex items-center gap-2">
        <p className="hidden sm:block flex-1 min-w-0 text-sm font-bold text-slate-600" role={problem ? 'alert' : undefined}>
          {problem ?? note}
        </p>
        <button
          type="button"
          onClick={onCancel}
          className="hud-press h-12 flex-1 sm:flex-none px-5 rounded-2xl bg-white text-sm font-extrabold text-[#1f4f86] flex items-center justify-center gap-2 cursor-pointer"
        >
          <X className="w-5 h-5" />
          Скасувати
        </button>
        <button
          type="button"
          disabled={Boolean(problem)}
          onClick={() => onDone({ name, sims, relationships: bonds })}
          className="hud-press h-12 flex-1 sm:flex-none px-6 rounded-2xl bg-[#1d9a52] text-white text-sm font-extrabold flex items-center justify-center gap-2 cursor-pointer disabled:opacity-45"
        >
          <Check className="w-5 h-5" strokeWidth={3} />
          Готово
        </button>
      </footer>
      {problem && (
        <p role="alert" className="sm:hidden absolute left-4 right-4 top-[41%] text-center text-[13px] font-bold text-rose-700">
          {problem}
        </p>
      )}
    </div>
  );
};
