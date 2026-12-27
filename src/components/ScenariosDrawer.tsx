import React, { useState } from 'react';
import { CheckCircle2, Flag, Play, Plus, Trash2, X } from 'lucide-react';
import { SKILL_META } from '../data/catalog';
import { getAllScenarios, getScenarioGoalProgress } from '../engine/gameLogic';
import { GameScenario, GameState, ScenarioGoal, SkillKey } from '../types/game';

interface ScenariosDrawerProps {
  state: GameState;
  onStartScenario: (scenario: GameScenario) => void;
  onStopScenario: () => void;
  onSaveCustomScenario: (scenario: GameScenario) => void;
  onDeleteCustomScenario: (id: string) => void;
  onClose: () => void;
}

const GOAL_TYPES: Array<{ type: ScenarioGoal['type']; label: string; defaultTarget: number }> = [
  { type: 'money', label: 'Накопичити бюджет (§)', defaultTarget: 3500 },
  { type: 'skillLevel', label: 'Досягти рівня навички', defaultTarget: 4 },
  { type: 'furnitureCount', label: 'Кількість меблів у домі', defaultTarget: 22 },
  { type: 'mealsCooked', label: 'Приготувати страв', defaultTarget: 4 },
  { type: 'paintingsCreated', label: 'Намалювати картин', defaultTarget: 3 },
  { type: 'friendshipCount', label: 'Друзів із дружбою 70+', defaultTarget: 2 },
];

