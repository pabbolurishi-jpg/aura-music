import { useEffect, useRef } from 'react';

interface AuroraProps {
  colorStops?: [string, string, string];
  amplitude?: number;
  speed?: number;
  className?: string;
}

/**
 * React Bits-inspired Aurora ambient shader background customized for AURA Music's
 * constant black-and-purple home ambience (#050208, #4C1D95, #A855F7, #E879F9).
 */
export function Aurora({
  colorStops = ['#3B0764', '#8B5CF6', '#E879F9'],
  amplitude = 1,
  speed = 0.35,
  className = '',
}: AuroraProps) {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const prefersReducedMotion =
      typeof window !== 'undefined' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    let animationId = 0;
    let width = 0;
    let height = 0;
    let time = 0;

    const resize = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
      width = window.innerWidth;
      height = window.innerHeight;
      canvas.width = Math.floor(width * dpr);
      canvas.height = Math.floor(height * dpr);
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };

    resize();
    window.addEventListener('resize', resize);

    const drawFrame = () => {
      // Base deep obsidian-black canvas
      ctx.fillStyle = '#050208';
      ctx.fillRect(0, 0, width, height);

      const blobs = [
        {
          x: width * (0.24 + Math.sin(time * 0.7) * 0.08 * amplitude),
          y: height * (0.18 + Math.cos(time * 0.5) * 0.07 * amplitude),
          r: Math.max(width, height) * 0.46,
          color: colorStops[0],
          alpha: 0.42,
        },
        {
          x: width * (0.76 + Math.cos(time * 0.55) * 0.09 * amplitude),
          y: height * (0.28 + Math.sin(time * 0.65) * 0.08 * amplitude),
          r: Math.max(width, height) * 0.42,
          color: colorStops[1],
          alpha: 0.24,
        },
        {
          x: width * (0.52 + Math.sin(time * 0.42 + 1.8) * 0.1 * amplitude),
          y: height * (0.82 + Math.cos(time * 0.48) * 0.06 * amplitude),
          r: Math.max(width, height) * 0.44,
          color: colorStops[2],
          alpha: 0.14,
        },
      ];

      ctx.globalCompositeOperation = 'screen';
      for (const blob of blobs) {
        const grad = ctx.createRadialGradient(blob.x, blob.y, 0, blob.x, blob.y, blob.r);
        grad.addColorStop(0, hexWithAlpha(blob.color, blob.alpha));
        grad.addColorStop(0.55, hexWithAlpha(blob.color, blob.alpha * 0.35));
        grad.addColorStop(1, 'rgba(5, 2, 8, 0)');
        ctx.fillStyle = grad;
        ctx.fillRect(0, 0, width, height);
      }
      ctx.globalCompositeOperation = 'source-over';

      if (!prefersReducedMotion) {
        time += 0.012 * speed;
        animationId = window.requestAnimationFrame(drawFrame);
      }
    };

    drawFrame();

    return () => {
      window.removeEventListener('resize', resize);
      if (animationId) window.cancelAnimationFrame(animationId);
    };
  }, [amplitude, colorStops, speed]);

  return (
    <canvas
      ref={canvasRef}
      aria-hidden="true"
      className={`pointer-events-none fixed inset-0 h-full w-full ${className}`}
    />
  );
}

function hexWithAlpha(hex: string, alpha: number): string {
  const clean = hex.replace('#', '');
  const r = parseInt(clean.slice(0, 2), 16) || 139;
  const g = parseInt(clean.slice(2, 4), 16) || 92;
  const b = parseInt(clean.slice(4, 6), 16) || 246;
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}
