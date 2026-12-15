import { useState, memo, useRef, useCallback, useEffect, forwardRef } from 'react';
import { AnimatePresence, motion } from 'framer-motion';
import type { Task, SortMode } from '../../types';
import { useAuth } from '../../context/AuthContext';
import { useSettings } from '../../context/SettingsContext';
import { useDeviceCapability } from '../../context/DeviceCapabilityContext';
import { playCompleteSound } from '../../utils/sound';
import { hapticMedium, hapticHeavy } from '../../utils/haptic';
import { Sparkles } from './Sparkles';
import { ActivityCheckRing } from './ActivityCheckRing';
import { useUserStorage } from '../../hooks/useUserStorage';
import { formatElapsed, type RunningTimer, type TrackerDraft } from '../../hooks/useTimeTracker';
import { formatHHMM } from '../../utils/timeFormat';
import { saveRunningSession, removeTrackedActivityTask, runningDuration } from '../../shared/runningSession';
import { completeTaskAdvances } from '../../shared/advances';
import { requestFocusView } from '../../shared/focusRequest';

/** Estado del cronómetro en curso (compartido por todos los ítems). */
function useRunningTracker() {
  const [running, setRunning] = useUserStorage<RunningTimer | null>('tracker-running', null);
  const [draft, setDraft] = useUserStorage<TrackerDraft>('tracker-draft', { activityId: '', description: '', notes: '' });
  return { running, setRunning, draft, setDraft };
}

interface Props {
  task: Task;
  onToggle: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onExpand: (id: string) => void;
  sortMode?: SortMode;
  reorderable?: boolean;
  dragId?: string | null;
  overlay?: boolean;
  /** Dentro de la lista virtualizada: sin animación de layout (el wrapper ya posiciona). */
  virtualized?: boolean;
  listTag?: string;
  compact?: boolean;
  hideListTag?: boolean;
  hideDueDate?: boolean;
  overdueDays?: number;
  onDragPointerDown?: (e: React.PointerEvent, id: string) => void;
  onDragPointerEnd?: () => void;
  activityColor?: string;
  activityName?: string;
  /** Tareas-actividad y avances: lanza el Timer (o lo reanuda) con esa fila. */
  onStartActivity?: (task: Task) => void;
}

const GOLD = '#eab308';

const IconNotes = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>);
const IconSub = () => (<svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>);
const IconFlag = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" /><line x1="4" y1="22" x2="4" y2="15" /></svg>);
const IconCal = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>);
const IconLink = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>);
const IconRepeat = () => (<svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="17 1 21 5 17 9" /><path d="M3 11V9a4 4 0 0 1 4-4h14" /><polyline points="7 23 3 19 7 15" /><path d="M21 13v2a4 4 0 0 1-4 4H3" /></svg>);

function arePropsEqual(prev: Props, next: Props): boolean {
  const a = prev.task, b = next.task;
  return (
    a.id === b.id &&
    a.completed === b.completed &&
    a.isImportant === b.isImportant &&
    a.title === b.title &&
    a.notes === b.notes &&
    a.scheduledDate === b.scheduledDate &&
    a.scheduledTime === b.scheduledTime &&
    a.dueDate === b.dueDate &&
    a.totalTimeSpent === b.totalTimeSpent &&
    a.linkedTaskId === b.linkedTaskId &&
    a.isActivityOnly === b.isActivityOnly &&
    a.activityId === b.activityId &&
    (a.repeat?.enabled ?? false) === (b.repeat?.enabled ?? false) &&
    (a.subtasks?.length ?? 0) === (b.subtasks?.length ?? 0) &&
    (a.links?.length ?? 0) === (b.links?.length ?? 0) &&
    prev.activityColor === next.activityColor &&
    prev.activityName === next.activityName &&
    prev.onStartActivity === next.onStartActivity &&
    prev.listTag === next.listTag &&
    prev.sortMode === next.sortMode &&
    prev.reorderable === next.reorderable &&
    prev.dragId === next.dragId &&
    prev.virtualized === next.virtualized &&
    prev.compact === next.compact &&
    prev.hideListTag === next.hideListTag &&
    prev.hideDueDate === next.hideDueDate &&
    prev.overdueDays === next.overdueDays &&
    prev.onToggle === next.onToggle &&
    prev.onUpdate === next.onUpdate &&
    prev.onExpand === next.onExpand
  );
}

