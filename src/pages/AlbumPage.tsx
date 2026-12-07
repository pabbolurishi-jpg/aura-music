import { ArrowLeft, Calendar, ExternalLink, Play, Shuffle } from 'lucide-react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { JamendoSetupBanner } from '../components/JamendoSetupBanner';
import { TrackRowSkeleton } from '../components/Skeletons';
import { SourceBadge } from '../components/SourceBadge';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { AnimatedList } from '../components/reactbits/AnimatedList';
import { BlurText } from '../components/reactbits/BlurText';
import { useJamendoQuery } from '../hooks/useJamendoQuery';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatDurationMs } from '../utils/format';
import { fetchJamendoAlbum } from '../utils/jamendoApi';

export function AlbumPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const playTrack = usePlayerStore((s) => s.playTrack);
  const shuffle = usePlayerStore((s) => s.shuffle);
  const toggleShuffle = usePlayerStore((s) => s.toggleShuffle);

  const { data, loading } = useJamendoQuery(
    `album:${id ?? ''}`,
    () => fetchJamendoAlbum(id ?? ''),
    Boolean(id)
  );

  const album = data?.album ?? null;
  const tracks = data?.tracks ?? [];
  const totalMs = tracks.reduce((acc, t) => acc + t.durationMs, 0);

  const handlePlayAlbum = () => {
    if (tracks.length === 0) return;
    playTrack(tracks[0], tracks);
  };

  const handleShuffleAlbum = () => {
    if (tracks.length === 0) return;
    if (!shuffle) toggleShuffle();
    const randomTrack = tracks[Math.floor(Math.random() * tracks.length)];
    playTrack(randomTrack, tracks);
  };

  return (
    <div className="space-y-8">
      <button
        type="button"
        onClick={() => navigate(-1)}
        className="inline-flex items-center gap-2 text-xs font-medium text-white/60 transition hover:text-white"
      >
        <ArrowLeft className="h-3.5 w-3.5" />
        Back
      </button>

      {data?.missingClientId ? (
        <JamendoSetupBanner />
      ) : loading ? (
        <TrackRowSkeleton count={8} />
      ) : !album ? (
        <div className="aura-glass rounded-[24px] p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-white">Album not found</h1>
          <p className="mt-2 text-sm text-white/60">
            {data?.error || 'This Jamendo album could not be loaded.'}
          </p>
          <Link
            to="/search"
            className="mt-5 inline-block rounded-full bg-purple-500 px-5 py-2 text-xs font-semibold text-white"
          >
            Back to Search
          </Link>
        </div>
      ) : (
        <>
          <AnimatedContent distance={18}>
            <header className="aura-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8">
              <img
                src={album.artworkUrl}
                alt=""
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 h-full w-full scale-125 object-cover opacity-25 blur-3xl"
              />
              <div
                aria-hidden="true"
                className="pointer-events-none absolute inset-0 bg-gradient-to-r from-[#050208]/85 via-[#120A1C]/65 to-transparent"
              />

              <div className="relative z-10 flex flex-col gap-6 sm:flex-row sm:items-end">
                <img
                  src={album.artworkUrl}
                  alt={album.title}
                  className="h-40 w-40 shrink-0 rounded-[22px] border border-white/15 object-cover shadow-2xl sm:h-48 sm:w-48"
                />
                <div className="flex-1 space-y-2.5">
                  <div className="flex flex-wrap items-center gap-2">
                    <SourceBadge source="jamendo" />
                    <span className="rounded-full border border-white/15 bg-white/[0.06] px-3 py-0.5 text-[11px] font-medium text-white/80">
                      Album
                    </span>
                    {album.releaseDate && (
                      <span className="inline-flex items-center gap-1 text-xs text-white/60">
                        <Calendar className="h-3 w-3" />
                        {album.releaseDate}
                      </span>
                    )}
                  </div>

                  <BlurText
                    text={album.title}
                    className="font-display text-3xl font-bold text-white sm:text-5xl"
                  />

                  <p className="text-sm font-medium text-purple-200/85">
                    {album.artistName} · {tracks.length} tracks · {formatDurationMs(totalMs)}
                  </p>

                  <div className="flex flex-wrap items-center gap-3 pt-2">
                    <button
                      type="button"
                      onClick={handlePlayAlbum}
                      disabled={tracks.length === 0}
                      className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white shadow-[0_10px_28px_rgba(168,85,247,0.45)] transition hover:scale-[1.02] disabled:opacity-50"
                    >
                      <Play className="h-4 w-4 fill-white" />
                      Play album
                    </button>

                    <button
                      type="button"
                      onClick={handleShuffleAlbum}
                      disabled={tracks.length === 0}
                      className="inline-flex items-center gap-2 rounded-full border border-white/15 bg-white/[0.06] px-5 py-2.5 text-sm font-medium text-white/85 transition hover:bg-white/10 disabled:opacity-50"
                    >
                      <Shuffle className="h-4 w-4" />
                      Shuffle
                    </button>

                    {album.shareUrl && (
                      <a
                        href={album.shareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
                      >
                        Open on Jamendo
                        <ExternalLink className="h-3.5 w-3.5" />
                      </a>
                    )}
                  </div>
                </div>
              </div>
            </header>
          </AnimatedContent>

          <section aria-label={`${album.title} tracks`}>
            {tracks.length === 0 ? (
              <div className="aura-glass-soft rounded-[22px] p-10 text-center text-sm text-white/60">
                No playable tracks found in this album.
              </div>
            ) : (
              <AnimatedList
                items={tracks}
                keyExtractor={(t) => t.id}
                renderItem={(track, idx) => (
                  <TrackRow track={track} index={idx} queueContext={tracks} />
                )}
              />
            )}
          </section>
        </>
      )}
    </div>
  );
}
