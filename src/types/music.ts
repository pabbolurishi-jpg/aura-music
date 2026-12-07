export type MoodTag =
  | 'happy'
  | 'calm'
  | 'sad'
  | 'energetic'
  | 'romantic'
  | 'focus'
  | 'chill'
  | 'motivated';

export type WorkTag =
  | 'gym'
  | 'office'
  | 'typing'
  | 'coding'
  | 'study'
  | 'commute'
  | 'sleep'
  | 'cleaning';

export type TrackSource = 'local' | 'spotify' | 'youtube';

export interface ColorPalette {
  dominant: string;
  secondary: string;
  accent: string;
  surface: string;
  textPrimary: string;
  textMuted: string;
}

export interface SynthProfile {
  bpm: number;
  rootHz: number;
  scale: 'major' | 'minor' | 'dorian' | 'pentatonic' | 'ambient';
  waveform: 'sine' | 'triangle' | 'sawtooth';
  intensity: number; // 0.1 to 1.0
  padBrightness: number; // 0.1 to 1.0
}

export interface Track {
  id: string;
  source: TrackSource;
  sourceId: string;
  title: string;
  artists: string[];
  album?: string;
  artworkUrl: string;
  durationMs: number;
  previewUrl?: string;
  spotifyUrl?: string;
  youtubeUrl?: string;
  popularity?: number;
  viewCount?: number;
  isOfficialRelease?: boolean;
  releaseDate?: string;
  palette: ColorPalette;
  moodTags: MoodTag[];
  workTags: WorkTag[];
  lyrics?: string[];
  synthProfile?: SynthProfile;
  isPremiumPick?: boolean;
}

export interface DiscoveryEntity {
  id: string;
  kind: 'album' | 'artist' | 'playlist' | 'channel';
  source: 'spotify' | 'youtube';
  title: string;
  subtitle: string;
  artworkUrl: string;
  externalUrl: string;
  metaLabel?: string;
}

export interface CollectionMeta {
  id: MoodTag | WorkTag;
  kind: 'mood' | 'work';
  title: string;
  subtitle: string;
  description: string;
  accentFrom: string;
  accentTo: string;
  artworkUrl: string;
  searchQueries: string[];
  tempoLabel: string;
}

export interface Playlist {
  id: string;
  title: string;
  description: string;
  artworkUrl: string;
  tracks: Track[];
}

export type RepeatMode = 'off' | 'all' | 'one';
export type SourceFilter = 'all' | 'spotify' | 'youtube';

export interface ToastMessage {
  id: string;
  type: 'info' | 'error' | 'success';
  message: string;
}

export interface ApiStatus {
  spotifyConfigured: boolean;
  youtubeConfigured: boolean;
  mode: 'live' | 'demo' | 'hybrid';
  rateLimited?: boolean;
}

export interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  history: Track[];
  likedIds: string[];
  recentSearches: string[];
  isPlaying: boolean;
  currentTimeSec: number;
  durationSec: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isQueueOpen: boolean;
  sourceFilter: SourceFilter;
  crossfadeEnabled: boolean;
  highContrastLyrics: boolean;
  toasts: ToastMessage[];
}
