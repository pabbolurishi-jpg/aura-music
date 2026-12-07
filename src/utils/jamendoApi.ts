import { MOOD_COLLECTIONS, WORK_COLLECTIONS } from '../data/collections';
import type {
  DiscoveryEntity,
  JamendoAlbum,
  JamendoPlaylist,
  MoodTag,
  SourceFilter,
  Track,
  WorkTag,
} from '../types/music';
import { generateArtworkDataUrl } from './artworkGenerator';
import { DEFAULT_AURA_PALETTE } from './colorExtractor';

const JAMENDO_BASE_URL = 'https://api.jamendo.com/v3.0';
const CACHE_TTL_MS = 5 * 60 * 1000;
const MAX_CACHE_ENTRIES = 150;

interface JamendoHeaders {
  status: string;
  code: number;
  error_message?: string;
  results_count?: number;
}

interface RawJamendoTrack {
  id: string;
  name: string;
  duration: number;
  artist_id: string;
  artist_name: string;
  album_id?: string;
  album_name?: string;
  album_image?: string;
  image?: string;
  releasedate?: string;
  audio: string;
  audiodownload?: string;
  shareurl?: string;
  license_ccurl?: string;
  musicinfo?: {
    tags?: {
      genres?: string[];
      instruments?: string[];
      vartags?: string[];
    };
  };
}

interface RawJamendoAlbum {
  id: string;
  name: string;
  releasedate?: string;
  artist_id: string;
  artist_name: string;
  image?: string;
  shareurl?: string;
  tracks?: RawJamendoTrack[];
}

interface RawJamendoArtist {
  id: string;
  name: string;
  image?: string;
  joindate?: string;
  shareurl?: string;
}

interface RawJamendoPlaylist {
  id: string;
  name: string;
  creationdate?: string;
  user_name?: string;
  shareurl?: string;
  tracks?: RawJamendoTrack[];
}

export interface JamendoSearchResult {
  tracks: Track[];
  entities: DiscoveryEntity[];
  hasMore: boolean;
  error?: string;
  missingClientId?: boolean;
}

const cache = new Map<string, { value: unknown; expiresAt: number }>();

function getCached<T>(key: string): T | null {
  const entry = cache.get(key);
  if (!entry) return null;
  if (entry.expiresAt <= Date.now()) {
    cache.delete(key);
    return null;
  }
  return entry.value as T;
}

function setCached(key: string, value: unknown): void {
  if (cache.size >= MAX_CACHE_ENTRIES) {
    const oldest = cache.keys().next().value;
    if (oldest) cache.delete(oldest);
  }
  cache.set(key, { value, expiresAt: Date.now() + CACHE_TTL_MS });
}

export function clearJamendoCache(): void {
  cache.clear();
}

export function getJamendoClientId(): string {
  return (import.meta.env.VITE_JAMENDO_CLIENT_ID || '').trim();
}

export function isJamendoConfigured(): boolean {
  return Boolean(getJamendoClientId());
}

function makeFallbackArtwork(seed: string): string {
  return generateArtworkDataUrl(seed, '#2E1065', '#7C3AED', '#E879F9');
}

function mapTrack(
  raw: RawJamendoTrack,
  moodTags: MoodTag[] = [],
  workTags: WorkTag[] = [],
  albumOverrides?: { albumId?: string; albumName?: string; albumImage?: string; releaseDate?: string }
): Track {
  const artworkUrl =
    raw.album_image ||
    raw.image ||
    albumOverrides?.albumImage ||
    makeFallbackArtwork(`jamendo-${raw.id}`);

  const genres = raw.musicinfo?.tags?.genres ?? [];
  const vartags = raw.musicinfo?.tags?.vartags ?? [];
  const tags = Array.from(new Set([...genres, ...vartags])).slice(0, 5);

  return {
    id: `jamendo:${raw.id}`,
    source: 'jamendo',
    sourceId: String(raw.id),
    title: raw.name || 'Untitled Track',
    artists: [raw.artist_name || 'Independent Artist'],
    artistId: raw.artist_id ? String(raw.artist_id) : undefined,
    album: raw.album_name || albumOverrides?.albumName || 'Single',
    albumId: raw.album_id ? String(raw.album_id) : albumOverrides?.albumId,
    artworkUrl,
    durationMs: Math.max(1000, Number(raw.duration || 0) * 1000),
    audioUrl: raw.audio,
    jamendoUrl: raw.shareurl || `https://www.jamendo.com/track/${raw.id}`,
    licenseUrl: raw.license_ccurl,
    releaseDate: raw.releasedate || albumOverrides?.releaseDate,
    tags,
    palette: DEFAULT_AURA_PALETTE,
    moodTags,
    workTags,
  };
}