export const ScenariosDrawer: React.FC<ScenariosDrawerProps> = ({
  state,
  onStartScenario,
  onStopScenario,
  onSaveCustomScenario,
  onDeleteCustomScenario,
  onClose,
}) => {
  const [tab, setTab] = useState<'list' | 'create'>('list');

  // Creator form state
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [startingMoney, setStartingMoney] = useState(1500);
  const [dayLimit, setDayLimit] = useState(7);
  const [fastDecay, setFastDecay] = useState(false);
  const [doubleXp, setDoubleXp] = useState(true);
  const [bonusIncome, setBonusIncome] = useState(false);
  const [goalType, setGoalType] = useState<ScenarioGoal['type']>('money');
  const [goalTarget, setGoalTarget] = useState(3500);
  const [goalSkill, setGoalSkill] = useState<SkillKey>('cooking');
  const [goals, setGoals] = useState<ScenarioGoal[]>([
    { id: 'cg_1', label: 'Накопичити §3 500', type: 'money', target: 3500 },
  ]);

  const allScenarios = getAllScenarios(state);

  const handleAddGoal = () => {
    if (goals.length >= 4) return;
    let label = '';
    if (goalType === 'money') label = `Накопичити §${goalTarget}`;
    else if (goalType === 'skillLevel')
      label = `Досягти ${goalTarget} рівня «${SKILL_META[goalSkill].label}»`;
    else if (goalType === 'furnitureCount') label = `Розмістити ${goalTarget} предметів меблів`;
    else if (goalType === 'mealsCooked') label = `Приготувати ${goalTarget} страв`;
    else if (goalType === 'paintingsCreated') label = `Створити ${goalTarget} картин`;
    else label = `Мати ${goalTarget} близьких друзів (70+)`;

    setGoals([
      ...goals,
      {
        id: `cg_${Date.now()}`,
        label,
        type: goalType,
        target: Math.max(1, goalTarget),
        skillKey: goalType === 'skillLevel' ? goalSkill : undefined,
      },
    ]);
  };

  const handleCreateScenario = (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || goals.length === 0) return;
    const scenario: GameScenario = {
      id: `custom_${Date.now()}`,
      title: title.trim(),
      description:
        description.trim() || 'Власний авторський сценарій для унікальної історії ваших персонажів.',
      author: 'Ваш сценарій',
      isCustom: true,
      startingMoney: Math.max(200, Math.min(20000, startingMoney)),
      dayLimit: Math.max(0, Math.min(30, dayLimit)),
      goals,
      rules: { fastDecay, doubleXp, bonusIncome },
    };
    onSaveCustomScenario(scenario);
    setTitle('');
    setDescription('');
    setTab('list');
  };

  return (
    <aside className="side-page fixed top-[62px] right-3 bottom-[132px] z-30 w-[min(370px,calc(100vw-24px))] flex flex-col rounded-2xl bg-[#101b1a]/95 border border-white/14 text-slate-100 shadow-2xl overflow-hidden pointer-events-auto">
      <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-white/10">
        <div className="min-w-0">
          <h2 className="text-base font-bold tracking-tight truncate">Сценарії та конструктор</h2>
          <p className="text-[11px] text-slate-400 truncate">
            Виклики та власні історії з цілями
          </p>
        </div>
        <button
          type="button"
          onClick={onClose}
          className="min-w-[36px] min-h-[36px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-white/10 text-slate-300 cursor-pointer shrink-0"
          aria-label="Закрити"
        >
          <X className="w-4 h-4" />
        </button>
      </div>

      <div className="px-4 pt-2.5 flex gap-1.5">
        <button
          type="button"
          onClick={() => setTab('list')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'list'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Flag className="w-3.5 h-3.5" />
          Усі ({allScenarios.length})
        </button>
        <button
          type="button"
          onClick={() => setTab('create')}
          className={`flex-1 min-h-[36px] flex items-center justify-center gap-1.5 rounded-xl text-xs font-semibold transition-colors cursor-pointer ${
            tab === 'create'
              ? 'bg-emerald-600 text-white'
              : 'bg-white/5 text-slate-300 hover:bg-white/10'
          }`}
        >
          <Plus className="w-3.5 h-3.5" />
          Створити свій
        </button>
      </div>

      <div className="flex-1 overflow-y-auto thin-scroll p-4">
          {tab === 'list' ? (
            <div className="space-y-4">
              <p className="text-xs text-slate-300 leading-relaxed">
                Сценарій має власний бюджет. Заощадження родини чекають і повернуться, коли він закінчиться.
              </p>
              {allScenarios.map((sc) => {
                const isActive = state.activeScenarioId === sc.id;
                const isCompleted = state.completedScenarioIds.includes(sc.id);
                const rulesText = [
                  sc.rules.doubleXp && '2× досвід',
                  sc.rules.bonusIncome && '+35% дохід',
                  sc.rules.fastDecay && 'Швидке виснаження',
                ]
                  .filter(Boolean)
                  .join(' · ');

                return (
                  <div
                    key={sc.id}
                    className={`p-5 rounded-xl border transition-colors space-y-3 ${
                      isActive
                        ? 'bg-emerald-950/45 border-emerald-400/50'
                        : 'bg-white/[0.04] border-white/10'
                    }`}
                  >
                    <div className="flex flex-wrap items-start justify-between gap-2">
                      <div>
                        <div className="text-xs text-slate-400">
                          {sc.author} · Бюджет §{sc.startingMoney} ·{' '}
                          {sc.dayLimit > 0 ? `Ліміт ${sc.dayLimit} дн.` : 'Без ліміту часу'}
                          {rulesText ? ` · ${rulesText}` : ''}
                        </div>
                        <h3 className="mt-0.5 text-base font-bold text-white flex items-center gap-2">
                          {sc.title}
                          {isCompleted && <CheckCircle2 className="w-4 h-4 text-emerald-400" />}
                        </h3>
                      </div>

                      <div className="flex items-center gap-2">
                        {sc.isCustom && !isActive && (
                          <button
                            type="button"
                            onClick={() => onDeleteCustomScenario(sc.id)}
                            className="min-w-[40px] min-h-[40px] flex items-center justify-center rounded-xl bg-white/5 hover:bg-rose-500/20 text-slate-400 hover:text-rose-300 cursor-pointer"
                            aria-label="Видалити сценарій"
                          >
                            <Trash2 className="w-4 h-4" />
                          </button>
                        )}
                        {isActive ? (
                          <button
                            type="button"
                            onClick={onStopScenario}
                            className="min-h-[40px] px-4 rounded-xl bg-rose-600/80 hover:bg-rose-600 text-white text-xs font-semibold cursor-pointer"
                          >
                            Завершити спробу
                          </button>
                        ) : (
                          <button
                            type="button"
                            onClick={() => {
                              onStartScenario(sc);
                              onClose();
                            }}
                            className="min-h-[40px] px-4 rounded-xl bg-emerald-600 hover:bg-emerald-500 text-white text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
                          >
                            <Play className="w-3.5 h-3.5" />
                            Запустити
                          </button>
                        )}
                      </div>
                    </div>

                    <p className="text-xs text-slate-300 leading-relaxed">{sc.description}</p>

                    <div className="space-y-1.5 pt-1">
                      {sc.goals.map((g) => {
                        const cur = isActive ? Math.min(g.target, getScenarioGoalProgress(state, g)) : 0;
                        return (
                          <div
                            key={g.id}
                            className="flex items-center justify-between text-xs text-slate-300"
                          >
                            <span>Ціль: {g.label}</span>
                            {isActive && (
                              <span className="font-mono-num text-emerald-300">
                                {cur}/{g.target}
                              </span>
                            )}
                          </div>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          ) : (
            <form onSubmit={handleCreateScenario} className="space-y-4">
              <div className="grid grid-cols-1 gap-3">
                <div>
                  <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                    Назва сценарію
                  </label>
                  <input
                    type="text"
                    required
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Наприклад: Вечірка мрії за 5 днів"
                    className="w-full min-h-[44px] px-3.5 rounded-xl bg-white/5 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                  />
                </div>
                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Стартовий бюджет (§)
                    </label>
                    <input
                      type="number"
                      min={200}
                      max={20000}
                      step={100}
                      value={startingMoney}
                      onChange={(e) => setStartingMoney(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/12 text-sm font-mono-num text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                  <div>
                    <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                      Днів (0 = вільно)
                    </label>
                    <input
                      type="number"
                      min={0}
                      max={30}
                      value={dayLimit}
                      onChange={(e) => setDayLimit(Number(e.target.value))}
                      className="w-full min-h-[44px] px-3 rounded-xl bg-white/5 border border-white/12 text-sm font-mono-num text-white focus:outline-none focus:border-emerald-400"
                    />
                  </div>
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold text-slate-300 mb-1.5">
                  Опис історії
                </label>
                <textarea
                  rows={2}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Опишіть передісторію вашого виклику..."
                  className="w-full p-3 rounded-xl bg-white/5 border border-white/12 text-sm text-white placeholder:text-slate-500 focus:outline-none focus:border-emerald-400"
                />
              </div>

              {/* Special rules */}
              <div>
                <p className="text-xs font-semibold text-slate-300 mb-2">Особливі правила</p>
                <div className="grid grid-cols-1 gap-2">
                  {[
                    { checked: doubleXp, set: setDoubleXp, label: 'Подвійний досвід (2×)' },
                    { checked: bonusIncome, set: setBonusIncome, label: 'Бонус доходу (+35%)' },
                    { checked: fastDecay, set: setFastDecay, label: 'Швидка витрата сил' },
                  ].map((rule) => (
                    <button
                      key={rule.label}
                      type="button"
                      onClick={() => rule.set(!rule.checked)}
                      className={`min-h-[44px] px-3 rounded-xl border text-xs font-semibold text-left transition-colors cursor-pointer ${
                        rule.checked
                          ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                          : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
                      }`}
                    >
                      {rule.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Goal builder */}
              <div className="p-4 rounded-xl bg-white/[0.03] border border-white/10 space-y-3">
                <p className="text-xs font-semibold text-slate-200">
                  Цілі сценарію ({goals.length}/4)
                </p>

                <div className="flex flex-wrap gap-2">
                  <select
                    value={goalType}
                    onChange={(e) => {
                      const next = e.target.value as ScenarioGoal['type'];
                      setGoalType(next);
                      const def = GOAL_TYPES.find((gt) => gt.type === next);
                      if (def) setGoalTarget(def.defaultTarget);
                    }}
                    className="flex-1 min-w-[180px] min-h-[42px] px-3 rounded-xl bg-[#182625] border border-white/12 text-xs text-white focus:outline-none"
                  >
                    {GOAL_TYPES.map((gt) => (
                      <option key={gt.type} value={gt.type}>
                        {gt.label}
                      </option>
                    ))}
                  </select>

                  {goalType === 'skillLevel' && (
                    <select
                      value={goalSkill}
                      onChange={(e) => setGoalSkill(e.target.value as SkillKey)}
                      className="min-h-[42px] px-3 rounded-xl bg-[#182625] border border-white/12 text-xs text-white focus:outline-none"
                    >
                      {(Object.keys(SKILL_META) as SkillKey[]).map((sk) => (
                        <option key={sk} value={sk}>
                          {SKILL_META[sk].label}
                        </option>
                      ))}
                    </select>
                  )}

                  <input
                    type="number"
                    min={1}
                    max={goalType === 'skillLevel' ? 10 : 50000}
                    value={goalTarget}
                    onChange={(e) => setGoalTarget(Number(e.target.value))}
                    className="w-24 min-h-[42px] px-3 rounded-xl bg-white/5 border border-white/12 text-xs font-mono-num text-white"
                  />

                  <button
                    type="button"
                    onClick={handleAddGoal}
                    disabled={goals.length >= 4}
                    className="min-h-[42px] px-3.5 rounded-xl bg-white/10 hover:bg-white/15 text-xs font-semibold text-white cursor-pointer"
                  >
                    Додати ціль
                  </button>
                </div>

                <div className="space-y-1.5">
                  {goals.map((g) => (
                    <div
                      key={g.id}
                      className="flex items-center justify-between px-3 py-2 rounded-lg bg-white/5 text-xs"
                    >
                      <span>{g.label}</span>
                      <button
                        type="button"
                        onClick={() => setGoals(goals.filter((item) => item.id !== g.id))}
                        className="text-slate-400 hover:text-rose-400 cursor-pointer"
                        aria-label="Прибрати ціль"
                      >
                        <X className="w-4 h-4" />
                      </button>
                    </div>
                  ))}
                </div>
              </div>

              <button
                type="submit"
                disabled={!title.trim() || goals.length === 0}
                className="w-full min-h-[46px] rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:bg-white/5 disabled:text-slate-500 text-sm font-bold text-white transition-colors cursor-pointer"
              >
                Зберегти власний сценарій
              </button>
            </form>
          )}
      </div>
    </aside>
  );
};
