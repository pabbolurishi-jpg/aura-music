import type { TrackSource } from '../types/music';

interface SourceBadgeProps {
  source: TrackSource;
  compact?: boolean;
}

export function SourceBadge({ source, compact = false }: SourceBadgeProps) {
  if (source === 'spotify') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-emerald-400/25 bg-emerald-500/12 font-medium text-emerald-300 ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
        Spotify
      </span>
    );
  }

  if (source === 'youtube') {
    return (
      <span
        className={`inline-flex items-center gap-1 rounded-full border border-rose-400/25 bg-rose-500/12 font-medium text-rose-300 ${
          compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
        }`}
      >
        <span className="h-1.5 w-1.5 rounded-full bg-rose-400" />
        YouTube
      </span>
    );
  }

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border border-purple-400/20 bg-purple-500/12 font-medium text-purple-200/85 ${
        compact ? 'px-2 py-0.5 text-[10px]' : 'px-2.5 py-0.5 text-[11px]'
      }`}
    >
      <span className="h-1.5 w-1.5 rounded-full bg-purple-400" />
      AURA
    </span>
  );
}
