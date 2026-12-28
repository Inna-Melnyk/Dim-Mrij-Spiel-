import { TRAITS } from '../data/traits';
import React, { useMemo, useState } from 'react';
import { Crown, Heart, Sparkles, UserCheck, Users } from 'lucide-react';
import { EMOTION_META } from '../data/catalog';
import { buildFamilyTreeData, FamilyTreeNode } from '../engine/lifecycle';
import { GameState } from '../types/game';
import { SimPortrait } from '../ui/hud/SimPortrait';
import { useUiPrefs } from '../ui/uiPrefs';

const TEXT = {
  uk: {
    heading: 'Сімейне дерево',
    living: 'живих',
    ancestors: 'предк.',
    hint: 'Натисніть на будь-якого члена родини, щоб переглянути його зв’язки, спогади й спадщину.',
    people: 'ос.',
    marriage: 'Шлюб',
    couple: 'Пара',
    memory: '✦ Пам’ять',
    gen: 'Пок.',
    select: 'Обрати',
    aspiration: 'Мрія',
    lived: (a: number, b: number) => `Дні ${a}–${b}`,
    since: (a: number) => `З дня ${a}`,
    parents: 'Батьки',
    children: 'Діти',
    keyMemories: 'Ключові спогади',
    dayShort: 'Д.',
  },
  en: {
    heading: 'Family tree',
    living: 'living',
    ancestors: 'ancestors',
    hint: 'Tap any family member to see their relations, memories and legacy.',
    people: 'people',
    marriage: 'Married',
    couple: 'Couple',
    memory: '✦ In memory',
    gen: 'Gen.',
    select: 'Select',
    aspiration: 'Aspiration',
    lived: (a: number, b: number) => `Days ${a}–${b}`,
    since: (a: number) => `Since day ${a}`,
    parents: 'Parents',
    children: 'Children',
    keyMemories: 'Key memories',
    dayShort: 'D',
  },
};

interface FamilyTreePanelProps {
  state: GameState;
  activeSimId: string;
  onSelectSim: (simId: string) => void;
}

