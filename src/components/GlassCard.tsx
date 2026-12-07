import type { HTMLAttributes, ReactNode } from 'react';

interface GlassCardProps extends HTMLAttributes<HTMLDivElement> {
  children: ReactNode;
  soft?: boolean;
  padding?: string;
}

export function GlassCard({
  children,
  soft = false,
  padding = 'p-5',
  className = '',
  ...rest
}: GlassCardProps) {
  return (
    <div
      className={`${soft ? 'aura-glass-soft' : 'aura-glass'} rounded-[24px] ${padding} ${className}`}
      {...rest}
    >
      {children}
    </div>
  );
}
