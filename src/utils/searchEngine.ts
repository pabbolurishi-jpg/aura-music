import { LOCAL_CATALOG } from '../data/catalog';
import { MOOD_COLLECTIONS, WORK_COLLECTIONS } from '../data/collections';
import type {
  ApiStatus,
  DiscoveryEntity,
  MoodTag,
  SourceFilter,
  Track,
  WorkTag,
} from '../types/music';

const NOISE_VIDEO_PATTERN = /\b(cover|karaoke|reaction|reacts|tutorial|8d audio|slowed \+ reverb|nightcore|sped up|parody|live fan cam|ringtone)\b/i;
const OFFICIAL_CHANNEL_PATTERN = /\b(vevo|official|records|music|topic)\b/i;
const TITLE_DECORATION_PATTERN = /\((?:official\s*(?:music\s*)?(?:audio|video|lyric\s*video|visualizer)|audio|hd|4k|lyrics?)\)|\[(?:official\s*(?:music\s*)?(?:audio|video|lyric\s*video|visualizer)|audio|hd|4k|lyrics?)\]/gi;
const FEAT_PATTERN = /\s*(?:\(|\[)?\b(?:feat\.?|ft\.?|featuring)\b[^)\]]*(?:\)|\])?/gi;

export interface SearchResponse {
  tracks: Track[];
  entities: DiscoveryEntity[];
  hasMore: boolean;
  apiStatus: ApiStatus;
  fromCache?: boolean;
  error?: string;
}

const clientCache = new Map<string, { data: SearchResponse; expiresAt: number }>();
const CACHE_TTL_MS = 3 * 60 * 1000;

/**
 * Filter out obvious covers, karaoke, reaction videos, or low-quality uploads on YouTube.
 */
export function isLowQualityYouTubeUpload(
  title: string,
  channelTitle: string,
  query: string
): boolean {
  const lowerQuery = query.toLowerCase();
  if (/(cover|karaoke|remix|reaction)/.test(lowerQuery)) {
    return false;
  }
  if (NOISE_VIDEO_PATTERN.test(title)) {
    return true;
  }
  if (/\b(reaction|reacts)\b/i.test(channelTitle)) {
    return true;
  }
  return false;
}

/**
 * Normalize track title + primary artist into a canonical signature for near-identical
 * cross-platform deduplication (e.g., Spotify "Track" vs YouTube "Artist - Track (Official Audio)").
 */
export function normalizeTrackSignature(track: Track): string {
  const primaryArtist = (track.artists[0] ?? '')
    .toLowerCase()
    .replace(/\s*-\s*topic$/i, '')
    .replace(/vevo$/i, '')
    .replace(/[^a-z0-9]/g, '');

  let cleanTitle = track.title
    .toLowerCase()
    .replace(TITLE_DECORATION_PATTERN, ' ')
    .replace(FEAT_PATTERN, ' ');

  // Strip "Artist - Title" prefix common on YouTube uploads when artist matches
  if (primaryArtist && cleanTitle.includes(' - ')) {
    const parts = cleanTitle.split(' - ');
    const leftNorm = parts[0].replace(/[^a-z0-9]/g, '');
    if (leftNorm && (leftNorm.includes(primaryArtist) || primaryArtist.includes(leftNorm))) {
      cleanTitle = parts.slice(1).join(' ');
    }
  }

  const normTitle = cleanTitle.replace(/[^a-z0-9]/g, '');
  if (!normTitle) return track.id;
  return `${primaryArtist}::${normTitle}`;
}

/**
 * Deduplicate exact IDs and near-identical tracks across Spotify & YouTube,
 * keeping whichever version appears first (already ranked with official releases higher).
 */
export function deduplicateNearIdenticalTracks(tracks: Track[]): Track[] {
  const seenIds = new Set<string>();
  const seenSignatures = new Set<string>();
  const result: Track[] = [];

  for (const track of tracks) {
    if (seenIds.has(track.id)) continue;
    const sig = normalizeTrackSignature(track);
    if (seenSignatures.has(sig)) continue;

    seenIds.add(track.id);
    seenSignatures.add(sig);
    result.push(track);
  }

  return result;
}

/**
 * Intelligent ranking that prioritizes exact title/artist matches,
 * official releases, official YouTube channels / view counts, and Spotify popularity.
 */
