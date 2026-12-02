import { useMemo } from 'react';
import type { Activity, Habit, HabitOccurrence, TimeSession } from '../../types';
import { isoToDateKey } from '../../hooks/useTimeTracker';
import { habitCellStatus, habitVisual } from '../../utils/habits';
import { hexToRgba } from './trackerUtils';
import { ActivityIcon } from '../ui/ActivityIcon';

interface Props {
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  /** Registros de la semana: dan el nivel de intensidad de los días cumplidos. */
  sessions?: TimeSession[];
  /** Lunes 00:00 de la semana mostrada. */
  weekStart: Date;
  today: string;
  onOpenHabit?: (habit: Habit) => void;
}

const DAY_LETTERS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const EMPTY_CELL = '#f2f1f6';

/**
 * Cuadritos de la semana: una fila por hábito y una columna por día. Los días
 * programados solo llevan el borde del color del hábito; al cumplirse se
 * rellenan (más intenso si hubo tiempo registrado) con un check en el centro.
 */
export function HabitWeekGrid({ habits, occurrences, activities, sessions, weekStart, today, onOpenHabit }: Props) {
  const days = useMemo(
    () => Array.from({ length: 7 }, (_, i) => {
      const d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      return {
        dateKey: isoToDateKey(d.toISOString()),
        number: String(d.getDate()).padStart(2, '0'),
        isToday: isoToDateKey(d.toISOString()) === today,
      };
    }),
    [weekStart, today],
  );

  // Minutos registrados por actividad y día (para el nivel de intensidad)
  const minutesByActivity = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of sessions ?? []) {
      if (!s.activityId) continue;
      const key = `${s.activityId}_${isoToDateKey(s.startTime)}`;
      map.set(key, (map.get(key) ?? 0) + s.duration / 60);
    }
    return map;
  }, [sessions]);

  if (habits.length === 0) return null;

  return (
    <div className="flex flex-col gap-2">
      <div className="flex items-end gap-2">
        <span className="w-[22px] shrink-0" />
        {days.map((d, i) => (
          <div key={d.dateKey} className="flex-1 flex flex-col items-center gap-0.5">
            <span className={`text-[12px] font-bold tabular-nums leading-none ${d.isToday ? 'text-[#7f70ff]' : 'text-[#333]'}`}>
              {d.number}
            </span>
            <span className={`text-[9px] font-semibold leading-none ${d.isToday ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
              {DAY_LETTERS[i]}
            </span>
          </div>
        ))}
      </div>

      {habits.map((habit) => {
        const { color, icon } = habitVisual(habit, activities);
        return (
          <div
            key={habit.id}
            className="flex items-center gap-2"
            onClick={() => onOpenHabit?.(habit)}
            role={onOpenHabit ? 'button' : undefined}
          >
            <span className="w-[22px] shrink-0 flex items-center justify-center" title={habit.name}>
              {icon
                ? <ActivityIcon icon={icon} color={color} size={18} />
                : <CheckGlyph color={color} />}
            </span>
            {days.map((d) => {
              const status = habitCellStatus(habit, occurrences, d.dateKey, today);
              const minutes = habit.activityId
                ? minutesByActivity.get(`${habit.activityId}_${d.dateKey}`) ?? 0
                : 0;
              const fillAlpha = minutes > 0 ? 0.7 + 0.3 * Math.min(1, minutes / 45) : 0.45;

              const style =
                status === 'done'
                  ? { background: hexToRgba(color, fillAlpha) }
                  : status === 'none'
                    ? { background: EMPTY_CELL }
                    : {
                      background: '#ffffff',
                      boxShadow: `inset 0 0 0 1.6px ${status === 'pending' ? color : hexToRgba(color, status === 'missed' ? 0.45 : 0.3)}`,
                    };

              return (
                <div
                  key={d.dateKey}
                  className="flex-1 h-[34px] rounded-[9px] flex items-center justify-center"
                  style={style}
                  title={`${habit.name} · ${d.number}: ${STATUS_LABELS[status]}`}
                >
                  {status === 'done' && (
                    <span
                      className="w-[19px] h-[19px] rounded-full flex items-center justify-center"
                      style={{ background: 'rgba(255,255,255,0.95)' }}
                    >
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round">
                        <path d="M5 13l4 4L19 7" />
                      </svg>
                    </span>
                  )}
                </div>
              );
            })}
          </div>
        );
      })}
    </div>
  );
}

const STATUS_LABELS = {
  done: 'cumplido',
  pending: 'pendiente',
  missed: 'perdido',
  scheduled: 'programado',
  none: 'sin hábito',
} as const;

export function CheckGlyph({ color = '#7f70ff', size = 18 }: { color?: string; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <circle cx="12" cy="12" r="9" />
      <path d="M8 12.5l2.6 2.6L16 9.5" />
    </svg>
  );
}
