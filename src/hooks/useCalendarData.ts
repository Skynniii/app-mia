import { useMemo } from 'react';
import { useAuth } from '../context/AuthContext';
import { useTasks } from './useTasks';
import { useCalendarEvents, dateKey, timeToMinutes, MONTHS } from './useCalendarEvents';
import { useFirestoreCollection } from './useFirestoreCollection';
import { isoToDateKey, todayKey } from './useTimeTracker';
import { futureRepeatDates, shiftDateKey } from '../utils/repeatTask';
import { HOLIDAY_COLOR, setExternalHolidays } from '../utils/holidays';
import type { Activity, CalendarEvent, Task, TaskList, TimeSession } from '../types';

/** Capas de información que el calendario puede mostrar. */
export type CalendarLayer = 'pending' | 'completed' | 'session' | 'event';

export const ALL_LAYERS: CalendarLayer[] = ['pending', 'completed', 'session', 'event'];

/** Capas que se pintan en las vistas normales del calendario (mes, semana, día, agenda). */
export const VIEW_LAYERS: CalendarLayer[] = ['pending', 'event'];

export const LAYER_META: Record<CalendarLayer, { label: string; short: string; color: string }> = {
  pending: { label: 'Pendientes', short: 'Tarea', color: '#7f70ff' },
  completed: { label: 'Completadas', short: 'Completada', color: '#34c77b' },
  session: { label: 'Registros', short: 'Registro', color: '#00b8a9' },
  event: { label: 'Eventos', short: 'Evento', color: '#4d7cfe' },
};

/** Rosa de los cumpleaños (el mismo con el que se crean en `BirthdayForm`). */
export const BIRTHDAY_COLOR = '#ff6b81';

/**
 * Familias de información de un día: una sola barrita (semana) o un solo punto
 * (mes) por familia, aunque ese día tenga 5 tareas o 3 eventos.
 * Para nuevas funciones (cumpleaños, festivos…) añade su familia a este mapa y
 * a `DAY_MARKER_ORDER`.
 */
export const DAY_MARKER_META: Record<string, { label: string; color: string }> = {
  holiday: { label: 'Festivos', color: HOLIDAY_COLOR },
  task: { label: 'Tasks', color: LAYER_META.pending.color },
  event: { label: 'Events', color: LAYER_META.event.color },
  birthday: { label: 'Cumpleaños', color: BIRTHDAY_COLOR },
  session: { label: 'Registros', color: LAYER_META.session.color },
};

export const DAY_MARKER_ORDER = ['holiday', 'birthday', 'task', 'event', 'session'];

/**
 * Ítem unificado del calendario. Las tareas y los registros de tiempo se derivan
 * de sus colecciones actuales; los eventos son la única fuente propia.
 */
export interface CalendarItem {
  id: string;
  kind: CalendarLayer;
  date: string;             // YYYY-MM-DD
  startMin?: number;        // minutos desde medianoche (undefined = todo el día)
  endMin?: number;
  title: string;
  subtitle?: string;
  color: string;            // color de la familia (tarea pendiente, evento…)
  accent?: string;          // color de la actividad del ítem, si tiene
  order?: number;
  birthday?: boolean;       // cumpleaños: se repite cada año
  holiday?: boolean;        // festivo: se calcula en `utils/holidayItem`
  task?: Task;
  session?: TimeSession;
  event?: CalendarEvent;
}

/**
 * Color con el que se pinta un ítem: en las tareas manda el color de su
 * actividad (tarea-actividad), y si no tiene, el de su familia.
 */
export function itemColor(it: CalendarItem): string {
  const withAccent = it.kind === 'pending' || it.kind === 'completed';
  return withAccent && it.accent ? it.accent : it.color;
}