export function rankTracks(tracks: Track[], query: string): Track[] {
  const q = query.trim().toLowerCase();

  const scoreTrack = (track: Track): number => {
    let score = 0;
    const title = track.title.toLowerCase();
    const artistStr = track.artists.join(' ').toLowerCase();
    const album = (track.album ?? '').toLowerCase();

    if (q) {
      if (title === q) score += 130;
      else if (title.startsWith(q)) score += 85;
      else if (title.includes(q)) score += 50;

      if (artistStr === q) score += 105;
      else if (artistStr.includes(q)) score += 65;

      if (album.includes(q)) score += 25;
      if (track.moodTags.some((m) => m.includes(q))) score += 28;
      if (track.workTags.some((w) => w.includes(q))) score += 28;
    }

    if (track.isOfficialRelease) {
      score += 32;
    }

    if (track.source === 'spotify') {
      score += 24 + Math.round((track.popularity ?? 50) / 4);
    }

    if (track.source === 'youtube') {
      if (/\bofficial (audio|music video|video)\b/i.test(track.title)) score += 36;
      if (OFFICIAL_CHANNEL_PATTERN.test(artistStr)) score += 28;
      if (track.viewCount && track.viewCount > 1_000_000) score += 14;
      if (q && isLowQualityYouTubeUpload(track.title, artistStr, q)) score -= 110;
    }

    if (track.isPremiumPick) score += 6;
    return score;
  };

  return [...tracks].sort((a, b) => scoreTrack(b) - scoreTrack(a));
}

export function searchLocalCatalog(query: string): Track[] {
  const q = query.trim().toLowerCase();
  if (!q) return LOCAL_CATALOG;

  const matched = LOCAL_CATALOG.filter((track) => {
    const hay = [
      track.title,
      ...track.artists,
      track.album ?? '',
      ...track.moodTags,
      ...track.workTags,
    ]
      .join(' ')
      .toLowerCase();
    return hay.includes(q);
  });

  return rankTracks(matched, q);
}

async function fetchWithRetry(url: string, retries = 2): Promise<Response> {
  let attempt = 0;
  while (true) {
    const res = await fetch(url);
    if (res.status === 429 && attempt < retries) {
      const retryAfter = Number(res.headers.get('Retry-After') || '1');
      await new Promise((r) => setTimeout(r, Math.min(4000, retryAfter * 1000)));
      attempt += 1;
      continue;
    }
    if (res.status >= 500 && attempt < retries) {
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      attempt += 1;
      continue;
    }
    return res;
  }
}

export async function getApiStatus(): Promise<ApiStatus> {
  try {
    const res = await fetch('/api/health');
    if (!res.ok) throw new Error('Health unavailable');
    return (await res.json()) as ApiStatus;
  } catch {
    return { spotifyConfigured: false, youtubeConfigured: false, mode: 'demo' };
  }
}

