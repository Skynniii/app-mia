import { deleteDoc, deleteField, doc, setDoc, updateDoc } from 'firebase/firestore';
import { db } from '../firebase';
import { clean } from '../hooks/useFirestoreCollection';
import { getCollectionStore } from '../hooks/collectionStore';
import { todayKey } from '../hooks/useTimeTracker';
import { APP_COLORS } from './palette';
import type { Activity, Habit, HabitOccurrence, Task, TaskList } from '../types';

export const HABIT_DAY_LETTERS = ['D', 'L', 'M', 'X', 'J', 'V', 'S'];
export const HABIT_DAY_NAMES = ['domingo', 'lunes', 'martes', 'miércoles', 'jueves', 'viernes', 'sábado'];
/** Orden de la semana en los selectores (lunes → domingo). */
export const WEEK_ORDER = [1, 2, 3, 4, 5, 6, 0];
/** Días hacia atrás que se reconcilian al reabrir la app. */
export const BACKFILL_DAYS = 7;

/** La misma biblioteca de 30 colores que las actividades (vivos y pastel). */
export const HABIT_COLORS = APP_COLORS;
export const DEFAULT_HABIT_ICON = 'target';
export const DEFAULT_HABIT_COLOR = '#6c5ce7';

/** Color e ícono del hábito: los de su actividad si tiene una. */
export function habitVisual(habit: Habit, activities: Activity[]): { color: string; icon?: string } {
  const activity = habit.activityId ? activities.find((a) => a.id === habit.activityId) : undefined;
  return {
    color: activity?.color ?? habit.color ?? DEFAULT_HABIT_COLOR,
    icon: activity?.icon ?? habit.icon,
  };
}

// ─── Fechas ───

function toDateKey(d: Date): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
}

export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  return toDateKey(new Date(y, m - 1, d + days));
}

export function weekdayOfKey(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d).getDay();
}

export function dayNameOfKey(key: string): string {
  return HABIT_DAY_NAMES[weekdayOfKey(key)];
}

// ─── Programación ───

export function isScheduledOn(habit: Habit, dateKey: string): boolean {
  return (habit.daysOfWeek ?? []).includes(weekdayOfKey(dateKey));
}

/** Siguiente día programado (por defecto, a partir de mañana). */
export function nextScheduledKey(habit: Habit, fromKey: string, includeFrom = false): string | null {
  for (let i = includeFrom ? 0 : 1; i <= 8; i++) {
    const key = shiftDateKey(fromKey, i);
    if (isScheduledOn(habit, key)) return key;
  }
  return null;
}

export function occurrenceId(habitId: string, dateKey: string): string {
  return `${habitId}_${dateKey}`;
}

export function habitTaskId(habitId: string, dateKey: string): string {
  return `hbt_${habitId}_${dateKey}`;
}

// ─── Estado para la interfaz ───

export type HabitState =
  | { kind: 'done'; next: string | null }
  | { kind: 'pending'; since: string; todayScheduled: boolean }
  | { kind: 'off'; next: string | null };