/** Familias presentes ese día, en orden fijo (tareas, eventos, cumpleaños…). */
export function dayMarkerKeys(items: CalendarItem[]): string[] {
  const present = new Set<string>();
  for (const it of items) {
    if (it.holiday) present.add('holiday');
    else if (it.birthday) present.add('birthday');
    else if (it.kind === 'event') present.add('event');
    else if (it.kind === 'session') present.add('session');
    else present.add('task');
  }
  return DAY_MARKER_ORDER.filter((k) => present.has(k));
}

/** Colores de los puntos de la rejilla del mes (uno por familia). */
export function dayMarkers(items: CalendarItem[]): string[] {
  return dayMarkerKeys(items).map((k) => DAY_MARKER_META[k].color);
}

// ─── Utilidades de fecha ───

export function parseKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function shiftKey(key: string, days: number): string {
  const d = parseKey(key);
  d.setDate(d.getDate() + days);
  return dateKey(d);
}

export function minToHHMM(min: number): string {
  const h = Math.min(23, Math.floor(min / 60));
  const m = Math.max(0, min % 60);
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
}

/** Días de la semana que contiene `anchor`, empezando por `weekStartsOn` (0 = domingo). */
export function weekDaysOf(anchor: Date, weekStartsOn = 1): string[] {
  const d = new Date(anchor);
  const day = d.getDay();
  d.setDate(d.getDate() - ((day - weekStartsOn + 7) % 7));
  const start = dateKey(d);
  return Array.from({ length: 7 }, (_, i) => shiftKey(start, i));
}

export function weekRangeLabel(days: string[]): string {
  const a = parseKey(days[0]);
  const b = parseKey(days[days.length - 1]);
  if (a.getMonth() === b.getMonth()) {
    return `${a.getDate()} – ${b.getDate()} ${MONTHS[b.getMonth()].toLowerCase()} ${b.getFullYear()}`;
  }
  return `${a.getDate()} ${MONTHS[a.getMonth()].slice(0, 3).toLowerCase()} – ${b.getDate()} ${MONTHS[b.getMonth()].slice(0, 3).toLowerCase()}`;
}

export function longDateLabel(key: string): string {
  const label = parseKey(key).toLocaleDateString('es-CO', { weekday: 'long', day: 'numeric', month: 'long' });
  return label.charAt(0).toUpperCase() + label.slice(1);
}

/** Orden dentro de un día: primero lo que no tiene hora, luego por hora de inicio. */
export function sortItems(a: CalendarItem, b: CalendarItem): number {
  const aAll = a.startMin === undefined;
  const bAll = b.startMin === undefined;
  if (aAll !== bAll) return aAll ? -1 : 1;
  if (aAll && bAll) {
    if (a.order !== undefined && b.order !== undefined) return a.order - b.order;
    if (a.order !== undefined) return -1;
    if (b.order !== undefined) return 1;
    return a.title.localeCompare(b.title);
  }
  return (a.startMin! - b.startMin!) || a.title.localeCompare(b.title);
}

/** Ordena tareas igual que el modo de orden de una lista (para espejar "Hoy"). */
function sortTasksLikeList(taskList: Task[], list: TaskList): Task[] {
  const mode = list.sortMode || 'custom';
  const arr = [...taskList];
  if (mode === 'recent') arr.sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));
  else if (mode === 'date') arr.sort((a, b) => (a.scheduledDate || 'zzz').localeCompare(b.scheduledDate || 'zzz'));
  else if (mode === 'deadline') arr.sort((a, b) => (a.dueDate || 'zzz').localeCompare(b.dueDate || 'zzz'));
  else if (mode === 'custom' && list.taskOrder) {
    const orderMap = new Map(list.taskOrder.map((id, i) => [id, i]));
    arr.sort((a, b) => {
      const ai = orderMap.get(a.id) ?? Infinity;
      const bi = orderMap.get(b.id) ?? Infinity;
      return ai - bi;
    });
  }
  return arr;
}

// ─── Hook ───

/**
 * Reúne todo lo que el calendario muestra, sin duplicar fuentes:
 * tareas y listas vienen de sus colecciones (y de `useTasks` para crearlas),
 * los registros de `timeSessions` y los eventos de `calendarEvents`.
 */
