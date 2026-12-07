export function TrackRowSkeleton({ count = 6 }: { count?: number }) {
  return (
    <div className="space-y-2" aria-busy="true" aria-label="Loading tracks">
      {Array.from({ length: count }).map((_, idx) => (
        <div
          key={idx}
          className="flex items-center gap-4 rounded-2xl border border-white/[0.05] bg-white/[0.03] px-3.5 py-2.5 animate-pulse"
        >
          <div className="h-12 w-12 shrink-0 rounded-xl bg-white/10" />
          <div className="flex-1 space-y-2">
            <div className="h-3.5 w-2/5 rounded-full bg-white/10" />
            <div className="h-3 w-1/4 rounded-full bg-white/[0.06]" />
          </div>
          <div className="hidden h-3 w-12 rounded-full bg-white/10 sm:block" />
        </div>
      ))}
    </div>
  );
}
