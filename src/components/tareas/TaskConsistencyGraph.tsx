import { useMemo } from 'react';
import type { TimeSession } from '../../types';
import { isoToDateKey } from '../../hooks/useTimeTracker';
import { hexToRgba } from '../tracker/trackerUtils';

interface Props {
  sessions: TimeSession[];
  color: string;
}

/** 4 grados de intensidad, del más claro (menos tiempo) al más fuerte. */
const ALPHAS = [0.22, 0.45, 0.7, 1];

type Cell = { key: string; total: number } | null;

/**
 * Consistencia de una tarea: un bloque por mes con registros, con las semanas
 * como columnas y los días como filas. Cada día es un círculo cuyo color sube
 * de intensidad según el tiempo registrado ese día.
 */
export function TaskConsistencyGraph({ sessions, color }: Props) {
  const { months, max } = useMemo(() => {
    const daily = new Map<string, number>();
    for (const s of sessions) {
      const k = isoToDateKey(s.startTime);
      daily.set(k, (daily.get(k) ?? 0) + s.duration);
    }
    const maxDay = Math.max(...daily.values(), 1);

    const monthKeys = Array.from(new Set(Array.from(daily.keys()).map((k) => k.slice(0, 7)))).sort();

    const blocks = monthKeys.map((monthKey) => {
      const [year, month] = monthKey.split('-').map(Number);
      const first = new Date(year, month - 1, 1);
      const daysInMonth = new Date(year, month, 0).getDate();
      // Lunes = 0, para que cada columna sea una semana completa.
      const offset = (first.getDay() + 6) % 7;
      const cells: Cell[] = [];
      for (let i = 0; i < offset; i++) cells.push(null);
      for (let d = 1; d <= daysInMonth; d++) {
        const key = `${monthKey}-${String(d).padStart(2, '0')}`;
        cells.push({ key, total: daily.get(key) ?? 0 });
      }
      while (cells.length % 7 !== 0) cells.push(null);
      const weeks: Cell[][] = [];
      for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));
      return {
        key: monthKey,
        label: first.toLocaleDateString('es-CO', { month: 'long', year: 'numeric' }),
        weeks,
      };
    });

    return { months: blocks, max: maxDay };
  }, [sessions]);

  if (months.length === 0) return null;

  return (
    <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
      <p className="eyebrow m-0 mb-3 text-center">Consistencia</p>
      <div className="flex flex-col gap-4">
        {months.map((m) => (
          <div key={m.key}>
            <p className="text-[11px] font-semibold text-[#999] m-0 mb-1.5 capitalize">{m.label}</p>
            <div className="flex gap-1.5 justify-center">
              {m.weeks.map((week, wi) => (
                <div key={wi} className="flex flex-col gap-1.5">
                  {week.map((day, di) => {
                    if (!day) return <div key={di} className="w-3 h-3 rounded-full" />;
                    const level = day.total > 0 ? Math.min(ALPHAS.length - 1, Math.floor((day.total / max) * ALPHAS.length)) : -1;
                    return (
                      <div
                        key={di}
                        className="w-3 h-3 rounded-full"
                        style={{ background: level < 0 ? '#f0f0f0' : hexToRgba(color, ALPHAS[level]) }}
                        title={`${day.key}: ${day.total > 0 ? Math.round(day.total / 60) + 'm' : 'sin actividad'}`}
                      />
                    );
                  })}
                </div>
              ))}
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
