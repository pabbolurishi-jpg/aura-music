import {
  Briefcase,
  Disc3,
  Heart,
  Home,
  Library,
  ListMusic,
  Search,
  Settings,
  Sparkles,
} from 'lucide-react';
import { NavLink, Outlet, useLocation } from 'react-router-dom';
import { AnimatedBackground } from '../components/AnimatedBackground';
import { MiniPlayer } from '../components/MiniPlayer';
import { QueueDrawer } from '../components/QueueDrawer';
import { ToastContainer } from '../components/ToastContainer';
import { useAudioEngine } from '../hooks/useAudioEngine';
import { useKeyboardShortcuts } from '../hooks/useKeyboardShortcuts';

const PRIMARY_NAV = [
  { to: '/', label: 'Home', icon: Home },
  { to: '/moods', label: 'Moods', icon: Sparkles },
  { to: '/work', label: 'Work', icon: Briefcase },
  { to: '/search', label: 'Search', icon: Search },
  { to: '/library', label: 'Library', icon: Library },
];

export function AppLayout() {
  const location = useLocation();
  const isNowPlayingRoute = location.pathname === '/now-playing';

  useAudioEngine();
  useKeyboardShortcuts();

  return (
    <div className="relative min-h-screen bg-[#050208] text-white">
      {/* Constant black-and-purple ambient home background (never changes by song) */}
      {!isNowPlayingRoute && <AnimatedBackground />}

      <ToastContainer />
      <QueueDrawer />

      {/* Desktop Left Sidebar */}
      {!isNowPlayingRoute && (
        <aside
          aria-label="Primary navigation"
          className="fixed bottom-4 left-4 top-4 z-20 hidden w-[232px] flex-col justify-between rounded-[26px] border border-white/[0.08] bg-[#0A0612]/72 p-5 backdrop-blur-2xl md:flex"
        >
          <div>
            {/* Brand Logo */}
            <NavLink to="/" className="mb-8 flex items-center gap-3 px-2">
              <div className="flex h-10 w-10 items-center justify-center rounded-2xl bg-gradient-to-br from-purple-500 via-fuchsia-500 to-violet-700 shadow-[0_8px_24px_rgba(168,85,247,0.45)]">
                <Disc3 className="h-5 w-5 text-white" />
              </div>
              <div>
                <span className="font-display text-lg font-bold tracking-tight text-white">
                  AURA
                </span>
                <span className="ml-1.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-purple-300/80">
                  Music
                </span>
              </div>
            </NavLink>

            {/* 5 Primary Destinations */}
            <nav className="space-y-1.5">
              {PRIMARY_NAV.map((item) => {
                const Icon = item.icon;
                return (
                  <NavLink
                    key={item.to}
                    to={item.to}
                    end={item.to === '/'}
                    className={({ isActive }) =>
                      `flex items-center gap-3.5 rounded-2xl px-3.5 py-2.5 text-sm font-medium transition-all ${
                        isActive
                          ? 'border border-purple-400/25 bg-gradient-to-r from-purple-500/25 to-fuchsia-500/10 text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.12)]'
                          : 'border border-transparent text-white/60 hover:bg-white/[0.05] hover:text-white'
                      }`
                    }
                  >
                    <Icon className="h-4 w-4" />
                    <span>{item.label}</span>
                  </NavLink>
                );
              })}
            </nav>

            {/* Quick Secondary Links */}
            <div className="mt-8 border-t border-white/[0.07] pt-5">
              <p className="mb-2.5 px-3 text-[10px] font-semibold uppercase tracking-[0.18em] text-white/35">
                Quick Access
              </p>
              <div className="space-y-1">
                <NavLink
                  to="/liked"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
                    }`
                  }
                >
                  <Heart className="h-3.5 w-3.5 text-fuchsia-400" />
                  Liked Songs
                </NavLink>
                <NavLink
                  to="/queue"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
                    }`
                  }
                >
                  <ListMusic className="h-3.5 w-3.5 text-purple-300" />
                  Queue / Up Next
                </NavLink>
                <NavLink
                  to="/now-playing"
                  className={({ isActive }) =>
                    `flex items-center gap-3 rounded-xl px-3 py-2 text-xs font-medium transition ${
                      isActive
                        ? 'bg-white/10 text-white'
                        : 'text-white/55 hover:bg-white/[0.04] hover:text-white'
                    }`
                  }
                >
                  <Disc3 className="h-3.5 w-3.5 text-purple-300" />
                  Now Playing
                </NavLink>
              </div>
            </div>
          </div>

          <div className="space-y-2">
            <NavLink
              to="/settings"
              className={({ isActive }) =>
                `flex items-center gap-3 rounded-2xl px-3.5 py-2.5 text-xs font-medium transition ${
                  isActive
                    ? 'bg-white/10 text-white'
                    : 'text-white/50 hover:bg-white/[0.05] hover:text-white'
                }`
              }
            >
              <Settings className="h-4 w-4" />
              <span>Settings</span>
            </NavLink>
            <a
              href="https://www.jamendo.com"
              target="_blank"
              rel="noreferrer"
              className="block px-3.5 text-[10px] font-medium tracking-wide text-white/35 transition hover:text-purple-300"
            >
              Powered by Jamendo
            </a>
          </div>
        </aside>
      )}

      {/* Main Content Area */}
      <main
        className={
          isNowPlayingRoute
            ? 'relative z-10 min-h-screen'
            : 'relative z-10 min-h-screen px-4 pb-44 pt-6 sm:px-8 md:pb-32 md:pl-[268px] md:pr-8 md:pt-8'
        }
      >
        <div className={isNowPlayingRoute ? '' : 'mx-auto max-w-6xl'}>
          <Outlet />
        </div>
      </main>

      {/* Persistent MiniPlayer */}
      <MiniPlayer />

      {/* Mobile Bottom Navigation */}
      {!isNowPlayingRoute && (
        <nav
          aria-label="Mobile navigation"
          className="fixed bottom-0 left-0 right-0 z-30 flex items-center justify-around border-t border-white/10 bg-[#08040F]/88 px-2 py-2 backdrop-blur-2xl md:hidden"
        >
          {PRIMARY_NAV.map((item) => {
            const Icon = item.icon;
            return (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.to === '/'}
                className={({ isActive }) =>
                  `flex flex-col items-center gap-1 rounded-xl px-3 py-1 text-[11px] font-medium transition ${
                    isActive ? 'text-purple-300' : 'text-white/50 hover:text-white'
                  }`
                }
              >
                <Icon className="h-4 w-4" />
                <span>{item.label}</span>
              </NavLink>
            );
          })}
        </nav>
      )}
    </div>
  );
}
