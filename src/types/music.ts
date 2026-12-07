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

export type TrackSource = 'jamendo';

export interface ColorPalette {
  dominant: string;
  secondary: string;
  accent: string;
  surface: string;
  textPrimary: string;
  textMuted: string;
}

export interface Track {
  id: string;
  source: TrackSource;
  sourceId: string;
  title: string;
  artists: string[];
  artistId?: string;
  album?: string;
  albumId?: string;
  artworkUrl: string;
  durationMs: number;
  audioUrl: string;
  jamendoUrl?: string;
  licenseUrl?: string;
  releaseDate?: string;
  tags?: string[];
  palette: ColorPalette;
  moodTags: MoodTag[];
  workTags: WorkTag[];
  popularity?: number;
}

export interface JamendoAlbum {
  id: string;
  title: string;
  artistName: string;
  artistId?: string;
  artworkUrl: string;
  releaseDate?: string;
  shareUrl?: string;
  tracks?: Track[];
}

export interface JamendoArtist {
  id: string;
  name: string;
  imageUrl: string;
  joinDate?: string;
  shareUrl?: string;
}

export interface JamendoPlaylist {
  id: string;
  name: string;
  userName?: string;
  creationDate?: string;
  shareUrl?: string;
  artworkUrl?: string;
  tracks?: Track[];
}

export interface DiscoveryEntity {
  id: string;
  entityId: string;
  kind: 'album' | 'artist' | 'playlist';
  source: 'jamendo';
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
  jamendoTags: string[];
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
export type SourceFilter = 'all' | 'tracks' | 'albums' | 'artists' | 'playlists';

export interface ToastMessage {
  id: string;
  type: 'info' | 'error' | 'success';
  message: string;
}

export interface PlayerState {
  currentTrack: Track | null;
  queue: Track[];
  history: Track[];
  likedIds: string[];
  recentSearches: string[];
  savedTracks: Record<string, Track>;
  isPlaying: boolean;
  isBuffering: boolean;
  currentTimeSec: number;
  durationSec: number;
  volume: number;
  isMuted: boolean;
  shuffle: boolean;
  repeat: RepeatMode;
  isQueueOpen: boolean;
  sourceFilter: SourceFilter;
  crossfadeEnabled: boolean;
  toasts: ToastMessage[];
}
