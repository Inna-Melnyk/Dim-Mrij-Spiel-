import React, { useMemo } from 'react';
import {
  AGE_GROUP_OPTIONS,
  BODY_BUILD_OPTIONS,
  BODY_SLIDERS,
  EYE_COLORS,
  EYEBROW_STYLES,
  FACE_DETAILS,
  FACE_SHAPE_OPTIONS,
  FACE_SLIDERS,
  FACIAL_HAIR_STYLES,
  GENDER_OPTIONS,
  GLASSES,
  HAIR_COLORS,
  HAIR_STYLES,
  HATS,
  LIP_COLORS,
  OUTFIT_COLORS,
  OUTFIT_STYLES,
  PATTERNS,
  SKIN_TONES,
} from '../../data/catalog';
import { outfitFor, OUTFIT_SLOTS, withOutfit } from '../../engine/wardrobe';
import type { DetailId, OutfitSlot, ShapeKey, SimAppearance } from '../../types/game';
import { Choice, Colors, LookTile, Section, Slider } from './parts';

interface TabProps {
  look: SimAppearance;
  change: (patch: Partial<SimAppearance>) => void;
}

const Sliders: React.FC<TabProps & { title: string; list: Array<{ id: ShapeKey; label: string }> }> = ({
  look,
  change,
  title,
  list,
}) => {
  const touched = list.some((s) => look.shape?.[s.id]);
  return (
    <Section
      title={title}
      aside={
        touched && (
          <button
            type="button"
            className="min-h-[32px] px-2.5 rounded-lg text-[12px] font-semibold text-slate-300 bg-white/6 hover:bg-white/12 cursor-pointer"
            onClick={() => change({ shape: { ...look.shape, ...Object.fromEntries(list.map((s) => [s.id, 0])) } })}
          >
            Вирівняти
          </button>
        )
      }
    >
      {list.map((s) => (
        <Slider
          key={s.id}
          label={s.label}
          value={look.shape?.[s.id] ?? 0}
          onChange={(v) => change({ shape: { ...look.shape, [s.id]: v } })}
        />
      ))}
    </Section>
  );
};

export const FaceTab: React.FC<TabProps> = ({ look, change }) => {
  const details = look.details ?? [];
  const small = ['newborn', 'infant', 'toddler', 'child'].includes(look.ageGroup ?? '');
  return (
    <>
      <Section title="Форма обличчя">
        <Choice
          options={FACE_SHAPE_OPTIONS}
          value={look.faceShape ?? 'oval'}
          onPick={(faceShape) => change({ faceShape })}
          cols={2}
        />
      </Section>
      <Section title="Очі">
        <Colors
          name="Колір очей"
          colors={EYE_COLORS}
          value={look.eyeColor ?? '#3b82f6'}
          onPick={(eyeColor) => change({ eyeColor })}
        />
      </Section>
      <Section title="Губи">
        <Colors
          name="Колір губ"
          colors={LIP_COLORS}
          value={look.lipColor ?? '#c0716b'}
          onPick={(lipColor) => change({ lipColor })}
        />
      </Section>
      <Section title="Брови">
        <Choice
          options={EYEBROW_STYLES}
          value={look.eyebrowStyle ?? 'natural'}
          onPick={(eyebrowStyle) => change({ eyebrowStyle })}
        />
      </Section>
      <Sliders look={look} change={change} title="Риси обличчя" list={FACE_SLIDERS} />
      {!small && (
        <Section title="Борода й вуса">
          <Choice
            options={FACIAL_HAIR_STYLES}
            value={look.facialHair ?? 'none'}
            onPick={(facialHair) => change({ facialHair })}
          />
        </Section>
      )}
      <Section title="Окуляри">
        <Choice
          options={GLASSES}
          value={look.glasses ?? (look.accessory === 'glasses' ? 'glasses' : 'none')}
          // An old-style hat must not disappear together with the glasses
          onPick={(glasses) =>
            change({ glasses, hat: look.hat ?? (look.accessory === 'hat' ? 'hat' : 'none'), accessory: 'none' })
          }
          cols={2}
        />
      </Section>
      <Section title="Деталі">
        <Choice
          options={FACE_DETAILS}
          value={details}
          onPick={(id: DetailId) =>
            change({ details: details.includes(id) ? details.filter((d) => d !== id) : [...details, id] })
          }
        />
      </Section>
    </>
  );
};

export const BodyTab: React.FC<TabProps & { onAge: (age: NonNullable<SimAppearance['ageGroup']>) => void }> = ({
  look,
  change,
  onAge,
}) => (
  <>
    <Section title="Стать">
      <Choice options={GENDER_OPTIONS} value={look.gender ?? 'female'} onPick={(gender) => change({ gender })} />
    </Section>
    <Section title="Вік">
      <Choice options={AGE_GROUP_OPTIONS} value={look.ageGroup ?? 'young_adult'} onPick={onAge} cols={3} />
    </Section>
    <Section title="Відтінок шкіри">
      <Colors name="Колір шкіри" colors={SKIN_TONES} value={look.skinTone} onPick={(skinTone) => change({ skinTone })} />
    </Section>
    <Section title="Статура">
      <Choice
        options={BODY_BUILD_OPTIONS}
        value={look.bodyBuild ?? 'average'}
        onPick={(bodyBuild) => change({ bodyBuild })}
        cols={4}
      />
    </Section>
    <Sliders look={look} change={change} title="Фігура" list={BODY_SLIDERS} />
  </>
);

