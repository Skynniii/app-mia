import type { TaskLinkValue } from '../types';

/** Un link guardado puede ser solo la URL (formato antiguo) o la URL con texto. */
export function linkUrl(link: TaskLinkValue | string): string {
  return typeof link === 'string' ? link : link.url;
}

/** Texto propio del link, si se le puso uno. */
export function linkLabel(link: TaskLinkValue | string): string | undefined {
  if (typeof link === 'string') return undefined;
  const label = link.label?.trim();
  return label || undefined;
}

/** Texto visible de un link: su texto o, si no tiene, el dominio. */
export function linkDisplay(link: TaskLinkValue | string): string {
  const label = linkLabel(link);
  if (label) return label;
  try {
    return new URL(linkUrl(link)).hostname.replace(/^www\./, '');
  } catch {
    return linkUrl(link);
  }
}
