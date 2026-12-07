# AURA Music

A minimal, luxurious, glassmorphic web music application with a black-and-purple visual identity, mood & work-mode collections, dynamic artwork-based Now Playing theming, and optional official Spotify & YouTube Music discovery integration.

## Features

- **Constant Black-Purple Home Ambience**: Powered by a React Bits-inspired WebGL/Canvas `Aurora` background (`#050208`, `#120A1C`, `#8B5CF6`, `#E879F9`) that remains calm and constant on discovery screens.
- **Dynamic Artwork Theming (Now Playing Only)**: Client-side canvas color extraction pulls 3–5 dominant colors from the active song's thumbnail, darkens them to WCAG-accessible luminance levels, and smoothly cross-fades the Now Playing backdrop over 700ms.
- **48-Track Local Catalog + Polyphonic Demo Synth**: Works 100% out-of-the-box with zero API keys. Every local track generates deterministic CORS-safe artwork and plays real mood-matched Web Audio synthesizer music (or any real `previewUrl`).
- **8 Moods & 8 Work Modes**:
  - **Moods**: Happy, Calm, Sad, Energetic, Romantic, Focus, Chill, Motivated
  - **Work Modes**: Gym, Office, Typing, Coding, Study, Commute, Sleep, Cleaning
- **Optional Official Spotify & YouTube Music Integration**:
  - Server-side Vite API middleware (`server/musicApiPlugin.ts`) keeps API secrets strictly in environment variables (never exposed in client bundles).
  - Parallel search across Spotify Web API and YouTube Data API v3 with intelligent ranking, cover/karaoke filtering, rate-limit retries, and 5-minute ephemeral TTL caching.
  - Official Spotify Embeds + "Open in Spotify" attribution and official YouTube IFrame Player + "Watch on YouTube" attribution.
- **Polished Playback Experience**: Play/pause, next/previous, drag/click progress bar, volume & mute, shuffle, repeat (`off` / `all` / `one`), queue drawer (`Up Next`), Liked Songs, and keyboard shortcuts (`Space`, `←`/`→`, `N`/`P`).
- **React Bits Components**: Customized source implementations of `Aurora`, `AnimatedContent`, `AnimatedList`, `BlurText`, `ClickSpark`, and `SpotlightCard`.

## Quick Start

```bash
npm install
npm run dev
```

Open the local URL printed by Vite (typically `http://localhost:5173`).

### Optional: Connect Official Spotify & YouTube APIs

1. Copy `.env.example` to `.env`:
   ```bash
   cp .env.example .env
   ```
2. Add your credentials (never prefix secrets with `VITE_`):
   ```env
   SPOTIFY_CLIENT_ID=your_spotify_client_id
   SPOTIFY_CLIENT_SECRET=your_spotify_client_secret
   YOUTUBE_API_KEY=your_youtube_data_api_v3_key
   ```
3. Restart `npm run dev`. The Search and Collection views will automatically blend live Spotify & YouTube results with clear source badges.

## Scripts

- `npm run dev` — Start Vite development server with API proxy middleware
- `npm run build` — Run TypeScript typecheck (`tsc -b`) and production Vite build
- `npm test` — Run Vitest unit & component tests
- `npm run preview` — Preview production build locally

## Folder Structure

```text
server/
  musicApiPlugin.ts        # Server-side Spotify & YouTube API proxy + TTL cache
src/
  components/
    reactbits/             # Aurora, AnimatedContent, AnimatedList, BlurText, ClickSpark, SpotlightCard
    AnimatedBackground.tsx # Constant black-purple home background
    AudioVisualizer.tsx    # Animated playback waveform bars
    ExternalEmbedPlayer.tsx# Official Spotify Embed & YouTube IFrame Player
    GlassCard.tsx          # Reusable glassmorphic surface
    MiniPlayer.tsx         # Persistent bottom player bar
    MoodCard.tsx           # Spotlight mood/work collection card
    NowPlayingView.tsx     # Dynamic artwork-themed Now Playing stage
    ProgressBar.tsx        # Scrubbable progress slider
    QueueDrawer.tsx        # Slide-over Up Next drawer
    SourceBadge.tsx        # Spotify / YouTube / AURA source badge
    TrackCard.tsx          # Carousel card
    TrackRow.tsx           # Collection & search track row
    VolumeControl.tsx      # Mute + volume slider
  data/
    catalog.ts             # 48-track local demo catalog
    collections.ts         # Metadata & queries for 8 moods & 8 work modes
  hooks/
    useAudioEngine.ts      # Syncs Zustand player state with Web Audio / HTML5 audio
    useDebounce.ts         # Debounced search hook
    useDynamicPalette.ts   # Extracts accessible palette from current artwork
    useKeyboardShortcuts.ts# Space, ArrowLeft/Right, N, P shortcuts
  layouts/
    AppLayout.tsx          # Desktop sidebar, mobile bottom nav, persistent player shell
  pages/
    HomePage.tsx           # Greeting, rotating hero, carousels
    MoodsPage.tsx          # Mood library
    WorkModesPage.tsx      # Work-mode library
    CollectionDetailPage.tsx
    SearchPage.tsx         # Unified debounced search with source filters
    LibraryPage.tsx        # Liked songs & queue tabs
    LikedPage.tsx
    QueuePage.tsx
    NowPlayingPage.tsx
    SettingsPage.tsx
  store/
    usePlayerStore.ts      # Persisted Zustand player state
  types/
    music.ts               # Track, MoodTag, WorkTag, Playlist, PlayerState
  utils/
    artworkGenerator.ts    # Deterministic CORS-safe SVG artwork generator
    colorExtractor.ts      # Canvas quantization & WCAG luminance contrast helper
    format.ts              # Duration & greeting helpers
    searchEngine.ts        # Parallel API client, ranking, noise filtering
    synthAudioEngine.ts    # Polyphonic Web Audio demo synth + HTML5 audio wrapper
```

## Replacing Mock Audio with Real Streams

In `src/types/music.ts`, each `Track` supports `previewUrl?: string`. Whenever `previewUrl` is present, `src/utils/synthAudioEngine.ts` automatically plays it via HTML5 `<audio>` instead of the ambient demo synthesizer. To connect your own audio CDN or backend stream URLs, populate `previewUrl` in `src/data/catalog.ts` or return stream URLs from `server/musicApiPlugin.ts`.
