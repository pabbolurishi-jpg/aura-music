import { Heart, Play } from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { AnimatedList } from '../components/reactbits/AnimatedList';
import { BlurText } from '../components/reactbits/BlurText';
import { LOCAL_CATALOG } from '../data/catalog';
import { usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../types/music';

export function LikedPage() {
  const likedIds = usePlayerStore((s) => s.likedIds);
  const savedExternalTracks = usePlayerStore((s) => s.savedExternalTracks);
  const playTrack = usePlayerStore((s) => s.playTrack);

  const map = new Map<string, Track>();
  for (const t of LOCAL_CATALOG) map.set(t.id, t);
  for (const [id, t] of Object.entries(savedExternalTracks)) map.set(id, t);

  const likedTracks = likedIds
    .map((id) => map.get(id))
    .filter((t): t is Track => Boolean(t));

  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <header className="aura-glass flex flex-col justify-between gap-6 rounded-[28px] p-6 sm:flex-row sm:items-end sm:p-8">
          <div className="flex items-center gap-5">
            <div className="flex h-20 w-20 shrink-0 items-center justify-center rounded-[22px] bg-gradient-to-br from-purple-500 via-fuchsia-500 to-rose-500 shadow-[0_14px_34px_rgba(217,70,239,0.45)] sm:h-24 sm:w-24">
              <Heart className="h-10 w-10 fill-white text-white" />
            </div>
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.2em] text-purple-300/80">
                Collection
              </p>
              <BlurText
                text="Liked Songs"
                className="font-display text-3xl font-bold text-white sm:text-4xl"
              />
              <p className="mt-1 text-xs text-white/60">{likedTracks.length} saved tracks</p>
            </div>
          </div>

          {likedTracks.length > 0 && (
            <button
              type="button"
              onClick={() => playTrack(likedTracks[0], likedTracks)}
              className="inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-2.5 text-sm font-semibold text-[#08030F] transition hover:scale-[1.02]"
            >
              <Play className="h-4 w-4 fill-current" />
              Play all
            </button>
          )}
        </header>
      </AnimatedContent>

      {likedTracks.length === 0 ? (
        <div className="aura-glass-soft rounded-[24px] p-10 text-center text-sm text-white/60">
          You haven’t liked any songs yet. Tap the heart icon on any track to save it here.
        </div>
      ) : (
        <AnimatedList
          items={likedTracks}
          keyExtractor={(t) => t.id}
          renderItem={(track, idx) => (
            <TrackRow track={track} index={idx} queueContext={likedTracks} />
          )}
        />
      )}
    </div>
  );
}
