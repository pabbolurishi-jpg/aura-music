import { useEffect, useRef } from 'react';
import { usePlayerStore } from '../store/usePlayerStore';

/**
 * Connects global Zustand player state to an HTML5 <audio> element streaming
 * official Jamendo MP3 URLs directly, handling buffering, seek, volume, and errors.
 */
export function useAudioEngine() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const seekVersion = usePlayerStore((s) => s.seekVersion);
  const setProgress = usePlayerStore((s) => s.setProgress);
  const setIsPlaying = usePlayerStore((s) => s.setIsPlaying);
  const setIsBuffering = usePlayerStore((s) => s.setIsBuffering);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const pushToast = usePlayerStore((s) => s.pushToast);

  const audioRef = useRef<HTMLAudioElement | null>(null);
  const loadedTrackIdRef = useRef<string | null>(null);

  // Create persistent HTMLAudioElement once
  useEffect(() => {
    if (typeof window === 'undefined') return;
    const audio = new Audio();
    audio.preload = 'auto';
    audioRef.current = audio;

    const handleWaiting = () => setIsBuffering(true);
    const handlePlaying = () => setIsBuffering(false);
    const handleCanPlay = () => setIsBuffering(false);
    const handleTimeUpdate = () => {
      if (!Number.isNaN(audio.currentTime)) {
        const dur =
          Number.isFinite(audio.duration) && audio.duration > 0
            ? audio.duration
            : undefined;
        setProgress(audio.currentTime, dur);
      }
    };
    const handleLoadedMetadata = () => {
      if (Number.isFinite(audio.duration) && audio.duration > 0) {
        setProgress(audio.currentTime, audio.duration);
      }
    };
    const handleEnded = () => {
      nextTrack();
    };
    const handleError = () => {
      setIsBuffering(false);
      setIsPlaying(false);
      pushToast('Audio stream unavailable or unsupported format. Skipping or paused.', 'error');
    };

    audio.addEventListener('waiting', handleWaiting);
    audio.addEventListener('playing', handlePlaying);
    audio.addEventListener('canplay', handleCanPlay);
    audio.addEventListener('timeupdate', handleTimeUpdate);
    audio.addEventListener('loadedmetadata', handleLoadedMetadata);
    audio.addEventListener('ended', handleEnded);
    audio.addEventListener('error', handleError);

    return () => {
      audio.pause();
      audio.removeEventListener('waiting', handleWaiting);
      audio.removeEventListener('playing', handlePlaying);
      audio.removeEventListener('canplay', handleCanPlay);
      audio.removeEventListener('timeupdate', handleTimeUpdate);
      audio.removeEventListener('loadedmetadata', handleLoadedMetadata);
      audio.removeEventListener('ended', handleEnded);
      audio.removeEventListener('error', handleError);
      audio.src = '';
    };
  }, [nextTrack, pushToast, setIsBuffering, setIsPlaying, setProgress]);

  // Sync volume & mute
  useEffect(() => {
    if (!audioRef.current) return;
    audioRef.current.volume = Math.max(0, Math.min(1, volume));
    audioRef.current.muted = isMuted;
  }, [volume, isMuted]);

  // Load track URL & control play/pause
  useEffect(() => {
    const audio = audioRef.current;
    if (!audio) return;

    if (!currentTrack || !currentTrack.audioUrl) {
      audio.pause();
      loadedTrackIdRef.current = null;
      return;
    }

    if (loadedTrackIdRef.current !== currentTrack.id) {
      loadedTrackIdRef.current = currentTrack.id;
      audio.src = currentTrack.audioUrl;
      audio.currentTime = 0;
    }

    if (isPlaying) {
      setIsBuffering(true);
      const playPromise = audio.play();
      if (playPromise && typeof playPromise.catch === 'function') {
        playPromise.catch((err: unknown) => {
          setIsBuffering(false);
          // Browser autoplay block or stream failure
          const isAbort = err instanceof Error && err.name === 'AbortError';
          if (!isAbort) {
            setIsPlaying(false);
            pushToast('Tap play to start audio playback.', 'info');
          }
        });
      }
    } else {
      audio.pause();
      setIsBuffering(false);
    }
  }, [currentTrack, isPlaying, pushToast, setIsBuffering, setIsPlaying]);

  // Explicit user seek
  useEffect(() => {
    if (seekVersion === 0 || !audioRef.current) return;
    const targetSec = usePlayerStore.getState().currentTimeSec;
    try {
      audioRef.current.currentTime = Math.max(0, targetSec);
    } catch {
      // Ignore seek before metadata loaded
    }
  }, [seekVersion]);
}
