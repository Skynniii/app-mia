import { useMemo, useState } from 'react';
import type { TimeSession } from '../../types';
import { isoToDateKey, dayLabel } from '../../hooks/useTimeTracker';
import { formatDuration } from '../tracker/trackerUtils';

interface Props {
  sessions: TimeSession[];
  color?: string;
}

/** Días por página: dos semanas, como el gráfico de la pestaña Estadísticas. */
const DAYS_PER_PAGE = 14;

/**
 * Gráfico de barras del progreso de una tarea: una barra por día con sesiones
 * registradas. Si hay más de dos semanas de progreso se pagina con flechas.
 */
export function TaskProgressChart({ sessions, color = '#7f70ff' }: Props) {
  const [page, setPage] = useState(0);

  const dailyTotals = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const s of sessions) {
      const key = isoToDateKey(s.startTime);
      byDay.set(key, (byDay.get(key) ?? 0) + s.duration);
    }
    return Array.from(byDay.entries())
      .map(([dateKey, total]) => ({ dateKey, total }))
      .sort((a, b) => a.dateKey.localeCompare(b.dateKey));
  }, [sessions]);

  const pages = Math.max(1, Math.ceil(dailyTotals.length / DAYS_PER_PAGE));
  const safePage = Math.min(page, pages - 1);
  const visible = dailyTotals.slice(safePage * DAYS_PER_PAGE, safePage * DAYS_PER_PAGE + DAYS_PER_PAGE);
  const max = Math.max(...visible.map((d) => d.total), 1);

  if (dailyTotals.length === 0) return null;

  return (
    <div className="bg-[#faf9fd] rounded-[12px] p-3">
      {pages > 1 && (
        <div className="flex items-center justify-end gap-1.5 mb-1.5 -mt-0.5">
          <span className="text-[10px] font-semibold text-[#a0a0a0] tabular-nums">{safePage + 1}/{pages}</span>
          <button
            type="button"
            onClick={() => setPage(Math.max(0, safePage - 1))}
            disabled={safePage === 0}
            aria-label="Progreso anterior"
            className="w-6 h-6 flex items-center justify-center rounded-full bg-white border-none cursor-pointer text-[#777] disabled:opacity-30 disabled:cursor-not-allowed active:scale-90 transition-transform"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
          <button
            type="button"
            onClick={() => setPage(Math.min(pages - 1, safePage + 1))}
            disabled={safePage >= pages - 1}
            aria-label="Progreso siguiente"
            className="w-6 h-6 flex items-center justify-center rounded-full bg-white border-none cursor-pointer text-[#777] disabled:opacity-30 disabled:cursor-not-allowed active:scale-90 transition-transform"
          >
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        </div>
      )}

      <div className="flex items-end gap-1.5 h-[64px]">
        {visible.map((d) => (
          <div
            key={d.dateKey}
            className="flex-1 h-full flex items-end"
            title={`${dayLabel(d.dateKey)} · ${formatDuration(d.total)}`}
          >
            <div
              className="w-full rounded-t-[4px] transition-[height] duration-500"
              style={{ height: `${Math.max(6, (d.total / max) * 100)}%`, background: color }}
            />
          </div>
        ))}
      </div>
      <div className="flex gap-1.5 mt-1.5">
        {visible.map((d) => (
          <span key={d.dateKey} className="flex-1 text-center text-[9px] text-[#aaa] tabular-nums">
            {Number(d.dateKey.slice(8, 10))}
          </span>
        ))}
      </div>
    </div>
  );
}
