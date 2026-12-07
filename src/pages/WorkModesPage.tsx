import { MoodCard } from '../components/MoodCard';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { WORK_LIST } from '../data/collections';

export function WorkModesPage() {
  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
            Work-Mode Library
          </p>
          <BlurText
            text="Audio tuned to your focus"
            className="font-display text-3xl font-bold text-white sm:text-4xl"
          />
          <p className="mt-2 max-w-2xl text-sm text-white/60">
            From high-tempo Gym sprints to zero-distraction Coding and Deep Sleep textures — pick the mode that matches your cadence.
          </p>
        </div>
      </AnimatedContent>

      <AnimatedContent delay={0.08}>
        <div className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {WORK_LIST.map((work) => (
            <MoodCard key={work.id} collection={work} />
          ))}
        </div>
      </AnimatedContent>
    </div>
  );
}
