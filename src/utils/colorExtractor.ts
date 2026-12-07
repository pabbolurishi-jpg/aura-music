import type { ColorPalette } from '../types/music';

export const DEFAULT_AURA_PALETTE: ColorPalette = {
  dominant: '#24103B',
  secondary: '#4C1D95',
  accent: '#A855F7',
  surface: '#0B0613',
  textPrimary: '#F8F7FC',
  textMuted: '#C4B5FD',
};

interface RGB {
  r: number;
  g: number;
  b: number;
}

export function hexToRgb(hex: string): RGB {
  const clean = hex.replace('#', '');
  const full =
    clean.length === 3
      ? clean
          .split('')
          .map((c) => c + c)
          .join('')
      : clean;
  const num = parseInt(full, 16);
  if (Number.isNaN(num)) return { r: 36, g: 16, b: 59 };
  return {
    r: (num >> 16) & 255,
    g: (num >> 8) & 255,
    b: num & 255,
  };
}

export function rgbToHex({ r, g, b }: RGB): string {
  const clamp = (v: number) => Math.max(0, Math.min(255, Math.round(v)));
  return (
    '#' +
    [clamp(r), clamp(g), clamp(b)]
      .map((v) => v.toString(16).padStart(2, '0'))
      .join('')
  );
}

/**
 * WCAG relative luminance [0, 1]
 */
export function getRelativeLuminance({ r, g, b }: RGB): number {
  const transform = (channel: number) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * transform(r) + 0.7152 * transform(g) + 0.0722 * transform(b);
}

/**
 * Darken a color while preserving saturation so Now Playing backgrounds remain
 * luxurious, cinematic, and high-contrast for white/light typography.
 */
export function darkenForBackground(rgb: RGB, maxLuminance = 0.09): RGB {
  let current = { ...rgb };
  for (let i = 0; i < 12; i++) {
    if (getRelativeLuminance(current) <= maxLuminance) break;
    current = {
      r: current.r * 0.76,
      g: current.g * 0.76,
      b: current.b * 0.76,
    };
  }
  return current;
}

export function brightenAccent(rgb: RGB, minLuminance = 0.24): RGB {
  let current = { ...rgb };
  for (let i = 0; i < 10; i++) {
    if (getRelativeLuminance(current) >= minLuminance) break;
    current = {
      r: Math.min(255, current.r * 1.24 + 14),
      g: Math.min(255, current.g * 1.24 + 12),
      b: Math.min(255, current.b * 1.24 + 18),
    };
  }
  return current;
}

export function getAccessibleTextColors(bgHex: string): {
  textPrimary: string;
  textMuted: string;
} {
  const lum = getRelativeLuminance(hexToRgb(bgHex));
  if (lum > 0.36) {
    return { textPrimary: '#0B0613', textMuted: '#3B2D54' };
  }
  return { textPrimary: '#FAF8FF', textMuted: 'rgba(237, 233, 254, 0.74)' };
}

function colorSaturation({ r, g, b }: RGB): number {
  const max = Math.max(r, g, b) / 255;
  const min = Math.min(r, g, b) / 255;
  if (max === min) return 0;
  const d = max - min;
  const l = (max + min) / 2;
  return l > 0.5 ? d / (2 - max - min) : d / (max + min);
}

function isJamendoHost(hostname: string): boolean {
  return hostname === 'jamendo.com' || hostname.endsWith('.jamendo.com');
}

function loadImageForCanvas(
  src: string,
  useCrossOrigin: boolean
): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const img = new Image();
    if (useCrossOrigin && !src.startsWith('data:')) {
      img.crossOrigin = 'anonymous';
    }
    const timeout = window.setTimeout(() => resolve(null), 2600);
    img.onload = () => {
      window.clearTimeout(timeout);
      resolve(img);
    };
    img.onerror = () => {
      window.clearTimeout(timeout);
      resolve(null);
    };
    img.src = src;
  });
}

