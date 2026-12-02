import { useState } from 'react';
import { motion } from 'framer-motion';
import type { Activity, Habit, HabitOccurrence } from '../../types';
import { useBackHandler } from '../../hooks/useBackHandler';
import { HABIT_DAY_LETTERS, WEEK_ORDER, dayNameOfKey, habitState, habitVisual } from '../../utils/habits';
import { ActivityIcon } from '../ui/ActivityIcon';
import { BackButton, DETAIL_HEADER_TOP } from '../ui/DetailScreen';
import { HabitWeekGrid } from './HabitWeekGrid';

interface Props {
  habit: Habit;
  occurrences: HabitOccurrence[];
  activities: Activity[];
  today: string;
  weekStart: Date;
  onBack: () => void;
  onSave: (updates: Partial<Habit>) => void;
  onDelete: () => void;
  onEdit: () => void;
}

const STATUS_TEXT: Record<HabitOccurrence['status'], string> = {
  completed: 'Cumplido',
  pending: 'Pendiente',
  missed: 'Perdido',
};

/** Vista de un hábito: estado de hoy, programación, obligación e historial. */
export function HabitDetailModal({
  habit, occurrences, activities, today, weekStart, onBack, onSave, onDelete, onEdit,
}: Props) {
  useBackHandler(true, onBack);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const activity = activities.find((a) => a.id === habit.activityId);
  const { color, icon } = habitVisual(habit, activities);
  const state = habitState(habit, occurrences, today);
  const chosenTask = habit.taskId ? habit.taskId : undefined;

  const mine = occurrences
    .filter((o) => o.habitId === habit.id)
    .sort((a, b) => (a.date < b.date ? 1 : -1))
    .slice(0, 12);

  const toggleDay = (day: number) => {
    const days = habit.daysOfWeek.includes(day)
      ? habit.daysOfWeek.filter((d) => d !== day)
      : [...habit.daysOfWeek, day].sort();
    if (days.length === 0) return;
    onSave({ daysOfWeek: days });
  };

  const headline =
    state.kind === 'done' ? '¡Excelente, buen trabajo!'
      : state.kind === 'pending' ? (state.todayScheduled ? 'Hoy toca' : 'Nada para hoy')
        : 'Nada para hoy';

  const detail =
    state.kind === 'done'
      ? `Hábito completado${state.next ? ` · Siguiente día: ${dayNameOfKey(state.next)}` : ''}`
      : state.kind === 'pending'
        ? (state.since === today
          ? 'Tienes la obligación de hoy pendiente'
          : `Pendiente desde el ${dayNameOfKey(state.since)}`)
        : (state.next ? `Siguiente día: ${dayNameOfKey(state.next)}` : 'Sin próximos días programados');

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed inset-0 z-[1700] bg-[#f7f6f9] flex flex-col"
    >
      <div className="flex items-center gap-3 px-4 pb-3 shrink-0" style={{ paddingTop: DETAIL_HEADER_TOP }}>
        <BackButton onClick={onBack} />
        <div className="flex items-center gap-2 flex-1 min-w-0">
          {icon
            ? <ActivityIcon icon={icon} color={color} size={22} className="shrink-0" />
            : (
              <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={color} strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0">
                <circle cx="12" cy="12" r="9" />
                <path d="M8 12.5l2.6 2.6L16 9.5" />
              </svg>
            )}
          <h1 className="text-[20px] font-bold text-[#333] m-0 truncate">{habit.name}</h1>
        </div>
        <button
          onClick={onEdit}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors active:scale-90 border-none bg-transparent cursor-pointer shrink-0"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-8 flex flex-col gap-4">
        {/* Estado de hoy */}
        <div
          className="p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] flex items-center gap-3"
          style={{ background: state.kind === 'done' ? '#e9f9f0' : '#ffffff' }}
        >
          <div
            className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
            style={{ background: state.kind === 'done' ? '#34c77b' : `${color}1f` }}
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke={state.kind === 'done' ? '#fff' : color} strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round">
              <path d="M5 13l4 4L19 7" />
            </svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className={`text-[15px] font-bold m-0 ${state.kind === 'done' ? 'text-[#1f8f57]' : 'text-[#333]'}`}>{headline}</p>
            <p className={`text-[12px] m-0 mt-0.5 ${state.kind === 'done' ? 'text-[#4a9d73]' : 'text-[#999]'}`}>{detail}</p>
          </div>
        </div>

        {/* Programación */}
        <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
          <p className="eyebrow m-0 mb-3">Programación</p>
          <div className="flex justify-between gap-1">
            {WEEK_ORDER.map((day) => {
              const active = habit.daysOfWeek.includes(day);
              return (
                <button
                  key={day}
                  onClick={() => toggleDay(day)}
                  className={`w-9 h-9 rounded-full text-[13px] font-bold border-none cursor-pointer transition-all ${
                    active ? 'text-white' : 'bg-[#f4f2fa] text-[#999]'
                  }`}
                  style={active ? { background: color } : undefined}
                >
                  {HABIT_DAY_LETTERS[day]}
                </button>
              );
            })}
          </div>
        </div>

        {/* Obligación del día */}
        <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
          <div className="flex items-center justify-between px-4 pt-4 pb-2">
            <p className="eyebrow m-0">Obligación</p>
            <button onClick={onEdit} className="text-[13px] font-semibold text-[#7f70ff] bg-transparent border-none cursor-pointer">
              Cambiar
            </button>
          </div>
          <p className="text-[14px] font-medium text-[#333] m-0 px-4 pb-4">
            {chosenTask
              ? 'Avance de la tarea elegida'
              : activity
                ? `Tarea-actividad de ${activity.name}`
                : 'Tarea propia del hábito'}
          </p>
        </div>

        {/* Cuadritos de la semana */}
        <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
          <p className="eyebrow m-0 mb-3">Semana</p>
          <HabitWeekGrid
            habits={[habit]}
            occurrences={occurrences}
            activities={activities}
            weekStart={weekStart}
            today={today}
          />
        </div>

        {/* Historial */}
        <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
          <p className="eyebrow m-0 px-4 pt-4 pb-2">Historial</p>
          {mine.length === 0 ? (
            <p className="text-[13px] text-[#999] m-0 px-4 pb-4">Todavía no hay días registrados.</p>
          ) : (
            mine.map((occ, i) => (
              <div key={occ.id} className={`flex items-center justify-between px-4 py-3 ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}>
                <span className="text-[13px] text-[#555] capitalize">{dayNameOfKey(occ.date)} {occ.date.slice(8)}</span>
                <span
                  className="text-[12px] font-semibold"
                  style={{ color: occ.status === 'completed' ? '#34c77b' : occ.status === 'pending' ? color : '#b0b0bb' }}
                >
                  {STATUS_TEXT[occ.status]}
                </span>
              </div>
            ))
          )}
        </div>

        {/* Acciones */}
        <div className="flex flex-col gap-2">
          <button
            onClick={() => onSave({ paused: !habit.paused })}
            className="w-full py-3 rounded-xl text-[14px] font-semibold border-none cursor-pointer bg-white text-[#555] shadow-[2px_2px_6px_#e6e6e6,-2px_-2px_6px_#ffffff]"
          >
            {habit.paused ? 'Reanudar hábito' : 'Pausar hábito'}
          </button>
          {!confirmDelete ? (
            <button
              onClick={() => setConfirmDelete(true)}
              className="w-full py-3 rounded-xl text-[14px] font-semibold border-none cursor-pointer bg-transparent text-[#ff5252]"
            >
              Eliminar hábito
            </button>
          ) : (
            <div className="flex gap-2">
              <button
                onClick={() => setConfirmDelete(false)}
                className="flex-1 py-3 rounded-xl text-[14px] font-semibold border-none cursor-pointer bg-[#f0f0f0] text-[#777]"
              >
                Cancelar
              </button>
              <button
                onClick={onDelete}
                className="flex-1 py-3 rounded-xl text-[14px] font-semibold border-none cursor-pointer bg-[#ff5252] text-white"
              >
                Sí, eliminar
              </button>
            </div>
          )}
        </div>
      </div>
    </motion.div>
  );
}
