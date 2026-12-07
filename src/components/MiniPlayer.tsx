import {
  Heart,
  ListMusic,
  Maximize2,
  Pause,
  Play,
  SkipBack,
  SkipForward,
} from 'lucide-react';
import { useLocation, useNavigate } from 'react-router-dom';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatArtists } from '../utils/format';
import { AudioVisualizer } from './AudioVisualizer';
import { ProgressBar } from './ProgressBar';
import { SourceBadge } from './SourceBadge';
import { VolumeControl } from './VolumeControl';

export function MiniPlayer() {
  const location = useLocation();
  const navigate = useNavigate();

  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const currentTimeSec = usePlayerStore((s) => s.currentTimeSec);
  const durationSec = usePlayerStore((s) => s.durationSec);
  const volume = usePlayerStore((s) => s.volume);
  const isMuted = usePlayerStore((s) => s.isMuted);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);

  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const nextTrack = usePlayerStore((s) => s.nextTrack);
  const prevTrack = usePlayerStore((s) => s.prevTrack);
  const seekTo = usePlayerStore((s) => s.seekTo);
  const setVolume = usePlayerStore((s) => s.setVolume);
  const toggleMute = usePlayerStore((s) => s.toggleMute);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);

  // Hide mini-player when already on full-screen Now Playing view
  if (!currentTrack || location.pathname === '/now-playing') {
    return null;
  }

  const isLiked = likedIds.includes(currentTrack.id);

  return (
    <div
      role="region"
      aria-label="Mini player"
      className="fixed bottom-[68px] left-3 right-3 z-30 md:bottom-4 md:left-[264px] md:right-6"
    >
      <div className="aura-glass mx-auto max-w-6xl rounded-[22px] px-3.5 py-2.5 sm:px-5">
        {/* Mobile thin top progress bar */}
        <div className="mb-1.5 md:hidden">
          <ProgressBar
            currentTimeSec={currentTimeSec}
            durationSec={durationSec}
            onSeek={seekTo}
            showTimes={false}
            compact
          />
        </div>

        <div className="flex items-center justify-between gap-3">
          {/* Left: Artwork & Track Info */}
          <div className="flex min-w-0 flex-1 items-center gap-3">
            <button
              type="button"
              onClick={() => navigate('/now-playing')}
              aria-label="Open Now Playing screen"
              className="group relative h-12 w-12 shrink-0 overflow-hidden rounded-xl border border-white/10"
            >
              <img
                src={currentTrack.artworkUrl}
                alt={currentTrack.title}
                className="h-full w-full object-cover transition duration-300 group-hover:scale-105"
              />
              <span className="absolute inset-0 flex items-center justify-center bg-black/45 opacity-0 transition group-hover:opacity-100">
                <Maximize2 className="h-4 w-4 text-white" />
              </span>
            </button>

            <div
              className="min-w-0 flex-1 cursor-pointer"
              onClick={() => navigate('/now-playing')}
            >
              <div className="flex items-center gap-2">
                <p className="truncate text-sm font-semibold text-white">
                  {currentTrack.title}
                </p>
                {currentTrack.source !== 'local' && (
                  <SourceBadge source={currentTrack.source} compact />
                )}
              </div>
              <p className="truncate text-xs text-white/60">
                {formatArtists(currentTrack.artists)}
              </p>
            </div>

            <button
              type="button"
              onClick={() => toggleLike(currentTrack.id, currentTrack)}
              aria-label={isLiked ? 'Remove from Liked Songs' : 'Like track'}
              className={`hidden h-8 w-8 shrink-0 items-center justify-center rounded-full transition hover:bg-white/10 sm:flex ${
                isLiked ? 'text-fuchsia-400' : 'text-white/50 hover:text-white'
              }`}
            >
              <Heart className={`h-4 w-4 ${isLiked ? 'fill-fuchsia-400' : ''}`} />
            </button>
          </div>

          {/* Center: Controls & Progress */}
          <div className="flex flex-col items-center gap-1 md:flex-[1.35]">
            <div className="flex items-center gap-2 sm:gap-3">
              <button
                type="button"
                onClick={prevTrack}
                aria-label="Previous track"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <SkipBack className="h-4 w-4" />
              </button>

              <button
                type="button"
                onClick={togglePlay}
                aria-label={isPlaying ? 'Pause' : 'Play'}
                className="flex h-10 w-10 items-center justify-center rounded-full bg-white text-[#08030F] shadow-[0_6px_22px_rgba(168,85,247,0.45)] transition hover:scale-105"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 fill-current" />
                ) : (
                  <Play className="ml-0.5 h-4 w-4 fill-current" />
                )}
              </button>

              <button
                type="button"
                onClick={nextTrack}
                aria-label="Next track"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/75 transition hover:bg-white/10 hover:text-white"
              >
                <SkipForward className="h-4 w-4" />
              </button>
            </div>

            <div className="hidden w-full max-w-md items-center gap-2.5 md:flex">
              <ProgressBar
                currentTimeSec={currentTimeSec}
                durationSec={durationSec}
                onSeek={seekTo}
                compact
              />
            </div>
          </div>

          {/* Right: Visualizer, Volume, Queue, Expand */}
          <div className="hidden flex-1 items-center justify-end gap-3 md:flex">
            <AudioVisualizer isPlaying={isPlaying} className="h-5" />
            <VolumeControl
              volume={volume}
              isMuted={isMuted}
              onVolumeChange={setVolume}
              onToggleMute={toggleMute}
            />
            <button
              type="button"
              onClick={() => setQueueOpen(!isQueueOpen)}
              aria-label="Toggle queue drawer"
              className={`flex h-9 w-9 items-center justify-center rounded-full transition ${
                isQueueOpen
                  ? 'bg-purple-500/25 text-purple-200'
                  : 'text-white/65 hover:bg-white/10 hover:text-white'
              }`}
            >
              <ListMusic className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => navigate('/now-playing')}
              aria-label="Expand Now Playing"
              className="flex h-9 w-9 items-center justify-center rounded-full text-white/65 transition hover:bg-white/10 hover:text-white"
            >
              <Maximize2 className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