export const HairTab: React.FC<TabProps> = ({ look, change }) => {
  const { gender, ageGroup, skinTone, hairColor, topColor, eyeColor } = look;
  const tiles = useMemo(
    () =>
      HAIR_STYLES.map((h) => ({
        ...h,
        look: {
          gender,
          ageGroup,
          skinTone,
          hairColor,
          topColor,
          eyeColor,
          hairStyle: h.id,
          bottomColor: '#475569',
          shoeColor: '#1e293b',
          outfitStyle: 'casual',
          accessory: 'none',
        } as SimAppearance,
      })),
    [gender, ageGroup, skinTone, hairColor, topColor, eyeColor]
  );
  return (
    <>
      <Section title="Колір волосся">
        <Colors name="Колір волосся" colors={HAIR_COLORS} value={hairColor} onPick={(c) => change({ hairColor: c })} />
      </Section>
      <Section title="Зачіска">
        <div className="grid grid-cols-3 gap-2">
          {tiles.map((t) => (
            <LookTile
              key={t.id}
              look={t.look}
              view="hair"
              label={t.label}
              active={look.hairStyle === t.id}
              onPick={() => change({ hairStyle: t.id })}
            />
          ))}
        </div>
      </Section>
    </>
  );
};

export const ClothesTab: React.FC<
  TabProps & { slot: OutfitSlot | 'day'; onSlot: (slot: OutfitSlot | 'day') => void; replace: (look: SimAppearance) => void }
> = ({ look, slot, onSlot, replace }) => {
  const o = outfitFor(look, slot);
  const set = (patch: Partial<typeof o>) =>
    replace(
      withOutfit(
        patch.hat
          ? { ...look, glasses: look.glasses ?? (look.accessory === 'glasses' ? 'glasses' : 'none'), accessory: 'none' }
          : look,
        slot,
        patch
      )
    );
  const { gender, ageGroup, skinTone, hairColor, hairStyle } = look;
  const { topColor, bottomColor, shoeColor, pattern } = o;
  const tiles = useMemo(
    () =>
      OUTFIT_STYLES.map((s) => ({
        ...s,
        look: {
          gender,
          ageGroup,
          skinTone,
          hairColor,
          hairStyle,
          topColor,
          bottomColor,
          shoeColor,
          pattern,
          outfitStyle: s.id,
          accessory: 'none',
        } as SimAppearance,
      })),
    [gender, ageGroup, skinTone, hairColor, hairStyle, topColor, bottomColor, shoeColor, pattern]
  );
  return (
    <>
      <div>
        <div role="tablist" aria-label="Нагода" className="grid grid-cols-5 gap-1.5">
          {OUTFIT_SLOTS.map((s) => (
            <button
              key={s.id}
              type="button"
              role="tab"
              aria-selected={slot === s.id}
              onClick={() => onSlot(s.id)}
              className={`min-h-[52px] rounded-xl border text-[12px] font-semibold flex flex-col items-center justify-center gap-0.5 cursor-pointer ${
                slot === s.id
                  ? 'bg-emerald-600/25 border-emerald-400 text-emerald-100'
                  : 'bg-white/5 border-white/10 text-slate-300 hover:bg-white/10'
              }`}
            >
              <span className="text-[17px] leading-none" aria-hidden>
                {s.icon}
              </span>
              {s.label}
            </button>
          ))}
        </div>
        <p className="mt-2 text-[12px] leading-snug text-slate-400">{OUTFIT_SLOTS.find((s) => s.id === slot)?.about}</p>
      </div>
      <Section title="Одяг">
        <div className="-mx-4 px-4 pb-1.5 overflow-x-auto thin-scroll">
          <div className="grid grid-rows-2 grid-flow-col auto-cols-[92px] gap-2 w-max">
            {tiles.map((t) => (
              <LookTile
                key={t.id}
                look={t.look}
                view="body"
                label={t.label}
                active={o.outfitStyle === t.id}
                onPick={() => set({ outfitStyle: t.id })}
              />
            ))}
          </div>
        </div>
      </Section>
      <Section title="Колір верху">
        <Colors name="Колір верху" colors={OUTFIT_COLORS} value={topColor} onPick={(c) => set({ topColor: c })} />
      </Section>
      <Section title="Колір низу">
        <Colors name="Колір низу" colors={OUTFIT_COLORS} value={bottomColor} onPick={(c) => set({ bottomColor: c })} />
      </Section>
      <Section title="Взуття">
        <Colors
          name="Колір взуття"
          colors={['#f8fafc', '#1e293b', '#111827', '#7c5a3a', '#e11d48', '#2563eb', '#f9a8d4']}
          value={shoeColor}
          onPick={(c) => set({ shoeColor: c })}
        />
      </Section>
      <Section title="Візерунок">
        <Choice options={PATTERNS} value={pattern ?? 'none'} onPick={(p) => set({ pattern: p })} />
      </Section>
      <Section title="На голову">
        <Choice options={HATS} value={o.hat ?? 'none'} onPick={(hat) => set({ hat })} cols={2} />
      </Section>
    </>
  );
};
