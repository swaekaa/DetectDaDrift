import { Link } from 'react-router-dom';
import {
  AlertOctagon,
  CheckCircle2,
  FileCode2,
  FolderGit2,
  ScanSearch,
  Activity,
  X,
} from 'lucide-react';
import { formatDateTime } from '../../utils/formatters.js';

const ACTION_LABELS = {
  PROJECT_CREATED: 'Created project',
  PROJECT_UPDATED: 'Updated project',
  PROJECT_DELETED: 'Deleted project',
  SNAPSHOT_UPLOADED: 'Uploaded snapshot',
  SCAN_INITIATED: 'Initiated drift scan',
  SCAN_COMPLETED: 'Completed drift scan',
  SCAN_FAILED: 'Drift scan failed',
  FINDING_STATUS_UPDATED: 'Triaged drift finding',
  REPORT_EXPORTED: 'Exported scan report',
};

function getActivityIcon(action) {
  if (action?.startsWith('SCAN')) return ScanSearch;
  if (action?.startsWith('SNAPSHOT')) return FileCode2;
  if (action?.startsWith('PROJECT')) return FolderGit2;
  return Activity;
}

export default function RightActivityRail({
  isOpen,
  onClose,
  health,
  recentScans = [],
  auditLogs = [],
  projectSummaries = [],
}) {
  if (!isOpen) return null;

  const alertScans = recentScans.filter(
    (s) => (s.summary?.bySeverity?.critical ?? 0) > 0 || (s.summary?.bySeverity?.high ?? 0) > 0
  );

  return (
    <aside className="fixed inset-y-0 right-0 z-40 flex w-72 shrink-0 flex-col border-l border-borderSubtle bg-canvas px-4 py-5 xl:static xl:z-auto">
      <div className="mb-4 flex items-center justify-between xl:hidden">
        <span className="text-xs font-semibold uppercase tracking-wider text-inkMuted">
          Workspace Feed
        </span>
        <button
          type="button"
          onClick={onClose}
          className="rounded-md p-1 text-inkMuted hover:bg-surfaceMuted hover:text-ink"
          aria-label="Close activity panel"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      <div className="flex-1 space-y-6 overflow-y-auto pr-1">
        {/* Notifications (Live Critical/High Scan Alerts + API Health) */}
        <section>
          <h3 className="text-xs font-semibold text-ink">Notifications</h3>
          <div className="mt-3 space-y-3">
            <div className="flex items-start gap-2.5">
              <div
                className={`mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md ${
                  health?.status === 'ok'
                    ? 'bg-emerald-500/15 text-emerald-500'
                    : 'bg-amber-500/15 text-amber-500'
                }`}
              >
                {health?.status === 'ok' ? (
                  <CheckCircle2 className="h-3.5 w-3.5" />
                ) : (
                  <Activity className="h-3.5 w-3.5" />
                )}
              </div>
              <div className="min-w-0">
                <p className="truncate text-xs font-medium text-ink">
                  {health?.status === 'ok'
                    ? 'MongoDB Atlas connected'
                    : 'Checking backend health'}
                </p>
                <p className="text-[11px] text-inkMuted">
                  {health?.database?.status || 'status pending'}
                </p>
              </div>
            </div>

            {alertScans.slice(0, 3).map((scan) => (
              <Link
                key={scan._id}
                to={`/scans/${scan._id}`}
                className="flex items-start gap-2.5 rounded-lg p-1 transition-colors hover:bg-surface"
              >
                <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-rose-500/15 text-rose-400">
                  <AlertOctagon className="h-3.5 w-3.5" />
                </div>
                <div className="min-w-0">
                  <p className="truncate text-xs font-medium text-ink">
                    {scan.projectId?.name || 'Project'}: {scan.summary?.bySeverity?.critical ?? 0}C /{' '}
                    {scan.summary?.bySeverity?.high ?? 0}H drift
                  </p>
                  <p className="text-[11px] text-inkMuted">
                    {formatDateTime(scan.completedAt || scan.createdAt)}
                  </p>
                </div>
              </Link>
            ))}

            {alertScans.length === 0 && (
              <p className="text-[11px] text-inkMuted">
                No critical or high-severity scan alerts right now.
              </p>
            )}
          </div>
        </section>

        {/* Activities (Live Audit Logs) */}
        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink">Activities</h3>
            <Link to="/audit-logs" className="text-[11px] text-inkMuted hover:text-ink">
              All
            </Link>
          </div>
          <div className="mt-3 space-y-3">
            {auditLogs.length === 0 ? (
              <p className="text-[11px] text-inkMuted">No recorded activities yet.</p>
            ) : (
              auditLogs.slice(0, 5).map((log) => {
                const Icon = getActivityIcon(log.action);
                return (
                  <div key={log._id} className="flex items-start gap-2.5">
                    <div className="mt-0.5 flex h-6 w-6 shrink-0 items-center justify-center rounded-full bg-surfaceMuted text-inkMuted">
                      <Icon className="h-3 w-3" />
                    </div>
                    <div className="min-w-0">
                      <p className="truncate text-xs text-ink">
                        {ACTION_LABELS[log.action] || log.action}
                        {log.projectId?.name ? ` · ${log.projectId.name}` : ''}
                      </p>
                      <p className="text-[11px] text-inkMuted">
                        {formatDateTime(log.timestamp)}
                      </p>
                    </div>
                  </div>
                );
              })
            )}
          </div>
        </section>

        {/* Tracked Projects (SnowUI Contacts equivalent, 100% real data) */}
        <section>
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink">Projects</h3>
            <Link to="/projects" className="text-[11px] text-inkMuted hover:text-ink">
              Manage
            </Link>
          </div>
          <div className="mt-3 space-y-2.5">
            {projectSummaries.length === 0 ? (
              <p className="text-[11px] text-inkMuted">No projects created yet.</p>
            ) : (
              projectSummaries.slice(0, 6).map((proj, idx) => {
                const avatarColors = [
                  'bg-[#E3F5FF] text-[#1C1C1C]',
                  'bg-[#E5ECF6] text-[#1C1C1C]',
                  'bg-[#BAEDBD] text-[#1C1C1C]',
                  'bg-[#C6C7F8] text-[#1C1C1C]',
                ];
                return (
                  <Link
                    key={proj.projectId}
                    to={`/projects/${proj.projectId}`}
                    className="flex items-center justify-between gap-2.5 rounded-lg p-1 transition-colors hover:bg-surface"
                  >
                    <div className="flex min-w-0 items-center gap-2.5">
                      <span
                        className={`flex h-6 w-6 shrink-0 items-center justify-center rounded-full text-[11px] font-semibold uppercase ${
                          avatarColors[idx % avatarColors.length]
                        }`}
                      >
                        {proj.name?.slice(0, 2)}
                      </span>
                      <span className="truncate text-xs font-medium text-ink">
                        {proj.name}
                      </span>
                    </div>
                    <span className="shrink-0 font-mono text-[10px] uppercase text-inkMuted">
                      {proj.provider}
                    </span>
                  </Link>
                );
              })
            )}
          </div>
        </section>
      </div>
    </aside>
  );
}

