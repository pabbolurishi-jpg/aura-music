# AURA Music

A minimal, luxurious, glassmorphic web music application with a black-and-purple visual identity, dynamic artwork-based Now Playing theming, and a **real, open-license streaming catalog powered by the official Jamendo API v3.0**.

## Features

- **Open Music Catalog (Powered by Jamendo API v3.0)**: Streams real Creative Commons tracks, albums, artists, and playlists directly via Jamendo’s official audio stream URLs — no login required, no local audio downloads, and no mock catalog.
- **Constant Black-Purple Home Ambience**: Powered by a React Bits-inspired WebGL/Canvas `Aurora` background (`#050208`, `#120A1C`, `#8B5CF6`, `#E879F9`) that remains calm and constant on Home and discovery views.
- **Dynamic Artwork Theming (Now Playing Only)**: Client-side canvas color extraction pulls 3–5 dominant colors from Jamendo album artwork, darkens them to WCAG-accessible luminance levels, and smoothly cross-fades the Now Playing backdrop over 700ms.
- **Full Album & Playlist Views**: Open any Jamendo album (`/album/:id`) or playlist (`/playlist/:id`) to view release metadata, play the full collection, shuffle, queue, or like individual tracks.
- **8 Dynamic Moods & 8 Dynamic Work Modes**:
  - **Moods**: Happy, Sad, Calm, Energetic, Romantic, Focus, Chill, Motivated
  - **Work Modes**: Gym, Office, Typing, Coding, Study, Commute, Sleep, Cleaning
- **Polished HTML5 Audio Player**: Play/pause, next/previous, scrubbable progress bar, buffering indicator, volume/mute, shuffle, repeat (`off` / `all` / `one`), slide-over Queue drawer (`Up Next`), Liked Songs, and keyboard shortcuts (`Space`, `←`/`→`, `N`/`P`).
- **Custom Caching Hook & Pagination**: `useJamendoQuery` + bounded 5-minute TTL cache reduce repeated API requests, with "Load more" pagination, rate-limit retries, and graceful empty/error states.
- **React Bits Components**: Customized source implementations of `Aurora`, `AnimatedContent`, `AnimatedList`, `BlurText`, `ClickSpark`, and `SpotlightCard`.

## Quick Start

1. **Create a free Jamendo Developer App**
   - Sign in at [Jamendo Developer Portal](https://devportal.jamendo.com/) and create an application to obtain your `client_id`.
2. **Configure `.env`**
   ```bash
   cp .env.example .env
   ```
   Add your Jamendo Client ID:
   ```env
   VITE_JAMENDO_CLIENT_ID=your_jamendo_client_id
   ```
   *(For Vercel deployments, add `VITE_JAMENDO_CLIENT_ID` in Project Settings → Environment Variables.)*
3. **Install and run locally**
   ```bash
   npm install
   npm run dev
   ```

## Scripts

- `npm run dev` — Start Vite development server
- `npm run build` — Run TypeScript typecheck (`tsc -b`) and production Vite build
- `npm test` — Run Vitest unit & component tests
- `npm run preview` — Preview production build locally

## Folder Structure

```text
server/
  musicApiPlugin.ts        # Dev-only allowlisted Jamendo artwork CORS proxy
src/
  components/
    reactbits/             # Aurora, AnimatedContent, AnimatedList, BlurText, ClickSpark, SpotlightCard
    AnimatedBackground.tsx # Constant black-purple home background
    AudioVisualizer.tsx    # Animated playback waveform bars
    GlassCard.tsx          # Reusable glassmorphic surface
    JamendoSetupBanner.tsx # Setup prompt when VITE_JAMENDO_CLIENT_ID is unset
    MiniPlayer.tsx         # Persistent bottom player bar
    MoodCard.tsx           # Spotlight mood/work collection card
    NowPlayingView.tsx     # Dynamic artwork-themed Now Playing stage
    ProgressBar.tsx        # Scrubbable progress slider
    QueueDrawer.tsx        # Slide-over Up Next drawer
    SourceBadge.tsx        # Jamendo attribution badge
    TrackCard.tsx          # Carousel card
    TrackRow.tsx           # Collection, album & search track row
    VolumeControl.tsx      # Mute + volume slider
  data/
    collections.ts         # Jamendo tag/query configs for 8 moods & 8 work modes
  hooks/
    useAudioEngine.ts      # HTML5 <audio> streaming engine synced to Zustand store
    useDebounce.ts         # Debounced search hook
    useDynamicPalette.ts   # Extracts accessible palette from current artwork
    useJamendoQuery.ts     # Custom caching & async query hook
    useKeyboardShortcuts.ts# Space, ArrowLeft/Right, N, P shortcuts
  layouts/
    AppLayout.tsx          # Desktop sidebar, mobile bottom nav, persistent player shell
  pages/
    AlbumPage.tsx          # Full Jamendo album tracklist & playback
    CollectionDetailPage.tsx
    HomePage.tsx           # Greeting, rotating hero, carousels, Jamendo picks
    LibraryPage.tsx        # Liked songs & queue tabs
    LikedPage.tsx
    MoodsPage.tsx          # Mood library
    NowPlayingPage.tsx
    PlaylistPage.tsx       # Jamendo playlist view
    QueuePage.tsx
    SearchPage.tsx         # Jamendo track/album/artist/playlist/tag search
    SettingsPage.tsx
    WorkModesPage.tsx      # Work-mode library
  store/
    usePlayerStore.ts      # Persisted Zustand player state
  types/
    music.ts               # Track, JamendoAlbum, JamendoPlaylist, CollectionMeta, PlayerState
  utils/
    artworkGenerator.ts    # Deterministic fallback SVG artwork generator
    colorExtractor.ts      # Canvas quantization & WCAG luminance contrast helper
    format.ts              # Duration & greeting helpers
    jamendoApi.ts          # Official Jamendo API v3.0 client with TTL cache & retries
```

*Music streaming and metadata are **Powered by Jamendo**.*
