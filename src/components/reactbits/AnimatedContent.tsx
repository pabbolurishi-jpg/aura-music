import { motion } from 'framer-motion';
import type { ReactNode } from 'react';

interface AnimatedContentProps {
  children: ReactNode;
  distance?: number;
  direction?: 'vertical' | 'horizontal';
  delay?: number;
  duration?: number;
  blur?: boolean;
  className?: string;
}

/**
 * React Bits AnimatedContent adapted for AURA Music:
 * soft blur + slide reveal with gentle luxury easing.
 */
export function AnimatedContent({
  children,
  distance = 22,
  direction = 'vertical',
  delay = 0,
  duration = 0.55,
  blur = true,
  className = '',
}: AnimatedContentProps) {
  const offset =
    direction === 'vertical' ? { y: distance, x: 0 } : { x: distance, y: 0 };

  return (
    <motion.div
      initial={{
        opacity: 0,
        ...offset,
        filter: blur ? 'blur(8px)' : 'blur(0px)',
      }}
      animate={{
        opacity: 1,
        x: 0,
        y: 0,
        filter: 'blur(0px)',
      }}
      transition={{
        duration,
        delay,
        ease: [0.22, 1, 0.36, 1],
      }}
      className={className}
    >
      {children}
    </motion.div>
  );
}
