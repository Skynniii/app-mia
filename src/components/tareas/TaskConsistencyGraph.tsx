import { useMemo, useRef, useEffect } from 'react';
import type { TimeSession } from '../../types';
import { isoToDateKey } from '../../hooks/useTimeTracker';
import { hexToRgba } from '../tracker/trackerUtils';
import { CardSectionTitle } from '../ui/CardSectionTitle';

interface Props {
  sessions: TimeSession[];
  color: string;
  /** Días con registro y mejor racha: se muestran bajo la cuadrícula. */
  activeDays?: number;
  bestStreak?: number;
}

/** 6 niveles de intensidad: del más claro (menos tiempo) al más fuerte. */
const LEVEL_ALPHAS = [0.18, 0.34, 0.5, 0.66, 0.83, 1];

type Day = { date: string; total: number };

/**
 * Consistencia de una tarea: el mismo gráfico del Tracker, pero solo con los
 * meses que tienen registros de la tarea (del día 1 al último de cada mes),
 * seguidos unos de otros en una sola cuadrícula.
 */
export function TaskConsistencyGraph({ sessions, color, activeDays, bestStreak }: Props) {
  const { data, maxTotal } = useMemo(() => {
    const daily = new Map<string, number>();
    for (const s of sessions) {
      const key = isoToDateKey(s.startTime);
      daily.set(key, (daily.get(key) ?? 0) + s.duration);
    }

    const monthKeys = Array.from(new Set(Array.from(daily.keys()).map((k) => k.slice(0, 7)))).sort();
    const days: Day[] = [];
    for (const monthKey of monthKeys) {
      const [year, month] = monthKey.split('-').map(Number);
      const daysInMonth = new Date(year, month, 0).getDate();
      for (let d = 1; d <= daysInMonth; d++) {
        const date = `${monthKey}-${String(d).padStart(2, '0')}`;
        days.push({ date, total: daily.get(date) ?? 0 });
      }
    }

    return { data: days, maxTotal: Math.max(...days.map((d) => d.total), 1) };
  }, [sessions]);

  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll a la derecha (último día con registros)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [data]);

  // Agrupar por semana (7 días desde el día 1 del primer mes con registros)
  const weeks = useMemo(() => {
    const result: Day[][] = [];
    for (let w = 0; w < Math.ceil(data.length / 7); w++) {
      result.push(data.slice(w * 7, w * 7 + 7));
    }
    return result;
  }, [data]);

  // La etiqueta de cada mes se ubica sobre la columna donde cae su día 1
  const monthLabels = useMemo(() => {
    const labels: { weekIdx: number; label: string }[] = [];
    weeks.forEach((week, wIdx) => {
      const firstOfMonth = week.find((day) => new Date(day.date + 'T00:00:00').getDate() === 1);
      if (firstOfMonth) {
        labels.push({ weekIdx: wIdx, label: new Date(firstOfMonth.date + 'T00:00:00').toLocaleDateString('es-CO', { month: 'short' }) });
      }
    });
    return labels;
  }, [weeks]);

  function getColor(day: Day): string {
    if (day.total === 0) return '#f0f0f0';
    const intensity = Math.min(1, day.total / maxTotal);
    const level = Math.min(LEVEL_ALPHAS.length - 1, Math.floor(intensity * LEVEL_ALPHAS.length));
    return hexToRgba(color, LEVEL_ALPHAS[level]);
  }

  const cellSize = 22;
  const gap = 3;

  if (data.length === 0) return null;

  return (
    <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
      <CardSectionTitle>Consistencia</CardSectionTitle>

      <div className="p-4">
        <div ref={scrollRef} className="overflow-x-auto no-scrollbar">
          <div className="inline-flex flex-col gap-1">
            {/* Etiquetas de meses */}
            <div className="flex gap-[3px] mb-0.5 relative h-[14px] min-w-fit">
              {monthLabels.map((ml, i) => (
                <span
                  key={i}
                  className="text-[9px] text-[#aaa] absolute whitespace-nowrap"
                  style={{ left: ml.weekIdx * (cellSize + gap) }}
                >
                  {ml.label}
                </span>
              ))}
            </div>
            {/* Grid de semanas */}
            <div className="flex gap-[3px] min-w-fit">
              {weeks.map((week, wIdx) => (
                <div key={wIdx} className="flex flex-col gap-[3px]">
                  {week.map((day, dIdx) => (
                    <div
                      key={dIdx}
                      className="rounded-[3px]"
                      style={{
                        width: cellSize,
                        height: cellSize,
                        background: getColor(day),
                      }}
                      title={`${day.date}: ${day.total > 0 ? Math.round(day.total / 60) + 'm' : 'sin actividad'}`}
                    />
                  ))}
                </div>
              ))}
            </div>
          </div>
        </div>

        {(activeDays != null || bestStreak != null) && (
          <p className="text-[12px] text-[#8b8b98] m-0 mt-3 text-center">
            {activeDays ?? 0} {activeDays === 1 ? 'día activo' : 'días activos'} · Mejor racha: {bestStreak ?? 0} {bestStreak === 1 ? 'día' : 'días'}
          </p>
        )}
      </div>
    </div>
  );
}
