import { Aurora } from './reactbits/Aurora';

/**
 * Constant black-and-purple ambient background for Home and discovery screens.
 * Never changes when a track is selected — only the Now Playing screen transitions
 * to artwork-extracted gradients.
 */
export function AnimatedBackground() {
  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden bg-[#050208]">
      <Aurora colorStops={['#3B0764', '#8B5CF6', '#E879F9']} amplitude={0.95} speed={0.3} />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_top,rgba(139,92,246,0.14),transparent_62%)]" />
      <div className="aura-grain absolute inset-0" />
    </div>
  );
}
