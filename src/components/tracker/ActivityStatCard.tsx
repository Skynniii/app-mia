import { formatDuration, type ActivityStats } from './trackerUtils';
import { ActivityIcon } from '../ui/ActivityIcon';

interface Props {
  stat: ActivityStats;
  onClick?: () => void;
}

export function ActivityStatCard({ stat, onClick }: Props) {
  const { activity, totalSeconds, percentage } = stat;

  return (
    <button
      onClick={onClick}
      className="bg-white p-4 rounded-2xl shadow-[4px_4px_10px_#e6e6e6,-4px_-4px_10px_#ffffff] flex items-center gap-3 border-none cursor-pointer text-left transition-transform active:scale-[0.97] w-full"
    >
      <span
        className="w-11 h-11 rounded-full flex items-center justify-center shrink-0"
        style={{ background: `${activity.color}16` }}
      >
        <ActivityIcon icon={activity.icon} color={activity.color} size={23} />
      </span>
      <div className="flex-1 min-w-0 flex flex-col gap-2">
        <div className="flex items-center justify-between">
          <span className="text-[15px] font-semibold text-[#1c1c23] tracking-[-0.01em] truncate">{activity.name}</span>
          <span className="text-[15px] font-bold text-[#333] tabular-nums shrink-0">{formatDuration(totalSeconds)}</span>
        </div>
        <div className="h-2 rounded-full bg-[#f0f0f0] overflow-hidden">
          <div className="h-full rounded-full transition-[width] duration-500" style={{ width: `${percentage}%`, background: activity.color }} />
        </div>
      </div>
    </button>
  );
}