async function fetchJamendoEndpoint<T>(
  endpoint: string,
  params: Record<string, string | number | undefined>,
  retries = 2
): Promise<{ headers: JamendoHeaders; results: T[] }> {
  const clientId = getJamendoClientId();
  if (!clientId) {
    throw new Error('MISSING_CLIENT_ID');
  }

  const search = new URLSearchParams({
    client_id: clientId,
    format: 'json',
  });
  for (const [k, v] of Object.entries(params)) {
    if (v !== undefined && v !== '') {
      search.set(k, String(v));
    }
  }

  const url = `${JAMENDO_BASE_URL}${endpoint}?${search.toString()}`;
  let attempt = 0;

  while (true) {
    const res = await fetch(url);
    if ((res.status === 429 || res.status >= 500) && attempt < retries) {
      const retryAfter = Number(res.headers.get('Retry-After') || '1');
      await new Promise((r) => setTimeout(r, Math.min(3500, retryAfter * 1000)));
      attempt += 1;
      continue;
    }
    if (!res.ok) {
      throw new Error(`Jamendo API returned HTTP ${res.status}`);
    }
    const json = (await res.json()) as { headers: JamendoHeaders; results: T[] };
    if (json.headers?.code && json.headers.code !== 0) {
      if (json.headers.code === 22 && attempt < retries) {
        await new Promise((r) => setTimeout(r, 1200 * (attempt + 1)));
        attempt += 1;
        continue;
      }
      throw new Error(json.headers.error_message || `Jamendo API error ${json.headers.code}`);
    }
    return json;
  }
}

export async function fetchJamendoPopularTracks(
  limit = 14,
  offset = 0
): Promise<{ tracks: Track[]; error?: string; missingClientId?: boolean }> {
  if (!isJamendoConfigured()) {
    return { tracks: [], missingClientId: true };
  }

  const cacheKey = `popular:${limit}:${offset}`;
  const cached = getCached<Track[]>(cacheKey);
  if (cached) return { tracks: cached };

  try {
    const data = await fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
      limit,
      offset,
      order: 'popularity_week',
      include: 'musicinfo',
      audioformat: 'mp32',
      imagesize: 600,
    });

    const tracks = data.results
      .filter((t) => Boolean(t.audio))
      .map((t) => mapTrack(t));
    setCached(cacheKey, tracks);
    return { tracks };
  } catch (err) {
    return {
      tracks: [],
      error: err instanceof Error ? err.message : 'Could not load Jamendo popular tracks',
    };
  }
}

