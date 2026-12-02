import { useState, useMemo, useEffect, useCallback } from 'react';
import { AnimatePresence } from 'framer-motion';
import { deleteField } from 'firebase/firestore';
import { useAuth } from '../../context/AuthContext';
import { useActivities } from '../../hooks/useActivities';
import { useFirestoreCollection } from '../../hooks/useFirestoreCollection';
import { SectionHeader } from '../ui/SectionHeader';
import { WeeklyCircularChart } from './WeeklyCircularChart';
import { WeekActivityBarChart } from './WeekActivityBarChart';
import { TrackerChartsCarousel } from './TrackerChartsCarousel';
import { HabitsSection } from './HabitsSection';
import { NewHabitModal } from './NewHabitModal';
import { HabitDetailModal } from './HabitDetailModal';
import { TrackerQuickAdd } from './TrackerQuickAdd';
import { ActivityStatCard } from './ActivityStatCard';
import { ActivityDetailModal } from './ActivityDetailModal';
import { NewActivityModal } from './NewActivityModal';
import {
  getActivityStats, getWeekRange, getWeekLabel, filterSessionsByDateRange, type ActivityStats,
} from './trackerUtils';
import { useHabits } from '../../hooks/useHabits';
import type { Activity, Habit, Task, TaskList, TimeSession, ViewType } from '../../types';

interface Props {
  onMenuClick: () => void;
  onOpenAccount: () => void;
  onNavigate: (v: ViewType) => void;
}

const GHOST_ACTIVITY: Activity = { id: '__no_activity__', name: 'Sin actividad', color: '#c8c8d0' };

