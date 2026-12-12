import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  PanelLeft,
  PanelRight,
  Search,
  Sun,
  Moon,
  Activity,
  Star,
} from 'lucide-react';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function Header({
  title,
  onMenuClick,
  onToggleRightRail,
  rightRailOpen,
  health,
}) {
  const { theme, toggleTheme } = useTheme();
  const [searchQuery, setSearchQuery] = useState('');
  const navigate = useNavigate();

  const isConnected = health?.status === 'ok';
  const isDegraded = health?.status === 'degraded';

  function handleSearchSubmit(e) {
    e.preventDefault();
    const q = searchQuery.trim();
    if (!q) return;
    navigate(`/projects?q=${encodeURIComponent(q)}`);
  }

  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-borderSubtle bg-canvas px-4 sm:px-6">
      {/* Left: Toggle + Breadcrumb */}
      <div className="flex items-center gap-2.5 text-xs">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-md p-1.5 text-inkMuted hover:bg-surfaceMuted hover:text-ink lg:hidden"
          aria-label="Open navigation"
        >
          <PanelLeft className="h-4 w-4" />
        </button>
        <span className="hidden text-inkMuted lg:inline-flex">
          <PanelLeft className="h-4 w-4" />
        </span>
        <Star className="hidden h-3.5 w-3.5 text-inkMuted sm:inline-block" />
        <span className="hidden text-inkMuted sm:inline">Dashboards</span>
        <span className="hidden text-inkMuted/60 sm:inline">/</span>
        <span className="font-medium text-ink">{title}</span>
      </div>

      {/* Right: Search + Theme + Health + Right Rail Toggle */}
      <div className="flex items-center gap-2 sm:gap-3">
        <form onSubmit={handleSearchSubmit} className="relative hidden md:block">
          <Search className="pointer-events-none absolute left-2.5 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-inkMuted" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search projects..."
            className="w-44 rounded-lg border border-borderSubtle bg-surface py-1.5 pl-8 pr-8 text-xs text-ink placeholder-inkMuted focus:border-inkMuted focus:outline-none"
          />
          <span className="pointer-events-none absolute right-2 top-1/2 -translate-y-1/2 text-[10px] text-inkMuted">
            ⌘/
          </span>
        </form>

        <button
          type="button"
          onClick={toggleTheme}
          title={theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          className="rounded-lg p-1.5 text-inkMuted transition-colors hover:bg-surfaceMuted hover:text-ink"
        >
          {theme === 'dark' ? <Sun className="h-4 w-4" /> : <Moon className="h-4 w-4" />}
        </button>

        <div
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${
            !health
              ? 'border-borderSubtle bg-surface text-inkMuted'
              : isConnected
                ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-500'
                : isDegraded
                  ? 'border-amber-500/30 bg-amber-500/10 text-amber-500'
                  : 'border-rose-500/30 bg-rose-500/10 text-rose-500'
          }`}
          title={health?.database?.message || 'Backend health check'}
        >
          <Activity className="h-3 w-3" />
          <span className="hidden sm:inline">
            {!health ? 'Checking...' : isConnected ? 'Healthy' : isDegraded ? 'Degraded' : 'Offline'}
          </span>
        </div>

        <button
          type="button"
          onClick={onToggleRightRail}
          title={rightRailOpen ? 'Hide workspace feed' : 'Show workspace feed'}
          className={`rounded-lg p-1.5 transition-colors hover:bg-surfaceMuted hover:text-ink ${
            rightRailOpen ? 'text-ink' : 'text-inkMuted'
          }`}
        >
          <PanelRight className="h-4 w-4" />
        </button>
      </div>
    </header>
  );
}
