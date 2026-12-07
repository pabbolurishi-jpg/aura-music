import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { SourceBadge } from '../components/SourceBadge';
import { MOOD_LIST, WORK_LIST } from '../data/collections';
import { HomePage } from '../pages/HomePage';
import { SearchPage } from '../pages/SearchPage';
import { usePlayerStore } from '../store/usePlayerStore';
import type { Track } from '../types/music';
import {
  DEFAULT_AURA_PALETTE,
  darkenForBackground,
  getAccessibleTextColors,
  getRelativeLuminance,
  rgbToHex,
} from '../utils/colorExtractor';
import { formatDurationMs, getTimeGreeting } from '../utils/format';
import {
  clearJamendoCache,
  fetchJamendoAlbum,
  fetchJamendoCollection,
  searchJamendo,
} from '../utils/jamendoApi';

const SAMPLE_TRACK: Track = {
  id: 'jamendo:12345',
  source: 'jamendo',
  sourceId: '12345',
  title: 'Nebula Drift',
  artists: ['Aurora Collective'],
  artistId: '900',
  album: 'Midnight Signals',
  albumId: '777',
  artworkUrl: 'https://usercontent.jamendo.com?type=album&id=777&width=600',
  durationMs: 214000,
  audioUrl: 'https://mp3d.jamendo.com/download/track/12345/mp32/',
  jamendoUrl: 'https://www.jamendo.com/track/12345',
  tags: ['ambient', 'chillout'],
  palette: DEFAULT_AURA_PALETTE,
  moodTags: ['calm'],
  workTags: ['coding'],
};

afterEach(() => {
  vi.unstubAllEnvs();
  vi.unstubAllGlobals();
  clearJamendoCache();
});

describe('Jamendo Mood & Work-Mode Definitions', () => {
  it('defines all 8 moods and 8 work modes with Jamendo tag queries', () => {
    expect(MOOD_LIST).toHaveLength(8);
    expect(WORK_LIST).toHaveLength(8);

    for (const mood of MOOD_LIST) {
      expect(mood.jamendoTags.length).toBeGreaterThan(0);
    }
    for (const work of WORK_LIST) {
      expect(work.jamendoTags.length).toBeGreaterThan(0);
    }
  });
});

describe('Jamendo API v3.0 Client', () => {
  it('gracefully reports missingClientId when VITE_JAMENDO_CLIENT_ID is unset', async () => {
    vi.stubEnv('VITE_JAMENDO_CLIENT_ID', '');
    const res = await searchJamendo('ambient');
    expect(res.missingClientId).toBe(true);
    expect(res.tracks).toEqual([]);
  });

  it('parses Jamendo search results, caches responses, and loads album tracks', async () => {
    vi.stubEnv('VITE_JAMENDO_CLIENT_ID', 'test_client_id');

    const fetchMock = vi.fn().mockImplementation((url: string) => {
      if (url.includes('/albums/tracks/')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              headers: { status: 'success', code: 0 },
              results: [
                {
                  id: '777',
                  name: 'Midnight Signals',
                  releasedate: '2025-02-14',
                  artist_id: '900',
                  artist_name: 'Aurora Collective',
                  image: 'https://usercontent.jamendo.com/777.jpg',
                  tracks: [
                    {
                      id: '12345',
                      name: 'Nebula Drift',
                      duration: 214,
                      artist_id: '900',
                      artist_name: 'Aurora Collective',
                      audio: 'https://mp3d.jamendo.com/track/12345.mp3',
                    },
                  ],
                },
              ],
            }),
        });
      }

      if (url.includes('/tracks/')) {
        return Promise.resolve({
          ok: true,
          status: 200,
          json: () =>
            Promise.resolve({
              headers: { status: 'success', code: 0 },
              results: [
                {
                  id: '12345',
                  name: 'Nebula Drift',
                  duration: 214,
                  artist_id: '900',
                  artist_name: 'Aurora Collective',
                  album_id: '777',
                  album_name: 'Midnight Signals',
                  album_image: 'https://usercontent.jamendo.com/777.jpg',
                  audio: 'https://mp3d.jamendo.com/track/12345.mp3',
                  musicinfo: { tags: { genres: ['ambient'], vartags: ['chillout'] } },
                },
              ],
            }),
        });
      }

      return Promise.resolve({
        ok: true,
        status: 200,
        json: () => Promise.resolve({ headers: { status: 'success', code: 0 }, results: [] }),
      });
    });

    vi.stubGlobal('fetch', fetchMock);

    const searchRes = await searchJamendo('nebula', 'all', 0, 16);
    expect(searchRes.tracks).toHaveLength(1);
    expect(searchRes.tracks[0].source).toBe('jamendo');
    expect(searchRes.tracks[0].audioUrl).toContain('mp3d.jamendo.com');

    // Second identical search hits TTL cache
    const callCountBefore = fetchMock.mock.calls.length;
    await searchJamendo('nebula', 'all', 0, 16);
    expect(fetchMock.mock.calls.length).toBe(callCountBefore);

    const colRes = await fetchJamendoCollection('mood', 'calm');
    expect(colRes.tracks[0].moodTags).toContain('calm');

    const albumRes = await fetchJamendoAlbum('777');
    expect(albumRes.album?.title).toBe('Midnight Signals');
    expect(albumRes.tracks).toHaveLength(1);
    expect(albumRes.tracks[0].albumId).toBe('777');
  });
});

