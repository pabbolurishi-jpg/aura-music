import { useEffect } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';

/**
 * Global keyboard shortcuts:
 * - Space: Play / Pause
 * - ArrowLeft / ArrowRight: Seek -5s / +5s
 * - N / P: Next / Previous track
 */
export function useKeyboardShortcuts() {
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      const target = e.target as HTMLElement | null;
      const tag = target?.tagName?.toLowerCase();
      if (
        tag === 'input' ||
        tag === 'textarea' ||
        tag === 'select' ||
        target?.isContentEditable
      ) {
        return;
      }

      const store = usePlayerStore.getState();

      if (e.code === 'Space') {
        e.preventDefault();
        store.togglePlay();
      } else if (e.code === 'ArrowRight') {
        e.preventDefault();
        store.seekTo(store.currentTimeSec + 5);
      } else if (e.code === 'ArrowLeft') {
        e.preventDefault();
        store.seekTo(store.currentTimeSec - 5);
      } else if (e.key === 'n' || e.key === 'N') {
        e.preventDefault();
        store.nextTrack();
      } else if (e.key === 'p' || e.key === 'P') {
        e.preventDefault();
        store.prevTrack();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, []);
}
