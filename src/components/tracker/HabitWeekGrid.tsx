import { useMemo } from 'react';
import type { Activity, Habit, HabitOccurrence } from '../../types';
import { isoToDateKey } from '../../hooks/useTimeTracker';
import { habitCellStatus } from '../../utils/habits';
import { hexToRgba } from './trackerUtils';
import { ActivityIcon } from '../ui/ActivityIcon';

interface Props {
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  /** Lunes 00:00 de la semana mostrada. */
  weekStart: Date;
  today: string;
  onOpenHabit?: (habit: Habit) => void;
}

const DAY_LETTERS = ['LUN', 'MAR', 'MIÉ', 'JUE', 'VIE', 'SÁB', 'DOM'];
const EMPTY_CELL = '#f2f1f6';
const MISSED_CELL = '#ffe6e6';

/** Cuadritos de la semana: una fila por hábito y una columna por día. */
export function HabitWeekGrid({ habits, occurrences, activities, weekStart, today, onOpenHabit }: Props) {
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
            <span className="text-[9px] font-semibold text-[#a0a0a0] leading-none">{DAY_LETTERS[i]}</span>
          </div>
        ))}
      </div>

      {habits.map((habit) => {
        const activity = activities.find((a) => a.id === habit.activityId);
        const color = activity?.color ?? '#7f70ff';
        return (
          <div
            key={habit.id}
            className="flex items-center gap-2"
            onClick={() => onOpenHabit?.(habit)}
            role={onOpenHabit ? 'button' : undefined}
          >
            <span className="w-[22px] shrink-0 flex items-center justify-center" title={habit.name}>
              {activity
                ? <ActivityIcon icon={activity.icon} color={color} size={18} />
                : <CheckGlyph color={color} />}
            </span>
            {days.map((d) => {
              const status = habitCellStatus(habit, occurrences, d.dateKey, today);
              const background =
                status === 'done' ? color
                  : status === 'pending' ? hexToRgba(color, 0.28)
                    : status === 'scheduled' ? hexToRgba(color, 0.1)
                      : status === 'missed' ? MISSED_CELL
                        : EMPTY_CELL;
              return (
                <div
                  key={d.dateKey}
                  className="flex-1 h-[34px] rounded-[9px] flex items-center justify-center"
                  style={{
                    background,
                    boxShadow: status === 'pending' ? `inset 0 0 0 1.5px ${color}` : undefined,
                  }}
                  title={`${habit.name} · ${d.number}: ${STATUS_LABELS[status]}`}
                >
                  {status === 'done' && (
                    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round">
                      <path d="M5 13l4 4L19 7" />
                    </svg>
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
