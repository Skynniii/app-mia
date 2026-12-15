import { useMemo, useState } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Activity, Task, TaskList, TimeSession } from '../../types';
import { useBackHandler } from '../../hooks/useBackHandler';
import { dayLabel, formatClock, isoToDateKey } from '../../hooks/useTimeTracker';
import { formatDuration } from '../tracker/trackerUtils';
import { TaskProgressChart } from './TaskProgressChart';
import { TaskConsistencyGraph } from './TaskConsistencyGraph';
import { HourlyFrequencyChart } from '../tracker/HourlyFrequencyChart';
import { SessionDetailModal } from '../timer/SessionDetailModal';
import { ActivityIcon } from '../ui/ActivityIcon';
import { CardSectionTitle } from '../ui/CardSectionTitle';
import { BackButton, DETAIL_HEADER_TOP } from '../ui/DetailScreen';
import { screenTransition } from '../../utils/motion';

interface Props {
  task: Task;
  sessions: TimeSession[];
  activity?: Activity;
  color: string;
  onBack: () => void;
  tasks: Task[];
  taskLists: TaskList[];
  onUpdateSession: (id: string, updates: Partial<TimeSession>) => void;
  onDeleteSession: (id: string) => void;
  onLinkSessionTask: (entry: TimeSession, task: Task) => void;
  onUnlinkSessionTask: (entry: TimeSession) => void;
  onSyncSessionTask: (taskId: string, updates: Partial<Task>) => void;
}

/** Días entre dos claves YYYY-MM-DD. */
function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / 86400000);
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

/** "12 de oct del 2026". */
function bestDayLabel(key: string): string {
  const [year, month, day] = key.split('-').map(Number);
  return `${day} de ${MONTHS[month - 1]} del ${year}`;
}

/**
 * Estadísticas de una tarea: su nombre y actividad, métricas, tiempo por día,
 * consistencia por meses con registros, frecuencia horaria y los registros.
 */
