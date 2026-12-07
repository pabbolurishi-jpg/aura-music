import { useRef, useState, type MouseEvent, type PointerEvent } from 'react';
import { formatSeconds } from '../utils/format';

interface ProgressBarProps {
  currentTimeSec: number;
  durationSec: number;
  onSeek: (seconds: number) => void;
  accentColor?: string;
  showTimes?: boolean;
  compact?: boolean;
}

export function ProgressBar({
  currentTimeSec,
  durationSec,
  onSeek,
  accentColor = '#A855F7',
  showTimes = true,
  compact = false,
}: ProgressBarProps) {
  const trackRef = useRef<HTMLDivElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);

  const safeDuration = Math.max(1, durationSec);
  const progress = Math.min(100, Math.max(0, (currentTimeSec / safeDuration) * 100));

  const calcTimeFromClientX = (clientX: number) => {
    const el = trackRef.current;
    if (!el) return 0;
    const rect = el.getBoundingClientRect();
    const ratio = Math.max(0, Math.min(1, (clientX - rect.left) / rect.width));
    return ratio * safeDuration;
  };

  const handlePointerDown = (e: PointerEvent<HTMLDivElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    setIsDragging(true);
    onSeek(calcTimeFromClientX(e.clientX));
  };

  const handlePointerMove = (e: PointerEvent<HTMLDivElement>) => {
    if (!isDragging) return;
    onSeek(calcTimeFromClientX(e.clientX));
  };

  const handlePointerUp = (e: PointerEvent<HTMLDivElement>) => {
    if (isDragging) {
      setIsDragging(false);
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
  };

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    e.stopPropagation();
    onSeek(calcTimeFromClientX(e.clientX));
  };

  return (
    <div className="w-full select-none">
      <div
        ref={trackRef}
        role="slider"
        tabIndex={0}
        aria-label="Playback progress"
        aria-valuemin={0}
        aria-valuemax={Math.round(safeDuration)}
        aria-valuenow={Math.round(currentTimeSec)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowRight') onSeek(Math.min(safeDuration, currentTimeSec + 5));
          if (e.key === 'ArrowLeft') onSeek(Math.max(0, currentTimeSec - 5));
        }}
        onPointerDown={handlePointerDown}
        onPointerMove={handlePointerMove}
        onPointerUp={handlePointerUp}
        onClick={handleClick}
        className={`group relative flex w-full cursor-pointer items-center ${
          compact ? 'py-1.5' : 'py-2.5'
        }`}
      >
        <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/12">
          <div
            className="h-full rounded-full transition-[width] duration-75"
            style={{
              width: `${progress}%`,
              background: `linear-gradient(90deg, #8B5CF6, ${accentColor})`,
            }}
          />
        </div>
        <div
          className="pointer-events-none absolute top-1/2 h-3.5 w-3.5 -translate-x-1/2 -translate-y-1/2 rounded-full bg-white opacity-0 shadow-[0_0_12px_rgba(192,132,252,0.85)] transition-opacity group-hover:opacity-100"
          style={{ left: `${progress}%` }}
        />
      </div>
      {showTimes && (
        <div className="mt-0.5 flex items-center justify-between text-[11px] font-medium tabular-nums text-white/55">
          <span>{formatSeconds(currentTimeSec)}</span>
          <span>{formatSeconds(safeDuration)}</span>
        </div>
      )}
    </div>
  );
}