export function Tracker({ onMenuClick, onOpenAccount, onNavigate }: Props) {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { activities, addActivity: collAddActivity, updateActivity, deleteActivity } = useActivities();
  const sessionsColl = useFirestoreCollection<TimeSession>(uid, 'timeSessions');
  const [selectedActivityIdx, setSelectedActivityIdx] = useState<number | null>(null);
  const [showNewActivity, setShowNewActivity] = useState(false);
  const [showQuickAdd, setShowQuickAdd] = useState(false);
  const [showNewHabit, setShowNewHabit] = useState(false);
  const [editingHabit, setEditingHabit] = useState<Habit | null>(null);
  const [openHabitId, setOpenHabitId] = useState<string | null>(null);
  const [weekOffset, setWeekOffset] = useState(0);

  const { habits, occurrences, today, addHabit, updateHabit, deleteHabit } = useHabits();

  const tasksColl = useFirestoreCollection<Task>(uid, 'tasks');
  const listsColl = useFirestoreCollection<TaskList>(uid, 'taskLists');
  const tasks = tasksColl.items;
  const lists = listsColl.items;

  const sessions = sessionsColl.items;

  const addActivity = useCallback((name: string, color: string, icon?: string) => {
    collAddActivity({ name: name.trim(), color, icon });
  }, [collAddActivity]);

  // Escuchar botón + de la barra de navegación: elegir actividad o hábito
  useEffect(() => {
    const handler = () => setShowQuickAdd(true);
    window.addEventListener('app-add', handler);
    return () => window.removeEventListener('app-add', handler);
  }, []);

  // Semana seleccionable
  const weekRange = useMemo(() => getWeekRange(weekOffset), [weekOffset]);
  const weekLabel = useMemo(() => getWeekLabel(weekOffset), [weekOffset]);
  const weekSessions = useMemo(() => filterSessionsByDateRange(sessions, weekRange.start, weekRange.end), [sessions, weekRange]);
  const activityStats = useMemo(() => getActivityStats(weekSessions, activities, tasks), [weekSessions, activities, tasks]);

  // Detectar sesiones sin actividad válida
  const noActivityStats = useMemo(() => {
    const noActSessions = weekSessions.filter(
      (s) => !s.activityId || !activities.find((a) => a.id === s.activityId),
    );
    if (noActSessions.length === 0) return null;
    const totalSeconds = noActSessions.reduce((sum, s) => sum + s.duration, 0);
    const totalAll = weekSessions.reduce((sum, s) => sum + s.duration, 0);
    const stat: ActivityStats = {
      activity: GHOST_ACTIVITY,
      totalSeconds,
      sessionCount: noActSessions.length,
      avgSeconds: Math.round(totalSeconds / noActSessions.length),
      percentage: totalAll > 0 ? (totalSeconds / totalAll) * 100 : 0,
      taskCount: 0,
      completedTaskCount: 0,
    };
    return stat;
  }, [weekSessions, activities]);

  // Combinar stats reales con la actividad fantasma
  const allStats = useMemo(() => {
    if (noActivityStats) return [...activityStats, noActivityStats];
    return activityStats;
  }, [activityStats, noActivityStats]);

  const totalSeconds = weekSessions.reduce((sum, s) => sum + s.duration, 0);
  const selectedActivity = selectedActivityIdx != null ? allStats[selectedActivityIdx] : null;
  const openHabit = openHabitId ? habits.find((h) => h.id === openHabitId) ?? null : null;
  const isGhost = selectedActivity?.activity.id === GHOST_ACTIVITY.id;

  const handleToggleTask = (taskId: string) => {
    const task = tasks.find((t) => t.id === taskId);
    if (!task) return;
    const completing = !task.completed;
    tasksColl.update(taskId, {
      completed: completing,
      completedAt: completing ? new Date().toISOString() : deleteField(),
    } as Partial<Task>);
  };

  return (
    <section className="absolute top-0 left-0 w-full h-full flex flex-col bg-[#f7f6f9]">
      <SectionHeader title="Tracker" onMenuClick={onMenuClick} onOpenAccount={onOpenAccount} background="#FFFFFF" className="z-50" />

      {/* Contenido scrollable */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-2 pb-[110px]">
        <div className="flex flex-col gap-5 mt-2">
          {/* Selector de rango semanal */}
          <div className="flex items-center justify-center gap-4 py-1">
            <button
              onClick={() => setWeekOffset((o) => o - 1)}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-black/5 active:scale-90 border-none bg-transparent cursor-pointer transition-transform"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M15 18l-6-6 6-6" /></svg>
            </button>
            <span className="text-[14px] font-semibold text-[#333] tabular-nums min-w-[120px] text-center">{weekLabel}</span>
            <button
              onClick={() => setWeekOffset((o) => Math.min(0, o + 1))}
              disabled={weekOffset >= 0}
              className="w-9 h-9 flex items-center justify-center rounded-full hover:bg-black/5 active:scale-90 border-none bg-transparent cursor-pointer transition-transform disabled:opacity-30 disabled:cursor-not-allowed"
            >
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="#555" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
            </button>
          </div>

          {/* Gráficos de la semana: deslizables dentro de una tarjeta blanca */}
          <TrackerChartsCarousel
            slides={[
              {
                key: 'total',
                label: 'Tiempo por actividad',
                title: 'Tiempo registrado',
                muted: true,
                content: <WeeklyCircularChart activityStats={allStats} totalSeconds={totalSeconds} />,
              },
              {
                key: 'semana',
                label: 'Tiempo por día',
                title: 'Tiempo registrado por días',
                content: <WeekActivityBarChart sessions={weekSessions} activities={activities} weekStart={weekRange.start} />,
              },
            ]}
          />

          {/* Separador */}
          <div className="flex items-center gap-3">
            <div className="flex-1 h-px bg-[#eceaf3]" />
            <span className="eyebrow">Actividades</span>
            <div className="flex-1 h-px bg-[#eceaf3]" />
          </div>

          {/* Barras de actividades (siempre visibles, aun sin registros) */}
          {allStats.length > 0 ? (
            <div className="flex flex-col gap-3">
              {allStats.map((stat, idx) => (
                <ActivityStatCard
                  key={stat.activity.id}
                  stat={stat}
                  onClick={stat.activity.id === GHOST_ACTIVITY.id ? undefined : () => setSelectedActivityIdx(idx)}
                />
              ))}
            </div>
          ) : (
            <p className="text-center text-[14px] text-[#999] py-6 m-0">Aún no tienes actividades</p>
          )}

          {/* Hábitos: de actividad primero, luego independientes, con sus cuadritos */}
          <HabitsSection
            habits={habits}
            occurrences={occurrences}
            activities={activities}
            sessions={weekSessions}
            weekStart={weekRange.start}
            today={today}
            onOpenHabit={(habit) => setOpenHabitId(habit.id)}
            onCreateHabit={() => setShowNewHabit(true)}
          />
        </div>
      </div>

      <AnimatePresence>
        {selectedActivity && !isGhost && (
          <ActivityDetailModal
            key={selectedActivity.activity.id}
            activity={selectedActivity.activity}
            sessions={sessions}
            tasks={tasks}
            lists={lists}
            onBack={() => setSelectedActivityIdx(null)}
            onUpdateActivity={updateActivity}
            onDeleteActivity={(id) => { deleteActivity(id); setSelectedActivityIdx(null); }}
            onToggleTask={handleToggleTask}
            onNavigate={onNavigate}
            habits={habits.filter((h) => h.activityId === selectedActivity.activity.id)}
            occurrences={occurrences}
            activities={activities}
            today={today}
            onAddHabit={addHabit}
            onUpdateHabit={updateHabit}
            onDeleteHabit={deleteHabit}
          />
        )}
      </AnimatePresence>

      <AnimatePresence>
        {openHabit && (
          <HabitDetailModal
            key={openHabit.id}
            habit={openHabit}
            occurrences={occurrences}
            activities={activities}
            today={today}
            onBack={() => setOpenHabitId(null)}
            onSave={(updates) => updateHabit(openHabit.id, updates)}
            onDelete={() => { deleteHabit(openHabit.id); setOpenHabitId(null); }}
            onEdit={() => setEditingHabit(openHabit)}
          />
        )}
      </AnimatePresence>

      <NewHabitModal
        isOpen={showNewHabit || !!editingHabit}
        onClose={() => { setShowNewHabit(false); setEditingHabit(null); }}
        onSave={(data) => {
          if (editingHabit) updateHabit(editingHabit.id, data);
          else addHabit(data);
        }}
        habit={editingHabit}
        activities={activities}
        tasks={tasks}
      />

      <TrackerQuickAdd
        isOpen={showQuickAdd}
        onClose={() => setShowQuickAdd(false)}
        onCreateActivity={() => setShowNewActivity(true)}
        onCreateHabit={() => setShowNewHabit(true)}
      />

      <NewActivityModal
        isOpen={showNewActivity}
        onClose={() => setShowNewActivity(false)}
        onCreate={(name, color, icon) => addActivity(name, color, icon)}
      />
    </section>
  );
}