export const TareaItem = memo(forwardRef<HTMLLIElement, Props>(({ task, onToggle, onUpdate, onExpand, sortMode, reorderable, dragId, overlay, virtualized, listTag, compact, hideListTag, hideDueDate, overdueDays, onDragPointerDown, onDragPointerEnd, activityColor, activityName, onStartActivity }: Props, ref) => {
  const { settings } = useSettings();
  const { user } = useAuth();
  const cap = useDeviceCapability();
  const tracker = useRunningTracker();
  const isAdvance = !!task.linkedTaskId;
  // Un avance se registra sobre su tarea original: el draft guarda el id del
  // original en `taskId` y el del avance en `avanceTaskId`. Si el cronómetro se
  // inició directamente sobre la tarea original (sin pasar por el avance), sus
  // avances también cuentan como registrándose.
  const isTimerActive = !!tracker.running
    && tracker.running.startedAt !== null
    && (tracker.draft.taskId === task.id
      || (isAdvance && (tracker.draft.avanceTaskId === task.id || tracker.draft.taskId === task.linkedTaskId)));
  // Tiempo que lleva registrándose la tarea en el Timer (se refresca por segundo).
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!isTimerActive) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [isTimerActive]);
  const runningElapsed = isTimerActive && tracker.running ? runningDuration(tracker.running, now) : 0;
  const [optimistic, setOptimistic] = useState(false);
  const [sparkle, setSparkle] = useState(false);
  const [completingImportant, setCompletingImportant] = useState(false);
  const [showCompletedText, setShowCompletedText] = useState(false);
  const [rectSize, setRectSize] = useState<{ w: number; h: number } | null>(null);
  const liRef = useRef<HTMLLIElement>(null);
  // Combina la ref interna (medición) con la ref externa que exige AnimatePresence popLayout.
  // La función es estable: si cambiara en cada render, el nodo se des/re-engancharía.
  const extRef = useRef(ref);
  extRef.current = ref;
  const setLiRef = useCallback((el: HTMLLIElement | null) => {
    liRef.current = el;
    const r = extRef.current;
    if (typeof r === 'function') r(el);
    else if (r) (r as React.MutableRefObject<HTMLLIElement | null>).current = el;
  }, []);

  const isCompleted = task.completed;
  const isChecked = task.completed || optimistic;
  const isDragged = dragId === task.id;
  // Color del botón de reanudar de las tareas-actividad.
  const playColor = isCompleted ? '#b0b0b0' : (activityColor ?? '#7f70ff');
  // Tareas-actividad: conservan la línea de color en el borde izquierdo de la tarjeta.
  const barColor = task.isActivityOnly && activityColor && !isCompleted ? activityColor : undefined;
  // Importante en una tarea-actividad: el amarillo entra desde la derecha (donde
  // está la estrella) y muere a la mitad, mezclándose con el color de la actividad.
  const activityTint = task.isActivityOnly && activityColor && !isCompleted ? activityColor : undefined;
  const importantGlow = task.isImportant && !isCompleted;

  // Información adicional para mostrar en la tarjeta
  const hasNotes = !!task.notes?.replace(/<[^>]*>/g, '').trim();
  const subTotal = task.subtasks?.length || 0;
  const hasSub = subTotal > 0;
  // En la vista Principal (listTag definido) solo se muestran la lista y la fecha;
  // el resto de iconos (notas, subtareas, fecha límite) aparecen en su lista propia.
  const inPrincipal = !!listTag || !!compact;
  const showListTag = !!listTag && !hideListTag;
  const isActivityOnly = !!task.isActivityOnly;
  const isLinked = isAdvance;
  const showDeadline = !isActivityOnly && !isLinked && typeof task.dueDate === 'string' && !!task.dueDate && sortMode !== 'deadline' && !inPrincipal;
  const showDue = !isActivityOnly && !isLinked && typeof task.scheduledDate === 'string' && !!task.scheduledDate && sortMode !== 'date' && !hideDueDate;
  const showNotes = !isActivityOnly && !isLinked && hasNotes && !inPrincipal;
  const showSub = !isActivityOnly && !isLinked && hasSub && !inPrincipal;
  const showLinks = !isActivityOnly && !isLinked && (task.links?.length ?? 0) > 0 && !inPrincipal;
  const showRepeat = !!task.repeat?.enabled && !inPrincipal;
  const showOverdue = overdueDays != null && overdueDays > 0;
  // Orden personalizado: una tarea fechada en días pasados se marca "Atrasado".
  const lateKey = typeof task.scheduledDate === 'string' && task.scheduledDate
    ? task.scheduledDate
    : typeof task.dueDate === 'string' && task.dueDate ? task.dueDate : '';
  const isLateCustom = sortMode === 'custom' && !isCompleted && !!lateKey
    && new Date(lateKey + 'T00:00:00') < new Date(new Date().setHours(0, 0, 0, 0));
  const showTimeSpent = (task.totalTimeSpent || 0) > 0;
  const hasInfo = showNotes || showSub || showDeadline || showDue || showListTag || showOverdue || isLateCustom || showTimeSpent || showLinks || showRepeat;

  const dueLabel = () => {
    if (typeof task.scheduledDate !== 'string' || !task.scheduledDate) return '';
    const d = new Date(task.scheduledDate + 'T00:00:00');
    let s = d.toLocaleDateString('es-CO', { day: 'numeric', month: 'short' });
    if (typeof task.scheduledTime === 'string' && task.scheduledTime) {
      s += ` · ${formatHHMM(task.scheduledTime, settings.timeFormat)}`;
    }
    return s;
  };

  const handleComplete = (e: React.MouseEvent | React.ChangeEvent) => {
    e.stopPropagation();
    if (!task.completed) {
      hapticHeavy();
      if (task.isImportant) {
        const el = liRef.current;
        if (el) setRectSize({ w: el.offsetWidth, h: el.offsetHeight });
        setCompletingImportant(true);
        if (settings.sounds) playCompleteSound();
        setTimeout(() => setShowCompletedText(true), 550);
        setTimeout(() => onToggle(task.id), 1300);
      } else {
        setOptimistic(true);
        setSparkle(true);
        if (settings.sounds) playCompleteSound();
        setTimeout(() => { onToggle(task.id); setSparkle(false); setOptimistic(false); }, 450);
      }
    } else {
      onToggle(task.id);
    }
  };

  const handleImportant = (e: React.MouseEvent) => {
    e.stopPropagation();
    hapticMedium();
    onUpdate(task.id, { isImportant: !task.isImportant });
  };

  // Tarea-actividad en curso: el check completa la actividad. Detiene el
  // cronómetro, guarda el registro y retira la tarea de la lista (misma regla
  // que el Timer), con la animación de completado de cualquier tarea.
  // Mientras se completa, el check sigue visible aunque el cronómetro ya se
  // haya detenido (evita que el botón vuelva al play durante la animación).
  const showActivityCheck = isTimerActive || sparkle;

  // Tocar el check de una tarea-actividad en curso abre la pantalla Focus
  // (donde se ve y controla la sesión); ya no completa la tarea desde aquí.
  const openTimer = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (sparkle) return;
    requestFocusView();
    window.dispatchEvent(new CustomEvent('app-navigate', { detail: 'cronometro' }));
  };

  const handleCompleteActivityTimer = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isChecked) return;
    const { running, draft } = tracker;
    hapticHeavy();
    setOptimistic(true);
    setSparkle(true);
    if (settings.sounds) playCompleteSound();
    if (running && user?.uid) {
      tracker.setRunning(null);
      tracker.setDraft((d) => ({ ...d, taskId: undefined, avanceTaskId: undefined }));
      void saveRunningSession(user.uid, running, draft);
    }
    setTimeout(() => {
      setSparkle(false);
      if (user?.uid) void removeTrackedActivityTask(user.uid, task.id);
    }, 450);
  };

  // Tarea normal en curso: el check guarda y finaliza el registro de tiempo,
  // completa la tarea y todos los avances existentes de ella.
  const handleCompleteTaskTimer = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isChecked) return;
    const { running, draft } = tracker;
    hapticHeavy();
    setOptimistic(true);
    setSparkle(true);
    if (settings.sounds) playCompleteSound();
    if (running && user?.uid) {
      tracker.setRunning(null);
      tracker.setDraft((d) => ({ ...d, taskId: undefined, avanceTaskId: undefined }));
      void saveRunningSession(user.uid, running, draft);
      void completeTaskAdvances(user.uid, task.id);
    }
    setTimeout(() => {
      setSparkle(false);
      onToggle(task.id);
    }, 450);
  };

  // Avance en curso: el check guarda el registro y completa SOLO el avance.
  // El tiempo se suma a la tarea original (saveRunningSession incrementa el
  // taskId del draft, que es el de la tarea original).
  const handleCompleteAdvanceTimer = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isChecked) return;
    const { running, draft } = tracker;
    // Si el cronómetro se inició sobre la tarea original (no desde este avance),
    // la sesión sigue siendo suya: aquí solo se completa el avance.
    const launchedHere = draft.avanceTaskId === task.id;
    hapticHeavy();
    setOptimistic(true);
    setSparkle(true);
    if (settings.sounds) playCompleteSound();
    if (launchedHere && running && user?.uid) {
      tracker.setRunning(null);
      tracker.setDraft((d) => ({ ...d, taskId: undefined, avanceTaskId: undefined }));
      void saveRunningSession(user.uid, running, draft);
    }
    setTimeout(() => {
      setSparkle(false);
      onToggle(task.id);
    }, 450);
  };

  const inner = (
    <>
      {completingImportant && rectSize && (() => {
        const { w, h } = rectSize;
        const r = Math.min(16, w / 2, h / 2);
        const half = h / 2;
        const pathUp = `M 0,${half} L 0,${r} A ${r},${r} 0 0 1 ${r},0 L ${w - r},0 A ${r},${r} 0 0 1 ${w},${r} L ${w},${half}`;
        const pathDown = `M 0,${half} L 0,${h - r} A ${r},${r} 0 0 0 ${r},${h} L ${w - r},${h} A ${r},${r} 0 0 0 ${w},${h - r} L ${w},${half}`;
        return (
          <svg className="absolute inset-0 w-full h-full pointer-events-none z-10 overflow-visible" style={{ overflow: 'visible' }} viewBox={`0 0 ${w} ${h}`} fill="none">
            <motion.path d={pathUp} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.75, ease: 'easeInOut' }} />
            <motion.path d={pathDown} stroke={GOLD} strokeWidth={2.5} strokeLinecap="round" initial={{ pathLength: 0 }} animate={{ pathLength: 1 }} transition={{ duration: 0.75, ease: 'easeInOut' }} />
          </svg>
        );
      })()}

      <div className="flex items-center w-full min-h-[24px]">
      {isActivityOnly || isAdvance ? (
        <motion.button
          type="button"
          onClick={showActivityCheck ? openTimer : (e) => { e.stopPropagation(); onStartActivity?.(task); }}
          title={showActivityCheck ? 'Ir a Focus' : isAdvance ? 'Reanudar en el Timer' : 'Empezar en el Timer'}
          className="relative flex items-center justify-center w-[20px] h-[20px] flex-none mr-3 bg-transparent border-none p-0 cursor-pointer"
          animate={{ opacity: completingImportant ? 0 : 1, scale: completingImportant ? 0.6 : 1 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
        >
          {showActivityCheck ? (
            <>
              {sparkle && <Sparkles />}
              <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ backgroundColor: isChecked ? playColor : 'transparent' }} />
              {!isChecked && <ActivityCheckRing color={playColor} />}
              <svg className={`relative w-3.5 h-3.5 text-white pointer-events-none transition-opacity duration-200 ${isChecked ? 'opacity-100' : 'opacity-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
            </>
          ) : (
            <>
              <span className="absolute left-1/2 top-1/2 -translate-x-1/2 -translate-y-1/2 w-[22px] h-[22px] rounded-full border-[1.5px]" style={{ borderColor: playColor, background: `${playColor}14` }} />
              <svg width="11" height="11" viewBox="0 0 24 24" fill={playColor} className="relative ml-[1px]"><path d="M8 5v14l11-7z" /></svg>
            </>
          )}
        </motion.button>
      ) : (
      <motion.div
        className="relative flex items-center justify-center w-[20px] h-[20px] flex-none mr-3"
        onClick={isTimerActive ? handleCompleteTaskTimer : handleComplete}
        animate={{ opacity: completingImportant ? 0 : 1, scale: completingImportant ? 0.6 : 1 }}
        transition={{ duration: 0.45, ease: 'easeInOut' }}
      >
        {sparkle && <Sparkles />}
        {isTimerActive ? (
          // Mientras se registra en el Timer, el check hace la animación de
          // "cargando" (el mismo anillo de las tareas-actividad) con el color
          // de la actividad de la tarea, si tiene una.
          <>
            <span className="absolute inset-0 rounded-full transition-colors duration-200" style={{ backgroundColor: isChecked ? playColor : 'transparent' }} />
            {!isChecked && <ActivityCheckRing color={playColor} />}
          </>
        ) : (
          <input type="checkbox" readOnly checked={isChecked} className="peer appearance-none min-w-[22px] h-[22px] border-[1.5px] border-[#d1d1d6] rounded-full cursor-pointer checked:bg-[#7f70ff] checked:border-[#7f70ff] transition-all group-hover:border-[#b0a5ff]" />
        )}
        <svg className={`absolute w-3.5 h-3.5 text-white pointer-events-none transition-opacity duration-200 ${isChecked ? 'opacity-100' : 'opacity-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
      </motion.div>
      )}

      <div className="flex-grow min-w-0 flex flex-col relative">
        <motion.span
          animate={{ opacity: completingImportant ? 0 : 1 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          className={`text-[15px] leading-snug tracking-[-0.01em] ${isCompleted ? 'text-[#a0a0a0] line-through' : 'text-[#333333]'} ${task.isActivityOnly ? 'font-semibold' : 'font-medium'}`}
        >
          {task.isActivityOnly ? (
            <span style={{ color: isCompleted ? undefined : (activityColor ?? '#7f70ff') }}>
              {activityName || 'Actividad'}
            </span>
          ) : task.title}
        </motion.span>
        {showCompletedText && (
          <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
            <Sparkles />
            <motion.span initial={{ scale: 0.7, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} transition={{ duration: 0.3, ease: 'easeOut' }} className="text-[16px] font-bold" style={{ color: GOLD }}>¡Buen trabajo!</motion.span>
          </div>
        )}
      </div>

      {(isActivityOnly || isAdvance) && isTimerActive ? (
        // Fila en curso: a la derecha, el tiempo registrado y el check que
        // guarda el registro (en un avance completa solo el avance).
        <button
          type="button"
          onClick={isAdvance ? handleCompleteAdvanceTimer : handleCompleteActivityTimer}
          title={isAdvance ? 'Guardar registro y completar avance' : 'Guardar registro y completar'}
          className="flex-none ml-1 flex items-center gap-1.5 pl-2.5 pr-1 py-1 rounded-full border-none cursor-pointer active:scale-95 transition-transform"
          style={{ background: `${playColor}18` }}
        >
          <span className="text-[11px] font-bold tabular-nums leading-none" style={{ color: playColor }}>
            {formatElapsed(runningElapsed)}
          </span>
          <span className="w-[22px] h-[22px] rounded-full flex items-center justify-center" style={{ background: playColor }}>
            <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3.2" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
          </span>
        </button>
      ) : (
        // Estrella y barras comparten sitio: al entrar en modo reordenar la
        // estrella gira y se encoge mientras salen las barras (y al revés).
        <div className="flex-none w-[38px] h-[38px] -my-2 ml-1 flex items-center justify-center">
          <AnimatePresence initial={false}>
            {reorderable ? (
              <motion.div
                key="handle"
                initial={{ opacity: 0, scale: 0.35, rotate: -80 }}
                animate={{ opacity: 1, scale: 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.35, rotate: 80 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                onPointerDown={!isCompleted && onDragPointerDown ? (e) => { e.stopPropagation(); onDragPointerDown?.(e, task.id); } : undefined}
                className="p-2 text-[#c0c0c0] touch-none"
                style={{ cursor: isDragged ? 'grabbing' : 'grab' }}
              >
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                  <line x1="4" y1="9" x2="20" y2="9" />
                  <line x1="4" y1="15" x2="20" y2="15" />
                </svg>
              </motion.div>
            ) : !isCompleted ? (
              <motion.button
                key="star"
                initial={{ opacity: 0, scale: 0.35, rotate: 80 }}
                animate={{ opacity: completingImportant ? 0 : 1, scale: completingImportant ? 0.6 : 1, rotate: 0 }}
                exit={{ opacity: 0, scale: 0.35, rotate: -80 }}
                transition={{ duration: 0.16, ease: 'easeOut' }}
                onClick={handleImportant}
                style={{ pointerEvents: completingImportant ? 'none' : undefined }}
                className="p-2 cursor-pointer rounded-full hover:bg-black/5 transition-colors"
              >
                <svg width="22" height="22" viewBox="0 0 24 24" fill={task.isImportant ? '#ffcc00' : 'none'} stroke={task.isImportant ? '#ffcc00' : '#d1d1d6'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-all duration-200">
                  <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
                </svg>
              </motion.button>
            ) : null}
          </AnimatePresence>
        </div>
      )}
      </div>

      {hasInfo && (
        <motion.div
          animate={{ opacity: completingImportant ? 0 : 1 }}
          transition={{ duration: 0.45, ease: 'easeInOut' }}
          className="flex flex-wrap items-center gap-x-2.5 gap-y-1 mt-1.5 ml-[32px] text-[#8a8a8a]"
        >
          {showListTag && (
            <span className="inline-flex items-center text-[11px] font-medium text-[#999] bg-[#f4f4f6] px-2 py-0.5 rounded-full">{listTag}</span>
          )}
          {showOverdue && (
            <span className="inline-flex items-center text-[11px] font-medium text-[#e53935]">{overdueDays === 1 ? 'hace 1 día' : `hace ${overdueDays} días`}</span>
          )}
          {isLateCustom && (
            <span className="inline-flex items-center text-[10px] font-bold uppercase tracking-wide text-[#e5484d]">Atrasado</span>
          )}
          {showDue && (
            <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#efeaff] text-[#6b5cdb] text-[12px] font-semibold">
              <IconCal /> {dueLabel()}
            </span>
          )}
          {showDeadline && (
            <span className="flex items-center text-[#d97706]"><IconFlag /></span>
          )}
          {showTimeSpent && (
            <span className="flex items-center text-[#8a8a8a]">
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><polyline points="12 6 12 12 16 14" /></svg>
            </span>
          )}
          {showRepeat && <span className="flex items-center" title="Tarea que se repite"><IconRepeat /></span>}
          {showLinks && <span className="flex items-center"><IconLink /></span>}
          {showNotes && <span className="flex items-center"><IconNotes /></span>}
          {showSub && <span className="flex items-center"><IconSub /></span>}
        </motion.div>
      )}
    </>
  );

  const baseClass = `relative flex flex-col py-2.5 px-2 w-full select-none group min-h-[44px] rounded-[12px] task-item-perf ${overlay ? '' : 'my-0.5'} transition-colors ${importantGlow && !activityTint ? 'bg-[#fff9e6]' : ''}`;

  return (
    <motion.li
      ref={setLiRef}
      layout={cap.enableLayout && !isDragged && !virtualized ? 'position' : false}
      data-task={task.id}
      animate={{ opacity: 1, x: 0, y: 0, scale: isDragged ? 1.03 : 1 }}
      exit={{ opacity: 0, height: 0, marginBottom: 0, overflow: 'hidden' }}
      transition={{ duration: 0.3 * cap.durationScale, ease: 'easeInOut', layout: cap.spring }}
      onPointerDown={!reorderable && !isCompleted && onDragPointerDown ? (e) => onDragPointerDown?.(e, task.id) : undefined}
      onPointerUp={!reorderable && onDragPointerEnd ? () => onDragPointerEnd?.() : undefined}
      onPointerLeave={!reorderable && onDragPointerEnd ? () => onDragPointerEnd?.() : undefined}
      onClick={() => onExpand(task.id)}
      className={`${baseClass} ${isDragged ? 'cursor-grabbing bg-white shadow-[0_8px_24px_rgba(0,0,0,0.18)] z-50' : reorderable ? 'cursor-default' : 'cursor-pointer'}`}
      style={{ zIndex: isDragged ? 50 : 'auto', isolation: 'isolate', touchAction: reorderable ? 'pan-y' : (onDragPointerDown ? 'pan-x pan-y' : 'auto'), borderLeft: barColor ? `3px solid ${barColor}` : undefined, backgroundColor: activityTint ? `${activityTint}12` : undefined }}
    >
      {activityTint && (
        <>
          {/* Relleno amarillo desde la derecha (transform/opacity: sin repaints). */}
          <motion.span
            aria-hidden
            initial={false}
            animate={{ opacity: importantGlow ? 1 : 0, scaleX: importantGlow ? 1 : 0.4 }}
            transition={{ duration: 0.34, ease: [0.22, 1, 0.36, 1] }}
            className="absolute inset-0 rounded-[12px] pointer-events-none"
            style={{
              zIndex: -1,
              transformOrigin: 'right center',
              background: 'linear-gradient(to left, rgba(255,249,230,1) 0%, rgba(255,249,230,0.92) 34%, rgba(255,249,230,0) 68%)',
            }}
          />
          {/* Borde amarillo hasta la mitad, muriendo en el color de la actividad. */}
          <motion.span
            aria-hidden
            initial={false}
            animate={{ opacity: importantGlow ? 1 : 0 }}
            transition={{ duration: 0.3, ease: 'easeOut' }}
            className="absolute inset-0 rounded-[12px] pointer-events-none"
            style={{
              zIndex: -1,
              padding: 1.5,
              background: 'linear-gradient(to left, #f5c518 0%, #f5c518 30%, rgba(245,197,24,0) 66%)',
              WebkitMask: 'linear-gradient(#000 0 0) content-box, linear-gradient(#000 0 0)',
              WebkitMaskComposite: 'xor',
              maskComposite: 'exclude',
            }}
          />
        </>
      )}
      {inner}
    </motion.li>
  );
}), arePropsEqual);
