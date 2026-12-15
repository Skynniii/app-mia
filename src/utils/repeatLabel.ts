import type { RepeatConfig } from '../types';

const UNIT: Record<RepeatConfig['frequency'], [string, string]> = {
  daily: ['día', 'días'],
  weekly: ['semana', 'semanas'],
  monthly: ['mes', 'meses'],
  yearly: ['año', 'años'],
};

const DAY_SHORT = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];

/** Cada cuánto se repite una tarea: "Cada día", "Cada 2 semanas · L X V". */
export function repeatLabel(repeat: RepeatConfig): string {
  const n = Math.max(1, repeat.interval || 1);
  const [one, many] = UNIT[repeat.frequency];
  let label = n === 1 ? `Cada ${one}` : `Cada ${n} ${many}`;
  if (repeat.frequency === 'weekly' && repeat.daysOfWeek?.length) {
    label += ` · ${[...repeat.daysOfWeek].sort((a, b) => a - b).map((d) => DAY_SHORT[d]).join(' ')}`;
  }
  return label;
}