export const FamilyTreePanel: React.FC<FamilyTreePanelProps> = ({
  state,
  activeSimId,
  onSelectSim,
}) => {
  const L = TEXT[useUiPrefs().lang];
  const tree = useMemo(
    () => buildFamilyTreeData(state.sims, state.deceasedSims ?? [], state.relationships),
    [state.sims, state.deceasedSims, state.relationships]
  );

  const [focusedId, setFocusedId] = useState<string>(activeSimId);
  const focused: FamilyTreeNode | undefined =
    tree.nodeMap[focusedId] ?? tree.nodeMap[activeSimId] ?? tree.generations[0]?.members[0];

  const isHighlightedRelative = (node: FamilyTreeNode): boolean => {
    if (!focused || node.id === focused.id) return false;
    return (
      focused.parentIds.includes(node.id) ||
      focused.childrenIds.includes(node.id) ||
      focused.spouseId === node.id
    );
  };

  return (
    <div className="space-y-4">
      {/* Dynasty Summary Banner */}
      <div className="p-3.5 rounded-2xl bg-gradient-to-br from-amber-950/40 via-emerald-950/35 to-slate-900/60 border border-amber-400/25 space-y-2.5">
        <div className="flex items-center justify-between gap-2">
          <div className="flex items-center gap-2 min-w-0">
            <span className="w-8 h-8 rounded-xl bg-amber-400/18 text-amber-300 flex items-center justify-center shrink-0">
              <Crown className="w-4 h-4" />
            </span>
            <div className="min-w-0">
              <div className="text-[10px] font-bold uppercase tracking-wider text-amber-200/80">
                {L.heading}
              </div>
              <div className="text-sm font-extrabold text-white truncate">{tree.dynastyTitle}</div>
            </div>
          </div>
          <div className="flex items-center gap-1.5 text-[11px] font-mono-num shrink-0">
            <span className="px-2 py-0.5 rounded-lg bg-emerald-500/15 text-emerald-200">
              {tree.livingCount} {L.living}
            </span>
            {tree.ancestorsCount > 0 && (
              <span className="px-2 py-0.5 rounded-lg bg-slate-400/15 text-slate-300">
                {tree.ancestorsCount} {L.ancestors}
              </span>
            )}
          </div>
        </div>
        <p className="text-[11px] text-slate-300/90 leading-snug">
          {L.hint}
        </p>
      </div>

      {/* Generational Tree Graph */}
      <div className="space-y-1">
        {tree.generations.map((gen, genIdx) => {
          // Pair adjacent spouses/partners into couple clusters so the ♥ connector renders naturally
          const clusters: FamilyTreeNode[][] = [];
          const used = new Set<string>();
          for (const member of gen.members) {
            if (used.has(member.id)) continue;
            used.add(member.id);
            if (member.spouseId && !used.has(member.spouseId)) {
              const partner = gen.members.find((m) => m.id === member.spouseId);
              if (partner) {
                used.add(partner.id);
                clusters.push([member, partner]);
                continue;
              }
            }
            clusters.push([member]);
          }

          return (
            <div key={gen.generation} className="flex flex-col items-center">
              {genIdx > 0 && (
                <div className="flex flex-col items-center py-0.5" aria-hidden="true">
                  <span className="w-px h-3 bg-white/20" />
                  <span className="w-1.5 h-1.5 rounded-full bg-emerald-400/60" />
                  <span className="w-px h-3 bg-white/20" />
                </div>
              )}

              <div className="w-full rounded-2xl bg-white/[0.03] border border-white/10 p-2.5 space-y-2">
                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-slate-400 px-1">
                  <span>{gen.label}</span>
                  <span>{gen.members.length} {L.people}</span>
                </div>

                <div className="flex flex-wrap items-center justify-center gap-2">
                  {clusters.map((cluster) => (
                    <div
                      key={cluster.map((c) => c.id).join('_')}
                      className={`flex items-center gap-1.5 ${
                        cluster.length === 2
                          ? 'p-1.5 rounded-2xl bg-rose-500/[0.06] border border-rose-400/20'
                          : ''
                      }`}
                    >
                      {cluster.map((member, cIdx) => {
                        const isSelected = focused?.id === member.id;
                        const isRel = isHighlightedRelative(member);
                        const firstName = member.name.split(' ')[0];
                        return (
                          <React.Fragment key={member.id}>
                            {cIdx === 1 && (
                              <span
                                className="flex items-center justify-center w-5 h-5 rounded-full bg-rose-500/20 text-rose-300 shrink-0"
                                title={member.partnerKind === 'spouse' ? L.marriage : L.couple}
                              >
                                <Heart className="w-3 h-3 fill-rose-400 text-rose-400" />
                              </span>
                            )}
                            <button
                              type="button"
                              onClick={() => setFocusedId(member.id)}
                              className={`hud-press w-[88px] flex flex-col items-center gap-1 p-1.5 rounded-xl border transition-colors cursor-pointer ${
                                isSelected
                                  ? 'bg-emerald-500/20 border-emerald-400/70 shadow-lg'
                                  : isRel
                                  ? 'bg-amber-400/12 border-amber-300/45'
                                  : 'bg-white/[0.04] border-white/10 hover:bg-white/[0.08]'
                              }`}
                            >
                              <div
                                className={`relative rounded-full p-0.5 ${
                                  member.isDeceased ? 'grayscale opacity-80' : ''
                                }`}
                                style={{
                                  boxShadow: `0 0 0 2px ${
                                    isSelected ? '#34d399' : member.accentColor
                                  }`,
                                }}
                              >
                                <SimPortrait
                                  appearance={member.appearance}
                                  name={member.name}
                                  size={40}
                                />
                              </div>
                              <span className="text-[11px] font-bold text-white truncate max-w-full leading-tight">
                                {firstName}
                              </span>
                              <span
                                className="text-[9px] font-semibold truncate max-w-full leading-none"
                                style={{ color: member.accentColor }}
                              >
                                {member.isDeceased ? L.memory : member.stageLabel}
                              </span>
                            </button>
                          </React.Fragment>
                        );
                      })}
                    </div>
                  ))}
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Selected Member Dossier */}
      {focused && (
        <div className="p-4 rounded-2xl bg-[#132220] border border-white/12 space-y-3">
          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className={focused.isDeceased ? 'grayscale opacity-85 shrink-0' : 'shrink-0'}>
                <SimPortrait appearance={focused.appearance} name={focused.name} size={48} />
              </div>
              <div className="min-w-0">
                <div className="flex items-center gap-1.5">
                  <span className="text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-white/10 text-slate-200">
                    {L.gen} {focused.generation}
                  </span>
                  <span
                    className="text-[10px] font-bold truncate"
                    style={{ color: focused.accentColor }}
                  >
                    {focused.stageLabel}
                  </span>
                </div>
                <h3 className="mt-0.5 text-sm font-extrabold text-white truncate">{focused.name}</h3>
                <div className="text-[11px] text-slate-300 truncate">{focused.careerOrSchool}</div>
              </div>
            </div>

            {!focused.isDeceased && focused.id !== activeSimId && (
              <button
                type="button"
                onClick={() => onSelectSim(focused.id)}
                className="hud-press min-h-[34px] px-2.5 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 text-[11px] font-bold flex items-center gap-1 shrink-0 cursor-pointer"
              >
                <UserCheck className="w-3.5 h-3.5" />
                {L.select}
              </button>
            )}
          </div>

          <div className="flex items-center gap-1.5 text-[11px] text-slate-300">
            <Sparkles className="w-3.5 h-3.5 text-amber-300 shrink-0" />
            <span className="truncate">{L.aspiration}: {focused.aspiration}</span>
            <span className="text-slate-500 ml-auto font-mono-num shrink-0">
              {focused.isDeceased
                ? L.lived(focused.bornOnDay, focused.diedOnDay ?? focused.bornOnDay)
                : L.since(focused.bornOnDay)}
            </span>
          </div>

          {/* Clickable Family Connections */}
          {(focused.parentIds.length > 0 || focused.spouseId || focused.childrenIds.length > 0) && (
            <div className="space-y-1.5 pt-2 border-t border-white/10 text-[11px]">
              {focused.parentIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">{L.parents}:</span>
                  {focused.parentIds.map((pid) => {
                    const p = tree.nodeMap[pid];
                    if (!p) return null;
                    return (
                      <button
                        key={pid}
                        type="button"
                        onClick={() => setFocusedId(pid)}
                        className="px-2 py-0.5 rounded-lg bg-white/8 hover:bg-white/15 text-slate-100 font-medium cursor-pointer"
                      >
                        {p.name.split(' ')[0]}
                        {p.isDeceased ? ' ✦' : ''}
                      </button>
                    );
                  })}
                </div>
              )}

              {focused.spouseId && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">
                    {focused.partnerKind === 'spouse' ? L.marriage : L.couple}:
                  </span>
                  {tree.nodeMap[focused.spouseId] ? (
                    <button
                      type="button"
                      onClick={() => setFocusedId(focused.spouseId!)}
                      className="px-2 py-0.5 rounded-lg bg-rose-500/15 hover:bg-rose-500/25 text-rose-200 font-medium cursor-pointer"
                    >
                      ♥ {tree.nodeMap[focused.spouseId].name.split(' ')[0]}
                    </button>
                  ) : (
                    <span className="text-rose-200">{focused.spouseName}</span>
                  )}
                </div>
              )}

              {focused.childrenIds.length > 0 && (
                <div className="flex flex-wrap items-center gap-1.5">
                  <span className="text-slate-400 font-semibold">{L.children}:</span>
                  {focused.childrenIds.map((cid) => {
                    const c = tree.nodeMap[cid];
                    if (!c) return null;
                    return (
                      <button
                        key={cid}
                        type="button"
                        onClick={() => setFocusedId(cid)}
                        className="px-2 py-0.5 rounded-lg bg-emerald-500/15 hover:bg-emerald-500/25 text-emerald-200 font-medium cursor-pointer"
                      >
                        {c.name.split(' ')[0]}
                        {c.isDeceased ? ' ✦' : ''}
                      </button>
                    );
                  })}
                </div>
              )}
            </div>
          )}

          {/* Traits */}
          {focused.traits.length > 0 && (
            <div className="flex flex-wrap gap-1 pt-1">
              {focused.traits.map((tid) => (
                <span
                  key={tid}
                  className="px-2 py-0.5 rounded-lg bg-violet-500/15 text-violet-200 text-[10px] font-semibold"
                >
                  {TRAITS[tid]?.label ?? tid}
                </span>
              ))}
            </div>
          )}

          {/* Key Life Memories */}
          {focused.memories.length > 0 && (
            <div className="pt-2 border-t border-white/10 space-y-1">
              <div className="text-[10px] font-bold uppercase tracking-wider text-slate-400 flex items-center gap-1">
                <Users className="w-3 h-3" />
                {L.keyMemories}
              </div>
              {focused.memories.slice(0, 4).map((mem) => (
                <div
                  key={mem.id}
                  className="flex items-center justify-between gap-2 text-[11px] text-slate-200"
                >
                  <span className="truncate">{mem.text}</span>
                  <span
                    className="text-[10px] font-mono-num shrink-0"
                    style={{ color: EMOTION_META[mem.emotion]?.color ?? '#94a3b8' }}
                  >
                    {L.dayShort}{mem.day}
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
