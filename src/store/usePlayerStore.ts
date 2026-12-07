import { create } from 'zustand';
import { createJSONStorage, persist, type StateStorage } from 'zustand/middleware';
import { LOCAL_CATALOG } from '../data/catalog';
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
  setHighContrastLyrics: (enabled: boolean) => void;
  pushToast: (message: string, type?: ToastMessage['type']) => void;
  dismissToast: (id: string) => void;
  savedExternalTracks: Record<string, Track>;
}

export type PlayerStore = PlayerState & PlayerActions;

const initialHistory = LOCAL_CATALOG.slice(0, 6);

export const usePlayerStore = create<PlayerStore>()(
  persist(
    (set, get) => ({
      currentTrack: LOCAL_CATALOG[0],
      queue: LOCAL_CATALOG.slice(1, 9),
      history: initialHistory,
      likedIds: ['aura-01', 'aura-07', 'aura-19', 'aura-25'],
      recentSearches: ['Midnight Synth', 'Coding Flow', 'Velvet Horizon', 'Calm Piano'],
      savedExternalTracks: {},
      isPlaying: false,
      currentTimeSec: 0,
      durationSec: Math.round(LOCAL_CATALOG[0].durationMs / 1000),
      volume: 0.78,
      isMuted: false,
      shuffle: false,
      repeat: 'off',
      isQueueOpen: false,
      sourceFilter: 'all',
      crossfadeEnabled: true,
      highContrastLyrics: false,
      toasts: [],

      playTrack: (track, newQueue) => {
        const state = get();
        const nextHistory = [
          track,
          ...state.history.filter((t) => t.id !== track.id),
        ].slice(0, 24);

        const nextSaved =
          track.source !== 'local'
            ? { ...state.savedExternalTracks, [track.id]: track }
            : state.savedExternalTracks;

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
          savedExternalTracks: nextSaved,
          isPlaying: true,
          currentTimeSec: 0,
          durationSec: Math.max(1, Math.round((track.durationMs || 180000) / 1000)),
        });
      },

      togglePlay: () => {
        const { currentTrack, isPlaying } = get();
        if (!currentTrack) {
          get().playTrack(LOCAL_CATALOG[0], LOCAL_CATALOG);
          return;
        }
        set({ isPlaying: !isPlaying });
      },

      setIsPlaying: (playing) => set({ isPlaying: playing }),

      nextTrack: () => {
        const { currentTrack, queue, shuffle, repeat, history } = get();
        if (!currentTrack) return;

        if (repeat === 'one') {
          set({ currentTimeSec: 0, isPlaying: true });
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
          });
          return;
        }

        if (repeat === 'all') {
          set({ currentTimeSec: 0, isPlaying: true });
        } else {
          set({ isPlaying: false, currentTimeSec: 0 });
        }
      },

      prevTrack: () => {
        const { currentTimeSec, history, currentTrack, queue } = get();
        if (currentTimeSec > 4) {
          set({ currentTimeSec: 0 });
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
          });
        } else {
          set({ currentTimeSec: 0 });
        }
      },

      seekTo: (seconds) => {
        const { durationSec } = get();
        const clamped = Math.max(0, Math.min(durationSec, seconds));
        set({ currentTimeSec: clamped });
      },

      setProgress: (currentTimeSec, durationSec) =>
        set((state) => ({
          currentTimeSec,
          durationSec: durationSec ?? state.durationSec,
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
        const { likedIds, savedExternalTracks } = get();
        const exists = likedIds.includes(trackId);
        const nextLiked = exists
          ? likedIds.filter((id) => id !== trackId)
          : [trackId, ...likedIds];
        const nextSaved =
          trackObj && trackObj.source !== 'local'
            ? { ...savedExternalTracks, [trackId]: trackObj }
            : savedExternalTracks;
        set({ likedIds: nextLiked, savedExternalTracks: nextSaved });
      },

      addToQueue: (track) => {
        const { queue, currentTrack, savedExternalTracks } = get();
        if (currentTrack?.id === track.id || queue.some((t) => t.id === track.id)) {
          get().pushToast(`"${track.title}" is already in your queue`, 'info');
          return;
        }
        const nextSaved =
          track.source !== 'local'
            ? { ...savedExternalTracks, [track.id]: track }
            : savedExternalTracks;
        set({
          queue: [...queue, track],
          savedExternalTracks: nextSaved,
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

      setHighContrastLyrics: (enabled) => set({ highContrastLyrics: enabled }),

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
      name: 'aura-music-player-v1',
      storage: createJSONStorage(() => safeStorage),
      partialize: (state) => ({
        likedIds: state.likedIds,
        history: state.history.slice(0, 12),
        recentSearches: state.recentSearches,
        savedExternalTracks: state.savedExternalTracks,
        volume: state.volume,
        isMuted: state.isMuted,
        shuffle: state.shuffle,
        repeat: state.repeat,
        crossfadeEnabled: state.crossfadeEnabled,
        highContrastLyrics: state.highContrastLyrics,
      }),
    }
  )
);
