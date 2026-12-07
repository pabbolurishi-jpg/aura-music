import { AnimatePresence, motion } from 'framer-motion';
import { ListMusic, Trash2, X } from 'lucide-react';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatArtists, formatDurationMs } from '../utils/format';
import { AudioVisualizer } from './AudioVisualizer';

export function QueueDrawer() {
  const isQueueOpen = usePlayerStore((s) => s.isQueueOpen);
  const setQueueOpen = usePlayerStore((s) => s.setQueueOpen);
  const currentTrack = usePlayerStore((s) => s.currentTrack);
  const isPlaying = usePlayerStore((s) => s.isPlaying);
  const queue = usePlayerStore((s) => s.queue);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const removeFromQueue = usePlayerStore((s) => s.removeFromQueue);
  const clearQueue = usePlayerStore((s) => s.clearQueue);

  return (
    <AnimatePresence>
      {isQueueOpen && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setQueueOpen(false)}
            className="fixed inset-0 z-40 bg-black/55 backdrop-blur-sm"
          />

          <motion.aside
            role="dialog"
            aria-label="Playback Queue"
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', stiffness: 320, damping: 32 }}
            className="aura-glass fixed bottom-0 right-0 top-0 z-50 flex w-full max-w-md flex-col border-l border-white/10 bg-[#0A0612]/90 p-6"
          >
            <div className="flex items-center justify-between pb-4">
              <div className="flex items-center gap-2.5">
                <ListMusic className="h-5 w-5 text-purple-400" />
                <h2 className="font-display text-lg font-semibold text-white">Queue</h2>
              </div>
              <button
                type="button"
                onClick={() => setQueueOpen(false)}
                aria-label="Close queue drawer"
                className="flex h-8 w-8 items-center justify-center rounded-full text-white/60 transition hover:bg-white/10 hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="flex-1 space-y-6 overflow-y-auto pr-1">
              {/* Now Playing */}
              {currentTrack && (
                <div>
                  <p className="mb-2.5 text-[11px] font-semibold uppercase tracking-widest text-purple-300/75">
                    Now Playing
                  </p>
                  <div className="flex items-center gap-3 rounded-2xl border border-purple-400/25 bg-purple-500/12 p-3">
                    <img
                      src={currentTrack.artworkUrl}
                      alt={currentTrack.title}
                      className="h-12 w-12 rounded-xl object-cover"
                    />
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-sm font-semibold text-white">
                        {currentTrack.title}
                      </p>
                      <p className="truncate text-xs text-white/60">
                        {formatArtists(currentTrack.artists)}
                      </p>
                    </div>
                    <AudioVisualizer isPlaying={isPlaying} bars={4} className="h-4" />
                  </div>
                </div>
              )}

              {/* Up Next */}
              <div>
                <div className="mb-2.5 flex items-center justify-between">
                  <p className="text-[11px] font-semibold uppercase tracking-widest text-white/50">
                    Up Next ({queue.length})
                  </p>
                  {queue.length > 0 && (
                    <button
                      type="button"
                      onClick={clearQueue}
                      className="inline-flex items-center gap-1 text-xs text-white/50 transition hover:text-rose-300"
                    >
                      <Trash2 className="h-3 w-3" />
                      Clear
                    </button>
                  )}
                </div>

                {queue.length === 0 ? (
                  <div className="rounded-2xl border border-dashed border-white/10 p-6 text-center text-xs text-white/45">
                    Your queue is empty. Add tracks from any mood or search result.
                  </div>
                ) : (
                  <div className="space-y-1.5">
                    {queue.map((track) => (
                      <div
                        key={track.id}
                        className="group flex items-center gap-3 rounded-xl px-2.5 py-2 transition hover:bg-white/[0.06]"
                      >
                        <button
                          type="button"
                          onClick={() => playTrack(track)}
                          className="flex min-w-0 flex-1 items-center gap-3 text-left"
                        >
                          <img
                            src={track.artworkUrl}
                            alt={track.title}
                            className="h-10 w-10 rounded-lg object-cover"
                          />
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-sm font-medium text-white">
                              {track.title}
                            </p>
                            <p className="truncate text-xs text-white/50">
                              {formatArtists(track.artists)}
                            </p>
                          </div>
                        </button>
                        <span className="text-xs tabular-nums text-white/40">
                          {formatDurationMs(track.durationMs)}
                        </span>
                        <button
                          type="button"
                          onClick={() => removeFromQueue(track.id)}
                          aria-label={`Remove ${track.title} from queue`}
                          className="rounded-full p-1 text-white/35 opacity-0 transition hover:bg-white/10 hover:text-rose-300 group-hover:opacity-100"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  );
}