export async function searchJamendo(
  query: string,
  filter: SourceFilter = 'all',
  offset = 0,
  limit = 16
): Promise<JamendoSearchResult> {
  if (!isJamendoConfigured()) {
    return { tracks: [], entities: [], hasMore: false, missingClientId: true };
  }

  const trimmed = query.trim();
  const cacheKey = `search:${trimmed.toLowerCase()}:${filter}:${offset}:${limit}`;
  const cached = getCached<JamendoSearchResult>(cacheKey);
  if (cached) return cached;

  try {
    const shouldTracks = filter === 'all' || filter === 'tracks';
    const shouldAlbums = (filter === 'all' || filter === 'albums') && offset === 0;
    const shouldArtists = (filter === 'all' || filter === 'artists') && offset === 0;
    const shouldPlaylists = (filter === 'all' || filter === 'playlists') && offset === 0;

    const [tracksRes, albumsRes, artistsRes, playlistsRes] = await Promise.allSettled([
      shouldTracks
        ? fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
            search: trimmed || undefined,
            order: trimmed ? 'relevance' : 'popularity_total',
            limit,
            offset,
            include: 'musicinfo',
            audioformat: 'mp32',
            imagesize: 600,
          })
        : Promise.resolve({ headers: { status: 'ok', code: 0 }, results: [] as RawJamendoTrack[] }),
      shouldAlbums
        ? fetchJamendoEndpoint<RawJamendoAlbum>('/albums/', {
            namesearch: trimmed || undefined,
            order: 'popularity_total',
            limit: trimmed ? 8 : 6,
            imagesize: 600,
          })
        : Promise.resolve({ headers: { status: 'ok', code: 0 }, results: [] as RawJamendoAlbum[] }),
      shouldArtists
        ? fetchJamendoEndpoint<RawJamendoArtist>('/artists/', {
            namesearch: trimmed || undefined,
            order: 'popularity_total',
            limit: trimmed ? 8 : 6,
          })
        : Promise.resolve({ headers: { status: 'ok', code: 0 }, results: [] as RawJamendoArtist[] }),
      shouldPlaylists
        ? fetchJamendoEndpoint<RawJamendoPlaylist>('/playlists/', {
            namesearch: trimmed || undefined,
            order: 'creationdate_desc',
            limit: trimmed ? 8 : 6,
          })
        : Promise.resolve({ headers: { status: 'ok', code: 0 }, results: [] as RawJamendoPlaylist[] }),
    ]);

    const tracks: Track[] =
      tracksRes.status === 'fulfilled'
        ? tracksRes.value.results.filter((t) => Boolean(t.audio)).map((t) => mapTrack(t))
        : [];

    const entities: DiscoveryEntity[] = [];

    if (albumsRes.status === 'fulfilled') {
      for (const album of albumsRes.value.results) {
        entities.push({
          id: `jamendo-album:${album.id}`,
          entityId: String(album.id),
          kind: 'album',
          source: 'jamendo',
          title: album.name,
          subtitle: album.artist_name,
          artworkUrl: album.image || makeFallbackArtwork(`album-${album.id}`),
          externalUrl: album.shareurl || `https://www.jamendo.com/album/${album.id}`,
          metaLabel: album.releasedate?.slice(0, 4) || 'Album',
        });
      }
    }

    if (artistsRes.status === 'fulfilled') {
      for (const artist of artistsRes.value.results) {
        entities.push({
          id: `jamendo-artist:${artist.id}`,
          entityId: String(artist.id),
          kind: 'artist',
          source: 'jamendo',
          title: artist.name,
          subtitle: 'Jamendo Artist',
          artworkUrl: artist.image || makeFallbackArtwork(`artist-${artist.id}`),
          externalUrl: artist.shareurl || `https://www.jamendo.com/artist/${artist.id}`,
          metaLabel: 'Artist',
        });
      }
    }

    if (playlistsRes.status === 'fulfilled') {
      for (const pl of playlistsRes.value.results) {
        entities.push({
          id: `jamendo-playlist:${pl.id}`,
          entityId: String(pl.id),
          kind: 'playlist',
          source: 'jamendo',
          title: pl.name,
          subtitle: pl.user_name ? `Curated by ${pl.user_name}` : 'Jamendo Playlist',
          artworkUrl: makeFallbackArtwork(`playlist-${pl.id}`),
          externalUrl: pl.shareurl || `https://www.jamendo.com/playlist/${pl.id}`,
          metaLabel: 'Playlist',
        });
      }
    }

    const firstRejection = [tracksRes, albumsRes, artistsRes, playlistsRes].find(
      (r) => r.status === 'rejected'
    ) as PromiseRejectedResult | undefined;

    const result: JamendoSearchResult = {
      tracks,
      entities,
      hasMore: shouldTracks && tracks.length >= limit,
      error:
        tracks.length === 0 && entities.length === 0 && firstRejection
          ? String(firstRejection.reason?.message || 'Unable to reach Jamendo API')
          : undefined,
    };

    if (!result.error) {
      setCached(cacheKey, result);
    }
    return result;
  } catch (err) {
    return {
      tracks: [],
      entities: [],
      hasMore: false,
      error: err instanceof Error ? err.message : 'Unable to reach Jamendo API',
    };
  }
}

export async function fetchJamendoCollection(
  kind: 'mood' | 'work',
  id: MoodTag | WorkTag,
  offset = 0,
  limit = 20
): Promise<{
  tracks: Track[];
  hasMore: boolean;
  error?: string;
  missingClientId?: boolean;
}> {
  if (!isJamendoConfigured()) {
    return { tracks: [], hasMore: false, missingClientId: true };
  }

  const meta =
    kind === 'mood'
      ? MOOD_COLLECTIONS[id as MoodTag]
      : WORK_COLLECTIONS[id as WorkTag];

  if (!meta) {
    return { tracks: [], hasMore: false };
  }

  const cacheKey = `collection:${kind}:${id}:${offset}:${limit}`;
  const cached = getCached<{ tracks: Track[]; hasMore: boolean }>(cacheKey);
  if (cached) return cached;

  try {
    // Primary query using Jamendo fuzzytags (space/plus separated tags)
    const fuzzyTags = meta.jamendoTags.join('+');
    let data = await fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
      fuzzytags: fuzzyTags,
      order: 'popularity_total',
      limit,
      offset,
      include: 'musicinfo',
      audioformat: 'mp32',
      imagesize: 600,
    });

    // Fallback to single primary tag or search query if fuzzytags combined are sparse
    if (data.results.length < 4 && offset === 0) {
      data = await fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
        tags: meta.jamendoTags[0],
        order: 'popularity_total',
        limit,
        offset,
        include: 'musicinfo',
        audioformat: 'mp32',
        imagesize: 600,
      });
    }

    if (data.results.length === 0 && offset === 0) {
      data = await fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
        search: meta.searchQueries[0],
        order: 'popularity_total',
        limit,
        offset,
        include: 'musicinfo',
        audioformat: 'mp32',
        imagesize: 600,
      });
    }

    const moodArr = kind === 'mood' ? [id as MoodTag] : [];
    const workArr = kind === 'work' ? [id as WorkTag] : [];

    const tracks = data.results
      .filter((t) => Boolean(t.audio))
      .map((t) => mapTrack(t, moodArr, workArr));

    const result = { tracks, hasMore: tracks.length >= limit };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    return {
      tracks: [],
      hasMore: false,
      error: err instanceof Error ? err.message : 'Could not load Jamendo collection',
    };
  }
}

