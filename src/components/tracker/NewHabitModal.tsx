import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Activity, Habit, Task } from '../../types';
import { useBackHandler } from '../../hooks/useBackHandler';
import type { HabitInput } from '../../hooks/useHabits';
import { HABIT_DAY_LETTERS, WEEK_ORDER } from '../../utils/habits';
import { ActivityIcon } from '../ui/ActivityIcon';
import { CheckGlyph } from './HabitWeekGrid';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  onSave: (data: HabitInput) => void;
  habit?: Habit | null;
  defaultActivityId?: string;
  /** En la vista de una actividad, la actividad no se cambia. */
  lockActivity?: boolean;
  activities: Activity[];
  tasks: Task[];
}

/** Crear o editar un hábito: nombre, días de la semana, actividad y tarea. */
export function NewHabitModal({ isOpen, onClose, onSave, habit, ...rest }: Props) {
  useBackHandler(isOpen, onClose);

  return (
    <AnimatePresence>
      {isOpen && (
        <div className="fixed inset-0 bg-black/40 z-[9999] flex items-end justify-center" onClick={onClose}>
          <motion.div
            initial={{ y: '100%' }}
            animate={{ y: 0 }}
            exit={{ y: '100%' }}
            transition={{ duration: 0.2, ease: 'easeOut' }}
            onClick={(e) => e.stopPropagation()}
            className="w-full max-w-[420px] bg-white rounded-t-[28px] p-5 pb-7 shadow-[0_-10px_40px_rgba(0,0,0,0.15)] max-h-[88vh] overflow-y-auto no-scrollbar"
          >
            <div className="w-10 h-1.5 rounded-full bg-[#e0e0e0] mx-auto mb-4" />
            <p className="text-[16px] font-bold text-[#333] m-0 mb-4">{habit ? 'Editar hábito' : 'Nuevo hábito'}</p>
            <HabitForm habit={habit} onCancel={onClose} onSave={(data) => { onSave(data); onClose(); }} {...rest} />
          </motion.div>
        </div>
      )}
    </AnimatePresence>
  );
}

interface FormProps {
  habit?: Habit | null;
  defaultActivityId?: string;
  lockActivity?: boolean;
  activities: Activity[];
  tasks: Task[];
  onCancel: () => void;
  onSave: (data: HabitInput) => void;
}

function HabitForm({ habit, defaultActivityId, lockActivity, activities, tasks, onCancel, onSave }: FormProps) {
  const [name, setName] = useState(habit?.name ?? '');
  const [days, setDays] = useState<number[]>(habit?.daysOfWeek ?? []);
  const [activityId, setActivityId] = useState<string | undefined>(habit?.activityId ?? defaultActivityId);
  const [taskId, setTaskId] = useState<string | undefined>(habit?.taskId);

  const eligibleTasks = useMemo(
    () => tasks
      .filter((t) => !t.completed && !t.isSeparator && !t.isActivityOnly && !!t.title.trim())
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 40),
    [tasks],
  );

  const toggleDay = (day: number) => {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()));
  };

  const handleSubmit = () => {
    if (!name.trim() || days.length === 0) return;
    onSave({
      name: name.trim(),
      daysOfWeek: days,
      activityId: activityId || undefined,
      taskId: taskId || undefined,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <input
        type="text"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
        placeholder="Nombre del hábito"
        autoFocus
        className="w-full bg-[#f7f6f9] rounded-xl border-none py-2.5 px-3.5 text-[15px] text-[#333] placeholder:text-[#aaa] outline-none shadow-[inset_2px_2px_5px_#e6e6e6,inset_-2px_-2px_5px_#ffffff]"
      />

      <div className="flex flex-col gap-2">
        <span className="eyebrow">Días</span>
        <div className="flex justify-between gap-1">
          {WEEK_ORDER.map((day) => {
            const active = days.includes(day);
            return (
              <button
                key={day}
                type="button"
                onClick={() => toggleDay(day)}
                className={`w-9 h-9 rounded-full text-[13px] font-bold border-none cursor-pointer transition-all ${
                  active ? 'bg-[#7f70ff] text-white shadow-[2px_4px_10px_rgba(127,112,255,0.3)]' : 'bg-[#f4f2fa] text-[#999]'
                }`}
              >
                {HABIT_DAY_LETTERS[day]}
              </button>
            );
          })}
        </div>
      </div>

      {!lockActivity && (
        <div className="flex flex-col gap-2">
          <span className="eyebrow">Actividad</span>
          <div className="flex flex-wrap gap-2">
            <button
              type="button"
              onClick={() => setActivityId(undefined)}
              className={`px-3 py-1.5 rounded-full text-[13px] font-semibold border-none cursor-pointer ${
                activityId ? 'bg-[#f4f2fa] text-[#999]' : 'bg-[#7f70ff] text-white'
              }`}
            >
              Sin actividad
            </button>
            {activities.map((a) => (
              <button
                key={a.id}
                type="button"
                onClick={() => setActivityId(a.id)}
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-full text-[13px] font-semibold border-none cursor-pointer ${
                  activityId === a.id ? 'text-white' : 'bg-[#f4f2fa] text-[#777]'
                }`}
                style={activityId === a.id ? { background: a.color } : undefined}
              >
                <ActivityIcon icon={a.icon} color={activityId === a.id ? '#fff' : a.color} size={14} />
                {a.name}
              </button>
            ))}
          </div>
        </div>
      )}

      <div className="flex flex-col gap-2">
        <span className="eyebrow">Tarea (opcional)</span>
        <div className="flex flex-col gap-1 max-h-[160px] overflow-y-auto no-scrollbar">
          <button
            type="button"
            onClick={() => setTaskId(undefined)}
            className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-none cursor-pointer text-left ${
              taskId ? 'bg-white text-[#777]' : 'bg-[#f4f2fa] text-[#333]'
            }`}
          >
            <CheckGlyph color={taskId ? '#c8c8d0' : '#7f70ff'} size={16} />
            <span className="text-[13px] font-semibold">
              {activityId ? 'Tarea-actividad de la actividad' : 'Tarea propia del hábito'}
            </span>
          </button>
          {eligibleTasks.map((t) => (
            <button
              key={t.id}
              type="button"
              onClick={() => setTaskId(t.id)}
              className={`flex items-center gap-2 px-3 py-2.5 rounded-xl border-none cursor-pointer text-left ${
                taskId === t.id ? 'bg-[#f4f2fa]' : 'bg-white'
              }`}
            >
              <CheckGlyph color={taskId === t.id ? '#7f70ff' : '#d6d3e3'} size={16} />
              <span className="text-[13px] font-medium text-[#333] truncate">{t.title}</span>
            </button>
          ))}
        </div>
        <p className="text-[11px] text-[#a0a0a0] m-0 leading-relaxed">
          Cada día programado se crea su tarea. Con una tarea elegida se crea un avance y, al completarla, podrás elegir otra.
        </p>
      </div>

      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 border-none py-2.5 rounded-xl text-sm font-semibold cursor-pointer bg-[#f0f0f0] text-[#666] hover:bg-[#e4e4e4] transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!name.trim() || days.length === 0}
          className="flex-1 border-none py-2.5 rounded-xl text-sm font-semibold cursor-pointer bg-[#7f70ff] text-white shadow-[2px_4px_10px_rgba(127,112,255,0.3)] hover:bg-[#6c5dd4] transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          {habit ? 'Guardar' : 'Crear'}
        </button>
      </div>
    </div>
  );
}