export async function searchMusicCatalog(
  query: string,
  sourceFilter: SourceFilter = 'all',
  offset = 0
): Promise<SearchResponse> {
  const trimmed = query.trim();
  const cacheKey = `${trimmed.toLowerCase()}::${sourceFilter}::${offset}`;
  const cached = clientCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return { ...cached.data, fromCache: true };
  }

  const localMatches = sourceFilter === 'all' ? searchLocalCatalog(trimmed) : [];

  if (!trimmed) {
    const status = await getApiStatus();
    const tracks = sourceFilter === 'all' ? localMatches.slice(offset, offset + 20) : [];
    return {
      tracks,
      entities: [],
      hasMore: sourceFilter === 'all' && localMatches.length > offset + 20,
      apiStatus: status,
    };
  }

  try {
    const params = new URLSearchParams({
      q: trimmed,
      source: sourceFilter,
      offset: String(offset),
    });
    const res = await fetchWithRetry(`/api/search?${params.toString()}`);
    if (!res.ok) {
      throw new Error(`Search endpoint returned ${res.status}`);
    }
    const payload = (await res.json()) as {
      tracks: Track[];
      entities?: DiscoveryEntity[];
      hasMore: boolean;
      apiStatus: ApiStatus;
      error?: string;
    };

    const filteredRemote = payload.tracks.filter((t) => {
      if (t.source === 'youtube') {
        return !isLowQualityYouTubeUpload(t.title, t.artists.join(' '), trimmed);
      }
      return true;
    });

    const hasLiveApi = payload.apiStatus.spotifyConfigured || payload.apiStatus.youtubeConfigured;
    const pool =
      hasLiveApi || sourceFilter !== 'all'
        ? filteredRemote
        : offset === 0
          ? localMatches
          : localMatches.slice(offset, offset + 20);

    // Rank official releases first, then deduplicate near-identical cross-platform tracks
    const ranked = rankTracks(pool, trimmed);
    const deduped = deduplicateNearIdenticalTracks(ranked);

    const entities = (payload.entities ?? []).filter((entity) =>
      sourceFilter === 'all' ? true : entity.source === sourceFilter
    );

    const response: SearchResponse = {
      tracks: deduped,
      entities,
      hasMore:
        payload.hasMore ||
        (!hasLiveApi && sourceFilter === 'all' && localMatches.length > offset + 20),
      apiStatus: payload.apiStatus,
      error: payload.error,
    };
    clientCache.set(cacheKey, { data: response, expiresAt: Date.now() + CACHE_TTL_MS });
    return response;
  } catch {
    const fallbackTracks = sourceFilter === 'all' ? localMatches.slice(offset, offset + 20) : [];
    return {
      tracks: fallbackTracks,
      entities: [],
      hasMore: sourceFilter === 'all' && localMatches.length > offset + 20,
      apiStatus: { spotifyConfigured: false, youtubeConfigured: false, mode: 'demo' },
      error: 'Network unavailable; showing offline catalog.',
    };
  }
}

export async function fetchCollectionTracks(
  kind: 'mood' | 'work',
  id: MoodTag | WorkTag
): Promise<{
  tracks: Track[];
  entities: DiscoveryEntity[];
  apiStatus: ApiStatus;
  isDynamicApi: boolean;
}> {
  const localTracks = LOCAL_CATALOG.filter((t) =>
    kind === 'mood'
      ? t.moodTags.includes(id as MoodTag)
      : t.workTags.includes(id as WorkTag)
  );

  const meta =
    kind === 'mood'
      ? MOOD_COLLECTIONS[id as MoodTag]
      : WORK_COLLECTIONS[id as WorkTag];

  if (!meta) {
    return {
      tracks: localTracks,
      entities: [],
      apiStatus: { spotifyConfigured: false, youtubeConfigured: false, mode: 'demo' },
      isDynamicApi: false,
    };
  }

  const cacheKey = `col::${kind}::${id}`;
  const cached = clientCache.get(cacheKey);
  if (cached && cached.expiresAt > Date.now()) {
    return {
      tracks: cached.data.tracks,
      entities: cached.data.entities,
      apiStatus: cached.data.apiStatus,
      isDynamicApi: cached.data.tracks.some((t) => t.source !== 'local'),
    };
  }

  try {
    const res = await fetchWithRetry(`/api/collection?kind=${kind}&id=${id}`);
    if (!res.ok) throw new Error('Collection fetch failed');
    const payload = (await res.json()) as {
      tracks: Track[];
      entities?: DiscoveryEntity[];
      apiStatus: ApiStatus;
    };

    const cleanedRemote = payload.tracks.filter((t) =>
      t.source === 'youtube' ? !isLowQualityYouTubeUpload(t.title, t.artists.join(' '), id) : true
    );

    const hasDynamic = cleanedRemote.length > 0;
    // Use dynamic API tracks directly when available; fall back to local catalog only when offline/unconfigured
    const finalTracks = hasDynamic
      ? deduplicateNearIdenticalTracks(rankTracks(cleanedRemote, ''))
      : localTracks;

    const entities = payload.entities ?? [];
    clientCache.set(cacheKey, {
      data: {
        tracks: finalTracks,
        entities,
        hasMore: false,
        apiStatus: payload.apiStatus,
      },
      expiresAt: Date.now() + CACHE_TTL_MS,
    });

    return {
      tracks: finalTracks,
      entities,
      apiStatus: payload.apiStatus,
      isDynamicApi: hasDynamic,
    };
  } catch {
    return {
      tracks: localTracks,
      entities: [],
      apiStatus: { spotifyConfigured: false, youtubeConfigured: false, mode: 'demo' },
      isDynamicApi: false,
    };
  }
}
