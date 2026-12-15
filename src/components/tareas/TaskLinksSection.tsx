import { useEffect, useRef, useState } from 'react';
import { motion } from 'framer-motion';
import type { TaskLinkValue } from '../../types';
import { LinkPreview, normalizeUrl } from './LinkPreview';
import { linkLabel, linkUrl } from '../../utils/taskLinks';
import { useDeviceCapability } from '../../context/DeviceCapabilityContext';

interface Props {
  links: TaskLinkValue[];
  /** Sin edición (tarea completada): solo se ven los links. */
  editable: boolean;
  onChange: (links: TaskLinkValue[]) => void;
}

function sameLinks(a: TaskLinkValue[], b: TaskLinkValue[]): boolean {
  if (a.length !== b.length) return false;
  for (let i = 0; i < a.length; i += 1) {
    if (linkUrl(a[i]) !== linkUrl(b[i]) || (linkLabel(a[i]) ?? '') !== (linkLabel(b[i]) ?? '')) return false;
  }
  return true;
}

const IconLink = () => (
  <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round"><circle cx="12" cy="12" r="10" /><line x1="2" y1="12" x2="22" y2="12" /><path d="M12 2a15.3 15.3 0 0 1 4 10 15.3 15.3 0 0 1-4 10 15.3 15.3 0 0 1-4-10 15.3 15.3 0 0 1 4-10z" /></svg>
);

/**
 * Links de la tarea en la vista detallada: cada tarjeta muestra el nombre del
 * link en negrita y debajo el link en gris. En modo reordenar las tarjetas se
 * estrechan para dejar salir sus barras y se arrastran con el mismo gesto que
 * las tareas.
 */
