import { useCallback, useEffect, useRef, useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { useUserStorage } from './useUserStorage';
import { useFirestoreCollection } from './useFirestoreCollection';
import type { CalendarEvent, GoogleCalendarLink } from '../types';
import {
  colorForLink, fetchGoogleCalendar, lastSyncLabel, linkIdForUrl, linkIsStale,
  normalizeUrl, toCalendarEvents,
} from '../services/googleCalendar';

/** Evita que dos instancias de la app (Calendario y Configuración) sincronicen a la vez. */
let syncingNow = false;

/**
 * Vinculación con Google Calendar: guarda los calendarios vinculados y copia
 * sus eventos, cumpleaños y festivos a `calendarEvents` como eventos normales
 * de la app. Solo se crean las ocurrencias que aún no existen: lo importado se
 * edita, se borra y se organiza como cualquier evento propio.
 */
export function useGoogleCalendar() {
  const { user } = useAuth();
  const uid = user?.uid ?? null;
  const [links, setLinks] = useUserStorage<GoogleCalendarLink[]>('google-calendars', []);
  const coll = useFirestoreCollection<CalendarEvent>(uid, 'calendarEvents');
  const [syncing, setSyncing] = useState(syncingNow);
  const [error, setError] = useState<string | null>(null);
  const itemsRef = useRef<CalendarEvent[]>([]);
  useEffect(() => {
    itemsRef.current = coll.items;
  }, [coll.items]);

  // Se espera al primer snapshot del SERVIDOR (no solo la caché) para no
  // reescribir eventos que ya están sincronizados.
  const { set: setDoc, ready: eventsReady } = coll;

  const sync = useCallback(async (targets: GoogleCalendarLink[]) => {
    if (!uid || targets.length === 0 || syncingNow) return;
    syncingNow = true;
    setSyncing(true);
    setError(null);
    const results: GoogleCalendarLink[] = [];
    const failures: string[] = [];

    for (const link of targets) {
      try {
        const { name, kind, occurrences } = await fetchGoogleCalendar(link);
        const resolved: GoogleCalendarLink = { ...link, name, kind };
        const docs = toCalendarEvents(resolved, occurrences);
        // Cada ocurrencia se copia una sola vez: si ya existe (o ya se importó
        // y luego se borró), no se vuelve a tocar.
        const existing = new Set(itemsRef.current.map((e) => e.id));
        const imported = new Set(link.importedIds ?? []);
        for (const doc of docs) {
          if (existing.has(doc.id)) { imported.add(doc.id); continue; }
          if (imported.has(doc.id)) continue;
          await setDoc(doc.id, doc);
          imported.add(doc.id);
          existing.add(doc.id);
        }
        results.push({ ...resolved, importedIds: Array.from(imported), lastSync: new Date().toISOString() });
      } catch (e) {
        failures.push(`${link.name || 'Calendario'}: ${(e as Error)?.message ?? 'error al sincronizar'}`);
        results.push(link);
      }
    }

    setLinks((prev) => prev.map((l) => results.find((r) => r.id === l.id) ?? l));
    setError(failures[0] ?? null);
    syncingNow = false;
    setSyncing(false);
  }, [uid, setDoc, setLinks]);

  /** Sincroniza los calendarios que llevan más de 6 horas sin actualizarse. */
  useEffect(() => {
    if (!uid || !eventsReady) return;
    const stale = links.filter(linkIsStale);
    if (stale.length === 0) return;
    const timer = setTimeout(() => { void sync(stale); }, 0);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [uid, eventsReady, links.length]);

  /** Valida el enlace, guarda el vínculo y trae sus eventos. */
  const addLink = useCallback(async (rawUrl: string): Promise<void> => {
    const url = normalizeUrl(rawUrl);
    if (!/^https?:\/\//i.test(url)) throw new Error('Pega la dirección secreta en formato iCal (empieza por https://).');
    const id = linkIdForUrl(url);
    if (links.some((l) => l.id === id)) throw new Error('Ese calendario ya está vinculado.');

    const draft: GoogleCalendarLink = {
      id,
      url,
      name: 'Google Calendar',
      kind: 'calendar',
      color: colorForLink(links),
    };
    const { name, kind } = await fetchGoogleCalendar(draft);
    const link: GoogleCalendarLink = { ...draft, name, kind };
    setLinks((prev) => [...prev, link]);
    await sync([link]);
  }, [links, setLinks, sync]);

  const removeLink = useCallback(async (id: string): Promise<void> => {
    // Los eventos ya copiados son de la app: al desvincular se quedan.
    setLinks((prev) => prev.filter((l) => l.id !== id));
  }, [setLinks]);

  const syncNow = useCallback(async (): Promise<void> => {
    await sync(links);
  }, [links, sync]);

  return {
    links, syncing, error,
    addLink, removeLink, syncNow,
    lastSyncLabel,
  };
}
