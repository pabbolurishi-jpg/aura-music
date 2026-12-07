import type { TrackSource } from '../types/music';

interface SourceBadgeProps {
  source?: TrackSource;
  compact?: boolean;
}

export function SourceBadge({ compact = false }: SourceBadgeProps) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-purple-400/25 bg-purple-500/12 font-medium text-purple-200/90 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
      Jamendo
    </span>
  );
}
