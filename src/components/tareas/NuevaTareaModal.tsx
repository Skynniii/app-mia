import { useState, useEffect, useLayoutEffect, useRef } from 'react';
import { motion } from 'framer-motion';
import { useBackHandler } from '../../hooks/useBackHandler';
import { CalendarModal } from './CalendarModal';
import { SourcePickerModal } from './SourcePickerModal';
import { normalizeUrl } from './LinkPreview';
import { linkDisplay } from '../../utils/taskLinks';
import { ActivityPicker } from '../timer/ActivityPicker';
import { ActivityIcon } from '../ui/ActivityIcon';
import { useActivities } from '../../hooks/useActivities';
import { useSettings } from '../../context/SettingsContext';
import { clampNotes, limitBeforeInput, plainNotesLength, NOTES_MAX_LENGTH } from '../../utils/notesLimit';
import { formatHHMM } from '../../utils/timeFormat';
import type { RepeatConfig, TaskList, Activity, Task, TaskLinkValue } from '../../types';

interface Props {
  isOpen: boolean;
  defaultListId: string;
  availableLists?: TaskList[];
  allLists?: TaskList[];
  allTasks?: Task[];
  /** Fecha preseleccionada (usada al crear una tarea desde el calendario). */
  initialDate?: string;
  onClose: () => void;
  onCreate: (data: { title: string; notes?: string; scheduledDate?: string; scheduledTime?: string; dueDate?: string; isImportant?: boolean; repeat?: RepeatConfig; activityId?: string; linkedTaskId?: string; isActivityOnly?: boolean; links?: TaskLinkValue[] }, listId: string) => void;
}

const MONTHS = ['ene', 'feb', 'mar', 'abr', 'may', 'jun', 'jul', 'ago', 'sep', 'oct', 'nov', 'dic'];

function fmtFecha(scheduledDate: string | undefined, scheduledTime: string | undefined, repeat: RepeatConfig | undefined, timeFormat: '12h' | '24h') {
  const d = scheduledDate;
  if (!d) return null;
  const [, m, day] = d.split('-').map(Number);
  let s = `${day} ${MONTHS[m - 1]}`;
  if (scheduledTime) {
    s += ` · ${formatHHMM(scheduledTime, timeFormat)}`;
  }
  if (repeat?.enabled) s += ' 🔁';
  return s;
}

