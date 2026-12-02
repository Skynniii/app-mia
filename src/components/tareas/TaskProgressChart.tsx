import { useMemo, useState } from 'react';
import type { TimeSession } from '../../types';
import { isoToDateKey, dayLabel } from '../../hooks/useTimeTracker';
import { formatDuration, hexToRgba } from '../tracker/trackerUtils';

interface Props {
  sessions: TimeSession[];
  color?: string;
}

/** Días con registros por página: el eje X mantiene siempre este ancho fijo. */
const DAYS_PER_PAGE = 15;

/**
 * Gráfico de progreso de una tarea: el mismo de la pestaña Estadísticas del
 * Tracker, pero solo con los días que tienen registros (sin días vacíos).
 * Si hay más de 15 días con registros, las flechas pasan a los siguientes.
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
  const maxTotal = Math.max(...visible.map((d) => d.total), 1);
  const niceMax = maxTotal <= 3600 ? 3600 : Math.ceil(maxTotal / 3600) * 3600;
  const yLabels = useMemo(
    () => Array.from({ length: 5 }, (_, i) => formatDuration(Math.round((niceMax * i) / 4))).reverse(),
    [niceMax],
  );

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

      <div className="flex" style={{ height: 140 }}>
        {/* Eje Y */}
        <div className="flex flex-col justify-between pr-2 text-[9px] text-[#aaa] tabular-nums items-end" style={{ height: '100%' }}>
          {yLabels.map((label, i) => (
            <span key={i} className="leading-none">{label}</span>
          ))}
        </div>
        {/* Área del gráfico */}
        <div className="flex-1 relative">
          {yLabels.map((_, i) => (
            <div
              key={i}
              className="absolute left-0 right-0 border-t border-[#f1eff6]"
              style={{ top: `${(i / (yLabels.length - 1)) * 100}%` }}
            />
          ))}
          <div className="absolute inset-0 flex items-end justify-between gap-[2px]">
            {Array.from({ length: DAYS_PER_PAGE }, (_, i) => {
              const d = visible[i];
              const heightPct = d ? (d.total / niceMax) * 100 : 0;
              return (
                <div
                  key={d?.dateKey ?? `slot-${i}`}
                  className="flex-1 flex flex-col items-center h-full justify-end"
                  title={d ? `${dayLabel(d.dateKey)} · ${formatDuration(d.total)}` : undefined}
                >
                  {d && (
                    <div
                      className="w-full rounded-t-[3px] transition-all"
                      style={{
                        height: `${Math.max(4, heightPct)}%`,
                        background: hexToRgba(color, 0.3 + (d.total / maxTotal) * 0.7),
                      }}
                    />
                  )}
                </div>
              );
            })}
          </div>
        </div>
      </div>
      {/* Eje X */}
      <div className="flex pl-8 mt-1.5">
        {Array.from({ length: DAYS_PER_PAGE }, (_, i) => (
          <div key={visible[i]?.dateKey ?? `label-${i}`} className="flex-1 text-center">
            <span className="text-[8px] text-[#aaa]">{visible[i] ? Number(visible[i].dateKey.slice(8, 10)) : ''}</span>
          </div>
        ))}
      </div>
    </div>
  );
}
