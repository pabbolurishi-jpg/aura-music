import { useEffect, useState } from 'react';
import type { ColorPalette, Track } from '../types/music';
import { DEFAULT_AURA_PALETTE, extractPaletteFromImage } from '../utils/colorExtractor';

/**
 * Extracts a dark, accessible palette from the currently playing track's artwork.
 * Only used by the Now Playing experience; the Home background stays constant black-purple.
 */
export function useDynamicPalette(track: Track | null): ColorPalette {
  const [palette, setPalette] = useState<ColorPalette>(
    track?.palette ?? DEFAULT_AURA_PALETTE
  );

  useEffect(() => {
    if (!track) {
      setPalette(DEFAULT_AURA_PALETTE);
      return;
    }

    let cancelled = false;
    // Immediately apply track's precomputed palette if available, then refine from pixels
    setPalette(track.palette ?? DEFAULT_AURA_PALETTE);

    extractPaletteFromImage(track.artworkUrl, track.palette ?? DEFAULT_AURA_PALETTE).then(
      (extracted) => {
        if (!cancelled) {
          setPalette(extracted);
        }
      }
    );

    return () => {
      cancelled = true;
    };
  }, [track]);

  return palette;
}
