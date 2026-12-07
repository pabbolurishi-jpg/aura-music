import { ExternalLink, Radio } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { Track } from '../types/music';

interface ExternalEmbedPlayerProps {
  track: Track;
  isPlaying: boolean;
  volume: number;
  isMuted: boolean;
  onSyncPlayState?: (playing: boolean) => void;
  onEnded?: () => void;
}

interface SpotifyPlayerInstance {
  connect: () => Promise<boolean>;
  disconnect: () => void;
  addListener: (event: string, cb: (payload: unknown) => void) => void;
  setVolume: (vol: number) => Promise<void>;
  pause: () => Promise<void>;
  resume: () => Promise<void>;
}

declare global {
  interface Window {
    YT?: {
      Player: new (
        element: HTMLElement | string,
        options: {
          videoId: string;
          playerVars?: Record<string, number | string>;
          events?: {
            onReady?: (event: { target: YTPlayerInstance }) => void;
            onStateChange?: (event: { data: number }) => void;
            onError?: () => void;
          };
        }
      ) => YTPlayerInstance;
    };
    onYouTubeIframeAPIReady?: () => void;
    Spotify?: {
      Player: new (options: {
        name: string;
        getOAuthToken: (cb: (token: string) => void) => void;
        volume?: number;
      }) => SpotifyPlayerInstance;
    };
    onSpotifyWebPlaybackSDKReady?: () => void;
  }
}

interface YTPlayerInstance {
  playVideo: () => void;
  pauseVideo: () => void;
  setVolume: (vol: number) => void;
  mute: () => void;
  unMute: () => void;
  destroy: () => void;
}

const SPOTIFY_USER_TOKEN_KEY = 'aura_spotify_user_token';

/**
 * Official Spotify Web Playback SDK / Spotify Embed + Official YouTube IFrame Player.
 * Never downloads, rips, or bypasses third-party audio or DRM.
 */
