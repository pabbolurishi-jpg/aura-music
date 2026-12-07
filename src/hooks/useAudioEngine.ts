import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';
import { auraAudioEngine } from '../utils/synthAudioEngine';

/**
 * Connects global Zustand player state to the Web Audio synth / HTML5 audio engine,
 * handling progress ticks, track end transitions, volume sync, and audio error toasts.
 */
export function useAudioEngine() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const currentTimeSec = usePlayerStore((s) => s.currentTimeSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const lastTrackIdRef = useRef<string | null>(null);
  const lastSeekRef = useRef<number>(0);

  // Sync volume & mute
  useEffect(() => {
    auraAudioEngine.setVolume(volume, isMuted);
  }, [volume, isMuted]);

  // Start / pause audio when track or play state changes
  useEffect(() => {
    if (!currentTrack) {
      auraAudioEngine.pause();
      return;
    }

    const trackChanged = lastTrackIdRef.current !== currentTrack.id;
    lastTrackIdRef.current = currentTrack.id;

    // External YouTube embed handles its own audio inside ExternalEmbedPlayer
    if (currentTrack.source === 'youtube') {
      auraAudioEngine.pause();
      return;
    }

    if (!isPlaying) {
      auraAudioEngine.pause();
      return;
    }

    if (currentTrack.previewUrl) {
      void auraAudioEngine
        .playHtmlAudio(
          currentTrack.previewUrl,
          trackChanged ? 0 : currentTimeSec,
          () => nextTrack(),
          (errMsg) => {
            pushToast(`${errMsg}. Playing ambient fallback.`, 'info');
            if (currentTrack.synthProfile) {
              auraAudioEngine.startSynth(currentTrack.synthProfile);
            }
          }
        )
        .then((ok) => {
          if (!ok && currentTrack.synthProfile) {
            auraAudioEngine.startSynth(currentTrack.synthProfile);
          }
        });
      return;
    }

    if (currentTrack.source === 'spotify' && !currentTrack.previewUrl) {
      // Spotify tracks without a 30s preview URL use the official Spotify Embed inside Now Playing
      auraAudioEngine.pause();
      return;
    }

    if (currentTrack.synthProfile) {
      auraAudioEngine.startSynth(currentTrack.synthProfile);
    }

    return () => {
      if (trackChanged) {
        auraAudioEngine.pause();
      }
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [currentTrack?.id, isPlaying]);

  // Progress timer for smooth 60fps-friendly 250ms UI ticks
  useEffect(() => {
    if (!isPlaying || !currentTrack) return;

    const timer = window.setInterval(() => {
      const state = usePlayerStore.getState();
      if (!state.isPlaying) return;
      const nextSec = state.currentTimeSec + 0.25;
      if (nextSec >= state.durationSec) {
        state.nextTrack();
      } else {
        setProgress(nextSec);
      }
    }, 250);

    return () => window.clearInterval(timer);
  }, [isPlaying, currentTrack, setProgress, durationSec]);

  // Detect manual jump-seeks from store
  useEffect(() => {
    if (Math.abs(currentTimeSec - lastSeekRef.current) > 1.2) {
      auraAudioEngine.seekHtmlAudio(currentTimeSec);
    }
    lastSeekRef.current = currentTimeSec;
  }, [currentTimeSec]);
}
