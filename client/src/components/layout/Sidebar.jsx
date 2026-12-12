import { NavLink } from 'react-router-dom';
import {
  LayoutDashboard,
  FolderGit2,
  ScanSearch,
  History,
  Settings,
  LogOut,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/AuthContext.jsx';
import DriftLogo from '../ui/DriftLogo.jsx';

const dashboardNav = [
  { to: '/', label: 'Overview', icon: LayoutDashboard, end: true },
  { to: '/projects', label: 'Projects', icon: FolderGit2 },
  { to: '/scans', label: 'Scans', icon: ScanSearch },
];

const workspaceNav = [
  { to: '/audit-logs', label: 'Audit Logs', icon: History },
  { to: '/settings', label: 'Settings', icon: Settings },
];

export default function Sidebar({ isOpen, onClose, projectSummaries = [] }) {
  const { user, logout } = useAuth();

  return (
    <>
      {isOpen && (
        <div
          className="fixed inset-0 z-30 bg-black/60 lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-56 shrink-0 flex-col border-r border-borderSubtle bg-canvas px-3 py-4 transition-transform duration-200 lg:static lg:translate-x-0 ${
          isOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        {/* Top Profile / Brand Row */}
        <div className="flex items-center justify-between px-2 pb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#181715] text-white ring-1 ring-borderSubtle">
              <DriftLogo className="h-6 w-6" />
            </div>
            <div className="min-w-0">
              <p className="truncate text-base font-semibold lowercase tracking-tight text-ink">
                drift
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1 text-inkMuted hover:bg-surfaceMuted hover:text-ink lg:hidden"
            aria-label="Close sidebar"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-5 overflow-y-auto px-1">
          {/* Quick Links (SnowUI Favorites/Recently feel using real projects) */}
          <div>
            <div className="flex items-center gap-3 px-2 text-[11px] font-medium text-inkMuted">
              <span className="text-ink">Quick Access</span>
              <span>Recent</span>
            </div>
            <ul className="mt-2 space-y-1">
              <li>
                <NavLink
                  to="/"
                  end
                  onClick={onClose}
                  className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-ink hover:bg-surface"
                >
                  <span className="h-1.5 w-1.5 rounded-full bg-inkMuted/60" />
                  <span>Overview</span>
                </NavLink>
              </li>
              {projectSummaries.slice(0, 2).map((proj) => (
                <li key={proj.projectId}>
                  <NavLink
                    to={`/projects/${proj.projectId}`}
                    onClick={onClose}
                    className="flex items-center gap-2.5 rounded-lg px-2 py-1.5 text-xs text-inkMuted hover:bg-surface hover:text-ink"
                  >
                    <span className="h-1.5 w-1.5 rounded-full bg-inkMuted/60" />
                    <span className="truncate">{proj.name}</span>
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>

          {/* Dashboards */}
          <div>
            <p className="px-2 text-[11px] font-medium text-inkMuted">Dashboards</p>
            <nav className="mt-1.5 space-y-0.5" aria-label="Dashboards">
              {dashboardNav.map(({ to, label, icon: Icon, end }) => (
                <NavLink
                  key={to}
                  to={to}
                  end={end}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-surfaceMuted text-ink'
                        : 'text-inkMuted hover:bg-surface hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-ink" />
                      )}
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>

          {/* Workspace / Pages */}
          <div>
            <p className="px-2 text-[11px] font-medium text-inkMuted">Operations</p>
            <nav className="mt-1.5 space-y-0.5" aria-label="Operations">
              {workspaceNav.map(({ to, label, icon: Icon }) => (
                <NavLink
                  key={to}
                  to={to}
                  onClick={onClose}
                  className={({ isActive }) =>
                    `relative flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-xs font-medium transition-colors ${
                      isActive
                        ? 'bg-surfaceMuted text-ink'
                        : 'text-inkMuted hover:bg-surface hover:text-ink'
                    }`
                  }
                >
                  {({ isActive }) => (
                    <>
                      {isActive && (
                        <span className="absolute left-0 top-1.5 bottom-1.5 w-1 rounded-r-full bg-ink" />
                      )}
                      <Icon className="h-4 w-4 shrink-0" />
                      <span>{label}</span>
                    </>
                  )}
                </NavLink>
              ))}
            </nav>
          </div>
        </div>

        {/* Bottom User / Sign Out */}
        <div className="mt-4 space-y-2 border-t border-borderSubtle pt-3">
          {user && (
            <div className="flex items-center justify-between gap-2 rounded-xl bg-surface px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-2">
                <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-[#C6C7F8] text-[11px] font-semibold text-[#1C1C1C]">
                  {user.name?.slice(0, 1).toUpperCase()}
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">{user.name}</p>
                  <p className="truncate text-[10px] text-inkMuted">{user.email}</p>
                </div>
              </div>
              <button
                type="button"
                onClick={logout}
                title="Sign out"
                className="rounded p-1 text-inkMuted hover:bg-surfaceMuted hover:text-rose-400"
              >
                <LogOut className="h-3.5 w-3.5" />
              </button>
            </div>
          )}
        </div>
      </aside>
    </>
  );
}
