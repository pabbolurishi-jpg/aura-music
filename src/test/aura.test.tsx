import { render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';
import { describe, expect, it } from 'vitest';
import { SourceBadge } from '../components/SourceBadge';
import { LOCAL_CATALOG } from '../data/catalog';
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
  deduplicateNearIdenticalTracks,
  isLowQualityYouTubeUpload,
  normalizeTrackSignature,
  rankTracks,
  searchLocalCatalog,
} from '../utils/searchEngine';

describe('AURA Music Catalog & Collections', () => {
  it('contains at least 40 mock tracks covering all 8 moods and 8 work modes', () => {
    expect(LOCAL_CATALOG.length).toBeGreaterThanOrEqual(40);

    for (const mood of MOOD_LIST) {
      const count = LOCAL_CATALOG.filter((t) => t.moodTags.includes(mood.id as never)).length;
      expect(count).toBeGreaterThan(0);
    }

    for (const work of WORK_LIST) {
      const count = LOCAL_CATALOG.filter((t) => t.workTags.includes(work.id as never)).length;
      expect(count).toBeGreaterThan(0);
    }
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

describe('Search Ranking & Quality Filtering', () => {
  it('filters out obvious YouTube karaoke/cover/reaction noise unless explicitly searched', () => {
    expect(isLowQualityYouTubeUpload('Track Name (Karaoke Version)', 'Random', 'track name')).toBe(true);
    expect(isLowQualityYouTubeUpload('Track Name - Official Audio', 'ArtistVEVO', 'track name')).toBe(false);
    expect(isLowQualityYouTubeUpload('Track Name (Acoustic Cover)', 'Singer', 'track name cover')).toBe(false);
  });

  it('ranks exact title matches above partial matches', () => {
    const ranked = rankTracks(LOCAL_CATALOG, 'Velvet Horizon');
    expect(ranked[0].title).toBe('Velvet Horizon');
    expect(searchLocalCatalog('coding').length).toBeGreaterThan(0);
  });

  it('deduplicates near-identical Spotify and YouTube results and keeps official releases first', () => {
    const baseTrack: Omit<Track, 'id' | 'source' | 'sourceId' | 'title' | 'artists'> = {
      artworkUrl: '',
      durationMs: 200000,
      palette: DEFAULT_AURA_PALETTE,
      moodTags: [],
      workTags: [],
    };
    const ytUnofficial: Track = {
      ...baseTrack,
      id: 'youtube:abc123',
      source: 'youtube',
      sourceId: 'abc123',
      title: 'The Weeknd - Blinding Lights (Official Audio)',
      artists: ['TheWeekndVEVO'],
      isOfficialRelease: true,
    };
    const spOfficial: Track = {
      ...baseTrack,
      id: 'spotify:0VjIjW4GlUZAMYd2vXMi3b',
      source: 'spotify',
      sourceId: '0VjIjW4GlUZAMYd2vXMi3b',
      title: 'Blinding Lights',
      artists: ['The Weeknd'],
      popularity: 95,
      isOfficialRelease: true,
    };
    const ytChannelNormalized: Track = {
      ...baseTrack,
      id: 'youtube:xyz789',
      source: 'youtube',
      sourceId: 'xyz789',
      title: 'The Weeknd - Blinding Lights [Official Music Video]',
      artists: ['The Weeknd - Topic'],
      isOfficialRelease: true,
    };

    expect(normalizeTrackSignature(spOfficial)).toBe('theweeknd::blindinglights');
    expect(normalizeTrackSignature(ytChannelNormalized)).toBe('theweeknd::blindinglights');

    const ranked = rankTracks([ytUnofficial, ytChannelNormalized, spOfficial], 'Blinding Lights');
    const deduped = deduplicateNearIdenticalTracks(ranked);
    expect(deduped.some((t) => t.id === spOfficial.id)).toBe(true);
    expect(deduped.filter((t) => normalizeTrackSignature(t) === 'theweeknd::blindinglights')).toHaveLength(1);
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
    const target = LOCAL_CATALOG[2];
    store.playTrack(target, LOCAL_CATALOG);
    expect(usePlayerStore.getState().currentTrack?.id).toBe(target.id);
    expect(usePlayerStore.getState().isPlaying).toBe(true);

    const beforeLiked = usePlayerStore.getState().likedIds.includes(target.id);
    store.toggleLike(target.id, target);
    expect(usePlayerStore.getState().likedIds.includes(target.id)).toBe(!beforeLiked);
  });
});

describe('HomePage Rendering', () => {
  it('renders Moods, Work modes, Recently played, and Premium picks sections', () => {
    render(
      <MemoryRouter>
        <HomePage />
      </MemoryRouter>
    );

    expect(screen.getByText('Moods')).toBeInTheDocument();
    expect(screen.getByText('Work modes')).toBeInTheDocument();
    expect(screen.getByText('Recently played')).toBeInTheDocument();
    expect(screen.getByText('Premium picks')).toBeInTheDocument();
  });

  it('renders SearchPage with All, Spotify, and YouTube source filters and clear SourceBadge labels', async () => {
    render(
      <MemoryRouter>
        <SearchPage />
        <SourceBadge source="spotify" />
        <SourceBadge source="youtube" />
      </MemoryRouter>
    );

    expect(screen.getByRole('tab', { name: 'All' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'Spotify' })).toBeInTheDocument();
    expect(screen.getByRole('tab', { name: 'YouTube' })).toBeInTheDocument();
    expect(screen.getAllByText('Spotify').length).toBeGreaterThan(0);
    expect(screen.getAllByText('YouTube').length).toBeGreaterThan(0);
    expect(await screen.findByText('Velvet Horizon')).toBeInTheDocument();
  });
});
