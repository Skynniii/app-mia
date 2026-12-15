import { useMemo, useState } from 'react';
import type { TimeSession } from '../../types';
import { hexToRgba } from './trackerUtils';
import { useSettings } from '../../context/SettingsContext';
import { formatTimeParts } from '../../utils/timeFormat';

interface Props {
  /** Sesiones de la actividad (todas). */
  sessions: TimeSession[];
  color: string;
  /** Una sola vista con todos los registros, sin selector de temporalidad. */
  singleView?: boolean;
  /** Título centrado (pantalla de estadísticas de una tarea). */
  centeredTitle?: boolean;
}

type Range = 'year' | 'semester' | 'quarter' | 'month';

const RANGES: { key: Range; label: string; months: number }[] = [
  { key: 'year', label: 'Anual', months: 12 },
  { key: 'semester', label: 'Semestral', months: 6 },
  { key: 'quarter', label: 'Trimestral', months: 3 },
  { key: 'month', label: 'Mensual', months: 1 },
];

/**
 * Frecuencia horaria de los registros: en qué horas del día se registran las
 * sesiones. La temporalidad por defecto es anual y las horas siguen el formato
 * (12 h / 24 h) elegido en la app.
 */
export function HourlyFrequencyChart({ sessions, color, singleView = false, centeredTitle = false }: Props) {
  const [range, setRange] = useState<Range>('year');
  const { settings } = useSettings();

  const counts = useMemo(() => {
    const months = RANGES.find((r) => r.key === range)?.months ?? 12;
    const start = new Date();
    start.setMonth(start.getMonth() - months);
    start.setHours(0, 0, 0, 0);
    const hours = new Array(24).fill(0) as number[];
    for (const s of sessions) {
      const d = new Date(s.startTime);
      if (singleView || d >= start) hours[d.getHours()]++;
    }
    return hours;
  }, [sessions, range, singleView]);

  const total = counts.reduce((sum, n) => sum + n, 0);
  const max = Math.max(...counts, 1);
  const peakHour = counts.indexOf(Math.max(...counts));

  // Etiqueta corta de la hora según el formato elegido: "03" o "3 AM".
  const hourLabel = (hour: number) => (
    settings.timeFormat === '12h'
      ? `${hour % 12 || 12} ${hour >= 12 ? 'PM' : 'AM'}`
      : String(hour).padStart(2, '0')
  );

  return (
    <div className="bg-white p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff]">
      <p className={`eyebrow m-0 mb-2 ${centeredTitle ? 'text-center' : ''}`}>Frecuencia horaria</p>

      {/* Temporalidad (en la vista única se muestran todos los registros) */}
      {!singleView && (
        <div className="flex gap-1 bg-[#eeeaf6] rounded-full p-1 mb-3">
          {RANGES.map((r) => (
            <button
              key={r.key}
              onClick={() => setRange(r.key)}
              className={`flex-1 py-1.5 rounded-full text-[11px] font-semibold border-none cursor-pointer transition-all ${
                range === r.key ? 'bg-white text-[#333] shadow-[2px_2px_6px_#e0e0e0,-2px_-2px_6px_#ffffff]' : 'text-[#999] bg-transparent'
              }`}
            >
              {r.label}
            </button>
          ))}
        </div>
      )}

      {total > 0 ? (
        <>
          <div className="flex items-end gap-[2px] h-[110px]">
            {counts.map((count, hour) => (
              <div key={hour} className="flex-1 h-full flex items-end">
                <div
                  className="w-full rounded-t-[3px] transition-all"
                  style={{
                    height: `${count > 0 ? Math.max(6, (count / max) * 100) : 3}%`,
                    background: count > 0 ? hexToRgba(color, 0.35 + (count / max) * 0.65) : '#f0eff4',
                  }}
                  title={`${formatTimeParts(hour, 0, settings.timeFormat)} · ${count} ${count === 1 ? 'registro' : 'registros'}`}
                />
              </div>
            ))}
          </div>
          <div className="flex gap-[2px] mt-1.5">
            {counts.map((_, hour) => (
              <span key={hour} className="flex-1 text-center text-[8px] text-[#aaa] tabular-nums whitespace-nowrap">
                {hour % 3 === 0 ? hourLabel(hour) : ''}
              </span>
            ))}
          </div>
          <p className="text-[12px] text-[#999] m-0 mt-2">
            {total} {total === 1 ? 'registro' : 'registros'} · Hora más activa: {formatTimeParts(peakHour, 0, settings.timeFormat)}
          </p>
        </>
      ) : (
        <p className="text-[13px] text-[#999] text-center py-6 m-0">Sin registros en este periodo</p>
      )}
    </div>
  );
}
