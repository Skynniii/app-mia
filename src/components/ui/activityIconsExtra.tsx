import type { ReactNode } from 'react';

interface Def {
  id: string;
  label: string;
  node: ReactNode;
}

/**
 * Ampliación del repertorio de íconos: mismo estilo que `ACTIVITY_ICONS`
 * (24×24, trazo de línea, esquinas redondeadas). Pensados para identificar
 * hábitos y actividades de la vida diaria.
 */
export const EXTRA_ACTIVITY_ICONS: Def[] = [
  // ─── Trabajo y estudio ───
  { id: 'laptop', label: 'Portátil', node: (<><rect x="4" y="5" width="16" height="11" rx="1.5" /><path d="M2.5 19h19" /></>) },
  { id: 'terminal', label: 'Terminal', node: (<><rect x="3" y="4" width="18" height="16" rx="2.5" /><path d="M7 9l3 3-3 3" /><path d="M13 15h4" /></>) },
  { id: 'phone', label: 'Llamada', node: (<path d="M6.5 3.5h3l1.5 4-2 1.5a11 11 0 0 0 5 5l1.5-2 4 1.5v3a2 2 0 0 1-2.2 2A16.5 16.5 0 0 1 4.5 5.7a2 2 0 0 1 2-2.2z" />) },
  { id: 'smartphone', label: 'Móvil', node: (<><rect x="7" y="2.5" width="10" height="19" rx="2.5" /><line x1="11" y1="18.5" x2="13" y2="18.5" /></>) },
  { id: 'clipboard-check', label: 'Revisión', node: (<><rect x="4.5" y="4.5" width="15" height="17" rx="2" /><path d="M9 3h6v3H9z" /><path d="M9 12.5l2 2 4-4" /></>) },
  { id: 'newspaper', label: 'Noticias', node: (<><path d="M4 5.5h13a1 1 0 0 1 1 1V19a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z" /><path d="M18 8.5h2a1 1 0 0 1 1 1V19a2 2 0 0 1-2 2" /><path d="M7 9h7" /><path d="M7 13h7" /><path d="M7 17h4" /></>) },
  { id: 'graduation', label: 'Graduación', node: (<><path d="M2 9l10-4 10 4-10 4z" /><path d="M6 11v4c0 1.5 3 3 6 3s6-1.5 6-3v-4" /><path d="M22 9v5" /></>) },
  { id: 'translate', label: 'Traducir', node: (<><path d="M4 5h8" /><path d="M8 3v2c0 4-2.5 7-5 8" /><path d="M5 10c1 2.5 3 4.5 6 5" /><path d="M13 20l4-10 4 10" /><path d="M14.5 16h5" /></>) },
  { id: 'briefcase', label: 'Maletín', node: (<><rect x="3" y="7.5" width="18" height="12.5" rx="2" /><path d="M9 7.5V5.5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M3 12.5h18" /></>) },
  { id: 'presentation', label: 'Exposición', node: (<><path d="M3 4h18" /><path d="M5 4v10h14V4" /><path d="M12 14v6" /><path d="M9 20l3-3 3 3" /></>) },
  { id: 'planning', label: 'Planificar', node: (<><rect x="3" y="4.5" width="18" height="16" rx="2.5" /><path d="M8 2.5v4" /><path d="M16 2.5v4" /><path d="M3 9.5h18" /><path d="M8 13h.01" /><path d="M12 13h.01" /><path d="M16 13h.01" /><path d="M8 17h.01" /><path d="M12 17h.01" /></>) },

  // ─── Casa y compras ───
  { id: 'clock', label: 'Reloj', node: (<><circle cx="12" cy="12" r="8.5" /><path d="M12 7.5V12l3.2 2" /></>) },
  { id: 'sofa', label: 'Sofá', node: (<><path d="M5 11V8.5A2.5 2.5 0 0 1 7.5 6h9A2.5 2.5 0 0 1 19 8.5V11" /><path d="M3.5 13.5a2 2 0 0 1 4 0V16h9v-2.5a2 2 0 0 1 4 0V18a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z" /></>) },
  { id: 'bed', label: 'Dormitorio', node: (<><path d="M3 20V6" /><path d="M3 13h14a4 4 0 0 1 4 4v3" /><path d="M3 20h18" /><circle cx="7.5" cy="10" r="1.8" /></>) },
  { id: 'washer', label: 'Lavadora', node: (<><rect x="4.5" y="3" width="15" height="18" rx="3" /><circle cx="12" cy="14" r="4.5" /><circle cx="8" cy="6.5" r="0.8" /></>) },
  { id: 'fridge', label: 'Nevera', node: (<><rect x="5.5" y="3" width="13" height="18" rx="2.5" /><path d="M5.5 10h13" /><path d="M9 6.5v1.5" /><path d="M9 13v2" /></>) },
  { id: 'keys', label: 'Llaves', node: (<><circle cx="8" cy="8" r="4" /><path d="M11 11l9 9" /><path d="M17 17l2-2" /><path d="M19.5 19.5L21 18" /></>) },
  { id: 'bag', label: 'Bolsa', node: (<><path d="M5 8h14l1 12H4z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></>) },
  { id: 'wallet', label: 'Billetera', node: (<><path d="M4 8.5A2.5 2.5 0 0 1 6.5 6H19a1 1 0 0 1 1 1v10a1 1 0 0 1-1 1H6.5A2.5 2.5 0 0 1 4 15.5z" /><path d="M4 8.5V7a1 1 0 0 1 1-1h11" /><path d="M15 12h5" /></>) },
  { id: 'piggy', label: 'Ahorro', node: (<><path d="M5 13a6 6 0 0 1 6-6h2.5A5.5 5.5 0 0 1 19 12.5V15a3 3 0 0 1-3 3h-1l-.8 2H12l-.5-2H9l-.7 2H6.5L6 17.6A6 6 0 0 1 5 14z" /><circle cx="9" cy="11.5" r="0.8" /><path d="M17.5 10.5L20 9v3.5" /></>) },
  { id: 'bank', label: 'Banco', node: (<><path d="M3 10l9-6 9 6" /><path d="M4.5 10h15" /><path d="M6.5 10v7" /><path d="M10 10v7" /><path d="M14 10v7" /><path d="M17.5 10v7" /><path d="M3 20h18" /></>) },
  { id: 'tree', label: 'Árbol', node: (<><path d="M12 3.5l5.5 7.5H14l4 6H6l4-6H7.5z" /><path d="M12 17v4" /></>) },
  { id: 'plant', label: 'Planta', node: (<><path d="M8 21h8" /><path d="M12 21v-6" /><path d="M12 15c-3.5 0-6-2-6-5.5 3.5 0 6 2 6 5.5z" /><path d="M12 15c0-3.5 2.5-5.5 6-5.5C18 13 15.5 15 12 15z" /></>) },
  { id: 'flowers', label: 'Flores', node: (<><circle cx="12" cy="8" r="2.5" /><circle cx="7" cy="11" r="2.2" /><circle cx="17" cy="11" r="2.2" /><path d="M12 10.5V21" /><path d="M12 16l-3 2" /><path d="M12 18l3 2" /></>) },
  { id: 'shower', label: 'Ducha', node: (<><path d="M4 20V8a4 4 0 0 1 8 0" /><path d="M12 8h8" /><path d="M15 11v.01" /><path d="M18 12v.01" /><path d="M14 15v.01" /><path d="M17 16v.01" /></>) },
  { id: 'tooth', label: 'Dental', node: (<path d="M12 5.5c-2-1.5-5-1.5-6 .5-1.2 2.5 0 5 .8 7.5.6 2 .8 5 2.2 5s1.2-3 3-3 1.6 3 3 3 1.6-3 2.2-5c.8-2.5 2-5 .8-7.5-1-2-4-2-6-.5z" />) },
  { id: 'bell', label: 'Recordatorio', node: (<><path d="M6 9a6 6 0 0 1 12 0c0 5 2 6 2 6H4s2-1 2-6z" /><path d="M10 20a2 2 0 0 0 4 0" /></>) },

  // ─── Herramientas y ocio ───
  { id: 'tools', label: 'Herramientas', node: (<path d="M15.5 3.5a5 5 0 0 0-6.2 6.2L3.8 15.2a2 2 0 1 0 2.8 2.8l5.5-5.5a5 5 0 0 0 6.2-6.2l-3 3-2.3-2.3z" />) },
  { id: 'scissors', label: 'Manualidades', node: (<><circle cx="6" cy="6" r="2.5" /><circle cx="6" cy="18" r="2.5" /><path d="M8 7.5L20 19" /><path d="M8 16.5L20 5" /></>) },
  { id: 'flask', label: 'Laboratorio', node: (<><path d="M9 3h6" /><path d="M10 3v6l-5.5 9A2 2 0 0 0 6.2 21h11.6a2 2 0 0 0 1.7-3L14 9V3" /><path d="M7.5 15h9" /></>) },
  { id: 'atom', label: 'Ciencia', node: (<><circle cx="12" cy="12" r="1.5" /><ellipse cx="12" cy="12" rx="9" ry="4" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(60 12 12)" /><ellipse cx="12" cy="12" rx="9" ry="4" transform="rotate(-60 12 12)" /></>) },
  { id: 'puzzle', label: 'Puzzle', node: (<path d="M9.5 4.5a2 2 0 0 1 4 0V6h2.5a1 1 0 0 1 1 1v2.5h1.5a2 2 0 0 1 0 4H17V16a1 1 0 0 1-1 1h-2.5v1.5a2 2 0 0 1-4 0V17H7a1 1 0 0 1-1-1v-2.5H4.5a2 2 0 0 1 0-4H6V7a1 1 0 0 1 1-1h2.5z" />) },
  { id: 'chess', label: 'Ajedrez', node: (<><path d="M7 20h10" /><path d="M8.5 17h7" /><path d="M9 17c-.5-2.5.5-5 3-7 1.5-1.2 2-2.5 1.5-4.5L15 4l-3 2-3.5 5.5c-.6 1-.6 2-.1 3" /><circle cx="12.5" cy="9" r="0.6" /></>) },
  { id: 'blocks', label: 'Bloques', node: (<><rect x="3.5" y="3.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="13.5" width="7" height="7" rx="1.5" /><rect x="13.5" y="3.5" width="7" height="7" rx="1.5" /></>) },
  { id: 'robot', label: 'Robótica', node: (<><rect x="4.5" y="7" width="15" height="12" rx="3" /><path d="M12 3v4" /><circle cx="12" cy="3" r="1" /><circle cx="9" cy="12" r="1" /><circle cx="15" cy="12" r="1" /><path d="M9.5 16h5" /></>) },
  { id: 'headset', label: 'Auriculares', node: (<><path d="M4 14v-2a8 8 0 0 1 16 0v2" /><rect x="2.5" y="13" width="4" height="6" rx="1.6" /><rect x="17.5" y="13" width="4" height="6" rx="1.6" /><path d="M20 19v1a2 2 0 0 1-2 2h-3" /></>) },
  { id: 'theater', label: 'Teatro', node: (<><path d="M3 5h7v7a3.5 3.5 0 0 1-7 0z" /><path d="M14 8h7v7a3.5 3.5 0 0 1-7 0z" /><path d="M5.5 8h.01" /><path d="M7.5 8h.01" /><path d="M5 11.5c.8.6 1.6.6 2.4 0" /><path d="M16.5 11h.01" /><path d="M18.5 11h.01" /><path d="M16 14.5c.8.6 1.6.6 2.4 0" /></>) },
  { id: 'video', label: 'Vídeo', node: (<><rect x="3" y="6" width="13" height="12" rx="2.5" /><path d="M16 11l5-3v8l-5-3z" /></>) },
  { id: 'play', label: 'Reproducir', node: (<><rect x="3" y="4" width="18" height="16" rx="3" /><path d="M10 8.5l6 3.5-6 3.5z" /></>) },
  { id: 'brush', label: 'Pincel', node: (<><path d="M17 3.5a2.5 2.5 0 0 1 3.5 3.5l-8 8-3.5-3.5z" /><path d="M8.5 11.5l4 4-2 4-5-5z" /></>) },
  { id: 'palette', label: 'Paleta', node: (<><path d="M12 3a9 9 0 1 0 0 18c1.5 0 2-1 2-2s-.8-1.6-.8-2.6c0-1 .8-1.9 2-1.9H17a4 4 0 0 0 4-4c0-4.4-4-7.5-9-7.5z" /><circle cx="8" cy="9" r="1" /><circle cx="12" cy="7" r="1" /><circle cx="16" cy="9.5" r="1" /><circle cx="7.5" cy="14" r="1" /></>) },
  { id: 'piano', label: 'Piano', node: (<><rect x="3" y="5" width="18" height="14" rx="2" /><path d="M7 5v8" /><path d="M11 5v8" /><path d="M15 5v8" /><path d="M19 5v8" /><path d="M3 13h18" /></>) },
  { id: 'mic', label: 'Micrófono', node: (<><rect x="9" y="3" width="6" height="11" rx="3" /><path d="M5.5 11a6.5 6.5 0 0 0 13 0" /><path d="M12 17.5V21" /><path d="M9 21h6" /></>) },
  { id: 'podcast', label: 'Podcast', node: (<><circle cx="12" cy="11" r="2.5" /><path d="M12 13.5V20" /><path d="M8 18a6 6 0 1 1 8 0" /></>) },
  { id: 'party', label: 'Celebración', node: (<><path d="M4 20l4.5-12 7.5 7.5z" /><path d="M13 4l.8 2.2" /><path d="M17 6.5l1.6 1.6" /><path d="M19.5 11l2.2.8" /><path d="M11 6.5L9.5 5" /></>) },
  { id: 'star', label: 'Estrella', node: (<path d="M12 3.5l2.7 5.6 6.1.9-4.4 4.3 1 6.1-5.4-2.9-5.4 2.9 1-6.1L3.2 10l6.1-.9z" />) },
  { id: 'zap', label: 'Energía', node: (<path d="M13 2.5L5 13.5h5l-1 8 8-11h-5z" />) },
  { id: 'trophy', label: 'Trofeo', node: (<><path d="M8 4h8v4a4 4 0 0 1-8 0z" /><path d="M8 5.5H5.5A2.5 2.5 0 0 0 8 10" /><path d="M16 5.5h2.5A2.5 2.5 0 0 1 16 10" /><path d="M12 12v4" /><path d="M8.5 20h7" /><path d="M10 20v-2h4v2" /></>) },
  { id: 'smile', label: 'Ánimo', node: (<><circle cx="12" cy="12" r="9" /><path d="M8.5 14.5c1 1.2 2.2 1.8 3.5 1.8s2.5-.6 3.5-1.8" /><path d="M9 9.5h.01" /><path d="M15 9.5h.01" /></>) },
  { id: 'gratitude', label: 'Gratitud', node: (<><path d="M11 6.5a2.5 2.5 0 0 1 4.3 1.8c0 2-2.5 3.7-4.3 4.7-1.8-1-4.3-2.7-4.3-4.7A2.5 2.5 0 0 1 11 6.5z" /><path d="M3 14l3.5-1.5 5 2 2-1.5" /><path d="M3 20l4-2 4 1 7-2.5a2 2 0 0 0-2.5-3.4" /></>) },
  { id: 'brain', label: 'Memoria', node: (<><path d="M9.5 4.5a3 3 0 0 0-3 3 3 3 0 0 0-1.5 5.3A3 3 0 0 0 7.5 18a2.5 2.5 0 0 0 4.5 1.5V6a2.5 2.5 0 0 0-2.5-1.5z" /><path d="M14.5 4.5a3 3 0 0 1 3 3 3 3 0 0 1 1.5 5.3A3 3 0 0 1 16.5 18a2.5 2.5 0 0 1-4.5 1.5" /></>) },
  { id: 'mind', label: 'Mente', node: (<><path d="M12 4a6 6 0 0 0-6 6c0 2 1 3.4 2 4.5V18h8v-3.5c1-1.1 2-2.5 2-4.5a6 6 0 0 0-6-6z" /><path d="M9 18v3" /><path d="M15 18v3" /></>) },
  { id: 'pulse', label: 'Pulso', node: (<path d="M3 12h4l2-5 3 10 2-5h7" />) },

  // ─── Viajes ───
  { id: 'car', label: 'Coche', node: (<><path d="M4 16.5v-3.2l2.3-4.3A2 2 0 0 1 8.1 7.8h7.8a2 2 0 0 1 1.8 1.2L20 13.3v3.2" /><path d="M4 16.5h16" /><circle cx="7.5" cy="17.5" r="1.6" /><circle cx="16.5" cy="17.5" r="1.6" /></>) },
  { id: 'bus', label: 'Autobús', node: (<><rect x="4" y="3.5" width="16" height="13" rx="2.5" /><path d="M4 10.5h16" /><path d="M8 3.5v7" /><path d="M16 3.5v7" /><path d="M7 16.5l-1 3.5" /><path d="M17 16.5l1 3.5" /></>) },
  { id: 'train', label: 'Tren', node: (<><rect x="5" y="3.5" width="14" height="13" rx="3" /><path d="M5 10h14" /><circle cx="9" cy="13" r="0.9" /><circle cx="15" cy="13" r="0.9" /><path d="M8 16.5l-2 4" /><path d="M16 16.5l2 4" /><path d="M9 20.5h6" /></>) },
  { id: 'ship', label: 'Barco', node: (<><path d="M3 15l1.5-5h15L21 15" /><path d="M12 10V6" /><path d="M12 6H7l-2 4" /><path d="M12 6h5l2 4" /><path d="M3 15c1.5 3 4 4 6 4h6c2 0 4.5-1 6-4" /><path d="M6 19v2" /><path d="M18 19v2" /></>) },
  { id: 'map', label: 'Mapa', node: (<><path d="M9 4.5L3.5 6.5v14L9 18.5l6 2 5.5-2v-14L15 6.5z" /><path d="M9 4.5v14" /><path d="M15 6.5v14" /></>) },
  { id: 'compass', label: 'Brújula', node: (<><circle cx="12" cy="12" r="9" /><path d="M15.5 8.5l-2 5.5-5.5 2 2-5.5z" /></>) },
  { id: 'umbrella', label: 'Lluvia', node: (<><path d="M3 12a9 9 0 0 1 18 0z" /><path d="M12 12v6a2.5 2.5 0 0 0 5 0" /><path d="M12 3v1" /></>) },
  { id: 'mountain', label: 'Montaña', node: (<path d="M3 19l6-11 3.5 6.5 2-3.5L21 19z" />) },
  { id: 'trees', label: 'Bosque', node: (<><path d="M7 19l3.5-6H8l4-7 4 7h-2.5L17 19z" /><path d="M12 19v2" /></>) },
  { id: 'camping', label: 'Camping', node: (<><path d="M12 4L3 20h18z" /><path d="M12 10l4 10" /><path d="M12 10L8 20" /></>) },
  { id: 'moon', label: 'Noche', node: (<><path d="M17.5 13.5A6.5 6.5 0 1 1 10 6a5.5 5.5 0 0 0 7.5 7.5z" /><path d="M18 3l.6 1.6L20 5.2l-1.4.6L18 7.4l-.6-1.6L16 5.2l1.4-.6z" /></>) },

  // ─── Deporte ───
  { id: 'martial', label: 'Artes marciales', node: (<><circle cx="13" cy="4.5" r="1.8" /><path d="M13 8v4l-4 3" /><path d="M13 12l4 2 3-1" /><path d="M9 15l-2 6" /><path d="M13 12l1 4 3 5" /></>) },
  { id: 'soccer', label: 'Fútbol', node: (<><circle cx="12" cy="12" r="9" /><path d="M12 7.5l3.5 2.5-1.3 4.2H9.8L8.5 10z" /><path d="M12 3v4.5" /><path d="M4.6 9.2L8.5 10" /><path d="M19.4 9.2L15.5 10" /><path d="M7.4 20l2.4-5.8" /><path d="M16.6 20l-2.4-5.8" /></>) },
  { id: 'basketball', label: 'Baloncesto', node: (<><circle cx="12" cy="12" r="9" /><path d="M3 12h18" /><path d="M12 3v18" /><path d="M5.6 5.6c3 2.5 3 10.3 0 12.8" /><path d="M18.4 5.6c-3 2.5-3 10.3 0 12.8" /></>) },
  { id: 'tennis', label: 'Tenis', node: (<><ellipse cx="10.5" cy="9" rx="5" ry="6" transform="rotate(-35 10.5 9)" /><path d="M14.5 13.5L20 19" /><path d="M12 5c1.5 2 1.5 5.5-.5 7.5" /></>) },
  { id: 'volleyball', label: 'Voleibol', node: (<><circle cx="12" cy="12" r="9" /><path d="M12 3c3 3 4 6.5 3 10" /><path d="M4 9c4 .5 7 2.5 8 6" /><path d="M8 20c1.5-4 4.5-6.5 9-7" /></>) },
  { id: 'baseball', label: 'Béisbol', node: (<><circle cx="12" cy="12" r="9" /><path d="M6.5 4.5c2 2.5 3 5.5 3 8.5" /><path d="M17.5 19.5c-2-2.5-3-5.5-3-8.5" /></>) },
  { id: 'golf', label: 'Golf', node: (<><path d="M8 3v18" /><path d="M8 4l7 2.5L8 9" /><circle cx="16" cy="18" r="2" /></>) },
  { id: 'swim', label: 'Natación', node: (<><circle cx="16.5" cy="7" r="1.8" /><path d="M3 13l4-2 3 2 3-2" /><path d="M3 18c1.5 1 3 1 4.5 0s3-1 4.5 0 3 1 4.5 0 3-1 4.5 0" /></>) },
  { id: 'surf', label: 'Surf', node: (<><circle cx="17" cy="6" r="1.8" /><path d="M3 14l7-6 3 1" /><path d="M9 9l4 3" /><path d="M2.5 18c1.6 1 3.2 1 4.8 0s3.2-1 4.8 0 3.2 1 4.8 0 3.2-1 4.6 0" /></>) },
  { id: 'ski', label: 'Esquí', node: (<><circle cx="16" cy="5" r="1.8" /><path d="M12 21l2-5 3-2" /><path d="M8 9l3 2 3-3" /><path d="M4 21l14-3" /><path d="M5 16l3-5" /></>) },
  { id: 'hiking', label: 'Senderismo', node: (<><circle cx="12" cy="4.5" r="1.8" /><path d="M9 21l2-5-2-4 3-3 3 4 2 1" /><path d="M8 13l-1 3" /><path d="M18 7v14" /></>) },
  { id: 'first-aid', label: 'Botiquín', node: (<><rect x="3" y="7" width="18" height="13" rx="2.5" /><path d="M9 7V5a2 2 0 0 1 2-2h2a2 2 0 0 1 2 2v2" /><path d="M12 11v5" /><path d="M9.5 13.5h5" /></>) },
  { id: 'sprout', label: 'Crecimiento', node: (<><path d="M12 21v-8" /><path d="M12 13C8.5 13 6 10.5 6 7c3.5 0 6 2.5 6 6z" /><path d="M12 13c0-3.5 2.5-6 6-6 0 3.5-2.5 6-6 6z" /></>) },

  // ─── Comida ───
  { id: 'fruit', label: 'Fruta', node: (<><circle cx="12" cy="14" r="6.5" /><path d="M12 7.5V4" /><path d="M12 5c2-1.5 4-1 5 0-1.5 1.5-3.5 1.5-5 0z" /></>) },
  { id: 'pizza', label: 'Pizza', node: (<><path d="M4 20L12 3l8 17-8-2z" /><circle cx="12" cy="10" r="1" /><circle cx="10" cy="15" r="1" /><circle cx="14" cy="14" r="1" /></>) },
  { id: 'cocktail', label: 'Cóctel', node: (<><path d="M4 4h16l-8 9z" /><path d="M12 13v6" /><path d="M8 20h8" /></>) },
  { id: 'bakery', label: 'Panadería', node: (<><path d="M4 14a6 6 0 0 1 6-6h4a6 6 0 0 1 6 6 3 3 0 0 1-3 3H7a3 3 0 0 1-3-3z" /><path d="M8 9l-1-3" /><path d="M12 8V5" /><path d="M16 9l1-3" /></>) },
  { id: 'cake', label: 'Pastel', node: (<><path d="M4 20h16" /><path d="M5 20v-6a2 2 0 0 1 2-2h10a2 2 0 0 1 2 2v6" /><path d="M12 12V9" /><circle cx="12" cy="7.5" r="1" /></>) },
  { id: 'ice-cream', label: 'Helado', node: (<><path d="M7 10a5 5 0 0 1 10 0c0 3-3 5-5 8-2-3-5-5-5-8z" /><path d="M9.5 9.5h.01" /><path d="M13 8h.01" /></>) },
  { id: 'ramen', label: 'Fideos', node: (<><path d="M4 11h16" /><path d="M5 11a7 7 0 0 0 14 0" /><path d="M8 8V5" /><path d="M12 8V4" /><path d="M16 8V5" /><path d="M9 19h6" /></>) },
  { id: 'takeaway', label: 'Café para llevar', node: (<><path d="M6 8h12l-1.2 12H7.2z" /><path d="M9 8V5h6v3" /><path d="M5.5 8h13" /></>) },
];