export function NuevaTareaModal({ isOpen, defaultListId, availableLists, allLists, allTasks, initialDate, onClose, onCreate }: Props) {
  useBackHandler(isOpen, onClose);
  const [title, setTitle] = useState('');
  const [notesHtml, setNotesHtml] = useState('');
  const [notesOpen, setNotesOpen] = useState(false);
  /** El usuario cerró las notas: el foco vuelve al título sin cerrar el teclado. */
  const [focusTitleAfterNotes, setFocusTitleAfterNotes] = useState(false);
  const [scheduledDate, setScheduledDate] = useState<string | undefined>(undefined);
  const [scheduledTime, setScheduledTime] = useState<string | undefined>(undefined);
  const [dueDate, setDueDate] = useState<string | undefined>(undefined);
  const [repeat, setRepeat] = useState<RepeatConfig | undefined>(undefined);
  const [important, setImportant] = useState(false);
  const [showPicker, setShowPicker] = useState(false);
  const [targetListId, setTargetListId] = useState(defaultListId);
  const { activities } = useActivities();
  const { settings } = useSettings();
  const [activityId, setActivityId] = useState<string | undefined>(undefined);
  const [linkedTaskId, setLinkedTaskId] = useState<string | undefined>(undefined);
  // La actividad vinculada a la lista llega preseleccionada (tarea con actividad).
  // Solo cuando el usuario la elige explícitamente (flecha o ícono) se crea una
  // tarea-actividad, es decir, un ítem de actividad sin título.
  const [activityOnly, setActivityOnly] = useState(false);
  const [links, setLinks] = useState<TaskLinkValue[]>([]);
  const [linkInput, setLinkInput] = useState('');
  const [linkLabelInput, setLinkLabelInput] = useState('');
  const [linksOpen, setLinksOpen] = useState(false);
  const linkRef = useRef<HTMLInputElement>(null);
  const [showSourcePicker, setShowSourcePicker] = useState(false);
  const [activityPickerOpen, setActivityPickerOpen] = useState(false);
  const notesRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLInputElement>(null);
  const panelRef = useRef<HTMLDivElement>(null);

  const selectedActivity = activities.find((a) => a.id === activityId);
  const isLinked = !!linkedTaskId;

  const generateRefTitle = (task: Task): string => `Avanzar en: ${task.title}`;

  useEffect(() => {
    if (isOpen) {
      setTitle(''); setNotesHtml(''); setNotesOpen(false); setFocusTitleAfterNotes(false);
      setLinks([]); setLinkInput(''); setLinkLabelInput(''); setLinksOpen(false);
      setScheduledDate(initialDate); setScheduledTime(undefined); setDueDate(undefined); setRepeat(undefined);
      setImportant(false); setShowPicker(false);
      setTargetListId(defaultListId);
      // Lista con actividad vinculada: llega ya seleccionada por defecto.
      setActivityId(allLists?.find((l) => l.id === defaultListId)?.activityId);
      setActivityOnly(false);
      setLinkedTaskId(undefined); setShowSourcePicker(false);
      setActivityPickerOpen(false);
    }
  }, [isOpen, defaultListId]); // eslint-disable-line react-hooks/exhaustive-deps

  // Al abrir las notas, el foco pasa al editor en el mismo frame: así el teclado
  // no se cierra y se vuelve a abrir. Al cerrarlas vuelve al título, también en
  // el mismo frame, para que el teclado se quede abierto.
  useLayoutEffect(() => {
    if (notesOpen) {
      const el = notesRef.current;
      if (el) {
        el.innerHTML = notesHtml;
        el.focus({ preventScroll: true });
      }
      return;
    }
    if (focusTitleAfterNotes) titleRef.current?.focus({ preventScroll: true });
  }, [notesOpen, focusTitleAfterNotes]); // eslint-disable-line react-hooks/exhaustive-deps

  // El foco llega en el mismo frame en que el modal termina de entrar (ver
  // onAnimationComplete del panel): el teclado empieza a subir justo después y lo
  // empuja, sin una espera fija entre el final de la animación y el teclado.
  const focusTitleOnEnter = () => {
    if (isLinked) return;
    titleRef.current?.focus({ preventScroll: true });
  };

  // La pestaña sube con el teclado escribiendo directo en el estilo: si se
  // hiciera con estado, cada frame del teclado re-renderizaría todo el modal.
  // Cuando el teclado redimensiona el layout (interactive-widget=resizes-content
  // / adjustResize) es el navegador quien arrastra el modal: compensar además con
  // el visualViewport duplicaba el desplazamiento y provocaba el salto al abrir.
  // Solo se compensa si el layout no cambia (teclado superpuesto, p. ej. iOS).
  useEffect(() => {
    const panel = panelRef.current;
    const vv = window.visualViewport;
    if (!isOpen || !panel || !vv) return;
    let raf = 0;
    let lastInner = window.innerHeight;
    let kbFrames = 0;
    const apply = () => {
      const inner = window.innerHeight;
      if (Math.abs(inner - lastInner) > 1) {
        // El layout se está redimensionando: el navegador ya mueve el modal.
        lastInner = inner;
        kbFrames = 0;
        panel.style.bottom = '0px';
        return;
      }
      const kb = inner - vv.height;
      if (kb <= 1) { kbFrames = 0; panel.style.bottom = '0px'; return; }
      // Teclado superpuesto: se sigue frame a frame, pero solo tras dos lecturas
      // estables para ignorar valores transitorios del cambio de viewport.
      kbFrames += 1;
      if (kbFrames >= 2) panel.style.bottom = `${kb}px`;
    };
    const update = () => {
      if (raf) return;
      raf = requestAnimationFrame(() => { raf = 0; apply(); });
    };
    apply();
    vv.addEventListener('resize', update);
    vv.addEventListener('scroll', update);
    return () => {
      if (raf) cancelAnimationFrame(raf);
      vv.removeEventListener('resize', update);
      vv.removeEventListener('scroll', update);
    };
  }, [isOpen]);

  /** Cierra el teclado antes de abrir un modal encima. */
  const closeKeyboard = () => {
    const el = document.activeElement as HTMLElement | null;
    if (el && el !== document.body) el.blur();
  };

  const handleOpenDatePicker = () => { closeKeyboard(); setShowPicker(true); };
  const handleOpenActivity = () => { closeKeyboard(); setActivityPickerOpen(true); };
  const handleOpenSourcePicker = () => { closeKeyboard(); setShowSourcePicker(true); };

  const handleToggleNotes = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!notesOpen) { setNotesOpen(true); return; }
    setFocusTitleAfterNotes(true);
    setNotesOpen(false);
  };

  // Abrir los links enfoca el nombre en el mismo frame: el teclado sigue abierto
  // y no hay que tocar el cuadro para escribir.
  useLayoutEffect(() => {
    if (linksOpen) linkRef.current?.focus({ preventScroll: true });
  }, [linksOpen]);

  const handleAddLink = () => {
    const trimmed = linkInput.trim();
    if (!trimmed) return;
    const normalized = normalizeUrl(trimmed);
    const label = linkLabelInput.trim();
    setLinks((prev) => (prev.some((l) => l.url === normalized)
      ? prev
      : [...prev, label ? { url: normalized, label } : { url: normalized }]));
    setLinkInput('');
    setLinkLabelInput('');
  };

  const handleRemoveLink = (index: number) => {
    setLinks((prev) => prev.filter((_, i) => i !== index));
  };

  const handleToggleLinks = (e: React.MouseEvent) => {
    e.stopPropagation();
    setLinksOpen((v) => !v);
  };

  const submit = () => {
    const trimmed = title.trim();
    if (isLinked) {
      if (!trimmed) return;
      onCreate({ title: trimmed, linkedTaskId }, targetListId);
      onClose();
      return;
    }
    if (!trimmed && !(activityOnly && activityId)) return;
    const notesClean = notesHtml.replace(/<[^>]*>/g, '').trim() ? notesHtml : '';
    const isActivityOnly = activityOnly && !trimmed && !!activityId;
    onCreate({ title: trimmed, notes: notesClean || undefined, links: links.length ? links : undefined, scheduledDate, scheduledTime, dueDate, isImportant: important, repeat, activityId, isActivityOnly }, targetListId);
    onClose();
  };

  const fechaLabel = fmtFecha(scheduledDate, scheduledTime, repeat, settings.timeFormat);
  const hasNotes = !!notesHtml.replace(/<[^>]*>/g, '').trim();

  const iconBtn = (active: boolean, onClick: (e: React.MouseEvent) => void, title: string, children: React.ReactNode) => (
    <button
      type="button"
      onMouseDown={(e) => e.preventDefault()}
      onClick={onClick}
      title={title}
      className={`w-11 h-11 flex-none flex items-center justify-center rounded-full border transition-colors ${active ? 'border-[#7f70ff]/30 bg-[#f0edff] text-[#7f70ff]' : 'border-[#e8e8ed] bg-[#fcfcfd] text-[#999]'}`}
    >
      {children}
    </button>
  );

  return (
    <>
      <style>{`[data-ph]:empty::before{content:attr(data-ph);color:#bbb;pointer-events:none}`}</style>
      {isOpen && (
          <>
            <div
              className="fixed inset-0 bg-black/40 z-[1001]"
              onClick={onClose}
            />
            <motion.div
              ref={panelRef}
              initial={{ y: '100%' }}
              animate={{ y: 0 }}
              transition={{ duration: 0.2, ease: [0.22, 1, 0.36, 1] }}
              onAnimationComplete={focusTitleOnEnter}
              className="fixed bottom-0 left-0 right-0 mx-auto w-full max-w-[420px] z-[1002] bg-white rounded-t-[28px] shadow-[0_-8px_30px_rgba(0,0,0,0.12)] px-5 pt-3 pb-6"
              // Tocar cualquier zona interior del modal cierra las notas si están vacías
              onClick={() => { if (!hasNotes) setNotesOpen(false); }}
            >
              <div className="w-10 h-1.5 bg-[#e4e4ed] rounded-full mx-auto mb-3" />
              <p className="text-left text-[16px] font-bold text-[#2b2b2b] mb-3">Nueva tarea</p>

              {availableLists && (
                <div className="flex gap-2 overflow-x-auto no-scrollbar pb-2 mb-3 -mx-1 px-1">
                  {availableLists.map((l) => {
                    const sel = targetListId === l.id;
                    return (
                      <button
                        key={l.id}
                        type="button"
                        onClick={() => { setTargetListId(l.id); setActivityId(allLists?.find((x) => x.id === l.id)?.activityId); setActivityOnly(false); }}
                        className={`px-3.5 py-1.5 rounded-full text-[13px] font-medium whitespace-nowrap transition-colors flex-none ${sel ? 'bg-[#7f70ff] text-white' : 'bg-[#f4f4f6] text-[#777]'}`}
                      >
                        {l.name}
                      </button>
                    );
                  })}
                </div>
              )}

              <div className="relative mb-3">
                <input
                  ref={titleRef}
                  type="text"
                  value={title}
                  onChange={(e) => { if (!isLinked) setTitle(e.target.value); }}
                  onKeyDown={(e) => e.key === 'Enter' && submit()}
                  placeholder={activityOnly ? (selectedActivity?.name ?? 'Actividad') : '¿Qué tarea quieres añadir?'}
                  readOnly={isLinked}
                  className={`w-full border rounded-xl py-3 pl-3.5 pr-10 text-[15px] outline-none transition-colors ${isLinked ? 'border-[#7f70ff]/30 bg-[#f0edff] text-[#7f70ff] font-medium cursor-default' : 'border-[#e4e4ed] text-[#333] bg-[#fafafc] focus:border-[#7f70ff] focus:bg-white'}`}
                />
                {(!title.trim() || isLinked) && (
                <button
                  type="button"
                  onClick={handleOpenSourcePicker}
                  className="absolute right-2 top-1/2 -translate-y-1/2 w-7 h-7 flex items-center justify-center rounded-full hover:bg-[#f0f0f5] transition-colors text-[#999]"
                  title="Traer desde actividad o tarea"
                >
                  <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="7" y1="17" x2="17" y2="7" /><polyline points="9 7 17 7 17 15" /></svg>
                </button>
                )}
              </div>

              {/* Fila de íconos: fecha/hora, importante, notas (oculta cuando es referencia) */}
              {!isLinked && (
              <div className="flex items-center gap-3 mb-2">
                {iconBtn(!!scheduledDate || !!repeat, handleOpenDatePicker, 'Fecha y hora',
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><rect x="3" y="4" width="18" height="18" rx="2" ry="2" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /></svg>
                )}
                {iconBtn(important, () => setImportant((v) => !v), 'Importante',
                  <svg width="20" height="20" viewBox="0 0 24 24" fill={important ? '#ffcc00' : 'none'} stroke={important ? '#ffcc00' : 'currentColor'} strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><polygon points="12 2 15.09 8.26 22 9.27 17 14.14 18.18 21.02 12 17.77 5.82 21.02 7 14.14 2 9.27 8.91 8.26 12 2" /></svg>
                )}
                {iconBtn(notesOpen || hasNotes, handleToggleNotes, 'Notas',
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M14 2H6a2 2 0 0 0-2 2v16a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8z" /><polyline points="14 2 14 8 20 8" /><line x1="16" y1="13" x2="8" y2="13" /><line x1="16" y1="17" x2="8" y2="17" /></svg>
                )}
                {iconBtn(linksOpen || links.length > 0, handleToggleLinks, 'Links',
                  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><path d="M10 13a5 5 0 0 0 7.54.54l3-3a5 5 0 0 0-7.07-7.07l-1.72 1.71" /><path d="M14 11a5 5 0 0 0-7.54-.54l-3 3a5 5 0 0 0 7.07 7.07l1.71-1.71" /></svg>
                )}
                <button
                  type="button"
                  onClick={handleOpenActivity}
                  title="Actividad"
                  className={`w-11 h-11 flex-none flex items-center justify-center rounded-full border transition-colors ${activityId ? 'border-[#7f70ff]/30 bg-[#f0edff]' : 'border-[#e8e8ed] bg-[#fcfcfd] text-[#999]'}`}
                  style={activityId ? { color: selectedActivity?.color ?? '#7f70ff' } : undefined}
                >
                  <ActivityIcon icon={selectedActivity?.icon} color={selectedActivity?.color ?? '#999'} size={20} />
                </button>
                {fechaLabel && <span className="text-[12px] text-[#6b5cdb] font-medium ml-1 truncate">{fechaLabel}</span>}
              </div>
              )}

              {/* Editor de notas desplegable */}
              {notesOpen && (
                <motion.div
                  initial={{ height: 0, opacity: 0 }}
                  animate={{ height: 'auto', opacity: 1 }}
                  transition={{ duration: 0.16, ease: 'easeOut' }}
                  className="overflow-hidden mb-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  <div
                    ref={notesRef}
                    contentEditable
                    suppressContentEditableWarning
                    data-ph="Escribe una nota..."
                    onBeforeInput={(e) => limitBeforeInput(e)}
                    onInput={(e) => { clampNotes(e.currentTarget); setNotesHtml(e.currentTarget.innerHTML); }}
                    className="w-full min-h-[80px] max-h-[160px] overflow-y-auto no-scrollbar p-3 text-[14px] text-[#444] leading-relaxed outline-none border border-[#e4e4ed] rounded-xl [&_h1]:text-[16px] [&_h1]:font-bold [&_ul]:list-disc [&_ul]:pl-5 [&_ol]:list-decimal [&_ol]:pl-5"
                  />
                  <div className="flex justify-end pt-1">
                    <span className="text-[11px] tabular-nums text-[#b3b3bd] select-none">
                      {plainNotesLength(notesHtml)}/{NOTES_MAX_LENGTH}
                    </span>
                  </div>
                </motion.div>
              )}

              {/* Links de la tarea: aparece en el mismo frame que el toque, sin
                  animación de altura, y el foco pasa a la URL sin cerrar el teclado. */}
              {linksOpen && (
                <div
                  className="mb-2"
                  onClick={(e) => e.stopPropagation()}
                >
                  {links.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 mb-2">
                      {links.map((link, i) => (
                        <span key={link.url} className="inline-flex items-center gap-1 max-w-full bg-[#f0edff] text-[#6b5cdb] text-[12px] font-medium pl-2.5 pr-1 py-1 rounded-full">
                          <span className="truncate max-w-[180px]">{linkDisplay(link)}</span>
                          <button
                            type="button"
                            onClick={() => handleRemoveLink(i)}
                            title="Quitar link"
                            className="w-5 h-5 flex items-center justify-center rounded-full bg-transparent border-none text-[#6b5cdb]/60 cursor-pointer hover:bg-[#e4dcff]"
                          >
                            <svg width="10" height="10" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round"><line x1="6" y1="6" x2="18" y2="18" /><line x1="18" y1="6" x2="6" y2="18" /></svg>
                          </button>
                        </span>
                      ))}
                    </div>
                  )}
                  <div className="flex flex-col gap-2">
                    <input
                      ref={linkRef}
                      type="text"
                      value={linkLabelInput}
                      onChange={(e) => setLinkLabelInput(e.target.value)}
                      onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLink(); } }}
                      placeholder="Nombre del link (Opcional)"
                      className="w-full bg-[#fafafc] border border-[#e4e4ed] rounded-xl px-3 py-2.5 text-[14px] text-[#333] outline-none focus:border-[#7f70ff] transition-colors"
                    />
                    <div className="flex items-center gap-2">
                      <input
                        type="url"
                        value={linkInput}
                        onChange={(e) => setLinkInput(e.target.value)}
                        onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); handleAddLink(); } }}
                        placeholder="Pegar URL..."
                        className="flex-1 min-w-0 bg-[#fafafc] border border-[#e4e4ed] rounded-xl px-3 py-2.5 text-[14px] text-[#333] outline-none focus:border-[#7f70ff] transition-colors"
                      />
                      <button
                        type="button"
                        onClick={handleAddLink}
                        disabled={!linkInput.trim()}
                        className="flex-none px-3 py-2.5 rounded-xl bg-[#f0edff] text-[#7f70ff] text-[13px] font-semibold border-none cursor-pointer disabled:opacity-40"
                      >
                        Añadir
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="flex gap-3 mt-2">
                <button onClick={onClose} className="flex-1 border-none py-3 rounded-xl text-sm font-semibold cursor-pointer bg-[#f0f0f0] text-[#666] hover:bg-[#e4e4e4] transition-colors">Cancelar</button>
                <button onClick={submit} disabled={!title.trim() && !(activityOnly && activityId) && !isLinked} className="flex-1 border-none py-3 rounded-xl text-sm font-semibold cursor-pointer bg-[#7f70ff] text-white shadow-[2px_4px_10px_rgba(127,112,255,0.3)] hover:bg-[#6c5dd4] transition-colors disabled:opacity-40 disabled:cursor-not-allowed">{isLinked ? 'Crear referencia' : activityOnly && !title.trim() ? 'Crear actividad' : 'Crear tarea'}</button>
              </div>
            </motion.div>

            {showPicker && (
              <CalendarModal
                initialDate={scheduledDate}
                initialTime={scheduledTime}
                initialRepeat={repeat}
                onClose={() => setShowPicker(false)}
                onSave={(d, t, r) => { setScheduledDate(d); setScheduledTime(t); setRepeat(r); }}
              />
            )}

            <ActivityPicker
              isOpen={activityPickerOpen}
              onClose={() => setActivityPickerOpen(false)}
              activities={activities}
              selectedId={activityId ?? ''}
              onSelect={(id) => {
                // Solo asigna la actividad a la tarea; no crea una tarea-actividad.
                setActivityId(id);
                setActivityPickerOpen(false);
              }}
            />

            <SourcePickerModal
              isOpen={showSourcePicker}
              activities={activities}
              tasks={allTasks ?? []}
              lists={allLists ?? availableLists ?? []}
              targetListId={targetListId}
              selectedActivityId={activityId}
              selectedTaskId={linkedTaskId}
              onClose={() => setShowSourcePicker(false)}
              onSelectActivity={(id) => {
                setActivityId(id);
                setActivityOnly(!!id);
                setLinkedTaskId(undefined);
                if (id) setTitle('');
              }}
              onSelectTask={(selected) => {
                if (selected) {
                  setLinkedTaskId(selected.id);
                  setActivityId(undefined);
                  setActivityOnly(false);
                  setTitle(generateRefTitle(selected));
                  setNotesHtml('');
                  setNotesOpen(false);
                  setScheduledDate(undefined);
                  setScheduledTime(undefined);
                  setDueDate(undefined);
                  setRepeat(undefined);
                } else {
                  setLinkedTaskId(undefined);
                  setTitle('');
                  setActivityId(undefined);
                  setActivityOnly(false);
                  setNotesHtml('');
                  setNotesOpen(false);
                  setScheduledDate(undefined);
                  setScheduledTime(undefined);
                  setDueDate(undefined);
                  setRepeat(undefined);
                }
              }}
            />
          </>
        )}
    </>
  );
}
