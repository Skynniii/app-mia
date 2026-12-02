import { useMemo } from 'react';
import type { Activity, TimeSession } from '../../types';
import { isoToDateKey } from '../../hooks/useTimeTracker';
import { hexToRgba } from './trackerUtils';
import { ActivityIcon } from '../ui/ActivityIcon';

interface Props {
  /** Sesiones de la semana seleccionada. */
  sessions: TimeSession[];
  activities: Activity[];
  /** Lunes 00:00 de la semana mostrada. */
  weekStart: Date;
}

const DAY_LETTERS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
// Niveles de intensidad, del más suave al más fuerte (mismo criterio que el
// gráfico de consistencia).
const LEVEL_ALPHAS = [0.2, 0.4, 0.6, 0.8, 1];
const EMPTY_CELL = '#f2f1f6';
const GHOST_ACTIVITY: Activity = { id: '__no_activity__', name: 'Sin actividad', color: '#c8c8d0' };

/**
 * Cuadrícula de la semana: una fila por actividad y una columna por día
 * (LUN…DOM, con el número del día encima). Cada cuadro se colorea según el
 * tiempo registrado ese día en esa actividad. La fila se identifica con el
 * ícono de la actividad, así los cuadros ocupan todo el ancho.
 */
export function WeekActivityHeatmap({ sessions, activities, weekStart }: Props) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return { dateKey: isoToDateKey(d.toISOString()), number: String(d.getDate()).padStart(2, '0') };
    }),
    [weekStart],
  );

  const rows = useMemo(() => {
    const byActivity = new Map<string, { activity: Activity; totals: Record<string, number>; sum: number }>();
    for (const s of sessions) {
      const dateKey = isoToDateKey(s.startTime);
      if (!days.some((d) => d.dateKey === dateKey)) continue;
      const activity = activities.find((a) => a.id === s.activityId) ?? GHOST_ACTIVITY;
      let row = byActivity.get(activity.id);
      if (!row) {
        row = { activity, totals: {}, sum: 0 };
        byActivity.set(activity.id, row);
      }
      row.totals[dateKey] = (row.totals[dateKey] ?? 0) + s.duration;
      row.sum += s.duration;
    }
    return Array.from(byActivity.values())
      .sort((a, b) => b.sum - a.sum)
      .map((row) => ({ ...row, max: Math.max(...Object.values(row.totals), 1) }));
  }, [sessions, activities, days]);

  if (rows.length === 0) return null;

  return (
    <div className="flex flex-col">
      <div className="flex flex-col gap-2">
        {/* Cabecera: número del día y sus iniciales */}
        <div className="flex items-end gap-2">
          <span className="w-[22px] shrink-0" />
          {days.map((d, i) => (
            <div key={d.dateKey} className="flex-1 flex flex-col items-center gap-0.5">
              <span className="text-[12px] font-bold text-[#333] tabular-nums leading-none">{d.number}</span>
              <span className="text-[9px] font-semibold text-[#a0a0a0] leading-none">{DAY_LETTERS[i]}</span>
            </div>
          ))}
        </div>

        {/* Una fila por actividad */}
        {rows.map((row) => (
          <div key={row.activity.id} className="flex items-center gap-2">
            <span
              className="w-[22px] shrink-0 flex items-center justify-center"
              title={row.activity.name}
            >
              <ActivityIcon icon={row.activity.icon} color={row.activity.color} size={18} />
            </span>
            {days.map((d) => {
              const total = row.totals[d.dateKey] ?? 0;
              const level = total === 0
                ? -1
                : Math.min(LEVEL_ALPHAS.length - 1, Math.floor((total / row.max) * LEVEL_ALPHAS.length));
              return (
                <div
                  key={d.dateKey}
                  className="flex-1 h-[34px] rounded-[9px]"
                  style={{ background: level === -1 ? EMPTY_CELL : hexToRgba(row.activity.color, LEVEL_ALPHAS[level]) }}
                  title={`${row.activity.name} · ${d.number}: ${total > 0 ? Math.round(total / 60) + 'm' : 'sin registro'}`}
                />
              );
            })}
          </div>
        ))}
      </div>
    </div>
  );
}
