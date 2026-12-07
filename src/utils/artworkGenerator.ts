/**
 * Deterministic luxury abstract SVG artwork generator.
 * Produces rich, CORS-safe data URLs with layered mesh gradients, orbital rings,
 * and subtle geometric highlights so canvas color extraction always succeeds offline.
 */
export function generateArtworkDataUrl(
  seed: string,
  primary: string,
  secondary: string,
  accent: string
): string {
  let hash = 0;
  for (let i = 0; i < seed.length; i++) {
    hash = (hash * 31 + seed.charCodeAt(i)) >>> 0;
  }

  const cx1 = 22 + (hash % 55);
  const cy1 = 20 + ((hash >> 4) % 55);
  const cx2 = 30 + ((hash >> 8) % 50);
  const cy2 = 30 + ((hash >> 12) % 50);
  const ringRadius = 110 + (hash % 75);
  const angle = hash % 360;

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 600 600" width="600" height="600">
  <defs>
    <linearGradient id="bg" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#07030D"/>
      <stop offset="50%" stop-color="${primary}"/>
      <stop offset="100%" stop-color="#090412"/>
    </linearGradient>
    <radialGradient id="orb1" cx="${cx1}%" cy="${cy1}%" r="58%">
      <stop offset="0%" stop-color="${accent}" stop-opacity="0.92"/>
      <stop offset="55%" stop-color="${secondary}" stop-opacity="0.45"/>
      <stop offset="100%" stop-color="${primary}" stop-opacity="0"/>
    </radialGradient>
    <radialGradient id="orb2" cx="${cx2}%" cy="${cy2}%" r="52%">
      <stop offset="0%" stop-color="${secondary}" stop-opacity="0.85"/>
      <stop offset="100%" stop-color="#050208" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ring" x1="0%" y1="0%" x2="100%" y2="100%">
      <stop offset="0%" stop-color="#ffffff" stop-opacity="0.48"/>
      <stop offset="50%" stop-color="${accent}" stop-opacity="0.22"/>
      <stop offset="100%" stop-color="#ffffff" stop-opacity="0.04"/>
    </linearGradient>
  </defs>
  <rect width="600" height="600" fill="url(#bg)"/>
  <rect width="600" height="600" fill="url(#orb1)"/>
  <rect width="600" height="600" fill="url(#orb2)"/>
  <g transform="rotate(${angle} 300 300)">
    <circle cx="300" cy="300" r="${ringRadius}" fill="none" stroke="url(#ring)" stroke-width="2"/>
    <circle cx="300" cy="300" r="${ringRadius + 58}" fill="none" stroke="rgba(255,255,255,0.08)" stroke-width="1"/>
    <ellipse cx="300" cy="300" rx="${ringRadius + 90}" ry="${Math.max(40, ringRadius - 45)}" fill="none" stroke="${accent}" stroke-opacity="0.28" stroke-width="1.5"/>
  </g>
  <circle cx="300" cy="300" r="34" fill="rgba(255,255,255,0.08)" stroke="rgba(255,255,255,0.22)" stroke-width="1.5"/>
</svg>`;

  return `data:image/svg+xml;utf8,${encodeURIComponent(svg)}`;
}
