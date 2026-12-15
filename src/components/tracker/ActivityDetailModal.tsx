import { useState, useMemo } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { deleteField } from 'firebase/firestore';
import { formatElapsed, formatClock, isoToDateKey, dayLabel } from '../../hooks/useTimeTracker';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useAuth } from '../../context/AuthContext';
import { useFirestoreCollection, incrementTaskTime } from '../../hooks/useFirestoreCollection';
import {
  formatDuration, getActivityTasks, getTimeByTasks, getStreak, getBestStreak,
} from './trackerUtils';
import { useSettings } from '../../context/SettingsContext';
import { ConsistencyGraph } from './ConsistencyGraph';
import { ActivityTrendStats } from './ActivityTrendStats';
import { ActivityGoalCard } from './ActivityGoalCard';
import { ActivityHabitsCard } from './ActivityHabitsCard';
import type { HabitInput } from '../../hooks/useHabits';
import { HourlyFrequencyChart } from './HourlyFrequencyChart';
import { ActivityEditModal } from './ActivityEditModal';
import { TaskDetailView } from '../tareas/TaskDetailView';
import { TaskStatsScreen } from '../tareas/TaskStatsScreen';
import { MarqueeText } from '../calendar/MarqueeText';
import { SessionDetailModal } from '../timer/SessionDetailModal';
import type { Activity, Habit, HabitOccurrence, TimeSession, Task, TaskList, ViewType } from '../../types';
import { setPendingTimerTask } from '../../shared/pendingTimerTask';
import { BackButton, DETAIL_HEADER_TOP } from '../ui/DetailScreen';
import { ActivityIcon } from '../ui/ActivityIcon';
import { CardSectionTitle } from '../ui/CardSectionTitle';

interface Props {
  activity: Activity;
  sessions: TimeSession[];
  tasks: Task[];
  lists: TaskList[];
  onBack: () => void;
  onUpdateActivity: (id: string, updates: Partial<Activity>) => void;
  onDeleteActivity: (id: string) => void;
  onToggleTask: (taskId: string) => void;
  onNavigate: (v: ViewType) => void;
  habits: Habit[];
  occurrences: HabitOccurrence[];
  activities: Activity[];
  today: string;
  onAddHabit: (data: HabitInput) => void;
  onUpdateHabit: (id: string, updates: Partial<Habit>) => void;
  onDeleteHabit: (id: string) => void;
}

type Tab = 'principal' | 'tareas' | 'estadisticas' | 'registros';

const TABS: { key: Tab; label: string }[] = [
  { key: 'principal', label: 'Principal' },
  { key: 'tareas', label: 'Tareas' },
  { key: 'estadisticas', label: 'Estadísticas' },
  { key: 'registros', label: 'Registros' },
];

