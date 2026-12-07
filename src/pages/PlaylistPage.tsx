import { ArrowLeft, ExternalLink, ListMusic, Play } from 'lucide-react';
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
import { fetchJamendoPlaylist } from '../utils/jamendoApi';

export function PlaylistPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const playTrack = usePlayerStore((s) => s.playTrack);

  const { data, loading } = useJamendoQuery(
    `playlist:${id ?? ''}`,
    () => fetchJamendoPlaylist(id ?? ''),
    Boolean(id)
  );

  const playlist = data?.playlist ?? null;
  const tracks = data?.tracks ?? [];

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
      ) : !playlist ? (
        <div className="aura-glass rounded-[24px] p-10 text-center">
          <h1 className="font-display text-2xl font-bold text-white">Playlist not found</h1>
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
            <header className="aura-glass flex flex-col justify-between gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
              <div className="flex items-center gap-5">
                <div className="flex h-24 w-24 shrink-0 items-center justify-center overflow-hidden rounded-[22px] border border-white/15 bg-purple-950/60">
                  {playlist.artworkUrl ? (
                    <img
                      src={playlist.artworkUrl}
                      alt={playlist.name}
                      className="h-full w-full object-cover"
                    />
                  ) : (
                    <ListMusic className="h-10 w-10 text-purple-300" />
                  )}
                </div>
                <div className="space-y-1.5">
                  <div className="flex items-center gap-2">
                    <SourceBadge source="jamendo" />
                    <span className="text-xs text-white/60">
                      {playlist.userName ? `Curated by ${playlist.userName}` : 'Jamendo Playlist'}
                    </span>
                  </div>
                  <BlurText
                    text={playlist.name}
                    className="font-display text-3xl font-bold text-white sm:text-4xl"
                  />
                  <p className="text-xs text-white/55">{tracks.length} tracks</p>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-3">
                {tracks.length > 0 && (
                  <button
                    type="button"
                    onClick={() => playTrack(tracks[0], tracks)}
                    className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-6 py-2.5 text-sm font-semibold text-white shadow-lg transition hover:scale-[1.02]"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Play playlist
                  </button>
                )}
                {playlist.shareUrl && (
                  <a
                    href={playlist.shareUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.04] px-4 py-2.5 text-xs font-medium text-white/75 transition hover:bg-white/10"
                  >
                    Open on Jamendo
                    <ExternalLink className="h-3.5 w-3.5" />
                  </a>
                )}
              </div>
            </header>
          </AnimatedContent>

          <section>
            {tracks.length === 0 ? (
              <div className="aura-glass-soft rounded-[22px] p-10 text-center text-sm text-white/60">
                This playlist has no playable tracks.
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
