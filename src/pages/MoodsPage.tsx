import { MoodCard } from '../components/MoodCard';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { MOOD_LIST } from '../data/collections';

export function MoodsPage() {
  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
            Mood Library
          </p>
          <BlurText
            text="Soundscapes for every feeling"
            className="font-display text-3xl font-bold text-white sm:text-4xl"
          />
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            Select a mood to launch a curated collection. When live Spotify or YouTube keys are configured, each collection dynamically mixes fresh official tracks.
          </p>
        </div>
      </AnimatedContent>

      <AnimatedContent delay={0.08}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {MOOD_LIST.map((mood) => (
            <MoodCard key={mood.id} collection={mood} />
          ))}
        </div>
      </AnimatedContent>
    </div>
  );
}
