import { useMemo, useRef, useEffect } from 'react';
import { getConsistencyData, hexToRgba } from './trackerUtils';
import { CardSectionTitle } from '../ui/CardSectionTitle';
import type { Activity, TimeSession } from '../../types';

interface Props {
  sessions: TimeSession[];
  activity: Activity;
  /** Días con registro y mejor racha: se muestran bajo la cuadrícula. */
  activeDays?: number;
  bestStreak?: number;
}

export function ConsistencyGraph({ sessions, activity, activeDays, bestStreak }: Props) {
  const data = useMemo(() => getConsistencyData(sessions, activity.id), [sessions, activity.id]);
  const scrollRef = useRef<HTMLDivElement>(null);

  // Auto-scroll a la derecha (último día = hoy)
  useEffect(() => {
    if (scrollRef.current) {
      scrollRef.current.scrollLeft = scrollRef.current.scrollWidth;
    }
  }, [data]);

  // Agrupar por semana (7 días desde el 1 de enero)
  const weeks = useMemo(() => {
    const result: { date: string; total: number; isFuture: boolean }[][] = [];
    for (let w = 0; w < Math.ceil(data.length / 7); w++) {
      result.push(data.slice(w * 7, w * 7 + 7));
    }
    return result;
  }, [data]);

  const maxTotal = useMemo(() => Math.max(...data.map((d) => d.total), 1), [data]);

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

  // 6 niveles de intensidad: del más claro (menos tiempo) al más fuerte (más tiempo)
  const LEVEL_ALPHAS = [0.18, 0.34, 0.5, 0.66, 0.83, 1];

  function getColor(day: { total: number; isFuture: boolean }): string {
    if (day.total === 0) return '#f0f0f0';
    const intensity = Math.min(1, day.total / maxTotal);
    const level = Math.min(LEVEL_ALPHAS.length - 1, Math.floor(intensity * LEVEL_ALPHAS.length));
    return hexToRgba(activity.color, LEVEL_ALPHAS[level]);
  }

  const cellSize = 22;
  const gap = 3;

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
