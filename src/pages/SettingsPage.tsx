import { CheckCircle2, ExternalLink, Info, Keyboard, Radio } from 'lucide-react';
import { GlassCard } from '../components/GlassCard';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { usePlayerStore } from '../store/usePlayerStore';
import { isJamendoConfigured } from '../utils/jamendoApi';

export function SettingsPage() {
  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);
  const setCrossfadeEnabled = usePlayerStore((s) => s.setCrossfadeEnabled);
  const jamendoConfigured = isJamendoConfigured();

  return (
    <div className="space-y-8">
      <AnimatedContent distance={16}>
        <div>
          <p className="mb-1.5 text-xs font-semibold uppercase tracking-[0.22em] text-purple-300/75">
            Preferences
          </p>
          <BlurText
            text="Settings"
            className="font-display text-3xl font-bold text-white sm:text-4xl"
          />
        </div>
      </AnimatedContent>

      <div className="grid grid-cols-1 gap-5 lg:grid-cols-2">
        <AnimatedContent delay={0.06}>
          <GlassCard className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Playback &amp; Visuals
            </h2>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  Dynamic Now Playing backdrop
                </p>
                <p className="text-xs text-white/55">
                  Smoothly transition the Now Playing screen to colors extracted from album artwork.
                </p>
              </div>
              <input
                type="checkbox"
                checked={crossfadeEnabled}
                onChange={(e) => setCrossfadeEnabled(e.target.checked)}
                className="h-4 w-4 accent-purple-500"
              />
            </label>
          </GlassCard>
        </AnimatedContent>

        <AnimatedContent delay={0.1}>
          <GlassCard className="space-y-4">
            <div className="flex items-center gap-2">
              <Radio className="h-5 w-5 text-purple-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                Open Music Source
              </h2>
            </div>

            <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3 text-xs">
              <span className="text-white/80">Jamendo API v3.0 (VITE_JAMENDO_CLIENT_ID)</span>
              <span
                className={`inline-flex items-center gap-1.5 font-medium ${
                  jamendoConfigured ? 'text-purple-300' : 'text-amber-300'
                }`}
              >
                <CheckCircle2 className="h-3.5 w-3.5" />
                {jamendoConfigured ? 'Connected' : 'Not configured'}
              </span>
            </div>

            <p className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-[11px] leading-relaxed text-white/55">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-300" />
              All tracks, albums, and artwork stream directly from Jamendo’s open Creative Commons music API without login or audio downloads.
            </p>

            <a
              href="https://www.jamendo.com"
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-1.5 text-xs font-medium text-purple-300 hover:text-purple-200"
            >
              Powered by Jamendo
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          </GlassCard>
        </AnimatedContent>

        <AnimatedContent delay={0.14} className="lg:col-span-2">
          <GlassCard soft className="flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-2.5">
              <Keyboard className="h-4 w-4 text-purple-300" />
              <span className="text-sm font-medium text-white">Keyboard Shortcuts</span>
            </div>
            <div className="flex flex-wrap gap-3 text-xs text-white/70">
              <span>
                <kbd className="rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[11px]">
                  Space
                </kbd>{' '}
                Play / Pause
              </span>
              <span>
                <kbd className="rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[11px]">
                  ← / →
                </kbd>{' '}
                Seek ±5s
              </span>
              <span>
                <kbd className="rounded-lg border border-white/15 bg-white/10 px-2 py-1 font-mono text-[11px]">
                  N / P
                </kbd>{' '}
                Next / Previous
              </span>
            </div>
          </GlassCard>
        </AnimatedContent>
      </div>
    </div>
  );
}
