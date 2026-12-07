import type { IncomingMessage, ServerResponse } from 'node:http';
import type { Plugin } from 'vite';
import { loadEnv } from 'vite';

interface SpotifyTokenCache {
  accessToken: string;
  expiresAt: number;
}

interface CacheEntry {
  data: unknown;
  expiresAt: number;
}

export interface ApiTrackPayload {
  id: string;
  source: 'spotify' | 'youtube';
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
  palette: typeof DEFAULT_PALETTE;
  moodTags: string[];
  workTags: string[];
}

export interface ApiEntityPayload {
  id: string;
  kind: 'album' | 'artist' | 'playlist' | 'channel';
  source: 'spotify' | 'youtube';
  title: string;
  subtitle: string;
  artworkUrl: string;
  externalUrl: string;
  metaLabel?: string;
}

const ALLOWED_ARTWORK_HOSTS = new Set([
  'i.scdn.co',
  'mosaic.scdn.co',
  'image-cdn-ak.spotifycdn.com',
  'image-cdn-fa.spotifycdn.com',
  'i.ytimg.com',
  'yt3.ggpht.com',
  'lh3.googleusercontent.com',
]);

const COLLECTION_QUERIES: Record<string, string[]> = {
  // Moods
  happy: ['upbeat feel good pop hits', 'happy electronic dance anthems'],
  calm: ['ambient piano acoustic calm', 'peaceful instrumental soundscapes'],
  sad: ['emotional indie ballads acoustic', 'melancholic late night piano'],
  energetic: ['high energy electronic pop', 'driving synthwave dance'],
  romantic: ['romantic r&b neo soul', 'dreamy love songs chill'],
  focus: ['deep focus instrumental electronic', 'minimalist concentration music'],
  chill: ['downtempo chillout electronic', 'warm lofi beats relax'],
  motivated: ['motivational anthem hip hop', 'uplifting cinematic drive'],
  // Work modes
  gym: ['workout gym edm hip hop', 'high intensity training music'],
  office: ['instrumental lofi jazz office', 'calm office focus music'],
  typing: ['rhythmic minimal electronic', 'typing flow instrumental beats'],
  coding: ['deep focus coding synthwave', 'ambient electronic programming'],
  study: ['study music piano lofi', 'calm reading concentration'],
  commute: ['night drive synth pop', 'indie electronic commute vibes'],
  sleep: ['deep sleep ambient drone', 'peaceful night rain ambient'],
  cleaning: ['upbeat house disco pop', 'feel good cleaning playlist'],
};

const DEFAULT_PALETTE = {
  dominant: '#24103B',
  secondary: '#4C1D95',
  accent: '#A855F7',
  surface: '#0B0613',
  textPrimary: '#F8F7FC',
  textMuted: 'rgba(237, 233, 254, 0.74)',
};

function decodeHtmlEntities(str: string): string {
  return str
    .replace(/&amp;/g, '&')
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>');
}

function parseIso8601DurationMs(iso?: string): number {
  if (!iso) return 210000;
  const match = iso.match(/PT(?:(\d+)H)?(?:(\d+)M)?(?:(\d+)S)?/);
  if (!match) return 210000;
  const hours = Number(match[1] || 0);
  const mins = Number(match[2] || 0);
  const secs = Number(match[3] || 0);
  return (hours * 3600 + mins * 60 + secs) * 1000;
}

class RateLimitError extends Error {
  public retryAfterSec: number;
  constructor(message: string, retryAfterSec = 30) {
    super(message);
    this.retryAfterSec = retryAfterSec;
  }
}

async function fetchJsonWithRetry(
  url: string,
  init: RequestInit = {},
  retries = 2,
  onUnauthorized?: () => Promise<Record<string, string> | null>
): Promise<unknown> {
  let attempt = 0;
  let currentInit = init;

  while (true) {
    const res = await fetch(url, currentInit);

    if (res.status === 401 && onUnauthorized && attempt === 0) {
      const updatedHeaders = await onUnauthorized();
      if (updatedHeaders) {
        currentInit = { ...currentInit, headers: updatedHeaders };
        attempt += 1;
        continue;
      }
    }

    if (res.status === 429) {
      const retryHeader = Number(res.headers.get('Retry-After') || '2');
      if (attempt < retries && retryHeader <= 4) {
        await new Promise((r) => setTimeout(r, retryHeader * 1000));
        attempt += 1;
        continue;
      }
      throw new RateLimitError('Upstream API rate limit reached', retryHeader);
    }

    if (res.status >= 500 && attempt < retries) {
      await new Promise((r) => setTimeout(r, 400 * Math.pow(2, attempt)));
      attempt += 1;
      continue;
    }

    if (!res.ok) {
      const body = await res.text();
      throw new Error(`HTTP ${res.status}: ${body.slice(0, 180)}`);
    }
    return res.json();
  }
}