function quantizeImageToPalette(img: HTMLImageElement, fallback: ColorPalette): ColorPalette {
  try {
    const size = 40;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (!ctx) return fallback;

    ctx.drawImage(img, 0, 0, size, size);
    const { data } = ctx.getImageData(0, 0, size, size);

    const buckets = new Map<string, { sumR: number; sumG: number; sumB: number; count: number }>();

    for (let i = 0; i < data.length; i += 4) {
      const a = data[i + 3];
      if (a < 128) continue;
      const r = data[i];
      const g = data[i + 1];
      const b = data[i + 2];
      const brightness = (r + g + b) / 3;
      if (brightness < 18 || brightness > 242) continue;

      const qR = Math.floor(r / 28);
      const qG = Math.floor(g / 28);
      const qB = Math.floor(b / 28);
      const key = `${qR}-${qG}-${qB}`;
      const existing = buckets.get(key);
      if (existing) {
        existing.sumR += r;
        existing.sumG += g;
        existing.sumB += b;
        existing.count += 1;
      } else {
        buckets.set(key, { sumR: r, sumG: g, sumB: b, count: 1 });
      }
    }

    if (buckets.size === 0) return fallback;

    const clusters = Array.from(buckets.values())
      .map((b) => {
        const avg: RGB = {
          r: b.sumR / b.count,
          g: b.sumG / b.count,
          b: b.sumB / b.count,
        };
        const sat = colorSaturation(avg);
        return {
          rgb: avg,
          score: b.count * (0.6 + sat * 1.8),
        };
      })
      .sort((a, b) => b.score - a.score);

    const primaryRgb = clusters[0].rgb;
    const secondaryRgb = clusters[1]?.rgb ?? primaryRgb;
    const accentRgb = clusters[2]?.rgb ?? secondaryRgb;

    const darkSurface = darkenForBackground(primaryRgb, 0.032);
    const darkDominant = darkenForBackground(primaryRgb, 0.095);
    const midSecondary = darkenForBackground(secondaryRgb, 0.14);
    const brightAccent = brightenAccent(accentRgb, 0.28);

    const surfaceHex = rgbToHex(darkSurface);
    const { textPrimary, textMuted } = getAccessibleTextColors(surfaceHex);

    return {
      dominant: rgbToHex(darkDominant),
      secondary: rgbToHex(midSecondary),
      accent: rgbToHex(brightAccent),
      surface: surfaceHex,
      textPrimary,
      textMuted,
    };
  } catch {
    return fallback;
  }
}

/**
 * Extract 3–5 dominant colors client-side using canvas pixel quantization,
 * returning an accessible dark palette for the Now Playing experience.
 */
export async function extractPaletteFromImage(
  imageUrl: string,
  fallback: ColorPalette = DEFAULT_AURA_PALETTE
): Promise<ColorPalette> {
  if (typeof window === 'undefined' || !imageUrl) {
    return fallback;
  }

  // 1. Try direct CORS-enabled load first (works on static Vercel if CDN allows CORS)
  const directImg = await loadImageForCanvas(imageUrl, true);
  if (directImg) {
    const palette = quantizeImageToPalette(directImg, fallback);
    if (palette !== fallback) return palette;
  }

  // 2. If Jamendo CDN blocks CORS in dev, try local dev artwork proxy
  try {
    const parsed = new URL(imageUrl);
    if (isJamendoHost(parsed.hostname)) {
      const proxiedImg = await loadImageForCanvas(
        `/api/artwork-proxy?url=${encodeURIComponent(imageUrl)}`,
        false
      );
      if (proxiedImg) {
        return quantizeImageToPalette(proxiedImg, fallback);
      }
    }
  } catch {
    // Non-URL string
  }

  return fallback;
}

export function buildNowPlayingGradient(palette: ColorPalette): string {
  return [
    `radial-gradient(circle at 22% 18%, ${palette.accent}42 0%, transparent 52%)`,
    `radial-gradient(circle at 80% 78%, ${palette.secondary}55 0%, transparent 55%)`,
    `linear-gradient(155deg, ${palette.dominant} 0%, ${palette.surface} 62%, #050208 100%)`,
  ].join(', ');
}
