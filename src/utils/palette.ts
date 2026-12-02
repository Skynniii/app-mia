/**
 * Biblioteca de colores de la app: 15 vivos y 15 pastel (30 en total), sin
 * contar el morado propio de la app (#7f70ff). La comparten actividades y
 * hábitos para que cualquier elemento se pueda identificar con un color.
 */
export const VIVID_COLORS = [
  '#4d7cfe', '#00bcd4', '#00b8a9', '#34c77b', '#8bc34a',
  '#ffd400', '#ffb300', '#ffa94d', '#f26f5b', '#ff6b81',
  '#e84393', '#a855f7', '#6c5ce7', '#ff4d4d', '#00d68f',
];

export const PASTEL_COLORS = [
  '#a5b4fc', '#93c5fd', '#7dd3fc', '#99f6e4', '#a7f3d0',
  '#d9f99d', '#fde68a', '#fed7aa', '#fca5a5', '#fecdd3',
  '#fbcfe8', '#f9a8d4', '#e9d5ff', '#ddd6fe', '#cbd5e1',
];

export const APP_COLORS = [...VIVID_COLORS, ...PASTEL_COLORS];
