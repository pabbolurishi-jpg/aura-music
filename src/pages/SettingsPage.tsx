import { CheckCircle2, Info, Keyboard, ShieldCheck } from 'lucide-react';
import { useEffect, useState } from 'react';
import { GlassCard } from '../components/GlassCard';
import { AnimatedContent } from '../components/reactbits/AnimatedContent';
import { BlurText } from '../components/reactbits/BlurText';
import { usePlayerStore } from '../store/usePlayerStore';
import type { ApiStatus } from '../types/music';
import { getApiStatus } from '../utils/searchEngine';

export function SettingsPage() {
  const crossfadeEnabled = usePlayerStore((s) => s.crossfadeEnabled);
  const highContrastLyrics = usePlayerStore((s) => s.highContrastLyrics);
  const setCrossfadeEnabled = usePlayerStore((s) => s.setCrossfadeEnabled);
  const setHighContrastLyrics = usePlayerStore((s) => s.setHighContrastLyrics);

  const [apiStatus, setApiStatus] = useState<ApiStatus>({
    spotifyConfigured: false,
    youtubeConfigured: false,
    mode: 'demo',
  });

  useEffect(() => {
    getApiStatus().then(setApiStatus);
  }, []);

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
        {/* Playback Preferences */}
        <AnimatedContent delay={0.06}>
          <GlassCard className="space-y-5">
            <h2 className="font-display text-lg font-semibold text-white">
              Playback &amp; Visuals
            </h2>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
              <div>
                <p className="text-sm font-medium text-white">
                  Dynamic Now Playing cross-fade
                </p>
                <p className="text-xs text-white/55">
                  Smoothly transition the Now Playing backdrop to match artwork colors.
                </p>
              </div>
              <input
                type="checkbox"
                checked={crossfadeEnabled}
                onChange={(e) => setCrossfadeEnabled(e.target.checked)}
                className="h-4 w-4 accent-purple-500"
              />
            </label>

            <label className="flex cursor-pointer items-center justify-between gap-4 rounded-2xl border border-white/[0.06] bg-white/[0.025] p-4">
              <div>
                <p className="text-sm font-medium text-white">High-contrast lyrics card</p>
                <p className="text-xs text-white/55">
                  Darken the lyrics surface inside Now Playing for extra readability.
                </p>
              </div>
              <input
                type="checkbox"
                checked={highContrastLyrics}
                onChange={(e) => setHighContrastLyrics(e.target.checked)}
                className="h-4 w-4 accent-purple-500"
              />
            </label>
          </GlassCard>
        </AnimatedContent>

        {/* Official API Integration Status */}
        <AnimatedContent delay={0.1}>
          <GlassCard className="space-y-4">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-5 w-5 text-purple-400" />
              <h2 className="font-display text-lg font-semibold text-white">
                Music Sources &amp; Compliance
              </h2>
            </div>

            <div className="space-y-2.5 text-xs">
              <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
                <span className="text-white/80">Local AURA Demo Catalog (48 tracks)</span>
                <span className="inline-flex items-center gap-1.5 font-medium text-purple-300">
                  <CheckCircle2 className="h-3.5 w-3.5" /> Active
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
                <span className="text-white/80">Spotify Web API &amp; Official Embeds</span>
                <span
                  className={`font-medium ${
                    apiStatus.spotifyConfigured ? 'text-emerald-300' : 'text-white/45'
                  }`}
                >
                  {apiStatus.spotifyConfigured ? 'Connected' : 'Optional (.env)'}
                </span>
              </div>

              <div className="flex items-center justify-between rounded-2xl border border-white/[0.06] bg-white/[0.025] px-4 py-3">
                <span className="text-white/80">YouTube Data API v3 &amp; IFrame Player</span>
                <span
                  className={`font-medium ${
                    apiStatus.youtubeConfigured ? 'text-rose-300' : 'text-white/45'
                  }`}
                >
                  {apiStatus.youtubeConfigured ? 'Connected' : 'Optional (.env)'}
                </span>
              </div>
            </div>

            <p className="flex items-start gap-2 rounded-2xl border border-white/[0.06] bg-white/[0.02] p-3.5 text-[11px] leading-relaxed text-white/55">
              <Info className="mt-0.5 h-3.5 w-3.5 shrink-0 text-purple-300" />
              API credentials remain strictly server-side inside Vite middleware and are never exposed in client bundles. AURA Music does not download, rip, or store third-party catalogs.
            </p>
          </GlassCard>
        </AnimatedContent>

        {/* Keyboard Shortcuts */}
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
