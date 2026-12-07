import { useRef, type MouseEvent, type ReactNode } from 'react';

interface ClickSparkProps {
  children: ReactNode;
  sparkColor?: string;
  sparkCount?: number;
  className?: string;
}

/**
 * React Bits ClickSpark adapted with restrained violet sparks that never block pointer events.
 */
export function ClickSpark({
  children,
  sparkColor = '#C084FC',
  sparkCount = 6,
  className = '',
}: ClickSparkProps) {
  const containerRef = useRef<HTMLDivElement | null>(null);

  const handleClick = (e: MouseEvent<HTMLDivElement>) => {
    const container = containerRef.current;
    if (!container) return;
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

    const rect = container.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const y = e.clientY - rect.top;

    for (let i = 0; i < sparkCount; i++) {
      const spark = document.createElement('span');
      const angle = (Math.PI * 2 * i) / sparkCount + (Math.random() - 0.5) * 0.3;
      const dist = 16 + Math.random() * 14;
      spark.style.position = 'absolute';
      spark.style.left = `${x}px`;
      spark.style.top = `${y}px`;
      spark.style.width = '4px';
      spark.style.height = '4px';
      spark.style.borderRadius = '9999px';
      spark.style.backgroundColor = sparkColor;
      spark.style.pointerEvents = 'none';
      spark.style.zIndex = '50';
      spark.style.opacity = '0.85';
      spark.style.transition = 'transform 420ms cubic-bezier(0.22,1,0.36,1), opacity 420ms ease-out';
      container.appendChild(spark);

      requestAnimationFrame(() => {
        spark.style.transform = `translate(${Math.cos(angle) * dist}px, ${Math.sin(angle) * dist}px) scale(0.3)`;
        spark.style.opacity = '0';
      });

      window.setTimeout(() => {
        spark.remove();
      }, 450);
    }
  };

  return (
    <div
      ref={containerRef}
      onClick={handleClick}
      className={`relative overflow-hidden ${className}`}
    >
      {children}
    </div>
  );
}