export function habitState(habit: Habit, occurrences: HabitOccurrence[], today: string): HabitState {
  const mine = occurrences.filter((o) => o.habitId === habit.id);
  if (mine.some((o) => o.date === today && o.status === 'completed')) {
    return { kind: 'done', next: nextScheduledKey(habit, today) };
  }
  const todayScheduled = isScheduledOn(habit, today);
  // Solo es "pendiente para hoy" la obligación de hoy o la de un día pasado
  // cuando hoy también toca: si hoy no está programado, el hábito no tiene
  // nada pendiente hoy (la obligación se renueva en el siguiente día).
  const pending = mine
    .filter((o) => o.status === 'pending' && o.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  if (pending && (todayScheduled || pending.date === today)) {
    return { kind: 'pending', since: pending.date, todayScheduled };
  }
  return { kind: 'off', next: nextScheduledKey(habit, today) };
}

export type HabitCellStatus = 'done' | 'pending' | 'missed' | 'scheduled' | 'none';

export function habitCellStatus(
  habit: Habit,
  occurrences: HabitOccurrence[],
  dateKey: string,
  today: string,
): HabitCellStatus {
  const occ = occurrences.find((o) => o.id === occurrenceId(habit.id, dateKey));
  if (occ?.status === 'completed') return 'done';
  const scheduled = isScheduledOn(habit, dateKey);
  // Un día futuro nunca es "perdido": aún no ha llegado.
  if (dateKey > today) return scheduled ? 'scheduled' : 'none';
  // Si el hábito ya no toca ese día, el día no cuenta (ni siquiera atrasado).
  if (!scheduled) return 'none';
  // El día de hoy solo está pendiente o programado: la obligación perdida se
  // vuelve a generar el mismo día.
  if (dateKey === today) return occ?.status === 'pending' ? 'pending' : 'scheduled';
  if (occ) return occ.status === 'pending' ? 'pending' : 'missed';
  const createdKey = habit.createdAt ? toDateKey(new Date(habit.createdAt)) : dateKey;
  if (dateKey < createdKey) return 'none';
  return 'missed';
}

// ─── Firestore ───

const read = <T extends { id: string }>(uid: string, name: string): T[] =>
  getCollectionStore<T>(uid, name).getSnapshot().items;

const taskRef = (uid: string, id: string) => doc(db, 'users', uid, 'tasks', id);
const occRef = (uid: string, id: string) => doc(db, 'users', uid, 'habitOccurrences', id);
const habitRef = (uid: string, id: string) => doc(db, 'users', uid, 'habits', id);

/**
 * Ajusta las ocasiones a la realidad de las tareas: una tarea completada
 * cierra su ocasión y una tarea eliminada deja la ocasión como perdida. Si la
 * tarea elegida del hábito se completa, el vínculo queda libre.
 */
export async function reconcileHabits(uid: string): Promise<void> {
  const habits = read<Habit>(uid, 'habits');
  const occurrences = read<HabitOccurrence>(uid, 'habitOccurrences');
  const tasks = read<Task>(uid, 'tasks');
  const today = todayKey();
  const now = new Date().toISOString();

  for (const occ of occurrences) {
    if (occ.status !== 'pending' || !occ.taskId) continue;
    const task = tasks.find((t) => t.id === occ.taskId);
    if (!task) {
      // Solo un día que ya pasó puede quedar perdido: el de hoy se vuelve a
      // generar y el de un día futuro todavía no ha llegado.
      if (occ.date < today) {
        await updateDoc(occRef(uid, occ.id), { status: 'missed', updatedAt: now });
      }
    } else if (task.completed) {
      await updateDoc(occRef(uid, occ.id), {
        status: 'completed', completedAt: task.completedAt ?? now, updatedAt: now,
      });
    }
  }

  const activities = read<Activity>(uid, 'activities');
  for (const habit of habits) {
    if (!habit.taskId) continue;
    const task = tasks.find((t) => t.id === habit.taskId);
    if (!task || task.completed) {
      // Al completarse la tarea, el hábito vuelve a ser el de su actividad
      // (toma su nombre) y queda libre para vincular otra tarea.
      const activity = habit.activityId
        ? activities.find((a) => a.id === habit.activityId)
        : undefined;
      await updateDoc(habitRef(uid, habit.id), {
        taskId: deleteField(),
        ...(activity ? { name: activity.name, activityOnly: true } : {}),
        updatedAt: now,
      });
    }
  }
}

/**
 * Genera la obligación de cada hábito para hoy. Una sola vez por hábito y día:
 * la clave estable (`habitId_fecha`) y el id fijo de la tarea evitan
 * duplicados entre recargas y dispositivos.
 */
export async function syncHabitObligations(uid: string, processed: Set<string>): Promise<void> {
  const today = todayKey();
  for (const habit of read<Habit>(uid, 'habits')) {
    const key = `${habit.id}_${today}`;
    if (processed.has(key)) continue;
    await generateForHabit(uid, habit, today);
    processed.add(key);
  }
}

async function generateForHabit(uid: string, habit: Habit, today: string): Promise<void> {
  if (habit.paused || !habit.daysOfWeek?.length) return;
  const now = new Date().toISOString();
  const createdKey = habit.createdAt ? toDateKey(new Date(habit.createdAt)) : today;
  const windowStart = shiftDateKey(today, -(BACKFILL_DAYS - 1));
  const start = windowStart > createdKey ? windowStart : createdKey;

  // Días programados vencidos sin ocasión: se registran como perdidos para que
  // el historial refleje el tiempo en que la app estuvo cerrada.
  for (let key = start; key < today; key = shiftDateKey(key, 1)) {
    if (!isScheduledOn(habit, key)) continue;
    const id = occurrenceId(habit.id, key);
    if (read<HabitOccurrence>(uid, 'habitOccurrences').some((o) => o.id === id)) continue;
    await setDoc(occRef(uid, id), clean({ habitId: habit.id, date: key, status: 'missed', updatedAt: now }));
  }

  await ensureTodayObligation(uid, habit, today);
}

/** Crea la obligación de hoy si el hábito toca hoy y todavía no existe. */
async function ensureTodayObligation(uid: string, habit: Habit, today: string): Promise<void> {
  if (habit.paused || !habit.daysOfWeek?.length || !isScheduledOn(habit, today)) return;
  const now = new Date().toISOString();
  const todayId = occurrenceId(habit.id, today);
  const occurrences = read<HabitOccurrence>(uid, 'habitOccurrences');
  const tasks = read<Task>(uid, 'tasks');
  const existing = occurrences.find((o) => o.id === todayId);
  if (existing) {
    if (existing.status === 'completed') return;
    const existingTask = existing.taskId ? tasks.find((t) => t.id === existing.taskId) : undefined;
    if (existingTask?.completed) return;
    // Una ocasión de hoy perdida (o cuya tarea desapareció) se genera de nuevo.
    if (existing.status === 'pending' && existingTask) return;
  }

  const lists = read<TaskList>(uid, 'taskLists');
  const open = occurrences
    .filter((o) => o.habitId === habit.id && o.status === 'pending' && o.date <= today)
    .sort((a, b) => (a.date < b.date ? 1 : -1))[0];
  const openTask = open?.taskId ? tasks.find((t) => t.id === open.taskId && !t.completed) : undefined;

  let taskId: string;
  if (openTask) {
    // Se renueva la misma obligación: no se crea otra tarea.
    taskId = openTask.id;
    // Las tareas de hábitos no llevan fecha: viven en la lista de "Hoy".
    await updateDoc(taskRef(uid, taskId), { scheduledDate: deleteField(), updatedAt: now });
    for (const occ of occurrences.filter((o) => o.habitId === habit.id && o.status === 'pending' && o.date <= today)) {
      await updateDoc(occRef(uid, occ.id), { status: 'missed', updatedAt: now });
    }
  } else {
    taskId = habitTaskId(habit.id, today);
    if (!tasks.some((t) => t.id === taskId)) {
      const chosen = habit.taskId ? tasks.find((t) => t.id === habit.taskId && !t.completed) : undefined;
      // Sin fecha: la tarea aparece el mismo día en la lista vinculada a "Hoy".
      const base = { completed: false, isImportant: false, createdAt: now };
      const principal = lists.find((l) => l.id === 'principal');
      const hoyListId = principal?.hoyListId && lists.some((l) => l.id === principal.hoyListId)
        ? principal.hoyListId
        : 'principal';
      const title = habit.name.trim();
      const data = chosen
        ? { ...base, listId: chosen.listId, title: `Avanzar en: ${chosen.title}`, linkedTaskId: chosen.id, activityId: chosen.activityId }
        : habit.activityId && (habit.activityOnly || !title)
          ? { ...base, listId: hoyListId, title: '', isActivityOnly: true, activityId: habit.activityId }
          : habit.activityId
            ? { ...base, listId: hoyListId, title, activityId: habit.activityId }
            : { ...base, listId: hoyListId, title };
      await setDoc(taskRef(uid, taskId), clean(data));
    }
  }

  await setDoc(occRef(uid, todayId), clean({
    habitId: habit.id, date: today, taskId, status: 'pending', updatedAt: now,
  }));
}

/** Retira una obligación pendiente que ya no aplica: su tarea y su ocasión. */
async function removePendingObligation(uid: string, occ: HabitOccurrence): Promise<void> {
  if (occ.taskId && occ.taskId.startsWith('hbt_')) {
    const task = read<Task>(uid, 'tasks').find((t) => t.id === occ.taskId);
    if (task && !task.completed) await deleteDoc(taskRef(uid, occ.taskId));
  }
  await deleteDoc(occRef(uid, occ.id));
}

/**
 * Refleja los cambios de un hábito en el día de hoy: si hoy pasa a ser un día
 * programado crea su obligación, y si cambia el nombre o la actividad actualiza
 * la tarea pendiente de hoy (solo si la generó el propio hábito).
 */
export async function syncHabitToday(uid: string, habit: Habit): Promise<void> {
  if (!uid || habit.paused) return;
  const today = todayKey();
  const occ = read<HabitOccurrence>(uid, 'habitOccurrences')
    .find((o) => o.id === occurrenceId(habit.id, today));

  // Hoy dejó de ser un día del hábito: se retira la obligación pendiente de hoy
  // (y su tarea) para que no siga apareciendo como "Pendiente para hoy".
  if (!isScheduledOn(habit, today)) {
    if (occ?.status === 'pending') await removePendingObligation(uid, occ);
    return;
  }

  if (!occ) {
    await ensureTodayObligation(uid, habit, today);
    return;
  }
  if (occ.status !== 'pending' || !occ.taskId || habit.taskId) return;

  const task = read<Task>(uid, 'tasks').find((t) => t.id === occ.taskId);
  if (!task || task.completed || !task.id.startsWith('hbt_')) return;

  await updateDoc(taskRef(uid, task.id), {
    title: habit.activityOnly ? '' : habit.name.trim(),
    activityId: habit.activityId ?? deleteField(),
    isActivityOnly: !!habit.activityOnly,
    updatedAt: new Date().toISOString(),
  });
}

/**
 * Cierra la ocasión de una tarea-actividad que se retira al registrar su
 * tiempo: desaparecer de la lista es su forma de completarse.
 */
export function completeHabitOccurrenceForTask(uid: string, taskId: string): void {
  if (!uid || !taskId) return;
  const occ = read<HabitOccurrence>(uid, 'habitOccurrences')
    .find((o) => o.taskId === taskId && o.status === 'pending');
  if (!occ) return;
  const now = new Date().toISOString();
  void updateDoc(occRef(uid, occ.id), { status: 'completed', completedAt: now, updatedAt: now })
    .catch(console.error);
}