export function ExternalEmbedPlayer({
  track,
  isPlaying,
  volume,
  isMuted,
  onSyncPlayState,
  onEnded,
}: ExternalEmbedPlayerProps) {
  const ytContainerRef = useRef<HTMLDivElement | null>(null);
  const ytPlayerRef = useRef<YTPlayerInstance | null>(null);
  const spPlayerRef = useRef<SpotifyPlayerInstance | null>(null);

  const [ytError, setYtError] = useState(false);
  const [spotifySdkReady, setSpotifySdkReady] = useState(false);
  const [spotifyDeviceId, setSpotifyDeviceId] = useState<string | null>(null);

  // Optional Spotify Web Playback SDK initialization when a user Premium OAuth token is present
  useEffect(() => {
    if (track.source !== 'spotify') return;
    let token: string | null = null;
    try {
      token = window.sessionStorage.getItem(SPOTIFY_USER_TOKEN_KEY);
    } catch {
      token = null;
    }
    if (!token) {
      setSpotifySdkReady(false);
      return;
    }

    let cancelled = false;
    const initSdk = () => {
      if (cancelled || !window.Spotify?.Player) return;
      const player = new window.Spotify.Player({
        name: 'AURA Music Web Player',
        getOAuthToken: (cb) => cb(token!),
        volume: isMuted ? 0 : volume,
      });

      player.addListener('ready', (payload) => {
        const { device_id } = payload as { device_id: string };
        if (!cancelled) {
          setSpotifyDeviceId(device_id);
          setSpotifySdkReady(true);
        }
      });

      player.addListener('not_ready', () => {
        if (!cancelled) setSpotifySdkReady(false);
      });

      player.addListener('authentication_error', () => {
        try {
          window.sessionStorage.removeItem(SPOTIFY_USER_TOKEN_KEY);
        } catch {
          // Ignore storage error
        }
        if (!cancelled) setSpotifySdkReady(false);
      });

      void player.connect();
      spPlayerRef.current = player;
    };

    if (window.Spotify?.Player) {
      initSdk();
    } else {
      window.onSpotifyWebPlaybackSDKReady = initSdk;
      if (!document.querySelector('script[src="https://sdk.scdn.co/spotify-player.js"]')) {
        const script = document.createElement('script');
        script.src = 'https://sdk.scdn.co/spotify-player.js';
        script.async = true;
        document.body.appendChild(script);
      }
    }

    return () => {
      cancelled = true;
      spPlayerRef.current?.disconnect();
      spPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.source]);

  // Trigger playback on Spotify Web Playback SDK device if ready
  useEffect(() => {
    if (track.source !== 'spotify' || !spotifySdkReady || !spotifyDeviceId) return;
    let token: string | null = null;
    try {
      token = window.sessionStorage.getItem(SPOTIFY_USER_TOKEN_KEY);
    } catch {
      return;
    }
    if (!token) return;

    if (isPlaying) {
      void fetch(`https://api.spotify.com/v1/me/player/play?device_id=${spotifyDeviceId}`, {
        method: 'PUT',
        headers: {
          Authorization: `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ uris: [`spotify:track:${track.sourceId}`] }),
      }).catch(() => setSpotifySdkReady(false));
    } else {
      void spPlayerRef.current?.pause();
    }
  }, [track.source, track.sourceId, isPlaying, spotifySdkReady, spotifyDeviceId]);

  // YouTube IFrame Player lifecycle
  useEffect(() => {
    if (track.source !== 'youtube' || !track.sourceId) return;
    setYtError(false);

    let cancelled = false;
    const initPlayer = () => {
      if (cancelled || !ytContainerRef.current || !window.YT?.Player) return;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = new window.YT.Player(ytContainerRef.current, {
        videoId: track.sourceId,
        playerVars: {
          autoplay: isPlaying ? 1 : 0,
          rel: 0,
          modestbranding: 1,
        },
        events: {
          onReady: (e) => {
            e.target.setVolume(Math.round(volume * 100));
            if (isMuted) e.target.mute();
            else e.target.unMute();
            if (isPlaying) e.target.playVideo();
          },
          onStateChange: (e) => {
            if (e.data === 0) onEnded?.();
            if (e.data === 1) onSyncPlayState?.(true);
            if (e.data === 2) onSyncPlayState?.(false);
          },
          onError: () => {
            setYtError(true);
          },
        },
      });
    };

    if (window.YT?.Player) {
      initPlayer();
    } else {
      const existing = document.querySelector('script[src="https://www.youtube.com/iframe_api"]');
      if (!existing) {
        const tag = document.createElement('script');
        tag.src = 'https://www.youtube.com/iframe_api';
        document.head.appendChild(tag);
      }
      window.onYouTubeIframeAPIReady = initPlayer;
    }

    return () => {
      cancelled = true;
      ytPlayerRef.current?.destroy();
      ytPlayerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [track.id, track.source, track.sourceId]);

  useEffect(() => {
    if (track.source !== 'youtube' || !ytPlayerRef.current) return;
    try {
      if (isPlaying) ytPlayerRef.current.playVideo();
      else ytPlayerRef.current.pauseVideo();
    } catch {
      // Ignore YT readiness race
    }
  }, [isPlaying, track.source]);

  useEffect(() => {
    if (track.source !== 'youtube' || !ytPlayerRef.current) return;
    try {
      ytPlayerRef.current.setVolume(Math.round(volume * 100));
      if (isMuted) ytPlayerRef.current.mute();
      else ytPlayerRef.current.unMute();
    } catch {
      // Ignore YT readiness race
    }
  }, [volume, isMuted, track.source]);

  if (track.source === 'spotify') {
    return (
      <div className="mt-4 w-full space-y-2.5">
        {spotifySdkReady ? (
          <div className="flex items-center justify-between rounded-2xl border border-emerald-400/25 bg-emerald-500/10 px-4 py-3 text-xs text-emerald-200">
            <span className="inline-flex items-center gap-2 font-medium">
              <Radio className="h-4 w-4 animate-pulse text-emerald-300" />
              Streaming via Spotify Web Playback SDK
            </span>
          </div>
        ) : (
          <iframe
            title={`Spotify player for ${track.title}`}
            src={`https://open.spotify.com/embed/track/${track.sourceId}?utm_source=generator&theme=0`}
            width="100%"
            height="152"
            allow="autoplay; clipboard-write; encrypted-media; fullscreen; picture-in-picture"
            loading="lazy"
            className="rounded-2xl border border-white/10 bg-black/40"
          />
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-white/50">
            Official Spotify playback {spotifySdkReady ? 'active' : 'via Spotify Embed'}
          </span>
          {track.spotifyUrl && (
            <a
              href={track.spotifyUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-emerald-400/30 bg-emerald-500/15 px-4 py-1.5 text-xs font-medium text-emerald-200 transition hover:bg-emerald-500/25"
            >
              Open in Spotify
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  if (track.source === 'youtube') {
    return (
      <div className="mt-4 w-full space-y-2.5">
        {ytError ? (
          <div className="rounded-2xl border border-rose-400/25 bg-rose-500/10 p-4 text-xs text-rose-200">
            Embedded playback is restricted by this video’s uploader. You can watch it directly on YouTube.
          </div>
        ) : (
          <div className="aspect-video w-full overflow-hidden rounded-2xl border border-white/10 bg-black/60">
            <div ref={ytContainerRef} className="h-full w-full" />
          </div>
        )}
        <div className="flex flex-wrap items-center justify-between gap-2">
          <span className="text-[11px] text-white/50">
            Official YouTube IFrame Player
          </span>
          {track.youtubeUrl && (
            <a
              href={track.youtubeUrl}
              target="_blank"
              rel="noreferrer"
              className="inline-flex items-center gap-2 rounded-full border border-rose-400/30 bg-rose-500/15 px-4 py-1.5 text-xs font-medium text-rose-200 transition hover:bg-rose-500/25"
            >
              Watch on YouTube
              <ExternalLink className="h-3.5 w-3.5" />
            </a>
          )}
        </div>
      </div>
    );
  }

  return null;
}
