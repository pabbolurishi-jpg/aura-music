import { AnimatePresence, motion } from 'framer-motion';
import {
  ChevronDown,
  ExternalLink,
  Heart,
  ListMusic,
  Loader2,
  Pause,
  Play,
  Repeat,
  Repeat1,
  Shuffle,
  SkipBack,
  SkipForward,
  Sparkles,
} from 'lucide-react';
import { Link, useNavigate } from 'react-router-dom';
import { useDynamicPalette } from '../hooks/useDynamicPalette';
import { usePlayerStore } from '../store/usePlayerStore';
import { buildNowPlayingGradient } from '../utils/colorExtractor';
import { formatArtists } from '../utils/format';
import { AudioVisualizer } from './AudioVisualizer';
import { ProgressBar } from './ProgressBar';
import { SourceBadge } from './SourceBadge';
import { VolumeControl } from './VolumeControl';

export function NowPlayingView() {
  const navigate = useNavigate();

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const isBuffering = usePlayerStore((s) => s.isBuffering);
  const currentTimeSec = usePlayerStore((s) => s.currentTimeSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const repeat = usePlayerStore((s) => s.repeat);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);
  const cycleRepeat = usePlayerStore((s) => s.cycleRepeat);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);

  const palette = useDynamicPalette(currentTrack);

  if (!currentTrack) {
    return (
      <div className="flex min-h-[75vh] flex-col items-center justify-center p-8 text-center">
        <p className="font-display text-2xl text-white">Nothing playing yet</p>
        <p className="mt-2 text-sm text-white/60">
          Choose a mood, work mode, or Jamendo track from Home to enter the Now Playing stage.
        </p>
        <button
          type="button"
          onClick={() => navigate('/')}
          className="mt-6 rounded-full bg-purple-500 px-6 py-2.5 text-sm font-semibold text-white transition hover:bg-purple-400"
        >
          Discover Music
        </button>
      </div>
    );
  }

  const isLiked = likedIds.includes(currentTrack.id);
  const dynamicBg = buildNowPlayingGradient(palette);
  const displayTags =
    currentTrack.tags && currentTrack.tags.length > 0
      ? currentTrack.tags.slice(0, 3)
      : currentTrack.moodTags.slice(0, 3);

  return (
    <div
      className={`relative min-h-screen overflow-hidden px-5 pb-24 pt-6 sm:px-10 md:pb-12 ${
        crossfadeEnabled ? 'transition-all duration-700 ease-out' : ''
      }`}
      style={{
        background: dynamicBg,
        color: palette.textPrimary,
      }}
    >
      {/* Blurred artwork atmospheric glow */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute -top-24 left-1/2 h-[520px] w-[520px] -translate-x-1/2 rounded-full opacity-35 blur-[110px] transition-all duration-700"
        style={{ backgroundColor: palette.accent }}
      />
      <div className="aura-grain pointer-events-none absolute inset-0" />

      {/* Top Header */}
      <div className="relative z-10 mx-auto flex max-w-5xl items-center justify-between">
        <button
          type="button"
          onClick={() => navigate(-1)}
          aria-label="Back"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition hover:bg-white/15"
        >
          <ChevronDown className="h-4 w-4" />
          Back
        </button>

        <div className="flex items-center gap-2 text-xs font-medium uppercase tracking-wider opacity-80">
          <Sparkles className="h-3.5 w-3.5" style={{ color: palette.accent }} />
          Now Playing
        </div>

        <button
          type="button"
          onClick={() => setQueueOpen(true)}
          aria-label="Open queue"
          className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-black/25 px-3.5 py-2 text-xs font-medium text-white/90 backdrop-blur-md transition hover:bg-white/15"
        >
          <ListMusic className="h-4 w-4" />
          Up Next
        </button>
      </div>

      {/* Main Immersive Stage */}
      <div className="relative z-10 mx-auto mt-10 grid max-w-5xl grid-cols-1 items-center gap-10 lg:grid-cols-12">
        {/* Artwork Card */}
        <div className="flex justify-center lg:col-span-6">
          <AnimatePresence mode="wait">
            <motion.div
              key={currentTrack.id}
              initial={{ opacity: 0, scale: 0.94, filter: 'blur(12px)' }}
              animate={{ opacity: 1, scale: 1, filter: 'blur(0px)' }}
              exit={{ opacity: 0, scale: 0.96, filter: 'blur(8px)' }}
              transition={{ duration: 0.55, ease: [0.22, 1, 0.36, 1] }}
              className="relative aspect-square w-full max-w-[390px] overflow-hidden rounded-[28px] border border-white/15 shadow-[0_32px_90px_-15px_rgba(0,0,0,0.85)]"
            >
              <img
                src={currentTrack.artworkUrl}
                alt={`${currentTrack.title} album cover`}
                className="h-full w-full object-cover"
              />
              <div className="pointer-events-none absolute inset-0 ring-1 ring-inset ring-white/15" />
            </motion.div>
          </AnimatePresence>
        </div>

        {/* Metadata & Controls */}
        <div className="flex flex-col lg:col-span-6">
          <div className="flex items-start justify-between gap-4">
            <div className="min-w-0 flex-1">
              <div className="mb-2 flex flex-wrap items-center gap-2">
                <SourceBadge source="jamendo" />
                {displayTags.map((m) => (
                  <span
                    key={m}
                    className="rounded-full border border-white/15 bg-white/[0.06] px-2.5 py-0.5 text-[11px] capitalize text-white/80"
                  >
                    {m}
                  </span>
                ))}
              </div>
              <h1 className="font-display text-3xl font-bold tracking-tight sm:text-4xl">
                {currentTrack.title}
              </h1>
              <p className="mt-1.5 text-base font-medium" style={{ color: palette.textMuted }}>
                {formatArtists(currentTrack.artists)}
                {currentTrack.album && (
                  <>
                    {' · '}
                    {currentTrack.albumId ? (
                      <Link
                        to={`/album/${currentTrack.albumId}`}
                        className="underline decoration-white/25 underline-offset-4 hover:text-white"
                      >
                        {currentTrack.album}
                      </Link>
                    ) : (
                      currentTrack.album
                    )}
                  </>
                )}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleLike(currentTrack.id, currentTrack)}
              aria-label={isLiked ? 'Unlike track' : 'Like track'}
              className={`mt-1 flex h-11 w-11 shrink-0 items-center justify-center rounded-full border border-white/15 bg-white/[0.06] backdrop-blur-md transition hover:scale-105 ${
                isLiked ? 'text-fuchsia-400' : 'text-white/75 hover:text-white'
              }`}
            >
              <Heart className={`h-5 w-5 ${isLiked ? 'fill-fuchsia-400' : ''}`} />
            </button>
          </div>

          {/* Progress Bar */}
          <div className="mt-8">
            <ProgressBar
              currentTimeSec={currentTimeSec}
              durationSec={durationSec}
              onSeek={seekTo}
              accentColor={palette.accent}
            />
          </div>

          {/* Playback Controls */}
          <div className="mt-5 flex items-center justify-between gap-4">
            <button
              type="button"
              onClick={toggleShuffle}
              aria-label="Toggle shuffle"
              aria-pressed={shuffle}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10 ${
                shuffle ? 'text-purple-300' : 'text-white/55'
              }`}
            >
              <Shuffle className="h-4 w-4" />
            </button>

            <div className="flex items-center gap-5">
              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.07] text-white transition hover:bg-white/15"
              >
                <SkipBack className="h-5 w-5" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-16 w-16 items-center justify-center rounded-full bg-white text-[#08030F] shadow-[0_12px_36px_rgba(0,0,0,0.45)] transition hover:scale-105"
              >
                {isBuffering && isPlaying ? (
                  <Loader2 className="h-6 w-6 animate-spin" />
                ) : isPlaying ? (
                  <Pause className="h-6 w-6 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-6 w-6 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                className="flex h-12 w-12 items-center justify-center rounded-full bg-white/[0.07] text-white transition hover:bg-white/15"
              >
                <SkipForward className="h-5 w-5" />
              </button>
            </div>

            <button
              type="button"
              onClick={cycleRepeat}
              aria-label={`Repeat mode: ${repeat}`}
              className={`flex h-10 w-10 items-center justify-center rounded-full transition hover:bg-white/10 ${
                repeat !== 'off' ? 'text-purple-300' : 'text-white/55'
              }`}
            >
              {repeat === 'one' ? (
                <Repeat1 className="h-4 w-4" />
              ) : (
                <Repeat className="h-4 w-4" />
              )}
            </button>
          </div>

          {/* Volume + Visualizer + Jamendo attribution */}
          <div className="mt-6 flex items-center justify-between rounded-2xl border border-white/10 bg-black/20 px-4 py-2.5 backdrop-blur-md">
            <VolumeControl
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={setVolume}
              onToggleMute={toggleMute}
            />
            <div className="flex items-center gap-3">
              <span className="text-[11px] uppercase tracking-wider text-white/60">
                {isBuffering && isPlaying ? 'Buffering…' : 'Open Stream'}
              </span>
              <AudioVisualizer
                isPlaying={isPlaying && !isBuffering}
                accentColor={palette.accent}
                bars={7}
                className="h-5"
              />
            </div>
          </div>

          {/* Jamendo Attribution Footer */}
          <div className="mt-5 flex flex-wrap items-center justify-between gap-2 text-xs text-white/65">
            <a
              href="https://www.jamendo.com"
              target="_blank"
              rel="noreferrer"
              className="hover:text-white"
            >
              Powered by Jamendo Open Music
            </a>
            {currentTrack.jamendoUrl && (
              <a
                href={currentTrack.jamendoUrl}
                target="_blank"
                rel="noreferrer"
                className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.06] px-3.5 py-1 text-[11px] font-medium text-white/85 transition hover:bg-white/15"
              >
                Track on Jamendo
                <ExternalLink className="h-3 w-3" />
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
