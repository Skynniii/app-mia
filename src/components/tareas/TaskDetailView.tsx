import { useState, useRef, useEffect, useLayoutEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import type { Task, TaskList, SubTask, TimeSession, Activity, ViewType } from '../../types';
import { useBackHandler } from '../../hooks/useBackHandler';
import { useKeyboardVisible } from '../../hooks/useKeyboardVisible';
import { useSettings } from '../../context/SettingsContext';
import { playCompleteSound } from '../../utils/sound';
import { useAuth } from '../../context/AuthContext';
import { useFirestoreCollection } from '../../hooks/useFirestoreCollection';
import { useActivities } from '../../hooks/useActivities';
import { formatElapsed, dayLabel, isoToDateKey } from '../../hooks/useTimeTracker';
import { setPendingTimerTask } from '../../shared/pendingTimerTask';
import { Sparkles } from './Sparkles';
import { CalendarModal } from './CalendarModal';
import { clampNotes, limitBeforeInput, NOTES_MAX_LENGTH } from '../../utils/notesLimit';
import { screenTransition } from '../../utils/motion';
import { formatClockDate } from '../../utils/timeFormat';
import { DatePickerModal } from './DatePickerModal';
import { ActivityPicker } from '../timer/ActivityPicker';
import { LinkPreview, normalizeUrl } from './LinkPreview';
import { TaskProgressChart } from './TaskProgressChart';
import { ActivityIcon } from '../ui/ActivityIcon';
import { BackButton, DETAIL_HEADER_TOP } from '../ui/DetailScreen';

interface Props {
  task: Task;
  lists: TaskList[];
  allTasks?: Task[];
  onBack: () => void;
  onToggle: (id: string) => void;
  onUpdate: (id: string, updates: Partial<Task>) => void;
  onDelete: (id: string) => void;
  onNavigate?: (v: ViewType) => void;
  onOpenTask?: (id: string) => void;
  onCreateAdvance?: (listId: string, taskTitle: string) => void;
}

export function TaskDetailView({ task, lists, allTasks, onBack, onToggle, onUpdate, onDelete, onNavigate, onOpenTask, onCreateAdvance }: Props) {
  useBackHandler(true, onBack);
  const keyboardVisible = useKeyboardVisible();
  const { settings } = useSettings();
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const { activities } = useActivities();
  const sessionsColl = useFirestoreCollection<TimeSession>(uid, 'timeSessions');
  const linkedTask = task.linkedTaskId ? allTasks?.find((t) => t.id === task.linkedTaskId) : null;
  const isLinked = !!linkedTask;
  const displayNotes = linkedTask?.notes ?? task.notes;
  const [activityPickerOpen, setActivityPickerOpen] = useState(false);
  const [sparkle, setSparkle] = useState(false);
  const [showListMenu, setShowListMenu] = useState(false);
  const [showCalendar, setShowCalendar] = useState(false);
  const [showDeadlinePicker, setShowDeadlinePicker] = useState(false);
  const [editingTitle, setEditingTitle] = useState(false);
  const [editingSubId, setEditingSubId] = useState<string | null>(null);
  const [notesExpanded, setNotesExpanded] = useState(() => !!displayNotes?.replace(/<[^>]*>/g, '').trim());
  /** Caracteres escritos en las notas, para el contador del límite. */
  const [notesCount, setNotesCount] = useState(() => (displayNotes ?? '').replace(/<[^>]*>/g, '').length);
  // En una tarea completada el progreso queda abierto: es parte de su resumen.
  const [progressExpanded, setProgressExpanded] = useState(() => task.completed);
  const [titleValue, setTitleValue] = useState(task.title);
  const [linksExpanded, setLinksExpanded] = useState(false);
  const [linkInput, setLinkInput] = useState('');
  const [showAdvanceModal, setShowAdvanceModal] = useState(false);

  const taskActivity = activities.find((a) => {
    if (linkedTask?.activityId) return a.id === linkedTask.activityId;
    if (task.activityId) return a.id === task.activityId;
    if (task.isActivityOnly) {
      const listActivityId = lists.find((l) => l.id === task.listId)?.activityId;
      if (listActivityId) return a.id === listActivityId;
    }
    return false;
  });
  const taskSessions = sessionsColl.items.filter((s) => s.taskId === task.id);
  const displaySessions = linkedTask ? sessionsColl.items.filter((s) => s.taskId === linkedTask.id) : taskSessions;

  // Sincroniza cambios de título, actividad o notas hacia las sesiones vinculadas
  const syncToSessions = (updates: Partial<Task>) => {
    const sessionUpdates: Partial<TimeSession> = {};
    if (updates.title !== undefined) sessionUpdates.description = updates.title;
    if (updates.activityId !== undefined) sessionUpdates.activityId = updates.activityId;
    if (updates.notes !== undefined) {
      sessionUpdates.notes = updates.notes || undefined;
    }
    if (Object.keys(sessionUpdates).length > 0) {
      for (const s of taskSessions) {
        sessionsColl.update(s.id, sessionUpdates);
      }
    }
  };

  // Wrapper que actualiza la tarea y sincroniza a sesiones vinculadas
  const handleSyncedUpdate = (id: string, updates: Partial<Task>) => {
    onUpdate(id, updates);
    syncToSessions(updates);
  };
  const totalTaskSeconds = displaySessions.reduce((sum, s) => sum + s.duration, 0);
  const entriesByDate = displaySessions.reduce((acc, s) => {
    const dk = isoToDateKey(s.startTime);
    acc[dk] = (acc[dk] || 0) + s.duration;
    return acc;
  }, {} as Record<string, number>);
  const sortedDates = Object.keys(entriesByDate).sort().reverse();

  const handleStartTimer = () => {
    if (isLinked && linkedTask) {
      // El avance lanzado viaja con la sesión para marcarse al completarla
      setPendingTimerTask(linkedTask, task.id);
    } else {
      // Para activity-only, resolver la actividad desde la lista
      let taskForTimer = task;
      if (task.isActivityOnly && !task.activityId) {
        const listActivityId = lists.find((l) => l.id === task.listId)?.activityId;
        if (listActivityId) taskForTimer = { ...task, activityId: listActivityId };
      }
      setPendingTimerTask(taskForTimer);
    }
    onBack();
    onNavigate?.('cronometro');
  };

  const titleRef = useRef<HTMLTextAreaElement>(null);
  const notesEditRef = useRef<HTMLDivElement>(null);
  const listMenuRef = useRef<HTMLDivElement>(null);
  const subInputRef = useRef<HTMLInputElement>(null);
  // Controla el foco de las notas: solo se enfoca cuando el usuario despliega manualmente
  // (transición false→true), no al abrir una tarea que ya tiene notas.
  const wasExpanded = useRef(notesExpanded);

  const currentList = lists.find((l) => l.id === task.listId) || lists[0];
  const isCompleted = task.completed;
  const hasSubtasks = (task.subtasks?.length || 0) > 0;
  const hasNotes = !!displayNotes?.replace(/<[^>]*>/g, '').trim();

  // Sincronizar el título local cuando no se está editando
  useEffect(() => {
    if (!editingTitle) setTitleValue(task.title);
  }, [task.title, editingTitle]);

  // Auto-resize del título
  useEffect(() => {
    const resize = () => {
      if (titleRef.current) {
        titleRef.current.style.height = 'auto';
        titleRef.current.style.height = `${titleRef.current.scrollHeight}px`;
      }
    };
    resize();
    const t = setTimeout(resize, 100);
    return () => clearTimeout(t);
  }, [task.title, editingTitle, titleValue]);

  // Enfoca el título en el mismo frame en que se activa la edición: pasar del
  // título a las notas (y al revés) no cierra y reabre el teclado.
  useLayoutEffect(() => {
    if (editingTitle) titleRef.current?.focus();
  }, [editingTitle]);

  // Inicializar contentEditable de notas al expandir. El foco se aplica en el
  // mismo frame (sin temporizador) para no cerrar y reabrir el teclado.
  useLayoutEffect(() => {
    const el = notesEditRef.current;
    if (notesExpanded && el) {
      el.innerHTML = displayNotes || '';
      setNotesCount((el.textContent ?? '').length);
      const isUserToggle = !wasExpanded.current;
      wasExpanded.current = true;
      if (!isCompleted && isUserToggle) {
        el.focus();
        const sel = window.getSelection();
        const range = document.createRange();
        range.selectNodeContents(el);
        range.collapse(false);
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    } else if (!notesExpanded) {
      wasExpanded.current = false;
    }
  }, [notesExpanded]); // eslint-disable-line react-hooks/exhaustive-deps

  // Cerrar menú de lista al hacer click fuera
  useEffect(() => {
    if (!showListMenu) return;
    const handler = (e: MouseEvent) => {
      if (listMenuRef.current && !listMenuRef.current.contains(e.target as Node)) setShowListMenu(false);
    };
    document.addEventListener('click', handler);
    return () => document.removeEventListener('click', handler);
  }, [showListMenu]);

  const handleAddLink = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    const normalized = normalizeUrl(trimmed);
    const currentLinks = task.links ?? [];
    if (currentLinks.includes(normalized)) { setLinkInput(''); return; }
    handleSyncedUpdate(task.id, { links: [...currentLinks, normalized] });
    setLinkInput('');
  };

  const handleDeleteLink = (index: number) => {
    const currentLinks = task.links ?? [];
    handleSyncedUpdate(task.id, { links: currentLinks.filter((_, i) => i !== index) });
  };

  const handleCreateAdvance = (listId: string) => {
    setShowAdvanceModal(false);
    onCreateAdvance?.(listId, task.title);
    onBack();
  };

  // Auto-focus en subtarea nueva
  useEffect(() => {
    if (editingSubId && subInputRef.current) {
      subInputRef.current.focus();
    }
  }, [editingSubId, task.subtasks]);

  const handleComplete = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!task.completed) {
      setSparkle(true);
      if (settings.sounds) playCompleteSound();
      setTimeout(() => {
        onToggle(task.id);
        setSparkle(false);
        onBack();
      }, 450);
    } else {
      onToggle(task.id);
    }
  };

  const handleImportant = (e: React.MouseEvent) => {
    e.stopPropagation();
    onUpdate(task.id, { isImportant: !task.isImportant });
  };

  const handleNotesInput = (e: React.FormEvent<HTMLDivElement>) => {
    clampNotes(e.currentTarget);
    setNotesCount((e.currentTarget.textContent ?? '').length);
    handleSyncedUpdate(task.id, { notes: e.currentTarget.innerHTML });
  };

  const handleAddSubtask = () => {
    const subId = Date.now().toString();
    const sub: SubTask = { id: subId, title: '', completed: false };
    onUpdate(task.id, { subtasks: [...(task.subtasks || []), sub] });
    setEditingSubId(subId);
  };

  const saveSubtask = (subId: string, text: string) => {
    if (text.trim()) {
      onUpdate(task.id, { subtasks: (task.subtasks || []).map((s) => (s.id === subId ? { ...s, title: text.trim() } : s)) });
    } else {
      onUpdate(task.id, { subtasks: (task.subtasks || []).filter((s) => s.id !== subId) });
    }
    setEditingSubId(null);
  };

  const toggleSub = (subId: string) => {
    onUpdate(task.id, { subtasks: (task.subtasks || []).map((s) => (s.id === subId ? { ...s, completed: !s.completed } : s)) });
  };

  const deleteSub = (subId: string) => {
    onUpdate(task.id, { subtasks: (task.subtasks || []).filter((s) => s.id !== subId) });
  };

  const formatDeadline = () => {
    if (typeof task.dueDate !== 'string' || !task.dueDate) return 'Fecha límite';
    const d = new Date(task.dueDate + 'T00:00:00');
    const opts: Intl.DateTimeFormatOptions = { weekday: 'short', day: 'numeric', month: 'short' };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
    return d.toLocaleDateString('es-CO', opts);
  };

  const formatCompletedAt = (iso: string) => {
    const d = new Date(iso);
    const dateStr = d.toLocaleDateString('es-CO', { day: 'numeric', month: 'long', year: 'numeric' });
    return `${dateStr}, ${formatClockDate(d, settings.timeFormat)}`;
  };

  const formatDate = () => {
    if (typeof task.scheduledDate !== 'string' || !task.scheduledDate) return 'Seleccionar fecha/hora';
    const d = new Date(task.scheduledDate + 'T00:00:00');
    const opts: Intl.DateTimeFormatOptions = { day: 'numeric', month: 'short', year: 'numeric' };
    let str = d.toLocaleDateString('es-CO', opts);
    if (typeof task.scheduledTime === 'string' && task.scheduledTime) {
      const [h, min] = task.scheduledTime.split(':').map(Number);
      if (settings.timeFormat === '12h') {
        const period = h >= 12 ? 'PM' : 'AM';
        const h12 = h % 12 || 12;
        str += ` · ${h12}:${String(min).padStart(2, '0')} ${period}`;
      } else {
        str += ` · ${String(h).padStart(2, '0')}:${String(min).padStart(2, '0')}`;
      }
    }
    if (task.repeat?.enabled) str += ' · 🔁';
    return str;
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 16 }}
      animate={{ opacity: 1, y: 0 }}
      exit={{ opacity: 0, y: 10 }}
      transition={screenTransition}
      style={{ willChange: 'opacity, transform' }}
      className="absolute left-0 right-0 top-0 bottom-0 z-[1000] bg-white flex flex-col"
    >
      {/* Header: back + star + list selector */}
      <div className="flex items-center justify-between px-4 pb-3 border-b border-[#f0f0f5] shrink-0" style={{ paddingTop: DETAIL_HEADER_TOP }}>
        <BackButton onClick={onBack} />

        <div className="flex items-center gap-2">
          {/* Estrella importante */}
          {!isCompleted && (
            <button onClick={handleImportant} className="p-2 rounded-full hover:bg-black/5 transition-colors">
              <svg width="22" height="22" viewBox="0 0 24 24" fill={task.isImportant ? '#ffcc00' : 'none'} stroke={task.isImportant ? '#ffcc00' : '#d1d1d6'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" className="transition-all duration-200">
                <polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" />
              </svg>
            </button>
          )}

          {/* Selector de lista */}
          <div className="relative" ref={listMenuRef}>
            <button onClick={() => setShowListMenu(!showListMenu)} className="flex items-center gap-1.5 px-3 py-1.5 rounded-full hover:bg-[#f5f5f7] transition-colors">
              <span className="text-[14px] font-medium text-[#555]">{currentList.name}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#888" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className={`transition-transform ${showListMenu ? 'rotate-180' : ''}`}><polyline points="6 9 12 15 18 9" /></svg>
            </button>
            <AnimatePresence>
              {showListMenu && (
                <motion.div
                  initial={{ opacity: 0, y: -6, scale: 0.95 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  exit={{ opacity: 0, y: -6, scale: 0.95 }}
                  transition={{ duration: 0.15 }}
                  className="absolute right-0 top-full mt-1 bg-white rounded-2xl shadow-[0_8px_30px_rgba(0,0,0,0.12)] border border-[#eaeaea] py-1.5 w-[160px] z-10 origin-top-right"
                >
                  {lists.map((list) => (
                    <button
                      key={list.id}
                      onClick={() => { onUpdate(task.id, { listId: list.id }); setShowListMenu(false); }}
                      className="w-full flex items-center justify-between px-3 py-2 text-[14px] text-[#555] hover:bg-[#f8f9fa] transition-colors"
                    >
                      <span>{list.name}</span>
                      {list.id === task.listId && (
                        <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7f70ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
                      )}
                    </button>
                  ))}
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        </div>
      </div>

      {/* Contenido scrolleable */}
      <div className="flex-1 overflow-y-auto no-scrollbar px-5 py-4">
        {/* Banner de referencia */}
        {isLinked && (
          <div className="flex items-center gap-2 mb-3 px-3 py-2 rounded-xl bg-[#f0edff] text-[#7f70ff]">
            <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" className="flex-none">
              <circle cx="12" cy="12" r="10" />
              <polygon points="8 8.5 12 12 8 15.5" fill="currentColor" stroke="none" />
              <polygon points="12 8.5 16 12 12 15.5" fill="currentColor" stroke="none" />
            </svg>
            <span className="text-[13px] font-medium">Avance en tarea</span>
          </div>
        )}

        {/* Texto de la tarea */}
        {task.isActivityOnly && taskActivity ? (
          <div className="mb-5">
            <div className="flex items-center gap-2 mb-1.5">
              <ActivityIcon icon={taskActivity.icon} color={taskActivity.color} size={24} className="shrink-0" />
              <span className="text-[20px] font-bold leading-snug" style={{ color: taskActivity.color }}>{taskActivity.name}</span>
            </div>
            {task.title && task.title !== taskActivity.name && (
              <h2 className="text-[20px] font-bold leading-snug text-[#1f2124]">{task.title}</h2>
            )}
          </div>
        ) : (
          <textarea
            ref={titleRef}
            value={editingTitle ? titleValue : task.title}
            onChange={(e) => setTitleValue(e.target.value)}
            readOnly={isCompleted || isLinked || !editingTitle}
            onClick={() => { if (!isCompleted && !isLinked) { setEditingTitle(true); setTitleValue(task.title); } }}
            onBlur={() => { if (titleValue !== task.title) handleSyncedUpdate(task.id, { title: titleValue }); setEditingTitle(false); }}
            rows={1}
            className={`w-full bg-transparent outline-none resize-none border-none text-[20px] font-bold leading-snug mb-4 ${isCompleted ? 'text-[#a0a0a0] line-through' : 'text-[#2b2b2b]'} ${editingTitle ? 'cursor-text' : 'cursor-pointer'}`}
          />
        )}

        {/* Notas expandible */}
        {!isLinked && !task.isActivityOnly && ((!isCompleted) || hasNotes) && (
          <div className="border-b border-[#f0f0f5]">
            <div onMouseDown={(e) => e.preventDefault()} onClick={() => setNotesExpanded(!notesExpanded)} className="flex items-center gap-3 py-3 cursor-pointer">
              <span className={`transition-colors ${hasNotes ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
              </span>
              <span className={`flex-1 text-[15px] ${hasNotes ? 'text-[#7f70ff] font-bold' : 'text-[#555]'}`}>
                {hasNotes ? 'Notas' : 'Añadir notas'}
              </span>
              <motion.svg animate={{ rotate: notesExpanded ? 180 : 0 }} className="text-[#a0a0a0] w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></motion.svg>
            </div>
            <AnimatePresence>
              {notesExpanded && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div
                    ref={notesEditRef}
                    contentEditable={!isCompleted && !isLinked}
                    suppressContentEditableWarning
                    onInput={handleNotesInput}
                    onBeforeInput={limitBeforeInput}
                    className="w-full min-h-[100px] pb-1 pt-1 outline-none text-[15px] text-[#444] leading-relaxed [&_h1]:text-[18px] [&_h1]:font-bold [&_h1]:my-1 [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                  />
                  <div className="flex justify-end pb-2">
                    <span className="text-[11px] tabular-nums text-[#b3b3bd] select-none">
                      {notesCount}/{NOTES_MAX_LENGTH}
                    </span>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Links */}
        {!isLinked && !task.isActivityOnly && ((!isCompleted) || (task.links?.length ?? 0) > 0) && (
          <div className="border-b border-[#f0f0f5]">
            <div onClick={() => setLinksExpanded(!linksExpanded)} className="flex items-center gap-3 py-3 cursor-pointer">
              <span className={`transition-colors ${(task.links?.length ?? 0) > 0 ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
              </span>
              <span className={`flex-1 text-[15px] ${(task.links?.length ?? 0) > 0 ? 'text-[#7f70ff] font-bold' : 'text-[#555]'}`}>
                {(task.links?.length ?? 0) > 0 ? 'Links' : 'Añadir links'}
              </span>
              <motion.svg animate={{ rotate: linksExpanded ? 180 : 0 }} className="text-[#a0a0a0] w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></motion.svg>
            </div>
            {/* Previews siempre visibles */}
            {(task.links?.length ?? 0) > 0 && (
              <div className="pb-1 flex flex-col gap-2">
                {(task.links ?? []).map((link, i) => (
                  <LinkPreview key={i} url={link} onDelete={!isCompleted ? () => handleDeleteLink(i) : undefined} readOnly={isCompleted} />
                ))}
              </div>
            )}
            {/* Campo para añadir links (solo al expandir) */}
            <AnimatePresence>
              {linksExpanded && !isCompleted && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="pb-3 flex items-center gap-2">
                    <input
                      type="url"
                      value={linkInput}
                      onChange={(e) => setLinkInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLink(); } }}
                      placeholder="Pegar URL..."
                      className="flex-1 bg-[#f8f8fa] border border-[#e8e8ed] rounded-xl px-3 py-2 text-[14px] text-[#333] outline-none focus:border-[#7f70ff] transition-colors"
                    />
                    <button onClick={handleAddLink} disabled={!linkInput.trim()} className="w-9 h-9 flex items-center justify-center rounded-full bg-[#f0edff] text-[#7f70ff] hover:bg-[#7f70ff] hover:text-white transition-colors disabled:opacity-40 border-none cursor-pointer shrink-0">
                      <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                    </button>
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Subtareas */}
        {(!isCompleted || hasSubtasks) && !task.isActivityOnly && !isLinked && (
          <div className="border-b border-[#f0f0f5]">
            <div className="flex items-center gap-3 py-3">
              <span className={`transition-colors ${hasSubtasks ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><line x1="8" y1="6" x2="21" y2="6" /><line x1="8" y1="12" x2="21" y2="12" /><line x1="8" y1="18" x2="21" y2="18" /><line x1="3" y1="6" x2="3.01" y2="6" /><line x1="3" y1="12" x2="3.01" y2="12" /><line x1="3" y1="18" x2="3.01" y2="18" /></svg>
              </span>
              <span className={`flex-1 text-[15px] ${hasSubtasks ? 'text-[#7f70ff] font-medium' : 'text-[#555]'}`}>
                Subtareas
              </span>
              {!isCompleted && (
                <button onClick={handleAddSubtask} className="w-7 h-7 flex items-center justify-center rounded-full text-[#7f70ff] hover:bg-[#f0edff] transition-colors">
                  <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
                </button>
              )}
            </div>
            {/* Lista de subtareas - sin sangría */}
            <div className={hasSubtasks ? "pb-4" : ""}>
              <ul className="list-none p-0 m-0 space-y-2">
                {task.subtasks?.map((sub) => (
                  <li key={sub.id} className="flex items-center gap-3 py-1">
                    <div onClick={() => toggleSub(sub.id)} className="relative flex items-center justify-center w-[16px] h-[16px] flex-none cursor-pointer">
                      <input type="checkbox" readOnly checked={sub.completed} className="peer appearance-none w-full h-full border-[1.5px] border-[#d1d1d6] rounded-full cursor-pointer checked:bg-[#7f70ff] checked:border-[#7f70ff] transition-all" />
                      <svg className={`absolute w-2.5 h-2.5 text-white pointer-events-none transition-opacity ${sub.completed ? 'opacity-100' : 'opacity-0'}`} fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="3"><path strokeLinecap="round" strokeLinejoin="round" d="M5 13l4 4L19 7" /></svg>
                    </div>
                    {editingSubId === sub.id ? (
                      <input
                        ref={subInputRef}
                        defaultValue={sub.title}
                        onBlur={(e) => saveSubtask(sub.id, e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') (e.target as HTMLInputElement).blur(); }}
                        placeholder="Escribe la subtarea..."
                        className="flex-1 bg-transparent outline-none text-[14px] text-[#444] placeholder-[#bbb]"
                      />
                    ) : (
                      <span className={`flex-1 text-[14px] transition-colors ${sub.completed ? 'text-[#a0a0a0] line-through' : 'text-[#444]'}`}>{sub.title}</span>
                    )}
                    {!isCompleted && editingSubId !== sub.id && (
                      <button onClick={() => deleteSub(sub.id)} className="p-1 rounded-md text-[#ccc] hover:text-[#ff4d4d] hover:bg-[#fff5f5] transition-all">
                        <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></svg>
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          </div>
        )}

        {/* Fecha límite */}
        {!isCompleted && !task.isActivityOnly && !isLinked && (
          <div className="border-b border-[#f0f0f5]">
            <div onClick={() => setShowDeadlinePicker(true)} className="flex items-center gap-3 py-3 cursor-pointer">
              <span className={`transition-colors ${task.dueDate ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M4 15s1-1 4-1 5 2 8 2 4-1 4-1V3s-1 1-4 1-5-2-8-2-4 1-4 1z" />
                  <line x1="4" y1="22" x2="4" y2="15" />
                </svg>
              </span>
              <span className={`flex-1 text-[15px] ${typeof task.dueDate === 'string' && task.dueDate ? 'text-[#7f70ff] font-medium' : 'text-[#555]'}`}>{formatDeadline()}</span>
              {typeof task.dueDate === 'string' && task.dueDate && (
                <button onClick={(e) => { e.stopPropagation(); onUpdate(task.id, { dueDate: undefined }); }} className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-[#fff5f5] transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff4d4d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              )}
            </div>
          </div>
        )}

        {/* Fecha y Hora */}
        {!isCompleted && !task.isActivityOnly && !isLinked && (
          <div className="border-b border-[#f0f0f5]">
            <div onClick={() => setShowCalendar(true)} className="flex items-center gap-3 py-3 cursor-pointer">
              <span className={`transition-colors ${task.scheduledDate ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              </span>
              <span className={`flex-1 text-[15px] ${typeof task.scheduledDate === 'string' && task.scheduledDate ? 'text-[#7f70ff] font-medium' : 'text-[#555]'}`}>{formatDate()}</span>
              {typeof task.scheduledDate === 'string' && task.scheduledDate && (
                <button onClick={(e) => { e.stopPropagation(); onUpdate(task.id, { scheduledDate: undefined, scheduledTime: undefined, repeat: undefined }); }} className="w-6 h-6 flex items-center justify-center rounded-full hover:bg-[#fff5f5] transition-colors">
                  <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ff4d4d" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="18" y1="6" x2="6" y2="18" /><line x1="6" y1="6" x2="18" y2="18" /></svg>
                </button>
              )}
            </div>
          </div>
        )}

        {isCompleted && (
          <div className="flex flex-col gap-1 py-3 border-b border-[#f0f0f5]">
            <div className="flex items-center gap-3">
              <span className="text-[#34c759]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M22 11.08V12a10 10 0 1 1-5.93-9.14" /><polyline points="22 4 12 14.01 9 11.01" /></svg>
              </span>
              <span className="text-[15px] text-[#34c759] font-medium">Completada</span>
            </div>
            {task.completedAt && (
              <span className="text-[12px] text-[#999] pl-[32px]">{formatCompletedAt(task.completedAt)}</span>
            )}
          </div>
        )}

        {/* Fecha y actividad con las que se completó la tarea */}
        {isCompleted && !task.isActivityOnly && !isLinked && (typeof task.scheduledDate === 'string' && !!task.scheduledDate) && (
          <div className="border-b border-[#f0f0f5]">
            <div className="flex items-center gap-3 py-3">
              <span className="text-[#7f70ff]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
              </span>
              <span className="flex-1 text-[15px] text-[#555]">{formatDate()}</span>
            </div>
          </div>
        )}

        {isCompleted && !task.isActivityOnly && !isLinked && taskActivity && (
          <div className="border-b border-[#f0f0f5]">
            <div className="flex items-center gap-3 py-3">
              <ActivityIcon icon={taskActivity.icon} color={taskActivity.color} size={20} className="shrink-0" />
              <span className="flex-1 text-[15px] text-[#333]">{taskActivity.name}</span>
            </div>
          </div>
        )}

        {/* Progreso - cuando hay tiempo añadido (pendiente o completada) */}
        {displaySessions.length > 0 && !task.isActivityOnly && !isLinked && (
          <div className="border-b border-[#f0f0f5]">
            <div onClick={() => setProgressExpanded(!progressExpanded)} className="flex items-center gap-3 py-3 cursor-pointer">
              <span className="text-[#a0a0a0]">
                <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M9 2h6" /><path d="M12 5V2" /></svg>
              </span>
              <span className="flex-1 text-[15px] text-[#555]">Progreso</span>
              <span className="text-[15px] font-medium text-[#555] tabular-nums">{formatElapsed(totalTaskSeconds)}</span>
              <motion.svg animate={{ rotate: progressExpanded ? 180 : 0 }} className="text-[#a0a0a0] w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></motion.svg>
            </div>
            <AnimatePresence>
              {progressExpanded && (
                <motion.div initial={{ height: 0, opacity: 0 }} animate={{ height: 'auto', opacity: 1 }} exit={{ height: 0, opacity: 0 }} className="overflow-hidden">
                  <div className="pb-3 pl-[32px] flex flex-col gap-2.5">
                    <div className="flex flex-col gap-1.5">
                      {sortedDates.map((date) => (
                        <div key={date} className="flex items-center justify-between">
                          <span className="text-[12px] text-[#999] capitalize">{dayLabel(date)}</span>
                          <span className="text-[12px] text-[#b0b0b0] tabular-nums shrink-0 ml-2">{formatElapsed(entriesByDate[date])}</span>
                        </div>
                      ))}
                    </div>
                    <TaskProgressChart sessions={displaySessions} color={taskActivity?.color ?? '#7f70ff'} />
                  </div>
                </motion.div>
              )}
            </AnimatePresence>
          </div>
        )}

        {/* Actividad */}
        {!isCompleted && !isLinked && !task.isActivityOnly && (
          <div className="border-b border-[#f0f0f5]">
            <button onClick={() => setActivityPickerOpen(true)} className="flex items-center gap-3 py-3 w-full bg-transparent border-none cursor-pointer">
              <ActivityIcon icon={taskActivity?.icon} color={taskActivity?.color ?? '#a0a0a0'} size={20} className="shrink-0" />
              <span className={`flex-1 text-left text-[15px] ${taskActivity ? 'text-[#333]' : 'text-[#555]'}`}>{taskActivity?.name ?? 'Seleccionar actividad'}</span>
              <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M6 9l6 6 6-6" /></svg>
            </button>
          </div>
        )}

        {/* Crear avance */}
        {!isCompleted && !isLinked && !task.isActivityOnly && onCreateAdvance && (
          <button onClick={() => setShowAdvanceModal(true)} className="flex items-center gap-3 py-3 w-full bg-transparent border-none cursor-pointer">
            <span className="text-[#a0a0a0]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2">
                <circle cx="12" cy="12" r="10" />
                <polygon points="8 8.5 12 12 8 15.5" fill="currentColor" stroke="none" />
                <polygon points="12 8.5 16 12 12 15.5" fill="currentColor" stroke="none" />
              </svg>
            </span>
            <span className="flex-1 text-left text-[15px] text-[#555]">Crear avance</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}

        {/* Añadir a Timer */}
        {!isCompleted && (
          <button onClick={handleStartTimer} className="flex items-center gap-3 py-3 w-full bg-transparent border-none cursor-pointer">
            <span className="text-[#a0a0a0]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="13" r="8" /><path d="M12 9v4l2 2" /><path d="M9 2h6" /><path d="M12 5V2" /></svg>
            </span>
            <span className="flex-1 text-left text-[15px] text-[#555]">Añadir a Timer</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#ccc" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}

        {/* Ir a la tarea original (solo referencias) */}
        {isLinked && (
          <button onClick={() => linkedTask && onOpenTask?.(linkedTask.id)} className="flex items-center gap-3 py-3 w-full bg-transparent border-none cursor-pointer">
            <span className="text-[#7f70ff]">
              <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
            </span>
            <span className="flex-1 text-left text-[15px] text-[#7f70ff] font-medium">Ir a la tarea original</span>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="#7f70ff" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M9 18l6-6-6-6" /></svg>
          </button>
        )}

        {/* Espacio en blanco */}
        <div className="min-h-[60px]" />
      </div>

      {/* Barra inferior: eliminar + completar (oculta con el teclado abierto) */}
      <div className={`flex justify-between items-center px-5 py-4 border-t border-[#f0f0f5] shrink-0 ${keyboardVisible ? 'hidden' : ''}`} style={{ paddingBottom: 'max(env(safe-area-inset-bottom), 16px)' }}>
        <button onClick={() => onDelete(task.id)} className="text-[#ff4d4d] p-2.5 rounded-full hover:bg-[#fff5f5] transition-colors border-none bg-transparent cursor-pointer">
          <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polyline points="3 6 5 6 21 6" /><path d="M19 6v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6m3 0V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /><line x1="10" y1="11" x2="10" y2="17" /><line x1="14" y1="11" x2="14" y2="17" /></svg>
        </button>
        <div className="flex items-center gap-2">
          {isCompleted ? (
            <button onClick={handleComplete} className="bg-[#fff0f0] text-[#ff4d4d] hover:bg-[#ff4d4d] hover:text-white px-4 py-2.5 rounded-[12px] text-[14px] font-semibold flex items-center gap-2 transition-all border-none cursor-pointer">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><path d="M3 10h10a5 5 0 0 1 5 5v2" /><polyline points="7 6 3 10 7 14" /></svg>
              Desmarcar
            </button>
          ) : (
            <button onClick={handleComplete} className="relative overflow-hidden bg-[#f0edff] text-[#7f70ff] hover:bg-[#7f70ff] hover:text-white px-4 py-2.5 rounded-[12px] text-[14px] font-semibold flex items-center gap-2 transition-all border-none cursor-pointer">
              {sparkle && <Sparkles />}
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
              Completada
            </button>
          )}
        </div>
      </div>

      {/* Modal de fecha límite (solo fecha, sin hora) */}
      {showDeadlinePicker && (
        <DatePickerModal
          initialDate={task.dueDate}
          onClose={() => setShowDeadlinePicker(false)}
          onSave={(d) => onUpdate(task.id, { dueDate: d })}
        />
      )}

      {/* Selector de actividad */}
      <ActivityPicker
        isOpen={activityPickerOpen}
        onClose={() => setActivityPickerOpen(false)}
        activities={activities}
        selectedId={task.activityId}
        onSelect={(id) => { handleSyncedUpdate(task.id, { activityId: id }); setActivityPickerOpen(false); }}
      />

      {/* Modal flotante de calendario */}
      <AnimatePresence>
        {showCalendar && (
          <CalendarModal
            initialDate={task.scheduledDate}
            initialTime={task.scheduledTime}
            initialRepeat={task.repeat}
            onClose={() => setShowCalendar(false)}
            onSave={(date, time, repeat) => onUpdate(task.id, { scheduledDate: date, scheduledTime: time, repeat })}
          />
        )}
      </AnimatePresence>

      {/* Modal centrado para crear avance */}
      <AnimatePresence>
        {showAdvanceModal && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 bg-black/40 z-[1100] flex items-center justify-center" onClick={() => setShowAdvanceModal(false)}>
            <motion.div initial={{ scale: 0.9, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} exit={{ scale: 0.9, opacity: 0 }} className="bg-white rounded-2xl p-3 max-w-[300px] w-[calc(100%-40px)]" onClick={(e) => e.stopPropagation()}>
              <div className="flex flex-col gap-1 max-h-[300px] overflow-y-auto no-scrollbar">
                {lists.map((list) => (
                  <button
                    key={list.id}
                    onClick={() => handleCreateAdvance(list.id)}
                    className="w-full flex items-center justify-between px-3 py-2.5 rounded-xl text-[14px] text-[#555] hover:bg-[#f8f9fa] transition-colors border-none bg-transparent cursor-pointer"
                  >
                    <span>{list.name}</span>
                  </button>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </motion.div>
  );
}
