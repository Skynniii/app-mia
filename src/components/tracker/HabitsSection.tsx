import { useMemo } from 'react';
import type { Activity, Habit, HabitOccurrence } from '../../types';
import { dayNameOfKey, habitState } from '../../utils/habits';
import { ActivityIcon } from '../ui/ActivityIcon';
import { HabitWeekGrid } from './HabitWeekGrid';

interface Props {
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  /** Lunes 00:00 de la semana mostrada. */
  weekStart: Date;
  today: string;
  onOpenHabit: (habit: Habit) => void;
  onCreateHabit: () => void;
}

const CheckIcon = ({ color }: { color: string }) => (
  <svg width="21" height="21" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
    <circle cx="12" cy="12" r="9" />
    <path d="M8 12.5l2.6 2.6L16 9.5" />
  </svg>
);

/**
 * Bloque de hábitos del Tracker: primero los de actividad (con su ícono) y
 * después los independientes (con el check), más los cuadritos de la semana.
 */
export function HabitsSection({
  habits, occurrences, activities, weekStart, today, onOpenHabit, onCreateHabit,
}: Props) {
  const ordered = useMemo(() => {
    const withActivity = habits
      .filter((h) => h.activityId)
      .sort((a, b) => {
        const an = activities.find((x) => x.id === a.activityId)?.name ?? '';
        const bn = activities.find((x) => x.id === b.activityId)?.name ?? '';
        return an.localeCompare(bn);
      });
    const standalone = habits
      .filter((h) => !h.activityId)
      .sort((a, b) => (a.createdAt < b.createdAt ? -1 : 1));
    return [...withActivity, ...standalone];
  }, [habits, activities]);

  return (
    <>
      <div className="flex items-center gap-3">
        <div className="flex-1 h-px bg-[#eceaf3]" />
        <span className="eyebrow">Hábitos</span>
        <div className="flex-1 h-px bg-[#eceaf3]" />
      </div>

      {ordered.length === 0 ? (
        <div className="bg-white p-4 rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] flex flex-col items-center text-center gap-3 py-6">
          <p className="text-[14px] font-semibold text-[#555] m-0">Aún no tienes hábitos</p>
          <p className="text-[13px] text-[#999] m-0 max-w-[240px] leading-relaxed">
            Programa una rutina semanal y la app crea su tarea cada día programado.
          </p>
          <button
            onClick={onCreateHabit}
            className="px-4 py-2 rounded-xl bg-[#f4f2fa] text-[#7f70ff] text-[13px] font-semibold border-none cursor-pointer active:scale-[0.98] transition-transform"
          >
            Crear hábito
          </button>
        </div>
      ) : (
        <>
          <div className="flex flex-col gap-3">
            {ordered.map((habit) => {
              const activity = activities.find((a) => a.id === habit.activityId);
              const color = activity?.color ?? '#7f70ff';
              const state = habitState(habit, occurrences, today);
              const line =
                state.kind === 'done'
                  ? `¡Excelente! · Siguiente: ${state.next ? dayNameOfKey(state.next) : 'sin días'}`
                  : state.kind === 'pending'
                    ? (state.todayScheduled ? 'Pendiente para hoy' : `Atrasado desde el ${dayNameOfKey(state.since)}`)
                    : (state.next ? `Nada para hoy · Siguiente: ${dayNameOfKey(state.next)}` : 'Nada para hoy');
              return (
                <button
                  key={habit.id}
                  onClick={() => onOpenHabit(habit)}
                  className="bg-white p-3.5 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] flex items-center gap-3 border-none cursor-pointer text-left transition-transform active:scale-[0.98] w-full"
                >
                  <span
                    className="w-10 h-10 rounded-full flex items-center justify-center shrink-0"
                    style={{ background: `${color}16` }}
                  >
                    {activity
                      ? <ActivityIcon icon={activity.icon} color={color} size={21} />
                      : <CheckIcon color={color} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-[#1c1c23] tracking-[-0.01em] truncate m-0">
                      {habit.name}
                      {habit.paused && <span className="text-[11px] font-normal text-[#a0a0a0]"> · pausado</span>}
                    </p>
                    <p className={`text-[12px] m-0 mt-0.5 ${state.kind === 'done' ? 'text-[#34c77b]' : state.kind === 'pending' ? 'text-[#7f70ff]' : 'text-[#999]'}`}>
                      {line}
                    </p>
                  </div>
                  {state.kind === 'done' && (
                    <span className="w-6 h-6 rounded-full bg-[#34c77b] flex items-center justify-center shrink-0">
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                    </span>
                  )}
                  {state.kind === 'pending' && (
                    <span className="w-2.5 h-2.5 rounded-full shrink-0" style={{ background: color }} />
                  )}
                </button>
              );
            })}
          </div>

          <div className="bg-white p-4 rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff]">
            <HabitWeekGrid
              habits={ordered}
              occurrences={occurrences}
              activities={activities}
              weekStart={weekStart}
              today={today}
              onOpenHabit={onOpenHabit}
            />
          </div>
        </>
      )}
    </>
  );
}
