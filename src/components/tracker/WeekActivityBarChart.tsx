import { useMemo } from 'react';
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
const AXIS_STEPS = [0.5, 1, 2, 3, 4, 6, 8, 12, 24];
const GHOST: Activity = { id: '__no_activity__', name: 'Sin actividad', color: '#c8c8d0' };

/** Etiqueta corta del eje: "30m", "2h", "1.5h". */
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

  /** Escala del eje Y: pocos cortes y en horas redondas. */
  const scale = useMemo(() => {
    const maxHours = Math.max(...rows.map((r) => r.total), 0) / 3600;
    if (maxHours === 0) return { max: 1, ticks: [1] };
    const step = AXIS_STEPS.find((s) => maxHours / s <= 4) ?? Math.ceil(maxHours / 4);
    const max = Math.max(step, Math.ceil(maxHours / step) * step);
    const ticks: number[] = [];
    for (let v = step; v <= max + 1e-9; v += step) ticks.push(Number(v.toFixed(2)));
    return { max, ticks };
  }, [rows]);

  return (
    <div className="flex gap-2 pt-2.5">
      {/* Eje Y: horas totales */}
      <div className="relative w-7 shrink-0" style={{ height: CHART_HEIGHT }}>
        {scale.ticks.map((v) => (
          <span
            key={v}
            className="absolute right-1 -translate-y-1/2 text-[9px] font-semibold text-[#a0a0a0] tabular-nums leading-none"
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
              className="absolute left-0 right-0 border-t border-dashed border-[#e5e1ef]"
              style={{ bottom: `${(v / scale.max) * 100}%` }}
            />
          ))}
          <div className="absolute left-0 right-0 bottom-0 border-t border-[#dcd7e8]" />

          {/* Barras */}
          <div className="absolute inset-0 flex items-end gap-[5px]">
            {rows.map((row) => (
              <div
                key={row.dateKey}
                title={row.total > 0 ? `${row.number} · ${formatDuration(row.total)}` : `${row.number} · sin registros`}
                className="flex-1 h-full flex flex-col justify-end rounded-[7px] bg-[#eeeaf6] overflow-hidden"
              >
                {[...row.segments].reverse().map((seg, i) => (
                  <div
                    key={i}
                    style={{
                      height: `${(seg.seconds / 3600 / scale.max) * 100}%`,
                      background: seg.color,
                      boxShadow: 'inset 0 1px 0 rgba(255,255,255,0.22)',
                    }}
                  />
                ))}
              </div>
            ))}
          </div>
        </div>

        {/* Días */}
        <div className="flex gap-[5px] mt-1.5">
          {rows.map((row, dayIdx) => (
            <div key={row.dateKey} className="flex-1 flex flex-col items-center gap-0.5">
              <span className={`text-[12px] font-bold tabular-nums leading-none ${row.isToday ? 'text-[#7f70ff]' : 'text-[#333]'}`}>
                {row.number}
              </span>
              <span className={`text-[9px] font-semibold leading-none ${row.isToday ? 'text-[#a99dff]' : 'text-[#a0a0a0]'}`}>
                {DAY_LETTERS[dayIdx]}
              </span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
