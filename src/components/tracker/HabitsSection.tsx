import { useMemo } from 'react';
import type { Activity, Habit, HabitOccurrence, TimeSession } from '../../types';
import { habitState, habitVisual } from '../../utils/habits';
import { ActivityIcon } from '../ui/ActivityIcon';
import { HabitWeekGrid } from './HabitWeekGrid';
import { hexToRgba } from './trackerUtils';

interface Props {
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  /** Registros de la semana mostrada. */
  sessions: TimeSession[];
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
 * Bloque de hábitos del Tracker: primero los cuadritos de la semana y después
 * los hábitos (los de actividad con su ícono y luego los independientes).
 */
export function HabitsSection({
  habits, occurrences, activities, sessions, weekStart, today, onOpenHabit, onCreateHabit,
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

  // Los hábitos pausados no ocupan los cuadritos de la semana.
  const active = useMemo(() => ordered.filter((h) => !h.paused), [ordered]);
  // En las tarjetas, los pausados quedan al final y en versión minimizada.
  const cards = useMemo(
    () => [...ordered.filter((h) => !h.paused), ...ordered.filter((h) => h.paused)],
    [ordered],
  );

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
          {active.length > 0 && (
            <div className="bg-white p-4 rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff]">
              <HabitWeekGrid
                habits={active}
                occurrences={occurrences}
                activities={activities}
                sessions={sessions}
                weekStart={weekStart}
                today={today}
                onOpenHabit={onOpenHabit}
              />
            </div>
          )}

          <div className="flex flex-col gap-3">
            {cards.map((habit) => {
              const { color, icon } = habitVisual(habit, activities);
              const state = habitState(habit, occurrences, today);
              if (habit.paused) {
                return (
                  <button
                    key={habit.id}
                    onClick={() => onOpenHabit(habit)}
                    className="bg-white px-3.5 py-2 rounded-[14px] shadow-[2px_2px_8px_#e6e6e6,-2px_-2px_8px_#ffffff] flex items-center gap-2.5 border-none cursor-pointer text-left transition-transform active:scale-[0.98] w-full"
                  >
                    <span
                      className="w-7 h-7 rounded-full flex items-center justify-center shrink-0"
                      style={{ background: hexToRgba(color, 0.1) }}
                    >
                      {icon
                        ? <ActivityIcon icon={icon} color={hexToRgba(color, 0.55)} size={15} />
                        : <CheckIcon color={hexToRgba(color, 0.55)} />}
                    </span>
                    <p className="flex-1 min-w-0 text-[13px] font-medium text-[#9a97a5] truncate m-0">{habit.name}</p>
                    <span className="flex items-center gap-1 shrink-0 rounded-full bg-[#f2f1f6] px-2 py-1 text-[10px] font-semibold uppercase tracking-[0.06em] text-[#8b8b98]">
                      <svg width="9" height="9" viewBox="0 0 24 24" fill="currentColor" aria-hidden>
                        <rect x="6" y="4" width="4" height="16" rx="1.2" />
                        <rect x="14" y="4" width="4" height="16" rx="1.2" />
                      </svg>
                      En pausa
                    </span>
                  </button>
                );
              }
              const line =
                state.kind === 'done'
                  ? '¡Completado, buen trabajo!'
                  : state.kind === 'pending'
                    ? 'Pendiente para hoy'
                    : 'Nada para hoy';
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
                    {icon
                      ? <ActivityIcon icon={icon} color={color} size={21} />
                      : <CheckIcon color={color} />}
                  </span>
                  <div className="flex-1 min-w-0">
                    <p className="text-[15px] font-semibold text-[#1c1c23] tracking-[-0.01em] truncate m-0">
                      {habit.name}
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
        </>
      )}
    </>
  );
}
