import { useCallback, useEffect, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useFirestoreCollection } from './useFirestoreCollection';
import { todayKey } from './useTimeTracker';
import { reconcileHabits, syncHabitObligations, syncHabitToday } from '../utils/habits';
import type { Habit, HabitOccurrence, Task, TaskList } from '../types';

export type HabitInput = Omit<Habit, 'id' | 'createdAt'>;

/**
 * Estado del sincronizado, compartido por todas las instancias del hook: la
 * generación corre una sola vez por hábito y día aunque App y Tracker la
 * pidan a la vez.
 */
const syncState = {
  uid: null as string | null,
  processed: new Set<string>(),
  running: false,
  again: false,
};

/**
 * Genera y reconcilia las obligaciones de los hábitos. Se monta en `App` para
 * que el cambio de fecha funcione desde cualquier sección, no solo en Tracker.
 * Devuelve la fecha de hoy (cambia al pasar el día).
 */
export function useHabitsSync(): string {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const habitsColl = useFirestoreCollection<Habit>(uid, 'habits');
  const occColl = useFirestoreCollection<HabitOccurrence>(uid, 'habitOccurrences');
  const tasksColl = useFirestoreCollection<Task>(uid, 'tasks');
  const listsColl = useFirestoreCollection<TaskList>(uid, 'taskLists');
  const [today, setToday] = useState(() => todayKey());

  // Cambio de fecha: al llegar un día nuevo se generan las obligaciones.
  useEffect(() => {
    const tick = () => setToday((prev) => {
      const next = todayKey();
      return prev === next ? prev : next;
    });
    const id = window.setInterval(tick, 60_000);
    const onVisible = () => tick();
    document.addEventListener('visibilitychange', onVisible);
    window.addEventListener('focus', onVisible);
    return () => {
      window.clearInterval(id);
      document.removeEventListener('visibilitychange', onVisible);
      window.removeEventListener('focus', onVisible);
    };
  }, []);

  useEffect(() => {
    if (syncState.uid === uid) return;
    syncState.uid = uid;
    syncState.processed = new Set();
  }, [uid]);

  const run = useCallback(async () => {
    if (!uid) return;
    if (syncState.running) {
      syncState.again = true;
      return;
    }
    syncState.running = true;
    try {
      do {
        syncState.again = false;
        await reconcileHabits(uid);
        await syncHabitObligations(uid, syncState.processed);
      } while (syncState.again);
    } catch (err) {
      console.error('Hábitos:', err);
    } finally {
      syncState.running = false;
    }
  }, [uid]);

  const { ready: habitsReady, items: habits } = habitsColl;
  const { ready: occReady, items: occurrences } = occColl;
  const { ready: tasksReady, items: tasks } = tasksColl;
  const { ready: listsReady, items: lists } = listsColl;

  useEffect(() => {
    if (!uid || !habitsReady || !occReady || !tasksReady || !listsReady) return;
    void run();
  }, [uid, habitsReady, occReady, tasksReady, listsReady, run, habits, occurrences, tasks, lists, today]);

  return today;
}

/** Hábitos y sus ocasiones, con las operaciones de creación y edición. */
export function useHabits() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const today = useHabitsSync();
  const habitsColl = useFirestoreCollection<Habit>(uid, 'habits');
  const occColl = useFirestoreCollection<HabitOccurrence>(uid, 'habitOccurrences');

  const addHabit = useCallback((data: HabitInput) => {
    void habitsColl.add({ ...data, createdAt: new Date().toISOString() });
  }, [habitsColl]);

  const updateHabit = useCallback((id: string, updates: Partial<Habit>) => {
    void habitsColl.update(id, updates);
    // Los cambios se reflejan hoy mismo: si hoy pasa a ser un día programado se
    // crea su tarea y, al renombrar o cambiar de actividad, se refresca la
    // tarea pendiente de hoy.
    const current = habitsColl.items.find((h) => h.id === id);
    if (current) void syncHabitToday(uid, { ...current, ...updates }).catch(console.error);
  }, [habitsColl, uid]);

  const deleteHabit = useCallback((id: string) => {
    const ids = occColl.items.filter((o) => o.habitId === id).map((o) => o.id);
    void habitsColl.remove(id);
    void occColl.batchRemove(ids);
  }, [habitsColl, occColl]);

  return {
    habits: habitsColl.items,
    occurrences: occColl.items,
    today,
    addHabit,
    updateHabit,
    deleteHabit,
  };
}