export function TaskLinksSection({ links, editable, onChange }: Props) {
  const [expanded, setExpanded] = useState(false);
  const [url, setUrl] = useState('');
  const [label, setLabel] = useState('');
  const [reorder, setReorder] = useState(false);
  const [local, setLocal] = useState(links);
  const [dragging, setDragging] = useState<string | null>(null);
  const listRef = useRef<HTMLUListElement>(null);
  const drag = useRef<{ index: number } | null>(null);
  const localRef = useRef<TaskLinkValue[]>(links);
  // Orden recién soltado: se mantiene hasta que el orden guardado coincide, así
  // la tarjeta no vuelve a su sitio y salta otra vez al llegar el cambio.
  const pending = useRef<TaskLinkValue[] | null>(null);
  const cap = useDeviceCapability();
  localRef.current = local;

  const sameSet = (a: TaskLinkValue[], b: TaskLinkValue[]) =>
    a.length === b.length && a.every((l) => b.some((o) => linkUrl(o) === linkUrl(l)));

  // El orden guardado manda, salvo mientras se arrastra o el soltado está en curso.
  useEffect(() => {
    if (dragging) return;
    if (pending.current) {
      if (!sameSet(pending.current, links)) pending.current = null;
      else if (sameLinks(pending.current, links)) pending.current = null;
      else return;
    }
    setLocal((prev) => (sameLinks(prev, links) ? prev : links));
  }, [links, dragging]);

  // Al salir del modo reordenar sin arrastrar no queda nada a medias.
  useEffect(() => {
    if (!reorder) setDragging(null);
  }, [reorder]);

  const addLink = () => {
    const trimmed = url.trim();
    if (!trimmed) return;
    const normalized = normalizeUrl(trimmed);
    const nextLabel = label.trim();
    if (localRef.current.some((l) => linkUrl(l) === normalized)) {
      setUrl(''); setLabel('');
      return;
    }
    // Sin `label: undefined`: Firestore rechaza los undefined dentro de un array.
    onChange([...localRef.current, nextLabel ? { url: normalized, label: nextLabel } : { url: normalized }]);
    setUrl('');
    setLabel('');
  };

  const removeLink = (index: number) => {
    onChange(localRef.current.filter((_, i) => i !== index));
  };

  const startDrag = (e: React.PointerEvent, index: number) => {
    const list = listRef.current;
    if (!list) return;
    e.preventDefault();
    e.stopPropagation();
    drag.current = { index };
    setDragging(linkUrl(localRef.current[index]));

    let raf = 0;
    let lastY = e.clientY;
    const apply = () => {
      raf = 0;
      const d = drag.current;
      const ul = listRef.current;
      if (!d || !ul) return;
      // La fila bajo el dedo: al entrar en otra, la arrastrada toma su sitio.
      const rows = Array.from(ul.querySelectorAll<HTMLElement>('[data-link-row]'));
      const over = rows.findIndex((row) => {
        const r = row.getBoundingClientRect();
        return lastY >= r.top && lastY <= r.bottom;
      });
      if (over === -1 || over === d.index) return;
      const next = [...localRef.current];
      const [moved] = next.splice(d.index, 1);
      next.splice(over, 0, moved);
      d.index = over;
      localRef.current = next;
      setLocal(next);
    };
    const move = (ev: PointerEvent) => {
      lastY = ev.clientY;
      if (!raf) raf = requestAnimationFrame(apply);
    };
    const finish = () => {
      if (raf) cancelAnimationFrame(raf);
      window.removeEventListener('pointermove', move);
      window.removeEventListener('pointerup', finish);
      window.removeEventListener('pointercancel', finish);
      drag.current = null;
      setDragging(null);
      pending.current = localRef.current;
      onChange(localRef.current);
    };
    window.addEventListener('pointermove', move, { passive: true });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  };

  const hasLinks = links.length > 0;
  const canReorder = editable && links.length > 1;

  return (
    <div className="border-b border-[#f0f0f5]">
      <div className="flex items-center gap-3 py-3">
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="flex items-center gap-3 flex-1 min-w-0 bg-transparent border-none p-0 cursor-pointer text-left"
        >
          <span className={`transition-colors ${hasLinks ? 'text-[#7f70ff]' : 'text-[#a0a0a0]'}`}>
            <IconLink />
          </span>
          <span className={`flex-1 text-[15px] ${hasLinks ? 'text-[#7f70ff] font-bold' : 'text-[#555]'}`}>
            {hasLinks ? 'Links' : 'Añadir links'}
          </span>
        </button>
        {canReorder && (
          <button
            type="button"
            onClick={() => setReorder((v) => !v)}
            title={reorder ? 'Terminar de reordenar' : 'Reordenar links'}
            className={`w-7 h-7 flex items-center justify-center rounded-full border-none cursor-pointer transition-colors ${reorder ? 'bg-[#f0edff] text-[#7f70ff]' : 'bg-transparent text-[#b9b6c6] hover:bg-[#f5f5f7]'}`}
          >
            {reorder ? (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round"><polyline points="20 6 9 17 4 12" /></svg>
            ) : (
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round"><line x1="7" y1="4" x2="7" y2="20" /><polyline points="4 7 7 4 10 7" /><line x1="17" y1="20" x2="17" y2="4" /><polyline points="14 17 17 20 20 17" /></svg>
            )}
          </button>
        )}
        <button
          type="button"
          onClick={() => setExpanded((v) => !v)}
          className="w-6 h-6 flex items-center justify-center bg-transparent border-none p-0 cursor-pointer"
          aria-label={expanded ? 'Contraer links' : 'Expandir links'}
        >
          <motion.svg animate={{ rotate: expanded ? 180 : 0 }} className="text-[#a0a0a0] w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth="2"><path strokeLinecap="round" strokeLinejoin="round" d="M19 9l-7 7-7-7" /></motion.svg>
        </button>
      </div>

      {hasLinks && (
        <ul ref={listRef} className="list-none p-0 m-0 pb-1 flex flex-col gap-1">
          {local.map((link, i) => {
            const text = linkLabel(link);
            const isDragging = dragging === linkUrl(link);
            return (
              <motion.li
                key={linkUrl(link)}
                data-link-row
                layout={reorder && cap.enableLayout && !isDragging ? 'position' : false}
                transition={{ layout: cap.spring, scale: { duration: 0.18, ease: 'easeOut' } }}
                animate={{ scale: isDragging ? 1.03 : 1 }}
                className={`relative flex items-center rounded-xl ${isDragging ? 'z-10 shadow-[0_10px_24px_rgba(0,0,0,0.16)]' : ''}`}
                style={{ zIndex: isDragging ? 10 : undefined }}
              >
                <div className="flex-1 min-w-0">
                  <LinkPreview
                    url={linkUrl(link)}
                    label={text}
                    onDelete={editable && !reorder ? () => removeLink(i) : undefined}
                    readOnly={!editable || reorder}
                  />
                </div>
                {/* Las barras salen estrechando la tarjeta, con la misma curva que el resto. */}
                <motion.div
                  initial={false}
                  animate={{ width: reorder && editable ? 28 : 0, opacity: reorder && editable ? 1 : 0 }}
                  transition={{ duration: 0.26, ease: [0.22, 1, 0.36, 1] }}
                  className="flex-none overflow-hidden flex items-center justify-end"
                >
                  <div
                    onPointerDown={(e) => startDrag(e, i)}
                    className="flex-none p-1 -my-2 text-[#c0c0c0] touch-none"
                    style={{ cursor: isDragging ? 'grabbing' : 'grab' }}
                  >
                    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round">
                      <line x1="4" y1="9" x2="20" y2="9" />
                      <line x1="4" y1="15" x2="20" y2="15" />
                    </svg>
                  </div>
                </motion.div>
              </motion.li>
            );
          })}
        </ul>
      )}

      {expanded && editable && (
        <div className="pb-3 flex flex-col gap-2">
          <input
            type="text"
            value={label}
            onChange={(e) => setLabel(e.target.value)}
            onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }}
            placeholder="Nombre del link (Opcional)"
            className="w-full bg-[#f8f8fa] border border-[#e8e8ed] rounded-xl px-3 py-2 text-[14px] text-[#333] outline-none focus:border-[#7f70ff] transition-colors"
          />
          <div className="flex items-center gap-2">
            <input
              type="url"
              value={url}
              onChange={(e) => setUrl(e.target.value)}
              onKeyDown={(e) => { if (e.key === 'Enter') { e.preventDefault(); addLink(); } }}
              placeholder="Pegar URL..."
              className="flex-1 min-w-0 bg-[#f8f8fa] border border-[#e8e8ed] rounded-xl px-3 py-2 text-[14px] text-[#333] outline-none focus:border-[#7f70ff] transition-colors"
            />
            <button onClick={addLink} disabled={!url.trim()} className="w-9 h-9 flex items-center justify-center rounded-full bg-[#f0edff] text-[#7f70ff] hover:bg-[#7f70ff] hover:text-white transition-colors disabled:opacity-40 border-none cursor-pointer shrink-0">
              <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round"><line x1="12" y1="5" x2="12" y2="19" /><line x1="5" y1="12" x2="19" y2="12" /></svg>
            </button>
          </div>
        </div>
      )}
    </div>
  );
}
