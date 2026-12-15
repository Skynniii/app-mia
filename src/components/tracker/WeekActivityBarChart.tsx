import { useMemo } from 'react';
import { motion } from 'framer-motion';
import type { Activity, TimeSession } from '../../types';
import { isoToDateKey, todayKey } from '../../hooks/useTimeTracker';
import { formatDuration } from './trackerUtils';

interface Props {
  /** Sesiones de la semana seleccionada. */
  sessions: TimeSession[];
  activities: Activity[];
  /** Lunes 00:00 de la semana mostrada. */
  weekStart: Date;
}

const DAY_LETTERS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const CHART_HEIGHT = 150;
/** Cortes posibles del eje Y, de fino a grueso. */
const AXIS_STEPS = [0.25, 0.5, 1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10, 12, 16, 20, 24];
const GHOST: Activity = { id: '__no_activity__', name: 'Sin actividad', color: '#c8c8d0' };

/** Etiqueta corta del eje: "15m", "2h", "1.5h". */
function axisLabel(hours: number): string {
  if (hours < 1) return `${Math.round(hours * 60)}m`;
  return `${Number.isInteger(hours) ? hours : hours.toFixed(1)}h`;
}

/**
 * Tiempo de la semana en barras: una barra por día, apilada por actividad con
 * el color de cada una (la de mayor duración abajo). La altura es proporcional
 * al eje Y, que marca las horas totales.
 */
export function WeekActivityBarChart({ sessions, activities, weekStart }: Props) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        dateKey: isoToDateKey(d.toISOString()),
        number: String(d.getDate()).padStart(2, '0'),
        isToday: isoToDateKey(d.toISOString()) === todayKey(),
      };
    }),
    [weekStart],
  );

  const rows = useMemo(() => {
    const palette = [...activities, GHOST];
    return days.map((day) => {
      const daySessions = sessions.filter((s) => isoToDateKey(s.startTime) === day.dateKey);
      const segments = palette
        .map((activity) => ({
          color: activity.color,
          seconds: daySessions
            .filter((s) => (s.activityId || GHOST.id) === activity.id
              || (activity.id === GHOST.id && !activities.some((a) => a.id === s.activityId)))
            .reduce((sum, s) => sum + s.duration, 0),
        }))
        .filter((seg) => seg.seconds > 0)
        // Mayor duración abajo, menor arriba
        .sort((a, b) => b.seconds - a.seconds);
      return {
        ...day,
        segments,
        total: daySessions.reduce((sum, s) => sum + s.duration, 0),
      };
    });
  }, [days, sessions, activities]);

  /** Escala del eje Y: varios cortes, siempre en valores redondos. */
  const scale = useMemo(() => {
    const maxHours = Math.max(...rows.map((r) => r.total), 0) / 3600;
    if (maxHours === 0) return { max: 1, ticks: [0.5, 1] };
    const step = AXIS_STEPS.find((s) => maxHours / s <= 5) ?? Math.ceil(maxHours / 5);
    let max = Math.max(step, Math.ceil(maxHours / step) * step);
    // Un corte extra de aire para que la barra más alta no toque el borde.
    if (max <= maxHours + 1e-9) max += step;
    const ticks: number[] = [];
    for (let v = step; v <= max + 1e-9; v += step) ticks.push(Number(v.toFixed(2)));
    return { max, ticks };
  }, [rows]);

  return (
    <div className="flex gap-2 pt-4">
      {/* Eje Y: horas totales */}
      <div className="relative w-7 shrink-0" style={{ height: CHART_HEIGHT }}>
        {scale.ticks.map((v) => (
          <span
            key={v}
            className="absolute right-1.5 -translate-y-1/2 text-[10px] font-semibold text-[#a3a0b0] tabular-nums leading-none"
            style={{ bottom: `${(v / scale.max) * 100}%` }}
          >
            {axisLabel(v)}
          </span>
        ))}
      </div>

      <div className="flex-1 min-w-0">
        <div className="relative" style={{ height: CHART_HEIGHT }}>
          {/* Rejilla del eje */}
          {scale.ticks.map((v) => (
            <div
              key={v}
              className="absolute left-0 right-0 border-t border-dashed border-[#ece9f4]"
              style={{ bottom: `${(v / scale.max) * 100}%` }}
            />
          ))}
          <div className="absolute left-0 right-0 bottom-0 h-px bg-[#e2deee]" />

          {/* Barras */}
          <div className="absolute inset-0 flex items-end justify-between gap-1">
            {rows.map((row, rowIdx) => (
              <div
                key={row.dateKey}
                title={row.total > 0 ? `${row.number} · ${formatDuration(row.total)}` : `${row.number} · sin registros`}
                className="relative flex-1 h-full flex items-end justify-center"
              >
                {row.total > 0 && (
                  <motion.div
                    initial={{ height: 0 }}
                    animate={{ height: `${(row.total / 3600 / scale.max) * 100}%` }}
                    transition={{ duration: 0.55, delay: 0.05 + rowIdx * 0.03, ease: [0.22, 1, 0.36, 1] }}
                    className="relative w-full max-w-[26px] flex flex-col justify-end overflow-hidden rounded-[6px]"
                  >
                    {[...row.segments].reverse().map((seg, i) => (
                      <div
                        key={`${row.dateKey}-${i}`}
                        style={{
                          // Porcentaje de la barra (ya escalada al eje), no del gráfico.
                          height: `${(seg.seconds / row.total) * 100}%`,
                          background: seg.color,
                          borderTop: i > 0 ? '1.5px solid rgba(255,255,255,0.92)' : undefined,
                        }}
                      />
                    ))}
                  </motion.div>
                )}
              </div>
            ))}
          </div>
        </div>

        {/* Días */}
        <div className="flex gap-1 mt-1.5">
          {rows.map((row, dayIdx) => (
            <div key={row.dateKey} className="flex-1 flex flex-col items-center gap-0.5">
              <span className={`text-[12px] font-bold tabular-nums leading-none ${row.isToday ? 'text-[#7f70ff]' : 'text-[#333]'}`}>
                {row.number}
              </span>
              <span className={`text-[9px] font-semibold leading-none ${row.isToday ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                {DAY_LETTERS[dayIdx]}
              </span>
            </div>
          ))}
        </div>
      </div>

      {/* Espacio simétrico al eje para centrar el gráfico */}
      <div className="w-7 shrink-0" aria-hidden />
    </div>
  );
}
