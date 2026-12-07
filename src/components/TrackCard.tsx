import { Heart, Pause, Play } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../types/music';
import { generateArtworkDataUrl } from '../utils/artworkGenerator';
import { formatArtists } from '../utils/format';

interface TrackCardProps {
  track: Track;
  queueContext?: Track[];
}

export function TrackCard({ track, queueContext }: TrackCardProps) {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const likedIds = usePlayerStore((s) => s.likedIds);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const togglePlay = usePlayerStore((s) => s.togglePlay);
  const toggleLike = usePlayerStore((s) => s.toggleLike);

  const [imgFailed, setImgFailed] = useState(false);

  const isCurrent = currentTrack?.id === track.id;
  const isActivePlaying = isCurrent && isPlaying;
  const isLiked = likedIds.includes(track.id);

  const fallbackArt = generateArtworkDataUrl(track.id, '#2E1065', '#7C3AED', '#E879F9');
  const artworkSrc = imgFailed || !track.artworkUrl ? fallbackArt : track.artworkUrl;

  const handlePlay = () => {
    if (isCurrent) togglePlay();
    else playTrack(track, queueContext);
  };

  return (
    <div className="aura-glass-soft group relative flex w-[184px] shrink-0 flex-col rounded-[22px] p-3 transition duration-300 hover:-translate-y-1 hover:border-purple-400/25 sm:w-[200px]">
      <div className="relative aspect-square w-full overflow-hidden rounded-[16px] bg-[#0A0612]">
        <img
          src={artworkSrc}
          alt={`${track.title} cover art`}
          loading="lazy"
          onError={() => setImgFailed(true)}
          className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
        />
        <div className="pointer-events-none absolute inset-0 bg-gradient-to-t from-black/55 via-transparent to-transparent opacity-60" />

        <button
          type="button"
          onClick={handlePlay}
          aria-label={isActivePlaying ? `Pause ${track.title}` : `Play ${track.title}`}
          className={`absolute bottom-2.5 right-2.5 flex h-10 w-10 items-center justify-center rounded-full bg-purple-500 text-white shadow-[0_8px_24px_rgba(168,85,247,0.6)] transition duration-200 hover:scale-105 hover:bg-purple-400 ${
            isCurrent
              ? 'opacity-100 translate-y-0'
              : 'opacity-0 translate-y-1 group-hover:opacity-100 group-hover:translate-y-0'
          }`}
        >
          {isActivePlaying ? (
            <Pause className="h-4 w-4 fill-white" />
          ) : (
            <Play className="ml-0.5 h-4 w-4 fill-white" />
          )}
        </button>
      </div>

      <div className="mt-3 flex items-start justify-between gap-2">
        <div className="min-w-0 flex-1">
          <button
            type="button"
            onClick={handlePlay}
            className={`block w-full truncate text-left text-sm font-semibold ${
              isCurrent ? 'text-purple-300' : 'text-white'
            }`}
          >
            {track.title}
          </button>
          <p className="mt-0.5 truncate text-xs text-white/55">
            {formatArtists(track.artists)}
          </p>
          {track.album && track.albumId && (
            <Link
              to={`/album/${track.albumId}`}
              className="mt-0.5 block truncate text-[11px] text-purple-300/70 transition hover:text-purple-200 hover:underline"
            >
              {track.album}
            </Link>
          )}
        </div>

        <button
          type="button"
          onClick={() => toggleLike(track.id, track)}
          aria-label={isLiked ? `Unlike ${track.title}` : `Like ${track.title}`}
          className={`mt-0.5 rounded-full p-1 transition hover:bg-white/10 ${
            isLiked ? 'text-fuchsia-400' : 'text-white/40 hover:text-white'
          }`}
        >
          <Heart className={`h-3.5 w-3.5 ${isLiked ? 'fill-fuchsia-400' : ''}`} />
        </button>
      </div>
    </div>
  );
}
