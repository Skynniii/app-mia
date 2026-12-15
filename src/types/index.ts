export type ViewType = 'cronometro' | 'habitos' | 'tracker' | 'calendar';
export type SortMode = 'custom' | 'date' | 'deadline' | 'recent';
export type TimerMode = 'stopwatch' | 'timer' | 'pomodoro' | 'interval';

export interface SubTask {
  id: string;
  title: string;
  completed: boolean;
}

export interface RepeatConfig {
  enabled: boolean;
  frequency: 'daily' | 'weekly' | 'monthly' | 'yearly';
  interval: number;
  daysOfWeek?: number[];
  startDate?: string;
  endType: 'never' | 'on' | 'after';
  endDate?: string;
  occurrences?: number;
}

export interface Task {
  id: string;
  listId: string;
  title: string;
  completed: boolean;
  isImportant: boolean;
  createdAt: string;
  updatedAt?: string;
  // Campos opcionales (se omiten en Firestore si no tienen datos):
  activityId?: string;
  notes?: string;
  scheduledDate?: string;          // YYYY-MM-DD: fecha de la tarea
  scheduledTime?: string;           // HH:MM: hora de la tarea
  dueDate?: string;                 // YYYY-MM-DD: fecha LÍMITE (deadline)
  totalTimeSpent?: number;          // segundos acumulados
  completedAt?: string;
  subtasks?: SubTask[];
  repeat?: RepeatConfig;
  /** Día (YYYY-MM-DD) desde el que la ocurrencia programada se hace visible. */
  hiddenUntil?: string;
  /** Índice de la ocurrencia dentro de la serie (0 = la original). */
  repeatCount?: number;
  /** Id de la tarea completada que programó esta ocurrencia. */
  repeatOfId?: string;
  isSeparator?: boolean;
  linkedTaskId?: string;            // ID de la tarea original a la que esta tarea hace referencia (avance)
  isActivityOnly?: boolean;         // ítem de actividad pura (sin título, muestra la actividad en la lista)
  links?: TaskLinkValue[];          // URLs (o links con texto) asociados a la tarea
}

/** Link de una tarea: solo la URL, o la URL con el texto que se le puso. */
export interface TaskLinkValue {
  url: string;
  label?: string;
}

export interface TaskList {
  id: string;
  name: string;
  position: number;
  createdAt?: string;
  updatedAt?: string;
  sortMode?: SortMode;
  hoyListId?: string;
  taskOrder?: string[];             // orden personalizado de tareas (IDs)
  activityId?: string;             // actividad vinculada: toda tarea de esta lista pertenece a esta actividad
}

/** Meta de tiempo de una actividad: objetivo y cada cuánto se repite. */
export interface ActivityGoal {
  targetSeconds: number;
  period: 'day' | 'week' | 'month';
}

export interface Activity {
  id: string;
  name: string;
  color: string;
  /** Ícono del repertorio de ActivityIcon (sin valor: etiqueta por defecto). */
  icon?: string;
  goal?: ActivityGoal;
  updatedAt?: string;
}

/** Hábito: rutina semanal que genera su obligación cada día programado. */
export interface Habit {
  id: string;
  name: string;
  /** Días programados: 0 = domingo … 6 = sábado. */
  daysOfWeek: number[];
  /** Actividad del hábito (sin valor: hábito independiente). */
  activityId?: string;
  /** Ícono propio del hábito (solo si no tiene actividad). */
  icon?: string;
  /** Color propio del hábito (solo si no tiene actividad). */
  color?: string;
  /** Sin título propio: la obligación es una tarea-actividad de `activityId`. */
  activityOnly?: boolean;
  /** Tarea existente elegida; se libera al completarla. */
  taskId?: string;
  paused?: boolean;
  createdAt: string;
  updatedAt?: string;
}

/**
 * Ocasión de un hábito. La fecha es la del día programado y la tarea es la
 * obligación generada: si queda pendiente se reutiliza en el siguiente día
 * programado, mientras la ocasión anterior queda como perdida.
 */
export interface HabitOccurrence {
  /** `${habitId}_${date}`: clave estable que evita duplicados. */
  id: string;
  habitId: string;
  date: string;                     // YYYY-MM-DD
  taskId?: string;
  status: 'pending' | 'completed' | 'missed';
  completedAt?: string;
  updatedAt?: string;
}

export interface CalendarEvent {
  id: string;
  title: string;
  date: string;                     // YYYY-MM-DD
  start: string;                    // HH:MM
  end: string;                      // HH:MM
  color: string;
  location?: string;
  notes?: string;
  birthday?: boolean;               // se repite cada año (cumpleaños)
  updatedAt?: string;
  // Origen Google Calendar: solo referencia; el evento ya se edita en la app.
  source?: 'google';
  googleCalendarId?: string;        // vínculo (GoogleCalendarLink.id)
  googleUid?: string;               // UID del evento en el ICS
  allDay?: boolean;
  yearly?: boolean;                 // se repite cada año (cumpleaños y aniversarios)
  holiday?: boolean;                // festivo importado
}

/** Calendario de Google vinculado a la app (dirección secreta en formato iCal). */
export interface GoogleCalendarLink {
  id: string;
  url: string;
  name: string;
  kind: 'calendar' | 'birthday' | 'holiday';
  color: string;
  lastSync?: string;
  /** Ids ya copiados a la app: no se vuelven a crear ni se resucitan si se borran. */
  importedIds?: string[];
}

export interface TimeSession {
  id: string;
  taskId?: string;
  activityId: string;
  description: string;
  notes?: string;
  startTime: string;               // ISO datetime
  endTime: string;                  // ISO datetime
  duration: number;                 // segundos
  mode: TimerMode;
  createdAt: string;                // ISO datetime
  updatedAt?: string;
}
