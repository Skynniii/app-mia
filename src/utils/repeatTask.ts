import type { RepeatConfig, Task } from '../types';
import { todayKey } from '../hooks/useTimeTracker';

const DAY_MS = 86400000;
const pad = (n: number) => String(n).padStart(2, '0');

/** Desplaza una clave YYYY-MM-DD n días (sin líos de zona horaria). */
export function shiftDateKey(key: string, days: number): string {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  dt.setUTCDate(dt.getUTCDate() + days);
  return dt.toISOString().slice(0, 10);
}

/** Días entre dos claves YYYY-MM-DD. */
function daysBetween(a: string, b: string): number {
  const [ay, am, ad] = a.split('-').map(Number);
  const [by, bm, bd] = b.split('-').map(Number);
  return Math.round((Date.UTC(by, bm - 1, bd) - Date.UTC(ay, am - 1, ad)) / DAY_MS);
}

/** Lunes (UTC) de la semana de una clave: sirve para comparar semanas. */
function weekStartUtc(key: string): number {
  const [y, m, d] = key.split('-').map(Number);
  const dt = new Date(Date.UTC(y, m - 1, d));
  const offset = (dt.getUTCDay() + 6) % 7; // 0 = lunes
  return Date.UTC(y, m - 1, d - offset);
}

/** Siguiente fecha de la serie a partir de `base` (YYYY-MM-DD). */
export function nextRepeatDate(base: string | undefined, repeat: RepeatConfig): string | undefined {
  if (!base) return undefined;
  const [y, m, d] = base.split('-').map(Number);

  if (repeat.frequency === 'daily') {
    return shiftDateKey(base, Math.max(1, repeat.interval));
  }

  if (repeat.frequency === 'weekly') {
    const days = (repeat.daysOfWeek ?? []).slice().sort((a, b) => a - b);
    if (days.length === 0) return shiftDateKey(base, 7 * Math.max(1, repeat.interval));
    const baseWeek = weekStartUtc(base);
    const limit = 7 * Math.max(1, repeat.interval) * 8;
    for (let i = 1; i <= limit; i++) {
      const candidate = shiftDateKey(base, i);
      const [cy, cm, cd] = candidate.split('-').map(Number);
      if (!days.includes(new Date(Date.UTC(cy, cm - 1, cd)).getUTCDay())) continue;
      const weeks = Math.round((weekStartUtc(candidate) - baseWeek) / (7 * DAY_MS));
      if (weeks % Math.max(1, repeat.interval) === 0) return candidate;
    }
    return undefined;
  }

  if (repeat.frequency === 'monthly') {
    const month = m - 1 + Math.max(1, repeat.interval);
    const target = new Date(Date.UTC(y, month, 1));
    const lastDay = new Date(Date.UTC(target.getUTCFullYear(), target.getUTCMonth() + 1, 0)).getUTCDate();
    return `${target.getUTCFullYear()}-${pad(target.getUTCMonth() + 1)}-${pad(Math.min(d, lastDay))}`;
  }

  // yearly
  const targetYear = y + Math.max(1, repeat.interval);
  const lastDay = new Date(Date.UTC(targetYear, m, 0)).getUTCDate();
  return `${targetYear}-${pad(m)}-${pad(Math.min(d, lastDay))}`;
}

/**
 * Fechas futuras de una serie (sin contar la del propio documento), hasta
 * `horizon` (YYYY-MM-DD) y con un máximo de `max` ocurrencias. El calendario
 * las usa para pintar todos los días en que la tarea se va a repetir.
 */
export function futureRepeatDates(task: Task, horizon: string, max = 200): string[] {
  const repeat = task.repeat;
  const base = task.scheduledDate || repeat?.startDate;
  if (!repeat?.enabled || !base) return [];
  const out: string[] = [];
  let next = nextRepeatDate(base, repeat);
  let index = (task.repeatCount ?? 0) + 1;
  while (next && next <= horizon && out.length < max) {
    if (repeat.endType === 'on' && repeat.endDate && next > repeat.endDate) break;
    if (repeat.endType === 'after' && repeat.occurrences && index >= repeat.occurrences) break;
    out.push(next);
    next = nextRepeatDate(next, repeat);
    index += 1;
  }
  return out;
}

/**
 * Próxima ocurrencia de una tarea repetida, lista para guardarse como
 * documento: fecha programada ya en el futuro y visible el día anterior.
 * Devuelve null si la serie terminó o la tarea no se repite.
 */
export function buildNextRepeatTask(task: Task): Omit<Task, 'id'> | null {
  const repeat = task.repeat;
  if (!repeat?.enabled) return null;

  const base = task.scheduledDate || repeat.startDate;
  let next = nextRepeatDate(base, repeat);
  if (!next) return null;

  // Si la tarea se completó tarde, la serie sigue en su ritmo: se saltan las
  // ocurrencias ya pasadas para no crear una tarea atrasada de entrada.
  const today = todayKey();
  let skipped = 0;
  while (next < today && skipped < 500) {
    next = nextRepeatDate(next, repeat);
    skipped += 1;
    if (!next) return null;
  }

  const nextIndex = (task.repeatCount ?? 0) + 1 + skipped;
  if (repeat.endType === 'on' && repeat.endDate && next > repeat.endDate) return null;
  if (repeat.endType === 'after' && repeat.occurrences && nextIndex >= repeat.occurrences) return null;

  const dueShift = task.dueDate && task.scheduledDate ? daysBetween(task.scheduledDate, next) : 0;

  return {
    listId: task.listId,
    title: task.title,
    completed: false,
    isImportant: task.isImportant,
    createdAt: new Date().toISOString(),
    activityId: task.activityId,
    notes: task.notes,
    links: task.links,
    scheduledDate: next,
    scheduledTime: task.scheduledTime,
    dueDate: dueShift && task.dueDate ? shiftDateKey(task.dueDate, dueShift) : undefined,
    repeat,
    repeatCount: nextIndex,
    repeatOfId: task.id,
    hiddenUntil: shiftDateKey(next, -1),
    subtasks: task.subtasks?.map((s) => ({ ...s, completed: false })),
    isActivityOnly: task.isActivityOnly,
  };
}
