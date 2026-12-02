import { useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { Activity, Habit, HabitOccurrence, Task } from '../../types';
import type { HabitInput } from '../../hooks/useHabits';
import { dayNameOfKey, habitState } from '../../utils/habits';
import { ActivityIcon } from '../ui/ActivityIcon';
import { NewHabitModal } from './NewHabitModal';
import { HabitDetailModal } from './HabitDetailModal';

interface Props {
  activity: Activity;
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  tasks: Task[];
  today: string;
  weekStart: Date;
  onAdd: (data: HabitInput) => void;
  onUpdate: (id: string, updates: Partial<Habit>) => void;
  onDelete: (id: string) => void;
}

/** Hábitos de una actividad, debajo de su tarjeta de meta. */
export function ActivityHabitsCard({
  activity, habits, occurrences, activities, tasks, today, weekStart, onAdd, onUpdate, onDelete,
}: Props) {
  const [showNew, setShowNew] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [openId, setOpenId] = useState<string | null>(null);

  const openHabit = openId ? habits.find((h) => h.id === openId) ?? null : null;
  const editingHabit = editingId ? habits.find((h) => h.id === editingId) ?? null : null;

  return (
    <>
      <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
        <div className="flex items-center justify-between mb-2">
          <p className="eyebrow m-0">Hábitos</p>
          <button
            onClick={() => setShowNew(true)}
            className="text-[13px] font-semibold text-[#7f70ff] bg-transparent border-none cursor-pointer"
          >
            + Añadir
          </button>
        </div>

        {habits.length === 0 ? (
          <p className="text-[13px] text-[#999] m-0 leading-relaxed">
            Programa un hábito para que su tarea aparezca cada día que elijas.
          </p>
        ) : (
          <div className="flex flex-col">
            {habits.map((habit, i) => {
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
                  onClick={() => setOpenId(habit.id)}
                  className={`flex items-center gap-2.5 py-2.5 bg-transparent border-none cursor-pointer text-left w-full ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}
                >
                  <ActivityIcon icon={activity.icon} color={activity.color} size={18} className="shrink-0" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[14px] font-medium text-[#333] truncate m-0">{habit.name}</p>
                    <p className={`text-[11px] m-0 mt-0.5 ${state.kind === 'done' ? 'text-[#34c77b]' : state.kind === 'pending' ? 'text-[#7f70ff]' : 'text-[#999]'}`}>
                      {line}
                    </p>
                  </div>
                  {state.kind === 'done' && (
                    <span className="w-5 h-5 rounded-full bg-[#34c77b] flex items-center justify-center shrink-0">
                      <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3.4" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                    </span>
                  )}
                </button>
              );
            })}
          </div>
        )}
      </div>

      <AnimatePresence>
        {openHabit && (
          <HabitDetailModal
            key={openHabit.id}
            habit={openHabit}
            occurrences={occurrences}
            activities={activities}
            today={today}
            weekStart={weekStart}
            onBack={() => setOpenId(null)}
            onSave={(updates) => onUpdate(openHabit.id, updates)}
            onDelete={() => { onDelete(openHabit.id); setOpenId(null); }}
            onEdit={() => setEditingId(openHabit.id)}
          />
        )}
      </AnimatePresence>

      <NewHabitModal
        isOpen={showNew || !!editingHabit}
        onClose={() => { setShowNew(false); setEditingId(null); }}
        onSave={(data) => {
          if (editingHabit) onUpdate(editingHabit.id, data);
          else onAdd({ ...data, activityId: activity.id });
        }}
        habit={editingHabit}
        defaultActivityId={activity.id}
        lockActivity
        activities={activities}
        tasks={tasks}
      />
    </>
  );
}
