import { ExternalLink, Heart, ListPlus, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../types/music';
import { generateArtworkDataUrl } from '../utils/artworkGenerator';
import { formatArtists, formatDurationMs } from '../utils/format';
import { AudioVisualizer } from './AudioVisualizer';

interface TrackRowProps {
  track: Track;
  index?: number;
  queueContext?: Track[];
  showTags?: boolean;
}

export function TrackRow({
  track,
  index,
  queueContext,
  showTags = true,
}: TrackRowProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);
  const addToQueue = usePlayerStore((s) => s.addToQueue);

  const [imgFailed, setImgFailed] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isActivePlaying = isCurrent && isPlaying;
  const isLiked = likedIds.includes(track.id);

  const fallbackArt = generateArtworkDataUrl(track.id, '#2E1065', '#7C3AED', '#E879F9');
  const artworkSrc = imgFailed || !track.artworkUrl ? fallbackArt : track.artworkUrl;

  const handlePlay = () => {
    if (isCurrent) {
      togglePlay();
    } else {
      playTrack(track, queueContext);
    }
  };

  const displayTags =
    track.tags && track.tags.length > 0
      ? track.tags.slice(0, 2)
      : track.moodTags.slice(0, 2);

  return (
    <div
      className={`group flex items-center gap-3.5 rounded-[18px] border px-3.5 py-2.5 transition-all duration-200 ${
        isCurrent
          ? 'border-purple-400/30 bg-purple-500/12 shadow-[0_8px_28px_-10px_rgba(168,85,247,0.45)]'
          : 'border-transparent bg-white/[0.025] hover:border-white/[0.08] hover:bg-white/[0.055]'
      }`}
    >
      {/* Artwork / Play button */}
      <button
        type="button"
        onClick={handlePlay}
        aria-label={isActivePlaying ? `Pause ${track.title}` : `Play ${track.title}`}
        className="relative flex h-11 w-11 shrink-0 items-center justify-center overflow-hidden rounded-xl bg-[#120A1C]"
      >
        <img
          src={artworkSrc}
          alt={`${track.title} artwork`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className={`h-full w-full object-cover transition duration-300 ${
            isCurrent ? 'brightness-75 scale-105' : 'group-hover:brightness-75 group-hover:scale-105'
          }`}
        />
        <span
          className={`absolute inset-0 flex items-center justify-center bg-black/35 transition-opacity ${
            isCurrent ? 'opacity-100' : 'opacity-0 group-hover:opacity-100'
          }`}
        >
          {isActivePlaying ? (
            <Pause className="h-4 w-4 fill-white text-white" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-white text-white" />
          )}
        </span>
      </button>

      {/* Optional track number on desktop */}
      {typeof index === 'number' && (
        <span className="hidden w-5 text-center text-xs font-medium tabular-nums text-white/35 md:inline-block">
          {isActivePlaying ? (
            <AudioVisualizer isPlaying bars={3} className="mx-auto justify-center" />
          ) : (
            index + 1
          )}
        </span>
      )}

      {/* Title, Artist & Album Link */}
      <div className="min-w-0 flex-1">
        <button
          type="button"
          onClick={handlePlay}
          className="block w-full truncate text-left text-sm font-medium transition hover:text-purple-200"
        >
          <span className={isCurrent ? 'text-purple-200' : 'text-white'}>
            {track.title}
          </span>
        </button>
        <div className="mt-0.5 flex items-center gap-1.5 truncate text-xs text-white/55">
          <span className="truncate">{formatArtists(track.artists)}</span>
          {track.album && (
            <>
              <span>·</span>
              {track.albumId ? (
                <Link
                  to={`/album/${track.albumId}`}
                  className="truncate transition hover:text-purple-300 hover:underline"
                >
                  {track.album}
                </Link>
              ) : (
                <span className="truncate">{track.album}</span>
              )}
            </>
          )}
        </div>
      </div>

      {/* Tags */}
      {showTags && displayTags.length > 0 && (
        <div className="hidden items-center gap-1.5 lg:flex">
          {displayTags.map((tag) => (
            <span
              key={tag}
              className="rounded-full border border-white/[0.07] bg-white/[0.04] px-2.5 py-0.5 text-[11px] capitalize text-white/60"
            >
              {tag}
            </span>
          ))}
        </div>
      )}

      {/* Actions */}
      <div className="flex items-center gap-1">
        {track.jamendoUrl && (
          <a
            href={track.jamendoUrl}
            target="_blank"
            rel="noreferrer"
            title="View on Jamendo"
            aria-label={`View ${track.title} on Jamendo`}
            className="hidden h-8 w-8 items-center justify-center rounded-full text-white/45 transition hover:bg-white/10 hover:text-white sm:flex"
          >
            <ExternalLink className="h-3.5 w-3.5" />
          </a>
        )}

        <button
          type="button"
          onClick={() => addToQueue(track)}
          title="Add to queue"
          aria-label={`Add ${track.title} to queue`}
          className="hidden h-8 w-8 items-center justify-center rounded-full text-white/45 opacity-0 transition hover:bg-white/10 hover:text-white group-hover:opacity-100 focus:opacity-100 sm:flex"
        >
          <ListPlus className="h-4 w-4" />
        </button>

        <button
          type="button"
          onClick={() => toggleLike(track.id, track)}
          aria-label={isLiked ? `Remove ${track.title} from Liked Songs` : `Like ${track.title}`}
          className={`flex h-8 w-8 items-center justify-center rounded-full transition hover:bg-white/10 ${
            isLiked ? 'text-fuchsia-400' : 'text-white/45 hover:text-white'
          }`}
        >
          <Heart className={`h-4 w-4 ${isLiked ? 'fill-fuchsia-400' : ''}`} />
        </button>

        <span className="ml-1 w-11 text-right text-xs font-medium tabular-nums text-white/45">
          {formatDurationMs(track.durationMs)}
        </span>
      </div>
    </div>
  );
}