export function useCalendarData() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;

  const taskApi = useTasks();
  const sessionsColl = useFirestoreCollection<TimeSession>(uid, 'timeSessions');
  const activitiesColl = useFirestoreCollection<Activity>(uid, 'activities');
  const eventsApi = useCalendarEvents();

  const { tasks, allTasks, lists, loading: tasksLoading } = taskApi;
  const sessions = sessionsColl.items;
  const activities = activitiesColl.items;
  const events = eventsApi.events;

  const items = useMemo<CalendarItem[]>(() => {
    const listName = (id: string) => lists.find((l) => l.id === id)?.name;
    const listActivityId = (id: string) => lists.find((l) => l.id === id)?.activityId;
    const activityOf = (id?: string) => (id ? activities.find((a) => a.id === id) : undefined);
    const out: CalendarItem[] = [];

    for (const t of tasks) {
      if (t.isSeparator) continue;
      const activity = activityOf(t.activityId || listActivityId(t.listId));
      const label = t.title?.trim() || activity?.name || 'Tarea';

      if (t.completed) {
        if (!t.completedAt) continue;
        out.push({
          id: `c-${t.id}`, kind: 'completed', date: isoToDateKey(t.completedAt),
          title: label, subtitle: listName(t.listId),
          color: LAYER_META.completed.color, accent: activity?.color, task: t,
        });
        continue;
      }

      const date = t.scheduledDate || t.dueDate;
      if (!date) continue;
      const startMin = t.scheduledTime ? timeToMinutes(t.scheduledTime) : undefined;
      out.push({
        id: `p-${t.id}`, kind: 'pending', date, startMin,
        endMin: startMin !== undefined ? startMin + 30 : undefined,
        title: label, subtitle: listName(t.listId),
        color: LAYER_META.pending.color, accent: activity?.color, task: t,
      });
    }

    // Tareas vinculadas a "Hoy" (lista principal) sin fecha programada
    const principalList = lists.find((l) => l.id === 'principal');
    const hoyListId = principalList?.hoyListId;
    if (hoyListId) {
      const todayStr = todayKey();
      const hoyList = lists.find((l) => l.id === hoyListId);
      const hoyTasks = tasks.filter((t) =>
        !t.completed && !t.isSeparator &&
        t.listId === hoyListId &&
        !t.scheduledDate && !t.dueDate
      );
      const sortedHoy = hoyList ? sortTasksLikeList(hoyTasks, hoyList) : hoyTasks;
      sortedHoy.forEach((t, idx) => {
        const activity = activityOf(t.activityId || listActivityId(t.listId));
        const label = t.title?.trim() || activity?.name || 'Tarea';
        out.push({
          id: `h-${t.id}`, kind: 'pending', date: todayStr,
          title: label, subtitle: listName(t.listId),
          color: LAYER_META.pending.color, accent: activity?.color, task: t, order: idx,
        });
      });
    }

    // Tareas que se repiten: el calendario pinta todas sus fechas futuras,
    // aunque la próxima ocurrencia siga oculta en la sección de Tasks (allí
    // aparece el día anterior a su fecha).
    const byId = new Map(allTasks.map((t) => [t.id, t]));
    const rootOf = (t: Task): string => {
      let cur = t;
      for (let i = 0; i < 500 && cur.repeatOfId && byId.has(cur.repeatOfId); i += 1) {
        cur = byId.get(cur.repeatOfId)!;
      }
      return cur.id;
    };
    const series = new Map<string, Task[]>();
    for (const t of allTasks) {
      if (!t.repeat?.enabled) continue;
      const root = rootOf(t);
      const arr = series.get(root);
      if (arr) arr.push(t);
      else series.set(root, [t]);
    }
    const todayStr = todayKey();
    const horizon = shiftDateKey(todayStr, 365);
    for (const [root, members] of series) {
      // Manda la última ocurrencia de la serie: si ya está completada, la serie
      // no tiene más fechas futuras.
      const head = members.reduce((a, b) => ((b.scheduledDate ?? '') >= (a.scheduledDate ?? '') ? b : a));
      if (head.completed) continue;
      const activity = activityOf(head.activityId || listActivityId(head.listId));
      const label = head.title?.trim() || activity?.name || 'Tarea';
      const startMin = head.scheduledTime ? timeToMinutes(head.scheduledTime) : undefined;
      const pushRepeat = (date: string) => {
        out.push({
          id: `r-${root}-${date}`, kind: 'pending', date, startMin,
          endMin: startMin !== undefined ? startMin + 30 : undefined,
          title: label, subtitle: listName(head.listId),
          color: LAYER_META.pending.color, accent: activity?.color, task: head,
        });
      };
      // Su propia fecha, si esa ocurrencia todavía no se ve en la lista.
      if (head.scheduledDate && head.scheduledDate >= todayStr && !tasks.some((t) => t.id === head.id)) {
        pushRepeat(head.scheduledDate);
      }
      for (const date of futureRepeatDates(head, horizon)) {
        if (date >= todayStr) pushRepeat(date);
      }
    }

    for (const s of sessions) {
      const start = new Date(s.startTime);
      const startMin = start.getHours() * 60 + start.getMinutes();
      const activity = activityOf(s.activityId);
      out.push({
        id: `s-${s.id}`, kind: 'session', date: isoToDateKey(s.startTime),
        startMin, endMin: Math.max(startMin + 15, Math.round(startMin + s.duration / 60)),
        title: s.description?.trim() || activity?.name || 'Registro',
        subtitle: activity?.name,
        color: activity?.color || LAYER_META.session.color, accent: activity?.color, session: s,
      });
    }

    const baseYear = new Date().getFullYear();
    // Festivos importados de Google: alimentan el mismo mecanismo que calcula
    // los festivos locales (`holidayName`), así salen en todas las vistas sin
    // duplicarse con los de Colombia.
    const importedHolidays = new Map<string, string>();
    for (const e of events) {
      if (e.holiday) importedHolidays.set(e.date, e.title);
    }
    setExternalHolidays(importedHolidays);

    for (const e of events) {
      if (e.holiday) continue;
      // Cumpleaños y series anuales: mismo día y mes en todo el rango visible (±5 años)
      if (e.birthday || e.yearly) {
        const [, mm, dd] = e.date.split('-');
        for (let y = baseYear - 5; y <= baseYear + 5; y++) {
          out.push({
            id: `b-${e.id}-${y}`, kind: 'event', date: `${y}-${mm}-${dd}`,
            title: e.title, subtitle: e.birthday ? 'Cumpleaños' : e.location,
            color: e.color, accent: e.color,
            event: e, birthday: !!e.birthday, order: -1,
          });
        }
        continue;
      }
      out.push({
        id: `e-${e.id}`, kind: 'event', date: e.date,
        startMin: e.allDay ? undefined : timeToMinutes(e.start),
        endMin: e.allDay ? undefined : timeToMinutes(e.end),
        title: e.title, subtitle: e.location, color: e.color, accent: e.color, event: e,
        order: e.allDay ? -1 : undefined,
      });
    }

    return out.sort(sortItems);
  }, [tasks, allTasks, lists, activities, sessions, events]);

  const itemsByDate = useMemo(() => {
    const map = new Map<string, CalendarItem[]>();
    for (const it of items) {
      const arr = map.get(it.date);
      if (arr) arr.push(it);
      else map.set(it.date, [it]);
    }
    return map;
  }, [items]);

  return {
    items, itemsByDate,
    tasks, lists, activities, sessions, events,
    taskApi, sessionApi: sessionsColl, eventsApi,
    loading: tasksLoading || sessionsColl.loading || eventsApi.loading,
    today: todayKey(),
  };
}