describe('Color Extraction & Accessibility', () => {
  it('darkens bright colors to stay accessible behind white text', () => {
    const darkened = darkenForBackground({ r: 245, g: 180, b: 255 }, 0.09);
    expect(getRelativeLuminance(darkened)).toBeLessThanOrEqual(0.095);
    const textColors = getAccessibleTextColors(rgbToHex(darkened));
    expect(textColors.textPrimary).toBe('#FAF8FF');
  });
});

describe('Player Store & Format Utilities', () => {
  it('formats durations and time-of-day greetings cleanly', () => {
    expect(formatDurationMs(214000)).toBe('3:34');
    expect(getTimeGreeting(new Date('2026-05-01T09:00:00'))).toBe('Good morning');
    expect(getTimeGreeting(new Date('2026-05-01T20:00:00'))).toBe('Good evening');
  });

  it('supports play, like, and queue actions in Zustand store', () => {
    const store = usePlayerStore.getState();
    store.playTrack(SAMPLE_TRACK, [SAMPLE_TRACK]);
    expect(usePlayerStore.getState().currentTrack?.id).toBe(SAMPLE_TRACK.id);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    const beforeLiked = usePlayerStore.getState().likedIds.includes(SAMPLE_TRACK.id);
    store.toggleLike(SAMPLE_TRACK.id, SAMPLE_TRACK);
    expect(usePlayerStore.getState().likedIds.includes(SAMPLE_TRACK.id)).toBe(!beforeLiked);
  });
});

describe('UI Rendering & Jamendo Attribution', () => {
  it('renders Moods, Work modes, Recently played, and Premium picks on HomePage', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Moods')).toBeInTheDocument();
    expect(screen.getByText('Work modes')).toBeInTheDocument();
    expect(screen.getByText('Recently played')).toBeInTheDocument();
    expect(screen.getByText('Premium picks')).toBeInTheDocument();
    expect(screen.getByText('Powered by Jamendo')).toBeInTheDocument();
  });

  it('renders SearchPage with Jamendo filter tabs and SourceBadge', () => {
    render(
      <MemoryRouter>
        <SearchPage />
        <SourceBadge />
      </MemoryRouter>
    );

    expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Tracks' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Albums' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Artists' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Playlists' })).toBeInTheDocument();
    expect(screen.getAllByText('Jamendo').length).toBeGreaterThanOrEqual(2);
  });
});
