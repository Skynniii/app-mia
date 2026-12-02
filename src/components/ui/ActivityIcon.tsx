import type { ReactNode } from 'react';
import { EXTRA_ACTIVITY_ICONS } from './activityIconsExtra';

export interface ActivityIconDef {
  id: string;
  label: string;
  node: ReactNode;
}

/**
 * Repertorio de íconos de actividad: trazos minimalistas de 24×24 con el
 * mismo estilo (línea fina, esquinas redondeadas). El primero (`tag`) es el
 * ícono por defecto: la etiqueta que identifica "sin actividad / elegir
 * actividad".
 */
export const ACTIVITY_ICONS: ActivityIconDef[] = [
  { id: 'tag', label: 'Etiqueta', node: (<><path d="M20.59 13.41l-7.17 7.17a2 2 0 0 1-2.83 0L2 12V2h10l8.59 8.59a2 2 0 0 1 0 2.82z" /><line x1="7" y1="7" x2="7.01" y2="7" /></>) },
  { id: 'minus', label: 'Ninguno', node: (<line x1="5" y1="12" x2="19" y2="12" />) },
  { id: 'work', label: 'Trabajo', node: (<><rect x="3" y="7" width="18" height="13" rx="2" /><path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" /></>) },
  { id: 'code', label: 'Código', node: (<><polyline points="8 7 3 12 8 17" /><polyline points="16 7 21 12 16 17" /></>) },
  { id: 'calendar', label: 'Agenda', node: (<><rect x="3" y="4" width="18" height="17" rx="2" /><line x1="8" y1="2" x2="8" y2="6" /><line x1="16" y1="2" x2="16" y2="6" /><line x1="3" y1="10" x2="21" y2="10" /><circle cx="12" cy="15" r="1.2" /></>) },
  { id: 'mail', label: 'Correo', node: (<><rect x="3" y="5" width="18" height="14" rx="2" /><polyline points="3 7 12 13 21 7" /></>) },
  { id: 'checklist', label: 'Lista', node: (<><path d="M4 6l1.5 1.5L8 5" /><path d="M4 12l1.5 1.5L8 11" /><path d="M4 18l1.5 1.5L8 17" /><line x1="11" y1="6" x2="20" y2="6" /><line x1="11" y1="12" x2="20" y2="12" /><line x1="11" y1="18" x2="20" y2="18" /></>) },
  { id: 'study', label: 'Estudio', node: (<><path d="M2 9l10-4 10 4-10 4L2 9z" /><path d="M6 11v4.5c0 1.4 2.7 2.5 6 2.5s6-1.1 6-2.5V11" /></>) },
  { id: 'book', label: 'Lectura', node: (<><path d="M12 6.5C10 5 7.5 4.5 4 4.5v13c3.5 0 6 .5 8 2 2-1.5 4.5-2 8-2v-13c-3.5 0-6 .5-8 2z" /><line x1="12" y1="6.5" x2="12" y2="19.5" /></>) },
  { id: 'write', label: 'Escritura', node: (<><path d="M12 20h9" /><path d="M16.5 3.5a2.12 2.12 0 0 1 3 3L7 19l-4 1 1-4L16.5 3.5z" /></>) },
  { id: 'globe', label: 'Idiomas', node: (<><circle cx="12" cy="12" r="9" /><line x1="3" y1="12" x2="21" y2="12" /><path d="M12 3a14 14 0 0 1 4 9 14 14 0 0 1-4 9 14 14 0 0 1-4-9 14 14 0 0 1 4-9z" /></>) },
  { id: 'learn', label: 'Aprender', node: (<><path d="M4 5.5A2.5 2.5 0 0 1 6.5 3H19v15H6.5A2.5 2.5 0 0 0 4 20.5V5.5z" /><path d="M4 20.5A2.5 2.5 0 0 1 6.5 18H19" /><path d="M10 8.5a2 2 0 1 1 3.2 1.6c-.6.4-1.2.9-1.2 1.9" /><line x1="12" y1="15" x2="12" y2="15.01" /></>) },
  { id: 'calculator', label: 'Cálculo', node: (<><rect x="4" y="3" width="16" height="18" rx="2" /><line x1="8" y1="7" x2="16" y2="7" /><line x1="8" y1="11" x2="8" y2="11.01" /><line x1="12" y1="11" x2="12" y2="11.01" /><line x1="16" y1="11" x2="16" y2="11.01" /><line x1="8" y1="15" x2="8" y2="15.01" /><line x1="12" y1="15" x2="12" y2="15.01" /><line x1="16" y1="15" x2="16" y2="15.01" /><line x1="8" y1="18.5" x2="16" y2="18.5" /></>) },
  { id: 'gym', label: 'Gimnasio', node: (<><line x1="8" y1="12" x2="16" y2="12" /><rect x="4" y="8" width="4" height="8" rx="1.5" /><rect x="16" y="8" width="4" height="8" rx="1.5" /></>) },
  { id: 'run', label: 'Correr', node: (<><circle cx="15" cy="4.5" r="1.8" /><path d="M9 21l2.5-4.5 2.5-1.5 1.5 3 3.5 2.5" /><path d="M6.5 12l3-3 3 .5 1.5 2.5 2 .5" /><path d="M12.5 9.5 11 14" /></>) },
  { id: 'yoga', label: 'Yoga', node: (<><circle cx="12" cy="5" r="2" /><path d="M12 9v3" /><path d="M7 21c0-4 2-6 5-6s5 2 5 6" /><path d="M8 12l-3 3" /><path d="M16 12l3 3" /></>) },
  { id: 'bike', label: 'Bicicleta', node: (<><circle cx="6" cy="17" r="3" /><circle cx="18" cy="17" r="3" /><path d="M6 17l4-6h5l3 6" /><path d="M10 11l-2-3h3" /></>) },
  { id: 'walk', label: 'Caminar', node: (<><circle cx="13" cy="4.5" r="1.8" /><path d="M10 21l2-5 2-1 2 4" /><path d="M8 12.5l2-3 3 .5 2 2.5" /><path d="M12.5 9.5 12 13l2 2" /></>) },
  { id: 'water', label: 'Agua', node: (<path d="M12 3s6 6.5 6 10.5a6 6 0 0 1-12 0C6 9.5 12 3 12 3z" />) },
  { id: 'food', label: 'Comida', node: (<><path d="M7 3v6a2 2 0 0 0 4 0V3" /><path d="M9 9v12" /><path d="M16 21V3" /><path d="M14 3c0 3.5 1 5 2 5" /></>) },
  { id: 'coffee', label: 'Café', node: (<><path d="M4 8h11v6a4 4 0 0 1-4 4H8a4 4 0 0 1-4-4V8z" /><path d="M15 10h2a2 2 0 0 1 0 4h-2" /><path d="M4 21h11" /></>) },
  { id: 'cook', label: 'Cocina', node: (<><path d="M4 11h16" /><path d="M6 11v4a4 4 0 0 0 4 4h4a4 4 0 0 0 4-4v-4" /><path d="M12 7v4" /><path d="M9 7h6" /></>) },
  { id: 'burger', label: 'Comida rápida', node: (<><path d="M4 10a8 8 0 0 1 16 0z" /><path d="M4 13.5h16" /><path d="M5 17.5h14a2 2 0 0 0-2-2H7a2 2 0 0 0-2 2z" /></>) },
  { id: 'music', label: 'Música', node: (<><circle cx="7" cy="18" r="2.5" /><path d="M9.5 18V6l9-2v10" /><circle cx="16" cy="14" r="2.5" /></>) },
  { id: 'paint', label: 'Arte', node: (<><path d="M15 4l5 5-9 9-5-5 9-9z" /><path d="M6 13l-2 7 7-2" /></>) },
  { id: 'film', label: 'Cine', node: (<><rect x="3" y="6" width="18" height="14" rx="2" /><path d="M3 10h18" /><path d="M8 6l-2 4" /><path d="M13 6l-2 4" /><path d="M18 6l-2 4" /></>) },
  { id: 'game', label: 'Juegos', node: (<><rect x="2" y="8" width="20" height="10" rx="5" /><path d="M7 11v4" /><path d="M5 13h4" /><circle cx="16" cy="12" r="1" /><circle cx="18.5" cy="14.5" r="1" /></>) },
  { id: 'dice', label: 'Azar', node: (<><rect x="4" y="4" width="16" height="16" rx="3" /><circle cx="9" cy="9" r="1.2" /><circle cx="12" cy="12" r="1.2" /><circle cx="15" cy="15" r="1.2" /></>) },
  { id: 'sleep', label: 'Descanso', node: (<path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />) },
  { id: 'people', label: 'Social', node: (<><circle cx="9" cy="8" r="3" /><path d="M3 20c0-3.3 2.7-6 6-6s6 2.7 6 6" /><path d="M16 5.5a3 3 0 0 1 0 5" /><path d="M18 14c2 .8 3 2.8 3 6" /></>) },
  { id: 'chat', label: 'Charlar', node: (<><path d="M4 5h16a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-9l-4 4v-4H4a1 1 0 0 1-1-1V6a1 1 0 0 1 1-1z" /><path d="M8 10h8" /><path d="M8 13h5" /></>) },
  { id: 'heart', label: 'Salud', node: (<path d="M12 20s-7-4.5-7-9.5A4.5 4.5 0 0 1 12 7a4.5 4.5 0 0 1 7 3.5C19 15.5 12 20 12 20z" />) },
  { id: 'pet', label: 'Mascota', node: (<><ellipse cx="7" cy="9.5" rx="1.8" ry="2.4" /><ellipse cx="12" cy="7.5" rx="1.8" ry="2.4" /><ellipse cx="17" cy="9.5" rx="1.8" ry="2.4" /><path d="M12 12c-2.8 0-5 1.9-5 4.3S9.2 20 12 20s5-1.3 5-3.7S14.8 12 12 12z" /></>) },
  { id: 'home', label: 'Hogar', node: (<path d="M4 11l8-7 8 7v9a1 1 0 0 1-1 1h-5v-6h-4v6H5a1 1 0 0 1-1-1v-9z" />) },
  { id: 'clean', label: 'Limpieza', node: (<><path d="M19 4l-9 9" /><path d="M7 12l5 5-2 3-6-6 3-2z" /><path d="M9 15l-2 4" /></>) },
  { id: 'spray', label: 'Cuidado', node: (<><path d="M9 8h5v12H9z" /><path d="M9 8V6h3v2" /><path d="M14 5h4" /><path d="M18 3v4" /><path d="M11 11h1" /><path d="M11 15h1" /></>) },
  { id: 'money', label: 'Finanzas', node: (<><rect x="3" y="6" width="18" height="13" rx="2" /><path d="M3 10h18" /><path d="M16 15h2" /></>) },
  { id: 'camera', label: 'Foto', node: (<><path d="M4 8h3l2-2h6l2 2h3a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H4a1 1 0 0 1-1-1V9a1 1 0 0 1 1-1z" /><circle cx="12" cy="14" r="3.5" /></>) },
  { id: 'plane', label: 'Viaje', node: (<path d="M10.5 3.5 12 9l8 3.5v2l-8-1.5-2 5.5-2-.8 1-4.5-4.5-1.5V9.5l6 1V3.5z" />) },
  { id: 'leaf', label: 'Naturaleza', node: (<><path d="M20 4c0 9-6 16-16 16 0-10 7-16 16-16z" /><path d="M4 20L14 10" /></>) },
  { id: 'sun', label: 'Bienestar', node: (<><circle cx="12" cy="12" r="4" /><path d="M12 2v2" /><path d="M12 20v2" /><path d="M2 12h2" /><path d="M20 12h2" /><path d="M4.9 4.9l1.5 1.5" /><path d="M17.6 17.6l1.5 1.5" /><path d="M19.1 4.9l-1.5 1.5" /><path d="M6.4 17.6l-1.5 1.5" /></>) },
  { id: 'target', label: 'Objetivo', node: (<><circle cx="12" cy="12" r="8" /><circle cx="12" cy="12" r="4" /><circle cx="12" cy="12" r="1" /></>) },
  { id: 'cart', label: 'Compras', node: (<><circle cx="9" cy="20" r="1.5" /><circle cx="18" cy="20" r="1.5" /><path d="M3 4h2l2.5 10h10L20 7H6" /></>) },
  { id: 'pill', label: 'Medicina', node: (<><rect x="3" y="9" width="18" height="6" rx="3" transform="rotate(-45 12 12)" /><path d="M8.5 8.5l7 7" /></>) },
  { id: 'bulb', label: 'Idea', node: (<><path d="M9 18h6" /><path d="M10 21h4" /><path d="M12 3a6 6 0 0 1 4 10.5c-.8.7-1 1.5-1 2.5H9c0-1-.2-1.8-1-2.5A6 6 0 0 1 12 3z" /></>) },
  ...EXTRA_ACTIVITY_ICONS,
];

export const DEFAULT_ACTIVITY_ICON = 'tag';

interface Props {
  icon?: string | null;
  color?: string;
  size?: number;
  className?: string;
}

/** Ícono de una actividad. Sin ícono asignado muestra la etiqueta por defecto. */
export function ActivityIcon({ icon, color = '#a0a0a0', size = 20, className }: Props) {
  const def = ACTIVITY_ICONS.find((i) => i.id === icon) ?? ACTIVITY_ICONS[0];
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke={color}
      strokeWidth={1.8}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden="true"
    >
      {def.node}
    </svg>
  );
}

interface PickerProps {
  value?: string | null;
  color?: string;
  onChange: (icon: string) => void;
}

/** Cuadrícula de íconos para elegir el de una actividad. */
export function ActivityIconPicker({ value, color = '#7f70ff', onChange }: PickerProps) {
  const current = value ?? DEFAULT_ACTIVITY_ICON;
  return (
    <div className="grid grid-cols-7 gap-2 max-h-[264px] overflow-y-auto no-scrollbar pr-0.5">
      {ACTIVITY_ICONS.map((def) => {
        const selected = current === def.id;
        return (
          <button
            key={def.id}
            type="button"
            onClick={() => onChange(def.id)}
            title={def.label}
            aria-label={def.label}
            aria-pressed={selected}
            className="aspect-square flex items-center justify-center rounded-[10px] border-none cursor-pointer transition-transform active:scale-90"
            style={{
              background: selected ? `${color}18` : '#f6f5fa',
              boxShadow: selected ? `inset 0 0 0 1.5px ${color}` : undefined,
            }}
          >
            <ActivityIcon icon={def.id} color={selected ? color : '#8b8b98'} size={18} />
          </button>
        );
      })}
    </div>
  );
}
