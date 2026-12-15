import { useMemo, useState } from 'react';
import { AnimatePresence } from 'framer-motion';
import type { Activity, ActivityGoal, TimeSession } from '../../types';
import { formatDuration, goalPeriodStart, GOAL_PERIOD_LABELS } from './trackerUtils';
import { ActivityGoalModal } from './ActivityGoalModal';
import { CardSectionTitle } from '../ui/CardSectionTitle';

interface Props {
  activity: Activity;
  sessions: TimeSession[];
  onSaveGoal: (goal: ActivityGoal | null) => void;
}

const RING_SIZE = 92;
const RING_STROKE = 9;
const RING_RADIUS = (RING_SIZE - RING_STROKE) / 2;
const RING_CIRCUMFERENCE = 2 * Math.PI * RING_RADIUS;

const IconPencil = () => (
  <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
    <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7" />
    <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z" />
  </svg>
);

/**
 * Meta de una actividad: tiempo objetivo y cada cuánto se repite, con el
 * progreso del período en curso (acumulado y restante).
 */
export function ActivityGoalCard({ activity, sessions, onSaveGoal }: Props) {
  const [editing, setEditing] = useState(false);
  const goal = activity.goal;

  const accumulated = useMemo(() => {
    if (!goal) return 0;
    const start = goalPeriodStart(goal.period);
    return sessions
      .filter((s) => s.activityId === activity.id && new Date(s.startTime) >= start)
      .reduce((sum, s) => sum + s.duration, 0);
  }, [goal, sessions, activity.id]);

  const progress = goal ? Math.min(1, accumulated / goal.targetSeconds) : 0;
  const completed = !!goal && accumulated >= goal.targetSeconds;
  const remaining = goal ? Math.max(0, goal.targetSeconds - accumulated) : 0;
  const percent = Math.round(progress * 100);
  const periodLabel = goal ? GOAL_PERIOD_LABELS[goal.period] : '';

  return (
    <>
      {!goal && (
        <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
          <CardSectionTitle>Meta</CardSectionTitle>
          <div className="p-4">
            <p className="text-[13px] text-[#999] m-0 mb-3">Define un tiempo objetivo y cada cuánto quieres repetirlo.</p>
            <button
              onClick={() => setEditing(true)}
              className="w-full py-2.5 rounded-xl bg-[#f4f2fa] text-[#7f70ff] text-[14px] font-semibold border-none cursor-pointer active:scale-[0.98] transition-transform"
            >
              Establecer meta
            </button>
          </div>
        </div>
      )}

      {goal && completed && (
        <div className="bg-[#e9f9f0] p-4 rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] flex items-center gap-3">
          <div className="w-11 h-11 rounded-full bg-[#34c77b] flex items-center justify-center shrink-0">
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="#fff" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round"><path d="M5 13l4 4L19 7" /></svg>
          </div>
          <div className="flex-1 min-w-0">
            <p className="text-[15px] font-bold text-[#1f8f57] m-0">¡Bien hecho!</p>
            <p className="text-[12px] text-[#4a9d73] m-0 mt-0.5">
              Meta {periodLabel.toLowerCase()} cumplida · {formatDuration(accumulated)}
            </p>
          </div>
          <button
            onClick={() => setEditing(true)}
            className="w-9 h-9 flex items-center justify-center rounded-full text-[#4a9d73] bg-white/60 border-none cursor-pointer shrink-0 active:scale-90 transition-transform"
            title="Editar meta"
          >
            <IconPencil />
          </button>
        </div>
      )}

      {goal && !completed && (
        <div className="bg-white rounded-[16px] shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] overflow-hidden">
          <CardSectionTitle
            right={(
              <button
                onClick={() => setEditing(true)}
                className="w-7 h-7 flex items-center justify-center rounded-full text-[#a0a0a0] border-none bg-transparent cursor-pointer active:scale-90 transition-transform"
                title="Editar meta"
              >
                <IconPencil />
              </button>
            )}
          >
            Meta {periodLabel.toLowerCase()}
          </CardSectionTitle>

          <div className="p-4 flex items-center gap-4">
            <div className="relative shrink-0" style={{ width: RING_SIZE, height: RING_SIZE }}>
              <svg width={RING_SIZE} height={RING_SIZE} className="-rotate-90">
                <circle cx={RING_SIZE / 2} cy={RING_SIZE / 2} r={RING_RADIUS} fill="none" stroke="#f0eef6" strokeWidth={RING_STROKE} />
                <circle
                  cx={RING_SIZE / 2}
                  cy={RING_SIZE / 2}
                  r={RING_RADIUS}
                  fill="none"
                  stroke={activity.color}
                  strokeWidth={RING_STROKE}
                  strokeLinecap="round"
                  strokeDasharray={RING_CIRCUMFERENCE}
                  strokeDashoffset={RING_CIRCUMFERENCE * (1 - progress)}
                  style={{ transition: 'stroke-dashoffset 0.5s ease' }}
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center">
                <span className="text-[21px] font-bold text-[#333] tabular-nums tracking-[-0.03em] leading-none">{percent}%</span>
                <span className="text-[9px] text-[#999] mt-1 leading-none">completado</span>
              </div>
            </div>

            <div className="flex-1 min-w-0 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#999]">Acumulado</span>
                <span className="text-[13px] font-semibold text-[#333] tabular-nums">{formatDuration(accumulated)}</span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#999]">Restante</span>
                <span className="text-[13px] font-semibold tabular-nums" style={{ color: activity.color }}>
                  {formatDuration(remaining)} <span className="text-[11px] font-normal text-[#a0a0a0]">· {100 - percent}%</span>
                </span>
              </div>
              <div className="flex items-center justify-between gap-2">
                <span className="text-[13px] text-[#999]">Objetivo</span>
                <span className="text-[13px] font-semibold text-[#333] tabular-nums">{formatDuration(goal.targetSeconds)}</span>
              </div>
            </div>
          </div>
        </div>
      )}

      <AnimatePresence>
        {editing && (
          <ActivityGoalModal
            activity={activity}
            onClose={() => setEditing(false)}
            onSave={(next) => { onSaveGoal(next); setEditing(false); }}
            onRemove={() => { onSaveGoal(null); setEditing(false); }}
          />
        )}
      </AnimatePresence>
    </>
  );
}
