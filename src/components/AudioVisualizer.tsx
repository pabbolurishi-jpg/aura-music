import { motion } from 'framer-motion';

interface AudioVisualizerProps {
  isPlaying: boolean;
  accentColor?: string;
  bars?: number;
  className?: string;
}

export function AudioVisualizer({
  isPlaying,
  accentColor = '#C084FC',
  bars = 5,
  className = '',
}: AudioVisualizerProps) {
  return (
    <div
      aria-hidden="true"
      className={`flex items-end gap-[3px] ${className}`}
    >
      {Array.from({ length: bars }).map((_, idx) => {
        const minH = 4 + (idx % 2) * 2;
        const maxH = 14 + ((idx * 5) % 10);
        return (
          <motion.span
            key={idx}
            className="w-[3px] rounded-full"
            style={{ backgroundColor: accentColor }}
            animate={
              isPlaying
                ? {
                    height: [minH, maxH, minH + 3, maxH - 2, minH],
                    opacity: [0.65, 1, 0.75, 1, 0.65],
                  }
                : { height: 4, opacity: 0.35 }
            }
            transition={
              isPlaying
                ? {
                    duration: 0.9 + idx * 0.14,
                    repeat: Infinity,
                    ease: 'easeInOut',
                  }
                : { duration: 0.25 }
            }
          />
        );
      })}
    </div>
  );
}
