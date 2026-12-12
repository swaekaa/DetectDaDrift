import { Menu, Activity, LogOut } from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';

export default function Header({ title, onMenuClick, health }) {
  const { user, logout } = useAuth();
  const isConnected = health?.status === 'ok';
  const isDegraded = health?.status === 'degraded';

  const statusLabel = !health
    ? 'Checking API...'
    : isConnected
      ? 'API & DB Healthy'
      : isDegraded
        ? 'API Online (DB Unconfigured)'
        : 'API Unreachable';

  const badgeTone = !health
    ? 'border-slate-700 bg-slate-800/70 text-slate-400'
    : isConnected
      ? 'border-emerald-500/30 bg-emerald-500/10 text-emerald-300'
      : isDegraded
        ? 'border-amber-500/30 bg-amber-500/10 text-amber-300'
        : 'border-rose-500/30 bg-rose-500/10 text-rose-300';

  return (
    <header className="flex h-16 shrink-0 items-center justify-between border-b border-borderSubtle bg-surface/80 px-4 backdrop-blur sm:px-6">
      <div className="flex items-center gap-3">
        <button
          type="button"
          onClick={onMenuClick}
          className="rounded-md p-2 text-slate-400 hover:bg-slate-800 hover:text-slate-200 lg:hidden"
          aria-label="Open navigation"
        >
          <Menu className="h-5 w-5" />
        </button>
        <h1 className="text-base font-semibold tracking-tight text-slate-100 sm:text-lg">
          {title}
        </h1>
      </div>

      <div className="flex items-center gap-3">
        <div
          className={`inline-flex items-center gap-2 rounded-full border px-3 py-1 text-xs font-medium ${badgeTone}`}
          title={health?.database?.message || 'Backend health check'}
        >
          <Activity className="h-3.5 w-3.5" />
          <span className="hidden sm:inline">{statusLabel}</span>
          <span className="sm:hidden">{isConnected ? 'Healthy' : 'Status'}</span>
        </div>

        {user && (
          <button
            type="button"
            onClick={logout}
            className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-canvas px-2.5 py-1 text-xs font-medium text-slate-300 hover:border-slate-600 hover:text-white lg:hidden"
          >
            <LogOut className="h-3.5 w-3.5" />
            <span>Sign out</span>
          </button>
        )}
      </div>
    </header>
  );
}
