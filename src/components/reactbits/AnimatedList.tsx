import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface AnimatedListProps<T> {
  items: T[];
  keyExtractor: (item: T, index: number) => string;
  renderItem: (item: T, index: number) => ReactNode;
  className?: string;
  showGradients?: boolean;
}

/**
 * React Bits AnimatedList adapted for mood and work-mode tracklists:
 * staggered entrance + subtle edge fade gradients without obstructing playback controls.
 */
export function AnimatedList<T>({
  items,
  keyExtractor,
  renderItem,
  className = '',
  showGradients = false,
}: AnimatedListProps<T>) {
  return (
    <div className={`relative ${className}`}>
      {showGradients && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-6 bg-gradient-to-b from-[#050208]/60 to-transparent"
        />
      )}
      <div className="space-y-1.5">
        {items.map((item, idx) => (
          <motion.div
            key={keyExtractor(item, idx)}
            initial={{ opacity: 0, y: 12, filter: 'blur(4px)' }}
            animate={{ opacity: 1, y: 0, filter: 'blur(0px)' }}
            transition={{
              duration: 0.36,
              delay: Math.min(idx * 0.035, 0.45),
              ease: [0.22, 1, 0.36, 1],
            }}
          >
            {renderItem(item, idx)}
          </motion.div>
        ))}
      </div>
      {showGradients && (
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 bottom-0 z-10 h-8 bg-gradient-to-t from-[#050208]/75 to-transparent"
        />
      )}
    </div>
  );
}
