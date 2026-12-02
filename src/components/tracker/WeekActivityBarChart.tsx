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
const BAR_HEIGHT = 92;
const GHOST: Activity = { id: '__no_activity__', name: 'Sin actividad', color: '#c8c8d0' };

/**
 * Tiempo de la semana en barras: una barra por día, apilada por actividad con
 * el color de cada una. La altura es proporcional al día más cargado.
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
        .filter((seg) => seg.seconds > 0);
      return {
        ...day,
        segments,
        total: daySessions.reduce((sum, s) => sum + s.duration, 0),
      };
    });
  }, [days, sessions, activities]);

  const maxTotal = Math.max(...rows.map((r) => r.total), 1);

  return (
    <div className="flex flex-col">
      <div className="flex items-end justify-between gap-1">
        {rows.map((row, dayIdx) => (
          <div key={row.dateKey} className="flex-1 flex flex-col items-center gap-1.5">
            <span className="text-[9px] font-semibold text-[#a0a0a0] tabular-nums leading-none h-3">
              {row.total > 0 ? formatDuration(row.total) : ''}
            </span>
            <div
              className="w-[24px] rounded-t-[7px] bg-[#f4f3f8] overflow-hidden flex flex-col justify-end"
              style={{ height: BAR_HEIGHT }}
            >
              {row.segments.map((seg, i) => (
                <div
                  key={i}
                  className={i === row.segments.length - 1 ? 'rounded-t-[7px]' : ''}
                  style={{
                    height: `${(seg.seconds / maxTotal) * BAR_HEIGHT}px`,
                    background: seg.color,
                  }}
                />
              ))}
            </div>
            <div className="flex flex-col items-center gap-0.5">
              <span className={`text-[12px] font-bold tabular-nums leading-none ${row.isToday ? 'text-[#7f70ff]' : 'text-[#333]'}`}>
                {row.number}
              </span>
              <span className="text-[9px] font-semibold text-[#a0a0a0] leading-none">{DAY_LETTERS[dayIdx]}</span>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
