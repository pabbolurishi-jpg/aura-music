import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppLayout } from './layouts/AppLayout';
import { AlbumPage } from './pages/AlbumPage';
import { CollectionDetailPage } from './pages/CollectionDetailPage';
import { HomePage } from './pages/HomePage';
import { LibraryPage } from './pages/LibraryPage';
import { LikedPage } from './pages/LikedPage';
import { MoodsPage } from './pages/MoodsPage';
import { NowPlayingPage } from './pages/NowPlayingPage';
import { PlaylistPage } from './pages/PlaylistPage';
import { QueuePage } from './pages/QueuePage';
import { SearchPage } from './pages/SearchPage';
import { SettingsPage } from './pages/SettingsPage';
import { WorkModesPage } from './pages/WorkModesPage';

export function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route element={<AppLayout />}>
          <Route path="/" element={<HomePage />} />
          <Route path="/moods" element={<MoodsPage />} />
          <Route path="/moods/:id" element={<CollectionDetailPage kind="mood" />} />
          <Route path="/work" element={<WorkModesPage />} />
          <Route path="/work/:id" element={<CollectionDetailPage kind="work" />} />
          <Route path="/album/:id" element={<AlbumPage />} />
          <Route path="/playlist/:id" element={<PlaylistPage />} />
          <Route path="/search" element={<SearchPage />} />
          <Route path="/library" element={<LibraryPage />} />
          <Route path="/liked" element={<LikedPage />} />
          <Route path="/queue" element={<QueuePage />} />
          <Route path="/now-playing" element={<NowPlayingPage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Route>
      </Routes>
    </BrowserRouter>
  );
}

export default App;
