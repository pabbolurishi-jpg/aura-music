import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import type { PlayerState, RepeatMode, SourceFilter, ToastMessage, Track } from '../types/music';

const memoryFallback = new Map<string, string>();
const safeStorage: StateStorage = {
  getItem: (name) => {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.getItem === 'function') {
        return window.localStorage.getItem(name);
      }
    } catch {
      // Fallback to in-memory storage
    }
    return memoryFallback.get(name) ?? null;
  },
  setItem: (name, value) => {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.setItem === 'function') {
        window.localStorage.setItem(name, value);
        return;
      }
    } catch {
      // Fallback to in-memory storage
    }
    memoryFallback.set(name, value);
  },
  removeItem: (name) => {
    try {
      if (typeof window !== 'undefined' && typeof window.localStorage?.removeItem === 'function') {
        window.localStorage.removeItem(name);
        return;
      }
    } catch {
      // Fallback to in-memory storage
    }
    memoryFallback.delete(name);
  },
};

interface PlayerActions {
  playTrack: (track: Track, newQueue?: Track[]) => void;
  togglePlay: () => void;
  setIsPlaying: (playing: boolean) => void;
  setIsBuffering: (buffering: boolean) => void;
  nextTrack: () => void;
  prevTrack: () => void;
  seekTo: (seconds: number) => void;
  setProgress: (currentTimeSec: number, durationSec?: number) => void;
  setVolume: (volume: number) => void;
  toggleMute: () => void;
  toggleShuffle: () => void;
  cycleRepeat: () => void;
  toggleLike: (trackId: string, trackObj?: Track) => void;
  addToQueue: (track: Track) => void;
  removeFromQueue: (trackId: string) => void;
  clearQueue: () => void;
  setQueueOpen: (open: boolean) => void;
  setSourceFilter: (filter: SourceFilter) => void;
  addRecentSearch: (query: string) => void;
  clearRecentSearches: () => void;
  setCrossfadeEnabled: (enabled: boolean) => void;
  pushToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  seekVersion: number;
}

