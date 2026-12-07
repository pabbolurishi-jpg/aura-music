import { Volume2, VolumeX } from 'lucide-react';

interface VolumeControlProps {
  volume: number;
  isMuted: boolean;
  onVolumeChange: (vol: number) => void;
  onToggleMute: () => void;
  className?: string;
}

export function VolumeControl({
  volume,
  isMuted,
  onVolumeChange,
  onToggleMute,
  className = '',
}: VolumeControlProps) {
  const effectiveVol = isMuted ? 0 : volume;

  return (
    <div className={`flex items-center gap-2.5 ${className}`}>
      <button
        type="button"
        onClick={onToggleMute}
        aria-label={isMuted || volume === 0 ? 'Unmute volume' : 'Mute volume'}
        className="flex h-8 w-8 items-center justify-center rounded-full text-white/70 transition hover:bg-white/10 hover:text-white"
      >
        {isMuted || volume === 0 ? <VolumeX className="h-4 w-4" /> : <Volume2 className="h-4 w-4" />}
      </button>
      <input
        type="range"
        aria-label="Volume"
        min={0}
        max={1}
        step={0.01}
        value={effectiveVol}
        onChange={(e) => onVolumeChange(parseFloat(e.target.value))}
        className="h-1.5 w-24 cursor-pointer appearance-none rounded-full bg-white/15 accent-purple-400"
      />
    </div>
  );
}
