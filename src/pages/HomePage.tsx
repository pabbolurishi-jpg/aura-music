import { ChevronRight, Play, Sparkles } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { MoodCard } from '../components/MoodCard';
import { TrackCard } from '../components/TrackCard';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { ClickSpark } from '../components/reactbits/ClickSpark';
import { LOCAL_CATALOG } from '../data/catalog';
import { MOOD_LIST, WORK_LIST } from '../data/collections';
import { usePlayerStore } from '../store/usePlayerStore';
import { formatArtists, getTimeGreeting } from '../utils/format';

const HERO_MOODS = [MOOD_LIST[0], MOOD_LIST[1], MOOD_LIST[5], MOOD_LIST[3]];

export function HomePage() {
  const history = usePlayerStore((s) => s.history);
  const playTrack = usePlayerStore((s) => s.playTrack);
  const [heroIndex, setHeroIndex] = useState(0);

  useEffect(() => {
    const interval = window.setInterval(() => {
      setHeroIndex((prev) => (prev + 1) % HERO_MOODS.length);
    }, 6500);
    return () => window.clearInterval(interval);
  }, []);

  const activeHero = HERO_MOODS[heroIndex];
  const heroTracks = LOCAL_CATALOG.filter((t) =>
    t.moodTags.includes(activeHero.id as typeof t.moodTags[number])
  );
  const heroLeadTrack = heroTracks[0] ?? LOCAL_CATALOG[0];
  const premiumPicks = LOCAL_CATALOG.filter((t) => t.isPremiumPick);
  const recentlyPlayed = history.length > 0 ? history : LOCAL_CATALOG.slice(0, 6);

  return (
    <div className="space-y-11">
      {/* Greeting Header */}
      <AnimatedContent distance={16} duration={0.5}>
        <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
              AURA Listening Space
            </p>
            <BlurText
              text={getTimeGreeting()}
              className="font-display text-3xl font-bold text-white sm:text-5xl"
            />
          </div>
          <Link
            to="/search"
            className="inline-flex w-fit items-center gap-2 rounded-full border border-white/10 bg-white/[0.04] px-4 py-2 text-xs font-medium text-white/75 backdrop-blur-md transition hover:border-purple-400/35 hover:text-white"
          >
            <Sparkles className="h-3.5 w-3.5 text-purple-300" />
            Search Spotify, YouTube &amp; AURA
          </Link>
        </header>
      </AnimatedContent>

      {/* Featured "Made for your mood" Hero Card */}
      <AnimatedContent delay={0.08} distance={20}>
        <ClickSpark>
          <section
            aria-label="Made for your mood"
            className="aura-glass relative overflow-hidden rounded-[28px] p-6 sm:p-8"
          >
            <div
              aria-hidden="true"
              className="pointer-events-none absolute -right-16 -top-16 h-72 w-72 rounded-full opacity-30 blur-[85px] transition-colors duration-700"
              style={{ backgroundColor: activeHero.accentFrom }}
            />

            <div className="relative z-10 flex flex-col justify-between gap-6 md:flex-row md:items-center">
              <div className="max-w-xl space-y-3">
                <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-purple-200">
                  <Sparkles className="h-3 w-3" />
                  Made for your mood
                </div>
                <h2 className="font-display text-2xl font-bold text-white sm:text-4xl">
                  {activeHero.title} — {activeHero.subtitle}
                </h2>
                <p className="text-sm leading-relaxed text-white/70">
                  {activeHero.description}
                </p>

                <div className="flex flex-wrap items-center gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => playTrack(heroLeadTrack, heroTracks)}
                    className="inline-flex items-center gap-2.5 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-6 py-3 text-sm font-semibold text-white shadow-[0_12px_30px_rgba(168,85,247,0.45)] transition hover:scale-[1.02] hover:brightness-110"
                  >
                    <Play className="h-4 w-4 fill-white" />
                    Play {activeHero.title}
                  </button>

                  <Link
                    to={`/moods/${activeHero.id}`}
                    className="inline-flex items-center gap-1.5 rounded-full border border-white/15 bg-white/[0.05] px-5 py-3 text-sm font-medium text-white/85 transition hover:bg-white/10"
                  >
                    Open Collection
                    <ChevronRight className="h-4 w-4" />
                  </Link>
                </div>
              </div>

              <div className="flex items-center gap-4 self-start md:self-center">
                <div className="relative h-36 w-36 overflow-hidden rounded-[22px] border border-white/15 shadow-2xl sm:h-44 sm:w-44">
                  <img
                    src={activeHero.artworkUrl}
                    alt={activeHero.title}
                    className="h-full w-full object-cover transition duration-700"
                  />
                </div>
              </div>
            </div>

            {/* Subtle rotating mood selector dots */}
            <div className="mt-6 flex items-center justify-between border-t border-white/[0.07] pt-4 text-xs text-white/55">
              <span>
                Featured track: <strong className="text-white/90">{heroLeadTrack.title}</strong> ·{' '}
                {formatArtists(heroLeadTrack.artists)}
              </span>
              <div className="flex items-center gap-1.5">
                {HERO_MOODS.map((m, idx) => (
                  <button
                    key={m.id}
                    type="button"
                    aria-label={`Preview ${m.title} mood`}
                    onClick={() => setHeroIndex(idx)}
                    className={`h-2 rounded-full transition-all ${
                      idx === heroIndex ? 'w-6 bg-purple-400' : 'w-2 bg-white/25 hover:bg-white/45'
                    }`}
                  />
                ))}
              </div>
            </div>
          </section>
        </ClickSpark>
      </AnimatedContent>

      {/* Moods Carousel */}
      <AnimatedContent delay={0.14}>
        <section aria-labelledby="home-moods-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="home-moods-heading" className="font-display text-xl font-semibold text-white sm:text-2xl">
              Moods
            </h2>
            <Link
              to="/moods"
              className="inline-flex items-center gap-1 text-xs font-medium text-purple-300 transition hover:text-purple-200"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
            {MOOD_LIST.map((mood) => (
              <MoodCard key={mood.id} collection={mood} compact />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* Work Modes Carousel */}
      <AnimatedContent delay={0.18}>
        <section aria-labelledby="home-work-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="home-work-heading" className="font-display text-xl font-semibold text-white sm:text-2xl">
              Work modes
            </h2>
            <Link
              to="/work"
              className="inline-flex items-center gap-1 text-xs font-medium text-purple-300 transition hover:text-purple-200"
            >
              View all
              <ChevronRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
            {WORK_LIST.map((work) => (
              <MoodCard key={work.id} collection={work} compact />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* Recently Played */}
      <AnimatedContent delay={0.22}>
        <section aria-labelledby="home-recent-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="home-recent-heading" className="font-display text-xl font-semibold text-white sm:text-2xl">
              Recently played
            </h2>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
            {recentlyPlayed.slice(0, 10).map((track) => (
              <TrackCard key={track.id} track={track} queueContext={recentlyPlayed} />
            ))}
          </div>
        </section>
      </AnimatedContent>

      {/* Premium Picks */}
      <AnimatedContent delay={0.26}>
        <section aria-labelledby="home-picks-heading">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="home-picks-heading" className="font-display text-xl font-semibold text-white sm:text-2xl">
              Premium picks
            </h2>
          </div>
          <div className="no-scrollbar -mx-1 flex gap-4 overflow-x-auto px-1 pb-2">
            {premiumPicks.map((track) => (
              <TrackCard key={track.id} track={track} queueContext={premiumPicks} />
            ))}
          </div>
        </section>
      </AnimatedContent>
    </div>
  );
}
