import { useState } from 'react';
import { motion } from 'framer-motion';
import { useBackHandler } from '../../hooks/useBackHandler';
import { WheelPicker } from '../timer/CustomDurationModal';
import { GOAL_PERIOD_LABELS } from './trackerUtils';
import { ActivityIcon } from '../ui/ActivityIcon';
import type { Activity, ActivityGoal } from '../../types';

interface Props {
  activity: Activity;
  onClose: () => void;
  onSave: (goal: ActivityGoal) => void;
  onRemove: () => void;
}

const PERIODS: ActivityGoal['period'][] = ['day', 'week', 'month'];

/** Ventana modal para definir el tiempo objetivo de una actividad y su frecuencia. */
export function ActivityGoalModal({ activity, onClose, onSave, onRemove }: Props) {
  useBackHandler(true, onClose);
  const goal = activity.goal;
  const initial = Math.round((goal?.targetSeconds ?? 0) / 60);
  const [hours, setHours] = useState(Math.floor(initial / 60));
  const [minutes, setMinutes] = useState(initial % 60);
  const [period, setPeriod] = useState<ActivityGoal['period']>(goal?.period ?? 'day');

  const empty = hours === 0 && minutes === 0;

  return (
    <div className="fixed inset-0 z-[1700] flex items-center justify-center p-5">
      <motion.div
        className="absolute inset-0 bg-black/40"
        initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}
        onClick={onClose}
      />
      <motion.div
        className="relative w-full max-w-[340px] bg-white rounded-[24px] p-5 shadow-[0_10px_40px_rgba(0,0,0,0.18)] flex flex-col gap-4"
        initial={{ opacity: 0, scale: 0.94, y: 12 }}
        animate={{ opacity: 1, scale: 1, y: 0 }}
        exit={{ opacity: 0, scale: 0.94, y: 12 }}
        transition={{ duration: 0.2, ease: 'easeOut' }}
      >
        <div className="flex items-center gap-2">
          <ActivityIcon icon={activity.icon} color={activity.color} size={20} className="shrink-0" />
          <h2 className="text-[17px] font-bold text-[#333] m-0">Meta de la actividad</h2>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold uppercase tracking-wider text-[#a0a0a0]">Tiempo objetivo</label>
          <div className="flex items-center justify-center gap-5 py-1">
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#999]">Horas</span>
              <WheelPicker value={hours} min={0} max={23} onChange={setHours} />
            </div>
            <span className="text-[26px] font-bold text-[#ccc] mt-5">:</span>
            <div className="flex flex-col items-center gap-2">
              <span className="text-[11px] font-bold uppercase tracking-wide text-[#999]">Minutos</span>
              <WheelPicker value={minutes} min={0} max={59} onChange={setMinutes} />
            </div>
          </div>
        </div>

        <div className="flex flex-col gap-2">
          <label className="text-[12px] font-bold uppercase tracking-wider text-[#a0a0a0]">Repetir</label>
          <div className="flex gap-1 bg-[#eeeaf6] rounded-full p-1">
            {PERIODS.map((p) => (
              <button
                key={p}
                onClick={() => setPeriod(p)}
                className={`flex-1 py-2 rounded-full text-[13px] font-semibold border-none cursor-pointer transition-all ${
                  period === p ? 'bg-white text-[#333] shadow-[2px_2px_6px_#e0e0e0,-2px_-2px_6px_#ffffff]' : 'text-[#999] bg-transparent'
                }`}
              >
                {GOAL_PERIOD_LABELS[p]}
              </button>
            ))}
          </div>
        </div>

        <div className="flex gap-2">
          <button
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold text-[#777] bg-[#f0f0f0] border-none cursor-pointer hover:bg-[#e4e4e4] transition-colors"
          >
            Cancelar
          </button>
          <button
            onClick={() => onSave({ targetSeconds: hours * 3600 + minutes * 60, period })}
            disabled={empty}
            className="flex-1 py-2.5 rounded-xl text-[14px] font-semibold text-white bg-[#7f70ff] border-none cursor-pointer hover:bg-[#6c5dd4] transition-colors disabled:opacity-40 disabled:cursor-not-allowed"
          >
            Guardar
          </button>
        </div>

        {goal && (
          <button
            onClick={onRemove}
            className="-mt-1 self-center px-3 py-1.5 rounded-xl text-[13px] font-semibold text-[#ff5252] bg-[#ff5252]/10 border-none cursor-pointer"
          >
            Eliminar meta
          </button>
        )}
      </motion.div>
    </div>
  );
}
