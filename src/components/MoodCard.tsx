import { ArrowUpRight } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { CollectionMeta } from '../types/music';
import { SpotlightCard } from './reactbits/SpotlightCard';

interface MoodCardProps {
  collection: CollectionMeta;
  compact?: boolean;
}

export function MoodCard({ collection, compact = false }: MoodCardProps) {
  const to =
    collection.kind === 'mood'
      ? `/moods/${collection.id}`
      : `/work/${collection.id}`;

  return (
    <Link
      to={to}
      className={`group block shrink-0 focus-visible:outline-none ${
        compact ? 'w-[205px] sm:w-[225px]' : 'w-full'
      }`}
    >
      <SpotlightCard
        spotlightColor={`${collection.accentFrom}38`}
        className="h-full transition duration-300 group-hover:-translate-y-1 group-hover:border-white/20"
      >
        <div className="relative flex h-full flex-col justify-between p-4">
          <div className="relative mb-3.5 h-32 w-full overflow-hidden rounded-[16px]">
            <img
              src={collection.artworkUrl}
              alt={`${collection.title} ${collection.kind} artwork`}
              loading="lazy"
              className="h-full w-full object-cover transition duration-500 group-hover:scale-105"
            />
            <div
              className="absolute inset-0 opacity-45 mix-blend-overlay"
              style={{
                background: `linear-gradient(135deg, ${collection.accentFrom}, ${collection.accentTo})`,
              }}
            />
            <span className="absolute right-2.5 top-2.5 flex h-7 w-7 items-center justify-center rounded-full border border-white/20 bg-black/40 text-white/80 backdrop-blur-md transition group-hover:bg-white group-hover:text-black">
              <ArrowUpRight className="h-3.5 w-3.5" />
            </span>
          </div>

          <div>
            <div className="flex items-center justify-between gap-2">
              <h3 className="font-display text-lg font-semibold text-white">
                {collection.title}
              </h3>
              <span className="rounded-full border border-white/10 bg-white/[0.05] px-2 py-0.5 text-[10px] font-medium uppercase tracking-wider text-purple-200/80">
                {collection.kind}
              </span>
            </div>
            <p className="mt-1 line-clamp-2 text-xs leading-relaxed text-white/60">
              {collection.subtitle}
            </p>
          </div>
        </div>
      </SpotlightCard>
    </Link>
  );
}
