import { useMemo, useState } from 'react';
import type { ReactNode } from 'react';
import { motion } from 'framer-motion';
import type { TimeSession } from '../../types';
import { isoToDateKey, dayLabel } from '../../hooks/useTimeTracker';
import { formatDuration, hexToRgba } from '../tracker/trackerUtils';
import { CardSectionTitle } from '../ui/CardSectionTitle';

interface Props {
  sessions: TimeSession[];
  color?: string;
  /** Alto del área de barras: la vista de estadísticas lo usa más grande. */
  height?: number;
  /**
   * `inset` (detalle): tarjeta liláccon el rango debajo de los días.
   * `card` (estadísticas): tarjeta blanca con el subtítulo y el rango arriba.
   */
  variant?: 'inset' | 'card';
  /** Línea bajo el gráfico, dentro de la tarjeta (solo en `card`). */
  footer?: ReactNode;
}

/** Días con registros por página: el eje X mantiene siempre este ancho fijo. */
const DAYS_PER_PAGE = 15;

/** Rango de fechas que muestran las barras ("1 – 15 dic" o "28 nov – 12 dic"). */
function rangeLabel(first?: string, last?: string): string {
  if (!first) return '';
  const fmt = (key: string) => new Date(key + 'T00:00:00').toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
  if (!last || last === first) return fmt(first);
  const sameMonth = first.slice(0, 7) === last.slice(0, 7);
  return sameMonth ? `${Number(first.slice(8, 10))} – ${fmt(last)}` : `${fmt(first)} – ${fmt(last)}`;
}

/**
 * Gráfico de progreso de una tarea: el mismo de la pestaña Estadísticas del
 * Tracker, pero solo con los días que tienen registros (sin días vacíos).
 * El rango visible y las flechas para cambiar de grupo van con el subtítulo;
 * al cambiar de grupo las barras se vuelven a llenar.
 */
export function TaskProgressChart({ sessions, color = '#7f70ff', height = 140, variant = 'inset', footer }: Props) {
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

  const range = rangeLabel(visible[0]?.dateKey, visible[visible.length - 1]?.dateKey);

  const navButton = (dir: 'prev' | 'next') => {
    const isPrev = dir === 'prev';
    const disabled = isPrev ? safePage === 0 : safePage >= pages - 1;
    return (
      <button
        type="button"
        onClick={() => setPage(isPrev ? Math.max(0, safePage - 1) : Math.min(pages - 1, safePage + 1))}
        disabled={disabled}
        aria-label={isPrev ? 'Progreso anterior' : 'Progreso siguiente'}
        className="w-6 h-6 flex-none flex items-center justify-center rounded-full bg-white border-none cursor-pointer text-[#777] disabled:opacity-30 disabled:cursor-not-allowed active:scale-90 transition-transform"
      >
        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
          <path d={isPrev ? 'M15 18l-6-6 6-6' : 'M9 18l6-6-6-6'} />
        </svg>
      </button>
    );
  };

  if (dailyTotals.length === 0) return null;

  const chart = (
    <>
      <div className="flex" style={{ height }}>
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
                    <motion.div
                      key={`${safePage}-${d.dateKey}`}
                      initial={{ height: 0 }}
                      animate={{ height: `${Math.max(4, heightPct)}%` }}
                      transition={{ duration: 0.5, delay: 0.03 + i * 0.012, ease: [0.22, 1, 0.36, 1] }}
                      className="w-full rounded-t-[3px]"
                      style={{ background: hexToRgba(color, 0.3 + (d.total / maxTotal) * 0.7) }}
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
    </>
  );

  if (variant === 'card') {
    return (
      <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
        <CardSectionTitle
          right={(
            <div className="flex items-center gap-1">
              {pages > 1 && navButton('prev')}
              <motion.span
                key={range}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                transition={{ duration: 0.2 }}
                className="text-[11px] font-semibold text-[#8b8b98] tabular-nums capitalize whitespace-nowrap"
              >
                {range}
              </motion.span>
              {pages > 1 && navButton('next')}
            </div>
          )}
        >
          Tiempo por día
        </CardSectionTitle>
        <div className="p-3">{chart}</div>
        {footer && <div className="border-t border-[#f2f2f2] px-4 py-2.5 text-center">{footer}</div>}
      </div>
    );
  }

  return (
    <div className="bg-[#faf9fd] rounded-[12px] p-3">
      <p className="m-0 mb-2 text-[13px] font-bold uppercase tracking-[0.08em] text-[#57525f] text-center">Tiempo por día</p>

      {chart}

      {/* Rango visible y cambio de grupo */}
      <div className="flex items-center justify-between gap-2 mt-2 pl-8">
        {pages > 1 ? navButton('prev') : <span className="w-6 flex-none" />}
        <motion.span
          key={range}
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ duration: 0.2 }}
          className="flex-1 text-center text-[11px] font-semibold text-[#8b8b98] tabular-nums capitalize"
        >
          {range}
        </motion.span>
        {pages > 1 ? navButton('next') : <span className="w-6 flex-none" />}
      </div>
    </div>
  );
}