export function musicApiPlugin(): Plugin {
  let spotifyToken: SpotifyTokenCache | null = null;
  const apiCache = new Map<string, CacheEntry>();
  const CACHE_TTL_MS = 5 * 60 * 1000;
  const MAX_CACHE_ENTRIES = 120;

  const setBoundedCache = (key: string, data: unknown) => {
    if (apiCache.size >= MAX_CACHE_ENTRIES) {
      const oldestKey = apiCache.keys().next().value;
      if (oldestKey) apiCache.delete(oldestKey);
    }
    apiCache.set(key, { data, expiresAt: Date.now() + CACHE_TTL_MS });
  };

  return {
    name: 'aura-music-api-proxy',
    configureServer(server) {
      const env = loadEnv(server.config.mode, process.cwd(), '');
      const spotifyClientId = env.SPOTIFY_CLIENT_ID || process.env.SPOTIFY_CLIENT_ID || '';
      const spotifyClientSecret = env.SPOTIFY_CLIENT_SECRET || process.env.SPOTIFY_CLIENT_SECRET || '';
      const youtubeApiKey = env.YOUTUBE_API_KEY || process.env.YOUTUBE_API_KEY || '';

      const spotifyConfigured = Boolean(spotifyClientId && spotifyClientSecret);
      const youtubeConfigured = Boolean(youtubeApiKey);

      const getApiStatus = (rateLimited = false) => ({
        spotifyConfigured,
        youtubeConfigured,
        mode:
          spotifyConfigured || youtubeConfigured
            ? spotifyConfigured && youtubeConfigured
              ? 'live'
              : 'hybrid'
            : 'demo',
        rateLimited,
      });

      const getSpotifyAccessToken = async (forceRefresh = false): Promise<string | null> => {
        if (!spotifyConfigured) return null;
        if (!forceRefresh && spotifyToken && spotifyToken.expiresAt > Date.now() + 15000) {
          return spotifyToken.accessToken;
        }
        const credentials = Buffer.from(`${spotifyClientId}:${spotifyClientSecret}`).toString('base64');
        const res = await fetch('https://accounts.spotify.com/api/token', {
          method: 'POST',
          headers: {
            Authorization: `Basic ${credentials}`,
            'Content-Type': 'application/x-www-form-urlencoded',
          },
          body: 'grant_type=client_credentials',
        });
        if (!res.ok) {
          spotifyToken = null;
          return null;
        }
        const data = (await res.json()) as { access_token: string; expires_in: number };
        spotifyToken = {
          accessToken: data.access_token,
          expiresAt: Date.now() + data.expires_in * 1000,
        };
        return spotifyToken.accessToken;
      };

      const searchSpotify = async (
        query: string,
        offset = 0,
        limit = 12,
        includeEntities = true
      ): Promise<{ tracks: ApiTrackPayload[]; entities: ApiEntityPayload[] }> => {
        const token = await getSpotifyAccessToken();
        if (!token) return { tracks: [], entities: [] };

        const types = includeEntities && offset === 0 ? 'track,album,artist,playlist' : 'track';
        const params = new URLSearchParams({
          q: query,
          type: types,
          limit: String(limit),
          offset: String(offset),
        });

        const data = (await fetchJsonWithRetry(
          `https://api.spotify.com/v1/search?${params.toString()}`,
          { headers: { Authorization: `Bearer ${token}` } },
          2,
          async () => {
            const refreshed = await getSpotifyAccessToken(true);
            return refreshed ? { Authorization: `Bearer ${refreshed}` } : null;
          }
        )) as {
          tracks?: {
            items?: Array<{
              id: string;
              name: string;
              artists: Array<{ name: string }>;
              album: {
                name: string;
                release_date?: string;
                images?: Array<{ url: string }>;
              };
              duration_ms: number;
              preview_url?: string | null;
              popularity?: number;
              external_urls?: { spotify?: string };
            }>;
          };
          albums?: {
            items?: Array<{
              id: string;
              name: string;
              artists: Array<{ name: string }>;
              release_date?: string;
              images?: Array<{ url: string }>;
              external_urls?: { spotify?: string };
            } | null>;
          };
          artists?: {
            items?: Array<{
              id: string;
              name: string;
              genres?: string[];
              followers?: { total?: number };
              images?: Array<{ url: string }>;
              external_urls?: { spotify?: string };
            } | null>;
          };
          playlists?: {
            items?: Array<{
              id: string;
              name: string;
              owner?: { display_name?: string };
              tracks?: { total?: number };
              images?: Array<{ url: string }>;
              external_urls?: { spotify?: string };
            } | null>;
          };
        };

        const tracks: ApiTrackPayload[] = (data.tracks?.items ?? []).map((item) => ({
          id: `spotify:${item.id}`,
          source: 'spotify',
          sourceId: item.id,
          title: item.name,
          artists: item.artists.map((a) => a.name),
          album: item.album?.name,
          releaseDate: item.album?.release_date,
          artworkUrl: item.album?.images?.[0]?.url || '',
          durationMs: item.duration_ms,
          previewUrl: item.preview_url || undefined,
          spotifyUrl: item.external_urls?.spotify || `https://open.spotify.com/track/${item.id}`,
          popularity: item.popularity,
          isOfficialRelease: true,
          palette: DEFAULT_PALETTE,
          moodTags: [],
          workTags: [],
        }));

        const entities: ApiEntityPayload[] = [];
        for (const album of (data.albums?.items ?? []).slice(0, 4)) {
          if (!album) continue;
          entities.push({
            id: `sp-album:${album.id}`,
            kind: 'album',
            source: 'spotify',
            title: album.name,
            subtitle: album.artists.map((a) => a.name).join(', '),
            artworkUrl: album.images?.[0]?.url || '',
            externalUrl: album.external_urls?.spotify || `https://open.spotify.com/album/${album.id}`,
            metaLabel: album.release_date?.slice(0, 4),
          });
        }
        for (const artist of (data.artists?.items ?? []).slice(0, 4)) {
          if (!artist) continue;
          entities.push({
            id: `sp-artist:${artist.id}`,
            kind: 'artist',
            source: 'spotify',
            title: artist.name,
            subtitle: artist.genres?.slice(0, 2).join(' · ') || 'Artist',
            artworkUrl: artist.images?.[0]?.url || '',
            externalUrl: artist.external_urls?.spotify || `https://open.spotify.com/artist/${artist.id}`,
            metaLabel: 'Spotify Artist',
          });
        }
        for (const pl of (data.playlists?.items ?? []).slice(0, 4)) {
          if (!pl) continue;
          entities.push({
            id: `sp-playlist:${pl.id}`,
            kind: 'playlist',
            source: 'spotify',
            title: pl.name,
            subtitle: pl.owner?.display_name ? `By ${pl.owner.display_name}` : 'Spotify Playlist',
            artworkUrl: pl.images?.[0]?.url || '',
            externalUrl: pl.external_urls?.spotify || `https://open.spotify.com/playlist/${pl.id}`,
            metaLabel: pl.tracks?.total ? `${pl.tracks.total} tracks` : 'Playlist',
          });
        }

        return { tracks, entities };
      };

      const searchYouTube = async (
        query: string,
        limit = 10,
        includeCollections = true
      ): Promise<{ tracks: ApiTrackPayload[]; entities: ApiEntityPayload[] }> => {
        if (!youtubeConfigured) return { tracks: [], entities: [] };

        const videoParams = new URLSearchParams({
          part: 'snippet',
          q: `${query} official audio`,
          type: 'video',
          videoCategoryId: '10',
          maxResults: String(limit),
          key: youtubeApiKey,
        });

        const collectionParams = new URLSearchParams({
          part: 'snippet',
          q: query,
          type: 'playlist,channel',
          maxResults: '4',
          key: youtubeApiKey,
        });

        const [searchResRaw, collectionResRaw] = await Promise.all([
          fetchJsonWithRetry(
            `https://www.googleapis.com/youtube/v3/search?${videoParams.toString()}`
          ),
          includeCollections
            ? fetchJsonWithRetry(
                `https://www.googleapis.com/youtube/v3/search?${collectionParams.toString()}`
              ).catch(() => ({ items: [] }))
            : Promise.resolve({ items: [] }),
        ]);

        const searchRes = searchResRaw as {
          items?: Array<{
            id?: { videoId?: string };
            snippet?: {
              title: string;
              channelTitle: string;
              publishedAt?: string;
              thumbnails?: { high?: { url: string }; medium?: { url: string } };
            };
          }>;
        };

        const items = (searchRes.items ?? []).filter((i) => i.id?.videoId);
        const tracks: ApiTrackPayload[] = [];

        if (items.length > 0) {
          const ids = items.map((i) => i.id!.videoId!).join(',');
          const detailParams = new URLSearchParams({
            part: 'contentDetails,statistics',
            id: ids,
            key: youtubeApiKey,
          });
          const detailRes = (await fetchJsonWithRetry(
            `https://www.googleapis.com/youtube/v3/videos?${detailParams.toString()}`
          )) as {
            items?: Array<{
              id: string;
              contentDetails?: { duration?: string };
              statistics?: { viewCount?: string };
            }>;
          };

          const detailMap = new Map<string, { durationMs: number; viewCount?: number }>();
          for (const d of detailRes.items ?? []) {
            detailMap.set(d.id, {
              durationMs: parseIso8601DurationMs(d.contentDetails?.duration),
              viewCount: d.statistics?.viewCount ? Number(d.statistics.viewCount) : undefined,
            });
          }

          for (const item of items) {
            const videoId = item.id!.videoId!;
            const snippet = item.snippet!;
            const title = decodeHtmlEntities(snippet.title);
            const channel = decodeHtmlEntities(snippet.channelTitle);
            const thumb = snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || '';
            const details = detailMap.get(videoId);
            const isOfficial = /\b(vevo|official|topic|records)\b/i.test(channel) || /\bofficial (audio|music video|video)\b/i.test(title);

            tracks.push({
              id: `youtube:${videoId}`,
              source: 'youtube',
              sourceId: videoId,
              title,
              artists: [channel.replace(/ - Topic$/i, '')],
              album: 'YouTube Music',
              releaseDate: snippet.publishedAt?.slice(0, 10),
              artworkUrl: thumb,
              durationMs: details?.durationMs ?? 210000,
              viewCount: details?.viewCount,
              isOfficialRelease: isOfficial,
              youtubeUrl: `https://www.youtube.com/watch?v=${videoId}`,
              palette: DEFAULT_PALETTE,
              moodTags: [],
              workTags: [],
            });
          }
        }

        const collectionRes = collectionResRaw as {
          items?: Array<{
            id?: { playlistId?: string; channelId?: string };
            snippet?: {
              title: string;
              channelTitle: string;
              thumbnails?: { high?: { url: string }; medium?: { url: string } };
            };
          }>;
        };

        const entities: ApiEntityPayload[] = [];
        for (const item of collectionRes.items ?? []) {
          const snippet = item.snippet;
          if (!snippet) continue;
          const thumb = snippet.thumbnails?.high?.url || snippet.thumbnails?.medium?.url || '';
          if (item.id?.playlistId) {
            entities.push({
              id: `yt-playlist:${item.id.playlistId}`,
              kind: 'playlist',
              source: 'youtube',
              title: decodeHtmlEntities(snippet.title),
              subtitle: decodeHtmlEntities(snippet.channelTitle),
              artworkUrl: thumb,
              externalUrl: `https://www.youtube.com/playlist?list=${item.id.playlistId}`,
              metaLabel: 'YouTube Playlist',
            });
          } else if (item.id?.channelId) {
            entities.push({
              id: `yt-channel:${item.id.channelId}`,
              kind: 'channel',
              source: 'youtube',
              title: decodeHtmlEntities(snippet.title),
              subtitle: 'YouTube Music Channel',
              artworkUrl: thumb,
              externalUrl: `https://www.youtube.com/channel/${item.id.channelId}`,
              metaLabel: 'Channel',
            });
          }
        }

        return { tracks, entities };
      };

      const sendJson = (res: ServerResponse, status: number, body: unknown) => {
        res.statusCode = status;
        res.setHeader('Content-Type', 'application/json');
        res.end(JSON.stringify(body));
      };

      server.middlewares.use(async (req: IncomingMessage, res: ServerResponse, next) => {
        if (!req.url?.startsWith('/api/')) {
          next();
          return;
        }

        const url = new URL(req.url, 'http://localhost');

        if (url.pathname === '/api/health') {
          sendJson(res, 200, getApiStatus());
          return;
        }

        // Strict allowlisted image-only proxy for client-side canvas color extraction
        if (url.pathname === '/api/artwork-proxy') {
          const rawTarget = url.searchParams.get('url') || '';
          try {
            const parsed = new URL(rawTarget);
            if (parsed.protocol !== 'https:' || !ALLOWED_ARTWORK_HOSTS.has(parsed.hostname)) {
              sendJson(res, 403, { error: 'Artwork host not allowlisted' });
              return;
            }
            const upstream = await fetch(parsed.toString());
            if (!upstream.ok) {
              sendJson(res, upstream.status, { error: 'Artwork unavailable' });
              return;
            }
            const contentType = upstream.headers.get('content-type') || 'image/jpeg';
            if (!contentType.startsWith('image/')) {
              sendJson(res, 400, { error: 'Invalid artwork content type' });
              return;
            }
            const arrayBuf = await upstream.arrayBuffer();
            res.statusCode = 200;
            res.setHeader('Content-Type', contentType);
            res.setHeader('Cache-Control', 'public, max-age=3600');
            res.setHeader('Access-Control-Allow-Origin', '*');
            res.end(Buffer.from(arrayBuf));
          } catch {
            sendJson(res, 400, { error: 'Invalid artwork URL' });
          }
          return;
        }

        if (url.pathname === '/api/search') {
          const q = (url.searchParams.get('q') || '').trim();
          const source = url.searchParams.get('source') || 'all';
          const offset = Number(url.searchParams.get('offset') || '0');
          const cacheKey = `search:${q.toLowerCase()}:${source}:${offset}`;

          const cached = apiCache.get(cacheKey);
          if (cached && cached.expiresAt > Date.now()) {
            sendJson(res, 200, cached.data);
            return;
          }

          if (!q || (!spotifyConfigured && !youtubeConfigured)) {
            sendJson(res, 200, {
              tracks: [],
              entities: [],
              hasMore: false,
              apiStatus: getApiStatus(),
            });
            return;
          }

          try {
            const tasks: Promise<{ tracks: ApiTrackPayload[]; entities: ApiEntityPayload[] }>[] = [];
            if ((source === 'all' || source === 'spotify') && spotifyConfigured) {
              tasks.push(searchSpotify(q, offset, 12, true));
            }
            if ((source === 'all' || source === 'youtube') && youtubeConfigured && offset === 0) {
              tasks.push(searchYouTube(q, 10, true));
            }

            const results = await Promise.allSettled(tasks);
            let rateLimited = false;
            const tracks: ApiTrackPayload[] = [];
            const entities: ApiEntityPayload[] = [];

            for (const r of results) {
              if (r.status === 'fulfilled') {
                tracks.push(...r.value.tracks);
                entities.push(...r.value.entities);
              } else if (r.reason instanceof RateLimitError) {
                rateLimited = true;
              }
            }

            const payload = {
              tracks,
              entities,
              hasMore: spotifyConfigured && tracks.some((t) => t.source === 'spotify') && tracks.length >= 10,
              apiStatus: getApiStatus(rateLimited),
              error: rateLimited ? 'Rate limit reached on one provider; showing available results.' : undefined,
            };
            setBoundedCache(cacheKey, payload);
            sendJson(res, 200, payload);
          } catch (err) {
            sendJson(res, 200, {
              tracks: [],
              entities: [],
              hasMore: false,
              apiStatus: getApiStatus(err instanceof RateLimitError),
              error: err instanceof Error ? err.message : 'Upstream API error',
            });
          }
          return;
        }

        if (url.pathname === '/api/collection') {
          const id = (url.searchParams.get('id') || '').toLowerCase();
          const queryIdx = Math.floor(Date.now() / (15 * 60 * 1000)) % 2;
          const cacheKey = `col:${id}:${queryIdx}`;

          const cached = apiCache.get(cacheKey);
          if (cached && cached.expiresAt > Date.now()) {
            sendJson(res, 200, cached.data);
            return;
          }

          const queries = COLLECTION_QUERIES[id];
          if (!queries || (!spotifyConfigured && !youtubeConfigured)) {
            sendJson(res, 200, { tracks: [], entities: [], apiStatus: getApiStatus() });
            return;
          }

          const activeQuery = queries[queryIdx % queries.length];

          try {
            const [sp, yt] = await Promise.allSettled([
              spotifyConfigured ? searchSpotify(activeQuery, 0, 12, true) : Promise.resolve({ tracks: [], entities: [] }),
              youtubeConfigured ? searchYouTube(activeQuery, 10, true) : Promise.resolve({ tracks: [], entities: [] }),
            ]);

            const rateLimited =
              (sp.status === 'rejected' && sp.reason instanceof RateLimitError) ||
              (yt.status === 'rejected' && yt.reason instanceof RateLimitError);

            const tracks = [
              ...(sp.status === 'fulfilled' ? sp.value.tracks : []),
              ...(yt.status === 'fulfilled' ? yt.value.tracks : []),
            ];
            const entities = [
              ...(sp.status === 'fulfilled' ? sp.value.entities : []),
              ...(yt.status === 'fulfilled' ? yt.value.entities : []),
            ];

            const payload = { tracks, entities, apiStatus: getApiStatus(rateLimited) };
            setBoundedCache(cacheKey, payload);
            sendJson(res, 200, payload);
          } catch {
            sendJson(res, 200, { tracks: [], entities: [], apiStatus: getApiStatus() });
          }
          return;
        }

        next();
      });
    },
  };
}
