import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Activity, Habit, Task } from '../../types';
import { useBackHandler } from '../../hooks/useBackHandler';
import type { HabitInput } from '../../hooks/useHabits';
import {
  DEFAULT_HABIT_COLOR, DEFAULT_HABIT_ICON, HABIT_COLORS, HABIT_DAY_LETTERS, WEEK_ORDER,
} from '../../utils/habits';
import { ActivityIcon, ActivityIconPicker } from '../ui/ActivityIcon';
import { CheckGlyph } from './HabitWeekGrid';
import { hexToRgba } from './trackerUtils';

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

/** Crear o editar un hábito: nombre, días de la semana, actividad, ícono y color. */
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
  const [icon, setIcon] = useState(habit?.icon ?? DEFAULT_HABIT_ICON);
  const [color, setColor] = useState(habit?.color ?? DEFAULT_HABIT_COLOR);
  /** Hábito sin título propio: sus días crean tareas-actividad. */
  const [activityOnly, setActivityOnly] = useState(habit?.activityOnly ?? false);
  const [pickerOpen, setPickerOpen] = useState(false);
  /** Hoja abierta con la biblioteca de íconos o la paleta de colores. */
  const [sheet, setSheet] = useState<'icon' | 'color' | null>(null);
  useBackHandler(pickerOpen, () => setPickerOpen(false));
  useBackHandler(sheet !== null, () => setSheet(null));

  const activity = activities.find((a) => a.id === activityId);
  const pickedTask = taskId ? tasks.find((t) => t.id === taskId) : undefined;
  /** Hábito traído de una tarea: el título se hereda y no se edita. */
  const isLinked = !!pickedTask;

  // Colores propios de hábitos, sin repetir los que ya usa una actividad.
  const colorOptions = useMemo(
    () => HABIT_COLORS.filter((c) => !activities.some((a) => a.color.toLowerCase() === c.toLowerCase())),
    [activities],
  );

  // Con actividad elegida, ícono y color salen de ella.
  const shownColor = activity?.color ?? color;

  const eligibleTasks = useMemo(
    () => tasks
      .filter((t) => !t.completed && !t.isSeparator && !t.isActivityOnly && !t.linkedTaskId && !t.id.startsWith('hbt_') && !!t.title.trim())
      .filter((t) => !activityId || t.activityId === activityId)
      .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime())
      .slice(0, 60),
    [tasks, activityId],
  );

  const toggleDay = (day: number) => {
    setDays((prev) => (prev.includes(day) ? prev.filter((d) => d !== day) : [...prev, day].sort()));
  };

  const pickTask = (task: Task) => {
    setTaskId(task.id);
    setName(task.title);
    setActivityOnly(false);
    if (task.activityId) setActivityId(task.activityId);
    setPickerOpen(false);
  };

  const canCreate = days.length > 0 && (!!name.trim() || !!pickedTask || !!activityId);

  const handleSubmit = () => {
    if (!canCreate) return;
    const trimmed = name.trim();
    // Tarea sin actividad: su texto es el del hábito y de sus próximas tareas.
    const title = trimmed || pickedTask?.title.trim() || activity?.name || '';
    const linked = pickedTask && pickedTask.activityId === activityId ? pickedTask.id : undefined;
    onSave({
      name: title,
      daysOfWeek: days,
      activityId: activityId || undefined,
      taskId: linked,
      activityOnly: !!activityId && (activityOnly || (!trimmed && !pickedTask)),
      icon: activityId ? undefined : icon,
      color: activityId ? undefined : color,
    });
  };

  return (
    <div className="flex flex-col gap-4">
      <div className="relative">
        <input
          type="text"
          value={name}
          onChange={(e) => { if (isLinked) return; setName(e.target.value); setActivityOnly(false); }}
          onKeyDown={(e) => e.key === 'Enter' && handleSubmit()}
          placeholder="¿Qué hábito quieres crear?"
          readOnly={isLinked}
          autoFocus={!habit}
          className={`w-full border rounded-xl py-3 pl-3.5 pr-10 text-[15px] outline-none transition-colors ${
            isLinked
              ? 'border-[#7f70ff]/30 bg-[#f0edff] text-[#7f70ff] font-medium cursor-default'
              : 'border-[#e4e4ed] text-[#333] bg-[#fafafc] focus:border-[#7f70ff] focus:bg-white'
          }`}
        />
        {(!name.trim() || isLinked) && (
          <button
            type="button"
            onClick={() => setPickerOpen(true)}
            aria-label="Traer desde una tarea"
            title={pickedTask ? `Tarea: ${pickedTask.title}` : 'Vincular una tarea'}
            className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full bg-transparent border-none cursor-pointer text-[#999] hover:bg-[#f0f0f5] transition-colors"
          >
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="9 7 17 7 17 15" /></svg>
          </button>
        )}
      </div>

      {!activityId && (
        <div className="flex gap-2.5">
          <button
            type="button"
            onClick={() => setSheet('icon')}
            aria-label="Elegir ícono"
            className="flex-1 h-11 rounded-xl flex items-center justify-center gap-2 border-none cursor-pointer bg-[#f7f6f9] transition-transform active:scale-[0.98]"
            style={{ boxShadow: `inset 0 0 0 1.5px ${hexToRgba(color, 0.28)}` }}
          >
            <ActivityIcon icon={icon} color={color} size={19} />
            <span className="text-[13px] font-semibold text-[#555]">Ícono</span>
          </button>
          <button
            type="button"
            onClick={() => setSheet('color')}
            aria-label="Elegir color"
            className="flex-1 h-11 rounded-xl flex items-center justify-center gap-2 border-none cursor-pointer bg-[#f7f6f9] transition-transform active:scale-[0.98]"
            style={{ boxShadow: 'inset 0 0 0 1.5px #e4e1ee' }}
          >
            <span
              className="w-[18px] h-[18px] rounded-full shrink-0"
              style={{ background: color, boxShadow: '0 0 0 2px #fff, 0 0 0 3px rgba(0,0,0,0.06)' }}
            />
            <span className="text-[13px] font-semibold text-[#555]">Color</span>
          </button>
        </div>
      )}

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
                  active ? 'text-white' : 'bg-[#f4f2fa] text-[#999]'
                }`}
                style={active ? { background: shownColor, boxShadow: `2px 4px 10px ${shownColor}4d` } : undefined}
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

      {/* Biblioteca de íconos y paleta de colores */}
      <AnimatePresence>
        {sheet && (
          <div
            className="fixed inset-0 bg-black/40 z-[10000] flex items-end justify-center"
            onClick={(e) => { e.stopPropagation(); setSheet(null); }}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] bg-white rounded-t-[28px] p-5 pb-7 shadow-[0_-10px_40px_rgba(0,0,0,0.15)] max-h-[70vh] overflow-y-auto no-scrollbar"
            >
              <div className="w-10 h-1.5 rounded-full bg-[#e0e0e0] mx-auto mb-4" />
              <p className="text-[16px] font-bold text-[#333] m-0 mb-3">{sheet === 'icon' ? 'Ícono' : 'Color'}</p>
              {sheet === 'icon' ? (
                <ActivityIconPicker value={icon} color={color} onChange={(v) => { setIcon(v); setSheet(null); }} />
              ) : (
                <div className="grid grid-cols-4 gap-3 place-items-center">
                  {colorOptions.map((c) => (
                    <button
                      key={c}
                      type="button"
                      onClick={() => { setColor(c); setSheet(null); }}
                      aria-label={`Color ${c}`}
                      aria-pressed={color === c}
                      className="w-11 h-11 rounded-full border-none cursor-pointer flex items-center justify-center transition-transform active:scale-95"
                      style={{
                        background: c,
                        transform: color === c ? 'scale(1.1)' : undefined,
                        boxShadow: color === c ? `0 0 0 2.5px #fff, 0 0 0 4.5px ${c}` : undefined,
                      }}
                    >
                      {color === c && (
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round">
                          <path d="M20 6L9 17l-5-5" />
                        </svg>
                      )}
                    </button>
                  ))}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>

      <div className="flex gap-3">
        <button
          onClick={onCancel}
          className="flex-1 border-none py-2.5 rounded-xl text-sm font-semibold cursor-pointer bg-[#f0f0f0] text-[#666] hover:bg-[#e4e4e4] transition-colors"
        >
          Cancelar
        </button>
        <button
          onClick={handleSubmit}
          disabled={!canCreate}
          className="flex-1 border-none py-2.5 rounded-xl text-sm font-semibold cursor-pointer bg-[#7f70ff] text-white shadow-[2px_4px_10px_rgba(127,112,255,0.3)] hover:bg-[#6c5dd4] transition-colors disabled:opacity-40 disabled:cursor-not-allowed disabled:shadow-none"
        >
          {habit ? 'Guardar' : 'Crear'}
        </button>
      </div>

      {/* Selector de tarea para el hábito */}
      <AnimatePresence>
        {pickerOpen && (
          <div
            className="fixed inset-0 bg-black/40 z-[10000] flex items-end justify-center"
            onClick={(e) => { e.stopPropagation(); setPickerOpen(false); }}
          >
            <motion.div
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              exit={{ y: '100%' }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
              onClick={(e) => e.stopPropagation()}
              className="w-full max-w-[420px] bg-white rounded-t-[28px] p-5 pb-7 shadow-[0_-10px_40px_rgba(0,0,0,0.15)] max-h-[70vh] flex flex-col"
            >
              <div className="w-10 h-1.5 rounded-full bg-[#e0e0e0] mx-auto mb-4 shrink-0" />
              <p className="text-[16px] font-bold text-[#333] m-0 mb-3 shrink-0">Elegir tarea</p>
              {eligibleTasks.length === 0 ? (
                <p className="text-[13px] text-[#999] m-0 pb-2">
                  {activityId ? 'No hay tareas de esta actividad.' : 'No hay tareas disponibles.'}
                </p>
              ) : (
                <div className="flex flex-col gap-1 overflow-y-auto no-scrollbar">
                  {eligibleTasks.map((t) => {
                    const act = activities.find((a) => a.id === t.activityId);
                    return (
                      <button
                        key={t.id}
                        type="button"
                        onClick={() => pickTask(t)}
                        className="flex items-center gap-2.5 px-3 py-2.5 rounded-xl bg-[#f7f6f9] border-none cursor-pointer text-left active:scale-[0.99] transition-transform"
                      >
                        {act
                          ? <ActivityIcon icon={act.icon} color={act.color} size={16} className="shrink-0" />
                          : <CheckGlyph color="#c8c8d0" size={16} />}
                        <span className="flex-1 min-w-0 text-[14px] font-medium text-[#333] truncate">{t.title}</span>
                        {act && <span className="text-[11px] text-[#a0a0a0] shrink-0 max-w-[90px] truncate">{act.name}</span>}
                      </button>
                    );
                  })}
                </div>
              )}
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
}