export async function fetchJamendoAlbum(albumId: string): Promise<{
  album: JamendoAlbum | null;
  tracks: Track[];
  error?: string;
  missingClientId?: boolean;
}> {
  if (!isJamendoConfigured()) {
    return { album: null, tracks: [], missingClientId: true };
  }

  const cacheKey = `album:${albumId}`;
  const cached = getCached<{ album: JamendoAlbum | null; tracks: Track[] }>(cacheKey);
  if (cached) return cached;

  try {
    const data = await fetchJamendoEndpoint<RawJamendoAlbum>('/albums/tracks/', {
      id: albumId,
      audioformat: 'mp32',
      imagesize: 600,
    });

    const rawAlbum = data.results[0];
    if (!rawAlbum) {
      return { album: null, tracks: [] };
    }

    const artworkUrl = rawAlbum.image || makeFallbackArtwork(`album-${rawAlbum.id}`);
    const tracks = (rawAlbum.tracks ?? [])
      .filter((t) => Boolean(t.audio))
      .map((t) =>
        mapTrack(t, [], [], {
          albumId: String(rawAlbum.id),
          albumName: rawAlbum.name,
          albumImage: artworkUrl,
          releaseDate: rawAlbum.releasedate,
        })
      );

    const album: JamendoAlbum = {
      id: String(rawAlbum.id),
      title: rawAlbum.name,
      artistName: rawAlbum.artist_name,
      artistId: String(rawAlbum.artist_id),
      artworkUrl,
      releaseDate: rawAlbum.releasedate,
      shareUrl: rawAlbum.shareurl || `https://www.jamendo.com/album/${rawAlbum.id}`,
      tracks,
    };

    const result = { album, tracks };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    return {
      album: null,
      tracks: [],
      error: err instanceof Error ? err.message : 'Could not load album',
    };
  }
}

export async function fetchJamendoPlaylist(playlistId: string): Promise<{
  playlist: JamendoPlaylist | null;
  tracks: Track[];
  error?: string;
  missingClientId?: boolean;
}> {
  if (!isJamendoConfigured()) {
    return { playlist: null, tracks: [], missingClientId: true };
  }

  const cacheKey = `playlist:${playlistId}`;
  const cached = getCached<{ playlist: JamendoPlaylist | null; tracks: Track[] }>(cacheKey);
  if (cached) return cached;

  try {
    const data = await fetchJamendoEndpoint<RawJamendoPlaylist>('/playlists/tracks/', {
      id: playlistId,
      audioformat: 'mp32',
      imagesize: 600,
    });

    const raw = data.results[0];
    if (!raw) {
      return { playlist: null, tracks: [] };
    }

    const tracks = (raw.tracks ?? [])
      .filter((t) => Boolean(t.audio))
      .map((t) => mapTrack(t));

    const playlist: JamendoPlaylist = {
      id: String(raw.id),
      name: raw.name,
      userName: raw.user_name,
      creationDate: raw.creationdate,
      shareUrl: raw.shareurl || `https://www.jamendo.com/playlist/${raw.id}`,
      artworkUrl: tracks[0]?.artworkUrl || makeFallbackArtwork(`playlist-${raw.id}`),
      tracks,
    };

    const result = { playlist, tracks };
    setCached(cacheKey, result);
    return result;
  } catch (err) {
    return {
      playlist: null,
      tracks: [],
      error: err instanceof Error ? err.message : 'Could not load playlist',
    };
  }
}

export async function fetchJamendoArtistTracks(artistId: string): Promise<{
  tracks: Track[];
  error?: string;
}> {
  if (!isJamendoConfigured()) return { tracks: [] };
  const cacheKey = `artist-tracks:${artistId}`;
  const cached = getCached<Track[]>(cacheKey);
  if (cached) return { tracks: cached };

  try {
    const data = await fetchJamendoEndpoint<RawJamendoTrack>('/tracks/', {
      artist_id: artistId,
      order: 'popularity_total',
      limit: 25,
      include: 'musicinfo',
      audioformat: 'mp32',
      imagesize: 600,
    });
    const tracks = data.results.filter((t) => Boolean(t.audio)).map((t) => mapTrack(t));
    setCached(cacheKey, tracks);
    return { tracks };
  } catch (err) {
    return {
      tracks: [],
      error: err instanceof Error ? err.message : 'Could not load artist tracks',
    };
  }
}