export function ActivityDetailModal({
  activity, sessions, tasks, lists, onBack, onUpdateActivity, onDeleteActivity, onToggleTask, onNavigate,
  habits, occurrences, activities, today, onAddHabit, onUpdateHabit, onDeleteHabit,
}: Props) {
  useBackHandler(true, onBack);
  const { settings } = useSettings();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const sessionsColl = useFirestoreCollection<TimeSession>(uid, 'timeSessions');
  const tasksColl = useFirestoreCollection<Task>(uid, 'tasks');
  const [tab, setTab] = useState<Tab>('principal');
  const [showEditModal, setShowEditModal] = useState(false);
  const [showDeleteConfirm, setShowDeleteConfirm] = useState(false);
  const [openTaskId, setOpenTaskId] = useState<string | null>(null);
  const [statsTaskId, setStatsTaskId] = useState<string | null>(null);
  const [selectedSessionId, setSelectedSessionId] = useState<string | null>(null);

  const actSessions = useMemo(
    () => sessions.filter((s) => s.activityId === activity.id)
      .sort((a, b) => new Date(b.endTime).getTime() - new Date(a.endTime).getTime()),
    [sessions, activity.id],
  );

  const actTasksRaw = getActivityTasks(tasks, activity.id).filter((t) => !t.isActivityOnly);

  // Ordenar tareas: si la actividad tiene lista vinculada, usar el orden de la lista;
  // si no, las más recientes van abajo (ascendente por createdAt)
  const activityList = lists.find((l) => l.activityId === activity.id);
  const sortTasks = (tasksToSort: Task[]) => {
    if (activityList?.taskOrder) {
      const order = activityList.taskOrder;
      return [...tasksToSort].sort((a, b) => {
        const aIdx = order.indexOf(a.id);
        const bIdx = order.indexOf(b.id);
        if (aIdx === -1 && bIdx === -1) return 0;
        if (aIdx === -1) return 1;
        if (bIdx === -1) return -1;
        return aIdx - bIdx;
      });
    }
    return [...tasksToSort].sort((a, b) => new Date(a.createdAt).getTime() - new Date(b.createdAt).getTime());
  };
  const actTasks = sortTasks(actTasksRaw);
  const completedTasks = actTasks.filter((t) => t.completed).sort((a, b) => {
    const aTime = a.completedAt ? new Date(a.completedAt).getTime() : 0;
    const bTime = b.completedAt ? new Date(b.completedAt).getTime() : 0;
    return bTime - aTime;
  });
  const pendingTasks = actTasks.filter((t) => !t.completed);
  const timeByTasks = getTimeByTasks(sessions, tasks, activity.id);

  // Tiempo real por tarea calculado desde las sesiones
  const taskTimeMap = useMemo(() => {
    const map = new Map<string, number>();
    for (const s of actSessions) {
      if (s.taskId) {
        map.set(s.taskId, (map.get(s.taskId) ?? 0) + s.duration);
      }
    }
    return map;
  }, [actSessions]);

  // Registros agrupados por día
  const sessionsByDay = useMemo(() => {
    const groups: { dateKey: string; sessions: TimeSession[] }[] = [];
    for (const s of actSessions) {
      const dk = isoToDateKey(s.startTime);
      let group = groups.find((g) => g.dateKey === dk);
      if (!group) {
        group = { dateKey: dk, sessions: [] };
        groups.push(group);
      }
      group.sessions.push(s);
    }
    return groups;
  }, [actSessions]);

  // Stats de siempre (all-time) para esta actividad
  const allTimeStats = useMemo(() => {
    const allActSessions = sessions.filter((s) => s.activityId === activity.id);
    const activeDays = new Set(allActSessions.map((s) => isoToDateKey(s.startTime))).size;
    const streak = getStreak(allActSessions);
    const bestStreak = getBestStreak(allActSessions);
    return { activeDays, streak, bestStreak };
  }, [sessions, activity.id]);

  // Tiempo total registrado en la app para esta actividad (todas sus sesiones,
  // no solo las de la semana seleccionada en el Tracker).
  const totalSecondsAll = useMemo(
    () => actSessions.reduce((sum, s) => sum + s.duration, 0),
    [actSessions],
  );
  const avgSecondsAll = actSessions.length > 0 ? Math.round(totalSecondsAll / actSessions.length) : 0;
  const openTask = openTaskId ? tasks.find((t) => t.id === openTaskId) ?? null : null;
  const statsTask = statsTaskId ? tasks.find((t) => t.id === statsTaskId) ?? null : null;
  const selectedSession = selectedSessionId ? sessions.find((s) => s.id === selectedSessionId) ?? null : null;
  const timeByTasksTotal = timeByTasks.reduce((sum, t) => sum + t.totalSeconds, 0);

  const handleResumeTask = (task: Task) => {
    setPendingTimerTask(task);
    onNavigate('cronometro');
  };

  return (
    <motion.div
      initial={{ x: '100%' }}
      animate={{ x: 0 }}
      exit={{ x: '100%' }}
      transition={{ duration: 0.2, ease: 'easeOut' }}
      className="fixed inset-0 z-[1500] bg-[#f7f6f9] flex flex-col"
    >
      {/* Header con lápiz de edición */}
      <div className="flex items-center gap-3 px-4 pb-3 shrink-0" style={{ paddingTop: DETAIL_HEADER_TOP }}>
        <BackButton onClick={onBack} />
        <div className="flex items-center gap-2 flex-1 min-w-0">
          <ActivityIcon icon={activity.icon} color={activity.color} size={22} className="shrink-0" />
          <h1 className="text-[20px] font-bold text-[#333] m-0 truncate">{activity.name}</h1>
        </div>
        <button
          onClick={() => setShowEditModal(true)}
          className="w-10 h-10 flex items-center justify-center rounded-full hover:bg-black/5 transition-colors active:scale-90 border-none bg-transparent cursor-pointer shrink-0"
        >
          <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#999" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
            <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
            <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
          </svg>
        </button>
      </div>

      {/* Tabs */}
      <div className="px-4 pb-2 shrink-0">
        <div className="flex gap-1 bg-[#eeeaf6] rounded-full p-1">
          {TABS.map((t) => (
            <button
              key={t.key}
              onClick={() => setTab(t.key)}
              className={`flex-1 px-2 py-2 rounded-full text-[13px] font-semibold border-none cursor-pointer transition-all ${
                tab === t.key ? 'bg-white text-[#333] shadow-[2px_2px_6px_#e0e0e0,-2px_-2px_6px_#ffffff]' : 'text-[#999] bg-transparent'
              }`}
            >
              {t.label}
            </button>
          ))}
        </div>
      </div>

      {/* Contenido */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-4 pb-5">
        <AnimatePresence mode="wait">
          <motion.div
            key={tab}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -8 }}
            transition={{ duration: 0.2 }}
            className="flex flex-col gap-4 mt-3"
          >
            {/* ===== PRINCIPAL ===== */}
            {tab === 'principal' && (
              <>
                {/* Métricas */}
                <div className="bg-white rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] overflow-hidden">
                  <CardSectionTitle>Métricas</CardSectionTitle>
                  {[
                      { label: 'Tiempo total', value: formatDuration(totalSecondsAll) },
                      { label: 'Sesiones totales', value: `${actSessions.length}` },
                      { label: 'Promedio/sesión', value: formatDuration(avgSecondsAll) },
                      { label: 'Días activos', value: `${allTimeStats.activeDays}` },
                      { label: 'Racha actual', value: `${allTimeStats.streak} ${allTimeStats.streak === 1 ? 'día' : 'días'}` },
                      { label: 'Mejor racha', value: `${allTimeStats.bestStreak} ${allTimeStats.bestStreak === 1 ? 'día' : 'días'}` },
                    ].map((s, i) => (
                      <div key={i} className={`flex items-center justify-between px-4 py-3.5 ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}>
                        <p className="text-[15px] text-[#333] m-0">{s.label}</p>
                        <span className="text-[13px] font-normal text-[#999] tabular-nums shrink-0">{s.value}</span>
                      </div>
                  ))}
                </div>

                {/* Consistencia */}
                <ConsistencyGraph
                  sessions={sessions}
                  activity={activity}
                  activeDays={allTimeStats.activeDays}
                  bestStreak={allTimeStats.bestStreak}
                />

                {/* Frecuencia horaria de los registros */}
                <HourlyFrequencyChart sessions={actSessions} color={activity.color} />

                {/* Meta de la actividad */}
                <ActivityGoalCard
                  activity={activity}
                  sessions={sessions}
                  onSaveGoal={(goal) => onUpdateActivity(activity.id, { goal: goal ?? deleteField() } as Partial<Activity>)}
                />

                {/* Hábitos de la actividad */}
                <ActivityHabitsCard
                  activity={activity}
                  habits={habits}
                  occurrences={occurrences}
                  activities={activities}
                  tasks={tasks}
                  today={today}
                  onAdd={onAddHabit}
                  onUpdate={onUpdateHabit}
                  onDelete={onDeleteHabit}
                />
              </>
            )}

            {/* ===== TAREAS ===== */}
            {tab === 'tareas' && (
              <>
                {actTasks.length > 0 ? (
                  <>
                    {pendingTasks.length > 0 && (
                      <>
                        <p className="text-[12px] font-bold uppercase tracking-wider text-[#a0a0a0] m-0">Pendientes ({pendingTasks.length})</p>
                        <div className="bg-white rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] overflow-hidden">
                          {pendingTasks.map((t, i) => {
                            const taskTime = taskTimeMap.get(t.id) ?? 0;
                            return (
                              <div
                                key={t.id}
                                onClick={() => setOpenTaskId(t.id)}
                                className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}
                              >
                                <button
                                  onClick={(e) => { e.stopPropagation(); handleResumeTask(t); }}
                                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 border-[1.5px] border-[#d1d1d6] bg-transparent cursor-pointer transition-colors hover:border-[#7f70ff] active:scale-90"
                                >
                                  <svg width="12" height="12" viewBox="0 0 24 24" fill="#7f70ff" className="ml-0.5"><path d="M8 5v14l11-7z" /></svg>
                                </button>
                                <div className="flex-1 min-w-0">
                                  <p className="text-[15px] font-medium text-[#333] truncate m-0">{t.title}</p>
                                  {taskTime > 0 && (
                                    <p className="text-[11px] text-[#999] m-0 mt-0.5">{formatDuration(taskTime)}</p>
                                  )}
                                </div>
                                {t.isImportant && (
                                  <svg width="14" height="14" viewBox="0 0 24 24" fill="#ffcc00" stroke="#ffcc00" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="shrink-0"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                                )}
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                    {completedTasks.length > 0 && (
                      <>
                        <p className="text-[12px] font-bold uppercase tracking-wider text-[#a0a0a0] m-0">Completadas ({completedTasks.length})</p>
                        <div className="bg-white rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] overflow-hidden">
                          {completedTasks.map((t, i) => {
                            const taskTime = taskTimeMap.get(t.id) ?? 0;
                            return (
                              <div
                                key={t.id}
                                onClick={() => setOpenTaskId(t.id)}
                                className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}
                              >
                                <span
                                  onClick={(e) => e.stopPropagation()}
                                  className="w-7 h-7 rounded-full flex items-center justify-center shrink-0 bg-[#f0f0f4]"
                                >
                                  <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="#a0a0a0" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
                                </span>
                                <div className="flex-1 min-w-0">
                                  <p className="text-[15px] font-medium text-[#a0a0a0] line-through truncate m-0">{t.title}</p>
                                  {taskTime > 0 && (
                                    <p className="text-[11px] text-[#999] m-0 mt-0.5">{formatDuration(taskTime)}</p>
                                  )}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </>
                    )}
                  </>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 gap-2">
                    <p className="text-[15px] font-semibold text-[#555] m-0">Sin tareas vinculadas</p>
                    <p className="text-[13px] text-[#999] m-0">Vincula tareas a esta actividad para verlas aquí</p>
                  </div>
                )}
              </>
            )}

            {/* ===== ESTADÍSTICAS ===== */}
            {tab === 'estadisticas' && (
              <>
                <ActivityTrendStats sessions={sessions} activity={activity} />

                {/* Tiempo por tarea */}
                {timeByTasks.length > 0 && (
                  <div className="bg-white rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] overflow-hidden">
                    <CardSectionTitle
                      right={<span className="text-[15px] font-bold text-[#333] tabular-nums">{formatDuration(timeByTasksTotal)}</span>}
                    >
                      Tiempo total
                    </CardSectionTitle>
                      {timeByTasks.map((t, i) => {
                        const maxTaskTime = Math.max(...timeByTasks.map((x) => x.totalSeconds), 1);
                        const pct = (t.totalSeconds / maxTaskTime) * 100;
                        return (
                          <div
                            key={i}
                            onClick={t.taskId ? () => setStatsTaskId(t.taskId!) : undefined}
                            className={`flex items-center gap-3 px-4 py-3.5 ${i > 0 ? 'border-t border-[#f2f2f2]' : ''} ${t.taskId ? 'cursor-pointer' : ''}`}
                          >
                            <div className="flex-1 min-w-0">
                              <MarqueeText text={t.taskName} textClassName="text-[14px] font-medium text-[#333]" />
                              <div className="h-1 rounded-full bg-[#f0f0f0] overflow-hidden mt-1.5">
                                <div className="h-full rounded-full" style={{ width: `${pct}%`, background: activity.color }} />
                              </div>
                            </div>
                            <span className="text-[13px] font-semibold text-[#555] tabular-nums shrink-0">{formatDuration(t.totalSeconds)}</span>
                          </div>
                        );
                      })}
                  </div>
                )}

              </>
            )}

            {/* ===== REGISTROS ===== */}
            {tab === 'registros' && (
              <>
                {actSessions.length > 0 ? (
                  <div className="flex flex-col gap-4">
                    {sessionsByDay.map((group) => {
                      const dayTotal = group.sessions.reduce((sum, s) => sum + s.duration, 0);
                      return (
                        <div key={group.dateKey} className="flex flex-col gap-2">
                          <div className="flex items-center justify-between px-1">
                            <span className="text-[13px] font-bold text-[#555]">{dayLabel(group.dateKey)}</span>
                            <span className="text-[12px] font-semibold text-[#999] tabular-nums">{formatDuration(dayTotal)}</span>
                          </div>
                          <div className="bg-white rounded-[16px] shadow-[6px_6px_12px_#e6e6e6,-6px_-6px_12px_#ffffff] overflow-hidden">
                            {group.sessions.map((s, i) => (
                              <div
                                key={s.id}
                                onClick={() => setSelectedSessionId(s.id)}
                                className={`flex items-center gap-3 px-4 py-3.5 cursor-pointer ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}
                              >
                                <ActivityIcon icon={activity.icon} color={activity.color} size={18} className="shrink-0" />
                                <div className="flex-1 min-w-0">
                                  <p className="text-[15px] font-medium text-[#333] truncate m-0">{s.description || 'Sin descripción'}</p>
                                  <p className="text-[12px] text-[#999] m-0 mt-0.5">{formatClock(s.startTime, settings.timeFormat)} – {formatClock(s.endTime, settings.timeFormat)}</p>
                                </div>
                                <span className="text-[15px] font-semibold text-[#555] tabular-nums shrink-0">{formatElapsed(s.duration)}</span>
                              </div>
                            ))}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="flex flex-col items-center justify-center py-16 gap-2">
                    <p className="text-[15px] font-semibold text-[#555] m-0">Sin sesiones registradas</p>
                    <p className="text-[13px] text-[#999] m-0">Inicia un contador para esta actividad</p>
                  </div>
                )}
              </>
            )}
          </motion.div>
        </AnimatePresence>
      </div>
      {/* Detalle de una tarea de la actividad */}
      <AnimatePresence>
        {openTask && (
          <TaskDetailView
            key={openTask.id}
            task={openTask}
            lists={lists}
            allTasks={tasks}
            onBack={() => setOpenTaskId(null)}
            onToggle={onToggleTask}
            onUpdate={(id, updates) => { void tasksColl.update(id, updates); }}
            onDelete={(id) => { void tasksColl.remove(id); setOpenTaskId(null); }}
            onNavigate={onNavigate}
            onOpenTask={setOpenTaskId}
          />
        )}
      </AnimatePresence>

      {/* Estadísticas de una tarea de la actividad */}
      <AnimatePresence>
        {statsTask && (
          <TaskStatsScreen
            key={`stats-${statsTask.id}`}
            task={statsTask}
            sessions={actSessions.filter((s) => s.taskId === statsTask.id)}
            activity={activity}
            color={activity.color}
            onBack={() => setStatsTaskId(null)}
            tasks={tasks}
            taskLists={lists}
            onUpdateSession={(id, updates) => { void sessionsColl.update(id, updates); }}
            onDeleteSession={(id) => { void sessionsColl.remove(id); }}
            onLinkSessionTask={(entry, task) => { if (uid) void incrementTaskTime(uid, task.id, entry.duration); }}
            onUnlinkSessionTask={(entry) => { if (uid && entry.taskId) void incrementTaskTime(uid, entry.taskId, -entry.duration); }}
            onSyncSessionTask={(taskId, updates) => { void tasksColl.update(taskId, updates); }}
          />
        )}
      </AnimatePresence>

      {/* Detalle de un registro */}
      <AnimatePresence>
        {selectedSession && (
          <SessionDetailModal
            key={selectedSession.id}
            entry={selectedSession}
            onUpdate={(id, updates) => { void sessionsColl.update(id, updates); }}
            onDelete={(id) => { void sessionsColl.remove(id); }}
            onClose={() => setSelectedSessionId(null)}
            tasks={tasks}
            taskLists={lists}
            onLinkTask={(entry, task) => { if (uid) void incrementTaskTime(uid, task.id, entry.duration); }}
            onUnlinkTask={(entry) => { if (uid && entry.taskId) void incrementTaskTime(uid, entry.taskId, -entry.duration); }}
            onSyncToTask={(taskId, updates) => { void tasksColl.update(taskId, updates); }}
          />
        )}
      </AnimatePresence>

      {/* Edición de la actividad */}
      <AnimatePresence>
        {showEditModal && (
          <ActivityEditModal
            activity={activity}
            onClose={() => setShowEditModal(false)}
            onSave={(updates) => onUpdateActivity(activity.id, updates)}
            onRequestDelete={() => { setShowEditModal(false); setShowDeleteConfirm(true); }}
          />
        )}
      </AnimatePresence>

      {/* Confirmación de eliminación */}
      <AnimatePresence>
        {showDeleteConfirm && (
          <>
            <motion.div
              className="fixed inset-0 bg-black/40 z-[1600]"
              initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
              onClick={() => setShowDeleteConfirm(false)}
            />
            <motion.div
              className="fixed top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-[85%] max-w-[320px] z-[1601] bg-white rounded-[24px] shadow-[0_8px_30px_rgba(0,0,0,0.15)] p-5 flex flex-col items-center text-center"
              initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }}
              transition={{ duration: 0.2, ease: 'easeOut' }}
            >
              <div className="w-12 h-12 rounded-full bg-[#ff5252]/10 flex items-center justify-center mb-3">
                <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="#ff5252" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
              </div>
              <h2 className="text-[17px] font-bold text-[#333] m-0 mb-1">¿Eliminar actividad?</h2>
              <p className="text-[14px] text-[#999] m-0 mb-4 leading-relaxed">
                Se eliminará <span className="font-semibold text-[#555]">{activity.name}</span> y sus sesiones seguirán registradas como "Sin actividad". Esta acción no se puede deshacer.
              </p>
              <div className="flex gap-2 w-full">
                <button
                  onClick={() => setShowDeleteConfirm(false)}
                  className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold text-[#777] bg-[#f0f0f0] border-none cursor-pointer"
                >
                  Cancelar
                </button>
                <button
                  onClick={() => { onDeleteActivity(activity.id); }}
                  className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold text-white bg-[#ff5252] border-none cursor-pointer"
                >
                  Eliminar
                </button>
              </div>
            </motion.div>
          </>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
