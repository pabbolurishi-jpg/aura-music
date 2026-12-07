import { Heart, ListMusic, Play, Settings } from 'lucide-react';
import { useState } from 'react';
import { Link } from 'react-router-dom';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { LOCAL_CATALOG } from '../data/catalog';
import { usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../types/music';

type LibraryTab = 'liked' | 'queue';

export function LibraryPage() {
  const [tab, setTab] = useState<LibraryTab>('liked');
  const likedIds = usePlayerStore((s) => s.likedIds);
  const savedExternalTracks = usePlayerStore((s) => s.savedExternalTracks);
  const queue = usePlayerStore((s) => s.queue);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  const catalogMap = new Map<string, Track>();
  for (const t of LOCAL_CATALOG) catalogMap.set(t.id, t);
  for (const [id, t] of Object.entries(savedExternalTracks)) catalogMap.set(id, t);

  const likedTracks = likedIds
    .map((id) => catalogMap.get(id))
    .filter((t): t is Track => Boolean(t));

  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
              Personal Space
            </p>
            <BlurText
              text="Your Library"
              className="font-display text-3xl font-bold text-white sm:text-4xl"
            />
          </div>

          <Link
            to="/settings"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.05] px-4 py-2 text-xs font-medium text-white/75 transition hover:bg-white/10 hover:text-white"
          >
            <Settings className="h-3.5 w-3.5" />
            Settings
          </Link>
        </div>
      </AnimatedContent>

      {/* Tabs */}
      <div className="flex items-center gap-2">
        <button
          type="button"
          onClick={() => setTab('liked')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition ${
            tab === 'liked'
              ? 'bg-purple-500 text-white shadow-[0_6px_22px_rgba(168,85,247,0.4)]'
              : 'border border-white/10 bg-white/[0.04] text-white/65 hover:text-white'
          }`}
        >
          <Heart className="h-3.5 w-3.5" />
          Liked Songs ({likedTracks.length})
        </button>

        <button
          type="button"
          onClick={() => setTab('queue')}
          className={`inline-flex items-center gap-2 rounded-full px-5 py-2 text-xs font-semibold transition ${
            tab === 'queue'
              ? 'bg-purple-500 text-white shadow-[0_6px_22px_rgba(168,85,247,0.4)]'
              : 'border border-white/10 bg-white/[0.04] text-white/65 hover:text-white'
          }`}
        >
          <ListMusic className="h-3.5 w-3.5" />
          Queue ({queue.length})
        </button>
      </div>

      {tab === 'liked' ? (
        <section className="space-y-4">
          {likedTracks.length > 0 && (
            <button
              type="button"
              onClick={() => playTrack(likedTracks[0], likedTracks)}
              className="inline-flex items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-5 py-2.5 text-xs font-semibold text-white shadow-lg transition hover:scale-[1.02]"
            >
              <Play className="h-3.5 w-3.5 fill-white" />
              Play Liked Songs
            </button>
          )}

          {likedTracks.length === 0 ? (
            <div className="aura-glass-soft rounded-[24px] p-10 text-center text-sm text-white/60">
              Tap the heart icon on any song to save it to your Liked Songs.
            </div>
          ) : (
            <div className="space-y-1.5">
              {likedTracks.map((track, idx) => (
                <TrackRow
                  key={track.id}
                  track={track}
                  index={idx}
                  queueContext={likedTracks}
                />
              ))}
            </div>
          )}
        </section>
      ) : (
        <section className="space-y-4">
          {queue.length > 0 && (
            <div className="flex justify-end">
              <button
                type="button"
                onClick={clearQueue}
                className="text-xs text-white/55 hover:text-rose-300"
              >
                Clear Queue
              </button>
            </div>
          )}

          {queue.length === 0 ? (
            <div className="aura-glass-soft rounded-[24px] p-10 text-center text-sm text-white/60">
              Your Up Next queue is empty.
            </div>
          ) : (
            <div className="space-y-1.5">
              {queue.map((track, idx) => (
                <TrackRow key={track.id} track={track} index={idx} />
              ))}
            </div>
          )}
        </section>
      )}
    </div>
  );
}