export function TaskStatsScreen({
  task, sessions, activity, color, onBack,
  tasks, taskLists, onUpdateSession, onDeleteSession,
  onLinkSessionTask, onUnlinkSessionTask, onSyncSessionTask,
}: Props) {
  useBackHandler(true, onBack);
  const [openSessionId, setOpenSessionId] = useState<string | null>(null);
  const [openDayKey, setOpenDayKey] = useState<string | null>(null);
  const openSession = openSessionId ? sessions.find((s) => s.id === openSessionId) ?? null : null;

  const stats = useMemo(() => {
    const byDay = new Map<string, number>();
    for (const s of sessions) {
      const key = isoToDateKey(s.startTime);
      byDay.set(key, (byDay.get(key) ?? 0) + s.duration);
    }
    const days = Array.from(byDay.keys()).sort();
    const totalSeconds = sessions.reduce((sum, s) => sum + s.duration, 0);
    const sessionCount = sessions.length;

    // Mejor racha: la serie de días seguidos más larga.
    let best = 0;
    let run = 0;
    let prev = '';
    for (const day of days) {
      run = prev && daysBetween(prev, day) === 1 ? run + 1 : 1;
      best = Math.max(best, run);
      prev = day;
    }

    // Mejor día: el de más tiempo registrado.
    let bestDayKey = '';
    let bestDaySeconds = 0;
    byDay.forEach((total, key) => {
      if (total > bestDaySeconds) {
        bestDaySeconds = total;
        bestDayKey = key;
      }
    });

    return {
      totalSeconds,
      sessionCount,
      avgSeconds: sessionCount > 0 ? Math.round(totalSeconds / sessionCount) : 0,
      activeDays: days.length,
      best,
      bestDayKey,
      bestDaySeconds,
    };
  }, [sessions]);

  const ordered = useMemo(
    () => [...sessions].sort((a, b) => new Date(b.startTime).getTime() - new Date(a.startTime).getTime()),
    [sessions],
  );
  // Registros agrupados por día: el total del día es lo que se compara con
  // «Mejor día» y con «Tiempo por día».
  const dayGroups = useMemo(() => {
    const map = new Map<string, TimeSession[]>();
    for (const s of ordered) {
      const key = isoToDateKey(s.startTime);
      const list = map.get(key);
      if (list) list.push(s);
      else map.set(key, [s]);
    }
    return Array.from(map, ([key, list]) => ({
      key,
      list,
      total: list.reduce((sum, s) => sum + s.duration, 0),
    }));
  }, [ordered]);
  const maxDay = Math.max(...dayGroups.map((d) => d.total), 1);

  const metrics = [
    { label: 'Tiempo total', value: formatDuration(stats.totalSeconds) },
    { label: 'Sesiones totales', value: String(stats.sessionCount) },
    { label: 'Promedio/sesión', value: formatDuration(stats.avgSeconds) },
    { label: 'Días activos', value: String(stats.activeDays) },
    { label: 'Mejor racha', value: `${stats.best} ${stats.best === 1 ? 'día' : 'días'}` },
  ];

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={screenTransition}
      className="absolute inset-0 z-[1100] bg-[#f7f6f9] flex flex-col"
    >
      <div className="flex items-center gap-2 px-3 pb-3 bg-white shrink-0" style={{ paddingTop: DETAIL_HEADER_TOP }}>
        <BackButton onClick={onBack} />
        <span className="text-[17px] font-bold text-[#1c1c23] tracking-[-0.02em]">Estadísticas</span>
      </div>

      <div className="flex-1 overflow-y-auto no-scrollbar pb-10">
        {/* Tarea y actividad: el mismo estilo del detalle, sin edición */}
        <div className="bg-white px-5 pb-4">
          <h1 className="text-[20px] font-bold leading-snug text-[#2b2b2b] m-0">{task.title}</h1>
          {activity && (
            <div className="flex items-center gap-2 mt-1.5">
              <ActivityIcon icon={activity.icon} color={activity.color} size={16} className="shrink-0" />
              <span className="text-[13px] text-[#777]">{activity.name}</span>
            </div>
          )}
        </div>

        <div className="flex flex-col gap-4 px-2 mt-3">
          {/* Métricas */}
          <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
            <CardSectionTitle>Métricas</CardSectionTitle>
            {metrics.map((m, i) => (
              <div key={m.label} className={`flex items-center justify-between px-4 py-3.5 ${i > 0 ? 'border-t border-[#f2f2f2]' : ''}`}>
                <p className="text-[15px] text-[#333] m-0">{m.label}</p>
                <span className="text-[15px] text-[#8b8b98] tabular-nums shrink-0">{m.value}</span>
              </div>
            ))}
          </div>

          {/* Tiempo por día */}
          <TaskProgressChart
            sessions={sessions}
            color={color}
            height={190}
            variant="card"
            footer={stats.bestDayKey ? (
              <p className="text-[12px] text-[#8b8b98] m-0">
                Mejor día: <span className="font-semibold text-[#555]">{bestDayLabel(stats.bestDayKey)}</span> · {formatDuration(stats.bestDaySeconds)}
              </p>
            ) : undefined}
          />

          {/* Consistencia: solo los meses con registros */}
          <TaskConsistencyGraph sessions={sessions} color={color} activeDays={stats.activeDays} bestStreak={stats.best} />

          {/* Frecuencia horaria con todos los registros */}
          <HourlyFrequencyChart sessions={sessions} color={color} singleView />

          {/* Registros: día y tiempo, con su peso relativo */}
          <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
            <CardSectionTitle
              right={<span className="text-[15px] font-bold text-[#333] tabular-nums">{formatDuration(stats.totalSeconds)}</span>}
            >
              Registros
            </CardSectionTitle>
              {dayGroups.map((day, i) => {
                const single = day.list.length === 1;
                const expanded = openDayKey === day.key;
                return (
                  <div key={day.key} className={i > 0 ? 'border-t border-[#f2f2f2]' : ''}>
                    <button
                      type="button"
                      onClick={() => (single ? setOpenSessionId(day.list[0].id) : setOpenDayKey(expanded ? null : day.key))}
                      className="w-full text-left flex items-center gap-3 px-4 py-3.5 bg-transparent border-none cursor-pointer active:bg-[#fafafa] transition-colors"
                    >
                      <div className="flex-1 min-w-0">
                        <p className="text-[14px] font-medium text-[#333] m-0 capitalize truncate">{dayLabel(day.key)}</p>
                        <div className="h-1 rounded-full bg-[#f0f0f0] overflow-hidden mt-1.5">
                          <motion.div
                            initial={{ width: 0 }}
                            animate={{ width: `${Math.max(2, (day.total / maxDay) * 100)}%` }}
                            transition={{ duration: 0.6, delay: 0.04 + i * 0.02, ease: [0.22, 1, 0.36, 1] }}
                            className="h-full rounded-full"
                            style={{ background: color }}
                          />
                        </div>
                      </div>
                      <span className="text-[13px] font-semibold text-[#555] tabular-nums shrink-0">{formatDuration(day.total)}</span>
                      {!single && (
                        <svg
                          width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#bbb" strokeWidth="2.5"
                          strokeLinecap="round" strokeLinejoin="round"
                          className={`shrink-0 transition-transform ${expanded ? 'rotate-90' : ''}`}
                        >
                          <path d="M9 18l6-6-6-6" />
                        </svg>
                      )}
                    </button>
                    {!single && expanded && (
                      <div className="pb-1">
                        {day.list.map((s) => (
                          <button
                            key={s.id}
                            type="button"
                            onClick={() => setOpenSessionId(s.id)}
                            className="w-full flex items-center justify-between gap-3 pl-8 pr-4 py-2 bg-transparent border-none cursor-pointer active:bg-[#fafafa] transition-colors"
                          >
                            <span className="text-[13px] text-[#777] tabular-nums">{formatClock(s.startTime)} – {formatClock(s.endTime)}</span>
                            <span className="text-[13px] font-semibold text-[#555] tabular-nums shrink-0">{formatDuration(s.duration)}</span>
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                );
              })}
          </div>
        </div>
      </div>

      {/* Detalle del registro de tiempo */}
      <AnimatePresence>
        {openSession && (
          <SessionDetailModal
            key={openSession.id}
            entry={openSession}
            onUpdate={onUpdateSession}
            onDelete={onDeleteSession}
            onClose={() => setOpenSessionId(null)}
            tasks={tasks}
            taskLists={taskLists}
            onLinkTask={onLinkSessionTask}
            onUnlinkTask={onUnlinkSessionTask}
            onSyncToTask={onSyncSessionTask}
          />
        )}
      </AnimatePresence>
    </motion.div>
  );
}
