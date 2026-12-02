import { useEffect, useMemo, useRef } from 'react';
import type { Activity, Habit, HabitOccurrence } from '../../types';
import { habitCellStatus, habitVisual } from '../../utils/habits';
import { hexToRgba } from './trackerUtils';

interface Props {
  habit: Habit;
  occurrences: HabitOccurrence[];
  activities: Activity[];
  today: string;
}

const CELL = 20;
const GAP = 3;

function toKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

/**
 * Consistencia del hábito: un cuadrito por día desde que se creó (como mucho,
 * el último año). Los días programados llevan el borde del color del hábito y
 * los cumplidos se rellenan con ese color.
 */
export function HabitConsistencyGraph({ habit, occurrences, activities, today }: Props) {
  const { color } = habitVisual(habit, activities);
  const scrollRef = useRef<HTMLDivElement>(null);

  const createdKey = useMemo(() => {
    const d = habit.createdAt ? new Date(habit.createdAt) : new Date();
    return toKey(d);
  }, [habit.createdAt]);

  const days = useMemo(() => {
    const [ty, tm, td] = today.split('-').map(Number);
    const todayDate = new Date(ty, tm - 1, td);
    const [cy, cm, cd] = createdKey.split('-').map(Number);
    const created = new Date(cy, cm - 1, cd);
    const yearAgo = new Date(todayDate);
    yearAgo.setFullYear(yearAgo.getFullYear() - 1);
    const start = created > yearAgo ? created : yearAgo;
    // Alineado al lunes: cada columna del grafo es una semana completa.
    start.setDate(start.getDate() + (start.getDay() === 0 ? -6 : 1 - start.getDay()));

    const out: string[] = [];
    const cursor = new Date(start);
    while (cursor <= todayDate) {
      out.push(toKey(cursor));
      cursor.setDate(cursor.getDate() + 1);
    }
    return out;
  }, [createdKey, today]);

  const weeks = useMemo(() => {
    const result: string[][] = [];
    for (let i = 0; i < days.length; i += 7) result.push(days.slice(i, i + 7));
    return result;
  }, [days]);

  // La etiqueta de cada mes se ubica sobre la columna donde cae su día 1
  const monthLabels = useMemo(() => {
    const labels: { weekIdx: number; label: string }[] = [];
    weeks.forEach((week, wIdx) => {
      const first = week.find((d) => Number(d.slice(8)) === 1);
      if (first) {
        labels.push({ weekIdx: wIdx, label: new Date(first + 'T00:00:00').toLocaleDateString('es-CO', { month: 'short' }) });
      }
    });
    return labels;
  }, [weeks]);

  // Arranca mostrando el final (hoy)
  useEffect(() => {
    if (scrollRef.current) scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
  }, [days]);

  const createdLabel = new Date(createdKey + 'T00:00:00').toLocaleDateString('es-CO', {
    day: 'numeric', month: 'short', year: 'numeric',
  });

  return (
    <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
      <p className="eyebrow m-0">Consistencia</p>
      <p className="text-[11px] text-[#a0a0a0] m-0 mt-1 mb-3">Desde el {createdLabel}</p>

      <div ref={scrollRef} className="overflow-x-auto no-scrollbar">
        <div className="inline-flex flex-col gap-1">
          {/* Etiquetas de meses */}
          <div className="flex gap-[3px] mb-0.5 relative h-[14px] min-w-fit">
            {monthLabels.map((ml, i) => (
              <span
                key={i}
                className="text-[9px] text-[#aaa] absolute whitespace-nowrap"
                style={{ left: ml.weekIdx * (CELL + GAP) }}
              >
                {ml.label}
              </span>
            ))}
          </div>
          {/* Grid de semanas */}
          <div className="flex gap-[3px] min-w-fit">
            {weeks.map((week, wIdx) => (
              <div key={wIdx} className="flex flex-col gap-[3px]">
                {week.map((date) => {
                  const status = habitCellStatus(habit, occurrences, date, today);
                  // Mismo lenguaje que los cuadritos del Tracker: fondo gris con
                  // el borde en el color del hábito y, al cumplirse, relleno tenue
                  // con el borde siempre más marcado.
                  const borderColor = status === 'missed' ? hexToRgba(color, 0.4) : color;
                  const style =
                    status === 'done'
                      ? { background: hexToRgba(color, 0.38), boxShadow: `inset 0 0 0 1.8px ${color}` }
                      : status === 'none'
                        ? { background: '#f2f1f6' }
                        : { background: '#f2f1f6', boxShadow: `inset 0 0 0 1.8px ${borderColor}` };
                  return (
                    <div
                      key={date}
                      className="rounded-[4px]"
                      style={{ width: CELL, height: CELL, ...style }}
                      title={`${date}: ${status === 'done' ? 'cumplido' : status === 'none' ? 'sin hábito' : status === 'pending' ? 'pendiente' : status === 'missed' ? 'perdido' : 'programado'}`}
                    />
                  );
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
