import { ExternalLink, Radio } from 'lucide-react';

export function JamendoSetupBanner() {
  return (
    <div className="aura-glass rounded-[24px] p-6 sm:p-7">
      <div className="flex flex-col justify-between gap-5 sm:flex-row sm:items-center">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 rounded-full border border-purple-400/25 bg-purple-500/15 px-3 py-1 text-[11px] font-semibold uppercase tracking-wider text-purple-200">
            <Radio className="h-3.5 w-3.5" />
            Jamendo API Setup Required
          </div>
          <h2 className="font-display text-xl font-bold text-white">
            Connect your free Jamendo Client ID
          </h2>
          <p className="max-w-2xl text-sm leading-relaxed text-white/70">
            Add <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-purple-200">VITE_JAMENDO_CLIENT_ID</code> to your <code className="rounded bg-white/10 px-1.5 py-0.5 text-xs text-purple-200">.env</code> file (or Vercel Environment Variables) and restart the dev server to stream Jamendo’s open Creative Commons catalog.
          </p>
        </div>

        <a
          href="https://devportal.jamendo.com/"
          target="_blank"
          rel="noreferrer"
          className="inline-flex shrink-0 items-center gap-2 rounded-full bg-gradient-to-r from-purple-500 to-fuchsia-500 px-5 py-2.5 text-xs font-semibold text-white shadow-[0_10px_28px_rgba(168,85,247,0.4)] transition hover:scale-[1.02]"
        >
          Get Free Client ID
          <ExternalLink className="h-3.5 w-3.5" />
        </a>
      </div>
    </div>
  );
}
