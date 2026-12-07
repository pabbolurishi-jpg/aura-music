import { ListMusic, Trash2 } from 'lucide-react';
import { TrackRow } from '../components/TrackRow';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { usePlayerStore } from '../store/usePlayerStore';

export function QueuePage() {
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const queue = usePlayerStore((s) => s.queue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
              Playback Order
            </p>
            <BlurText
              text="Queue & Up Next"
              className="font-display text-3xl font-bold text-white sm:text-4xl"
            />
          </div>

          {queue.length > 0 && (
            <button
              type="button"
              onClick={clearQueue}
              className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/70 transition hover:border-rose-400/40 hover:text-rose-300"
            >
              <Trash2 className="h-3.5 w-3.5" />
              Clear queue
            </button>
          )}
        </div>
      </AnimatedContent>

      {currentTrack && (
        <section className="space-y-3">
          <h2 className="text-xs font-semibold uppercase tracking-widest text-purple-300/80">
            Now Playing
          </h2>
          <TrackRow track={currentTrack} />
        </section>
      )}

      <section className="space-y-3">
        <h2 className="flex items-center gap-2 text-xs font-semibold uppercase tracking-widest text-white/55">
          <ListMusic className="h-3.5 w-3.5 text-purple-300" />
          Up Next ({queue.length})
        </h2>

        {queue.length === 0 ? (
          <div className="aura-glass-soft rounded-[24px] p-10 text-center text-sm text-white/60">
            No upcoming tracks queued. Use “Add to queue” on any track to line it up here.
          </div>
        ) : (
          <div className="space-y-1.5">
            {queue.map((track, idx) => (
              <TrackRow key={track.id} track={track} index={idx} />
            ))}
          </div>
        )}
      </section>
    </div>
  );
}