export type PlayerStore = PlayerState & PlayerActions;

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      currentTrack: null,
      queue: [],
      history: [],
      likedIds: [],
      recentSearches: ['ambient', 'chillout', 'electronic', 'lofi'],
      savedTracks: {},
      isPlaying: false,
      isBuffering: false,
      currentTimeSec: 0,
      durationSec: 0,
      volume: 0.78,
      isMuted: false,
      shuffle: false,
      repeat: 'off',
      isQueueOpen: false,
      sourceFilter: 'all',
      crossfadeEnabled: true,
      toasts: [],
      seekVersion: 0,

      playTrack: (track, newQueue) => {
        const state = get();
        const nextHistory = [
          track,
          ...state.history.filter((t) => t.id !== track.id),
        ].slice(0, 24);

        const nextSaved: Record<string, Track> = {
          ...state.savedTracks,
          [track.id]: track,
        };
        if (newQueue) {
          for (const qt of newQueue.slice(0, 30)) {
            nextSaved[qt.id] = qt;
          }
        }

        let nextQueue = state.queue;
        if (newQueue && newQueue.length > 0) {
          const idx = newQueue.findIndex((t) => t.id === track.id);
          nextQueue =
            idx >= 0
              ? [...newQueue.slice(idx + 1), ...newQueue.slice(0, idx)]
              : newQueue.filter((t) => t.id !== track.id);
        } else {
          nextQueue = state.queue.filter((t) => t.id !== track.id);
        }

        set({
          currentTrack: track,
          queue: nextQueue,
          history: nextHistory,
          savedTracks: nextSaved,
          isPlaying: true,
          isBuffering: true,
          currentTimeSec: 0,
          durationSec: Math.max(1, Math.round((track.durationMs || 180000) / 1000)),
        });
      },

      togglePlay: () => {
        const { currentTrack, queue, history, isPlaying } = get();
        if (!currentTrack) {
          const fallback = queue[0] || history[0];
          if (fallback) {
            get().playTrack(fallback, queue.length > 0 ? queue : history);
          }
          return;
        }
        set({ isPlaying: !isPlaying });
      },

      setIsPlaying: (playing) => set({ isPlaying: playing }),

      setIsBuffering: (buffering) => set({ isBuffering: buffering }),

      nextTrack: () => {
        const { currentTrack, queue, shuffle, repeat, history } = get();
        if (!currentTrack) return;

        if (repeat === 'one') {
          set((s) => ({
            currentTimeSec: 0,
            isPlaying: true,
            seekVersion: s.seekVersion + 1,
          }));
          return;
        }

        if (queue.length > 0) {
          const nextIdx = shuffle ? Math.floor(Math.random() * queue.length) : 0;
          const next = queue[nextIdx];
          const remaining = queue.filter((_, i) => i !== nextIdx);
          const updatedQueue =
            repeat === 'all' ? [...remaining, currentTrack] : remaining;
          const nextHistory = [
            next,
            ...history.filter((t) => t.id !== next.id),
          ].slice(0, 24);

          set({
            currentTrack: next,
            queue: updatedQueue,
            history: nextHistory,
            currentTimeSec: 0,
            durationSec: Math.max(1, Math.round((next.durationMs || 180000) / 1000)),
            isPlaying: true,
            isBuffering: true,
          });
          return;
        }

        if (repeat === 'all') {
          set((s) => ({
            currentTimeSec: 0,
            isPlaying: true,
            seekVersion: s.seekVersion + 1,
          }));
        } else {
          set({ isPlaying: false, currentTimeSec: 0 });
        }
      },

      prevTrack: () => {
        const { currentTimeSec, history, currentTrack, queue } = get();
        if (currentTimeSec > 4) {
          set((s) => ({ currentTimeSec: 0, seekVersion: s.seekVersion + 1 }));
          return;
        }
        if (history.length > 1) {
          const prev = history[1];
          const updatedQueue = currentTrack
            ? [currentTrack, ...queue.filter((t) => t.id !== currentTrack.id)]
            : queue;
          set({
            currentTrack: prev,
            queue: updatedQueue,
            history: history.slice(1),
            currentTimeSec: 0,
            durationSec: Math.max(1, Math.round((prev.durationMs || 180000) / 1000)),
            isPlaying: true,
            isBuffering: true,
          });
        } else {
          set((s) => ({ currentTimeSec: 0, seekVersion: s.seekVersion + 1 }));
        }
      },

      seekTo: (seconds) => {
        const { durationSec } = get();
        const clamped = Math.max(0, Math.min(durationSec, seconds));
        set((s) => ({ currentTimeSec: clamped, seekVersion: s.seekVersion + 1 }));
      },

      setProgress: (currentTimeSec, durationSec) =>
        set((state) => ({
          currentTimeSec,
          durationSec:
            durationSec && Number.isFinite(durationSec) && durationSec > 0
              ? durationSec
              : state.durationSec,
        })),

      setVolume: (volume) =>
        set({
          volume: Math.max(0, Math.min(1, volume)),
          isMuted: volume <= 0,
        }),

      toggleMute: () => set((s) => ({ isMuted: !s.isMuted })),

      toggleShuffle: () => set((s) => ({ shuffle: !s.shuffle })),

      cycleRepeat: () =>
        set((s) => {
          const order: RepeatMode[] = ['off', 'all', 'one'];
          const next = order[(order.indexOf(s.repeat) + 1) % order.length];
          return { repeat: next };
        }),

      toggleLike: (trackId, trackObj) => {
        const { likedIds, savedTracks } = get();
        const exists = likedIds.includes(trackId);
        const nextLiked = exists
          ? likedIds.filter((id) => id !== trackId)
          : [trackId, ...likedIds];
        const nextSaved = trackObj
          ? { ...savedTracks, [trackId]: trackObj }
          : savedTracks;
        set({ likedIds: nextLiked, savedTracks: nextSaved });
      },

      addToQueue: (track) => {
        const { queue, currentTrack, savedTracks } = get();
        if (currentTrack?.id === track.id || queue.some((t) => t.id === track.id)) {
          get().pushToast(`"${track.title}" is already in your queue`, 'info');
          return;
        }
        set({
          queue: [...queue, track],
          savedTracks: { ...savedTracks, [track.id]: track },
        });
        get().pushToast(`Added "${track.title}" to Up Next`, 'success');
      },

      removeFromQueue: (trackId) =>
        set((s) => ({ queue: s.queue.filter((t) => t.id !== trackId) })),

      clearQueue: () => set({ queue: [] }),

      setQueueOpen: (open) => set({ isQueueOpen: open }),

      setSourceFilter: (filter) => set({ sourceFilter: filter }),

      addRecentSearch: (query) => {
        const trimmed = query.trim();
        if (!trimmed) return;
        set((s) => ({
          recentSearches: [
            trimmed,
            ...s.recentSearches.filter((q) => q.toLowerCase() !== trimmed.toLowerCase()),
          ].slice(0, 8),
        }));
      },

      clearRecentSearches: () => set({ recentSearches: [] }),

      setCrossfadeEnabled: (enabled) => set({ crossfadeEnabled: enabled }),

      pushToast: (message, type = 'info') => {
        const id = `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
        set((s) => ({ toasts: [...s.toasts.slice(-2), { id, type, message }] }));
        if (typeof window !== 'undefined') {
          window.setTimeout(() => {
            get().dismissToast(id);
          }, 3600);
        }
      },

      dismissToast: (id) =>
        set((s) => ({ toasts: s.toasts.filter((t) => t.id !== id) })),
    }),
    {
      name: 'aura-music-jamendo-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        currentTrack: state.currentTrack,
        queue: state.queue.slice(0, 25),
        likedIds: state.likedIds,
        history: state.history.slice(0, 16),
        recentSearches: state.recentSearches,
        savedTracks: state.savedTracks,
        volume: state.volume,
        isMuted: state.isMuted,
        shuffle: state.shuffle,
        repeat: state.repeat,
        crossfadeEnabled: state.crossfadeEnabled,
      }),
    }
  )
);
