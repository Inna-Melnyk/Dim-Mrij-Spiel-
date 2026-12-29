/** Menu entries for somebody who is ill and for those who look after them */
import { DOCTOR_PRICE, doctorLock, ILLNESSES, illTimeLeft, MEDICINE_PRICE, minds, type Remedy, remedyLock } from '../engine/health';
import { getSimAgeGroup } from '../engine/lifecycle';
import type { GameState, SimCharacter } from '../types/game';
import type { PieNode } from './hud/PieMenu';

export interface HealthMenuActions {
  treat: (patientId: string, remedy: Remedy) => void;
  doctor: (patientId: string) => void;
}

export function healthNode(state: GameState, active: SimCharacter, patient: SimCharacter, on: HealthMenuActions): PieNode | null {
  if (!patient.ill || patient.isVisitor || active.isVisitor) return null;
  const own = active.id === patient.id;
  const def = ILLNESSES[patient.ill.id];
  const small = ['newborn', 'infant', 'toddler'].includes(getSimAgeGroup(active));
  const tooSmall = minds(active) ? undefined : 'Попросіть старших';
  return {
    id: 'health',
    label: own ? 'Лікуватися…' : 'Подбати про хворого…',
    icon: def.icon,
    hint: illTimeLeft(patient, state.day * 24 + state.timeOfDay),
    children: [
      {
        id: 'health_tea',
        label: own ? 'Чай із медом' : 'Принести чай',
        icon: '🍵',
        hint: '−5 год хвороби',
        locked: (small ? 'Попросіть старших' : null) ?? remedyLock(state, patient, 'tea') ?? undefined,
        onSelect: () => on.treat(patient.id, 'tea'),
      },
      {
        id: 'health_medicine',
        label: own ? 'Випити ліки' : 'Дати ліки',
        icon: '💊',
        hint: `−§${MEDICINE_PRICE}`,
        title: 'Хвороба минає помітно швидше',
        locked: tooSmall ?? remedyLock(state, patient, 'medicine') ?? undefined,
        onSelect: () => on.treat(patient.id, 'medicine'),
      },
      {
        id: 'health_doctor',
        label: 'Лікарка',
        icon: '🩺',
        hint: `−§${DOCTOR_PRICE}`,
        title: 'Приходить додому. Після огляду хвороба майже минає',
        locked: tooSmall ?? doctorLock(state, patient) ?? undefined,
        onSelect: () => on.doctor(patient.id),
      },
    ],
  };
}
