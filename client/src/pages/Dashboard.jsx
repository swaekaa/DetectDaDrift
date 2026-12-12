import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FolderGit2,
  FileCode2,
  ScanSearch,
  AlertOctagon,
  ShieldAlert,
  ArrowRight,
  AlertCircle,
} from 'lucide-react';
import { fetchDashboardStats, fetchDashboardTrends } from '../services/dashboardService.js';
import DriftTrendChart from '../components/charts/DriftTrendChart.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadDashboard() {
      try {
        const [statsData, trendsData] = await Promise.all([
          fetchDashboardStats(),
          fetchDashboardTrends(14),
        ]);
        if (active) {
          setStats(statsData);
          setTrends(trendsData);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load dashboard metrics.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadDashboard();
    return () => {
      active = false;
    };
  }, []);

  if (loading) {
    return <LoadingSpinner label="Loading workspace metrics..." />;
  }

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const totals = stats?.totals || {};
  const statCards = [
    { label: 'Projects', value: totals.projects ?? 0, icon: FolderGit2, accent: 'text-indigo-400' },
    { label: 'Snapshots', value: totals.snapshots ?? 0, icon: FileCode2, accent: 'text-sky-400' },
    { label: 'Scans Run', value: totals.scans ?? 0, icon: ScanSearch, accent: 'text-emerald-400' },
    { label: 'Total Findings', value: totals.findings ?? 0, icon: ShieldAlert, accent: 'text-slate-200' },
    { label: 'Critical Findings', value: totals.criticalFindings ?? 0, icon: AlertOctagon, accent: 'text-rose-400' },
    { label: 'High Findings', value: totals.highFindings ?? 0, icon: AlertCircle, accent: 'text-orange-400' },
  ];

  return (
    <div className="space-y-6">
      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-6">
        {statCards.map(({ label, value, icon: Icon, accent }) => (
          <div
            key={label}
            className="rounded-lg border border-borderSubtle bg-surface p-4"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium text-slate-400">{label}</span>
              <Icon className={`h-4 w-4 ${accent}`} />
            </div>
            <p className="mt-2 font-mono text-2xl font-semibold text-slate-100">
              {value}
            </p>
          </div>
        ))}
      </section>

      <section className="rounded-lg border border-borderSubtle bg-surface p-5">
        <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
          <div>
            <h2 className="text-sm font-semibold text-slate-100">
              Drift Findings Trend (Last 14 Days)
            </h2>
            <p className="text-xs text-slate-400">
              Findings aggregated by severity from persisted snapshot comparison scans
            </p>
          </div>
          <span className="rounded border border-borderSubtle bg-canvas px-2.5 py-1 text-[11px] text-slate-400">
            Mode: Snapshot Comparison
          </span>
        </div>
        <DriftTrendChart data={trends} />
      </section>

      <div className="grid gap-6 lg:grid-cols-2">
        <section className="rounded-lg border border-borderSubtle bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Recent Scans</h2>
            <Link to="/scans" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              View all
            </Link>
          </div>

          {!stats?.recentScans?.length ? (
            <EmptyState
              icon={ScanSearch}
              title="No scans executed yet"
              description="Create a project, upload desired and observed configurations, and run your first drift scan."
              action={
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <span>Go to Projects</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-borderSubtle">
              {stats.recentScans.map((scan) => (
                <Link
                  key={scan._id}
                  to={`/scans/${scan._id}`}
                  className="flex items-center justify-between gap-3 py-3 transition-colors hover:bg-canvas/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {scan.projectId?.name || 'Project'}
                    </p>
                    <p className="text-xs text-slate-400">
                      {formatDateTime(scan.completedAt || scan.createdAt)} ·{' '}
                      {scan.summary?.totalFindings ?? 0} findings
                    </p>
                  </div>
                  <div className="flex shrink-0 items-center gap-1.5 font-mono text-xs">
                    {(scan.summary?.bySeverity?.critical ?? 0) > 0 && (
                      <span className="rounded bg-rose-500/15 px-2 py-0.5 text-rose-300">
                        {scan.summary.bySeverity.critical}C
                      </span>
                    )}
                    {(scan.summary?.bySeverity?.high ?? 0) > 0 && (
                      <span className="rounded bg-orange-500/15 px-2 py-0.5 text-orange-300">
                        {scan.summary.bySeverity.high}H
                      </span>
                    )}
                    <ArrowRight className="h-3.5 w-3.5 text-slate-500" />
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>

        <section className="rounded-lg border border-borderSubtle bg-surface p-5">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="text-sm font-semibold text-slate-100">Project Drift Summaries</h2>
            <Link to="/projects" className="text-xs font-medium text-indigo-400 hover:text-indigo-300">
              Manage projects
            </Link>
          </div>

          {!stats?.projectSummaries?.length ? (
            <EmptyState
              icon={FolderGit2}
              title="No projects yet"
              description="Organize Terraform snapshots and drift scans by cloud project and environment."
              action={
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3 py-1.5 text-xs font-medium text-white hover:bg-indigo-500"
                >
                  <span>Create Project</span>
                </Link>
              }
            />
          ) : (
            <div className="divide-y divide-borderSubtle">
              {stats.projectSummaries.map((proj) => (
                <Link
                  key={proj.projectId}
                  to={`/projects/${proj.projectId}`}
                  className="flex items-center justify-between gap-3 py-3 hover:bg-canvas/40"
                >
                  <div className="min-w-0">
                    <p className="truncate text-sm font-medium text-slate-200">
                      {proj.name}
                    </p>
                    <p className="text-xs text-slate-400">
                      {proj.provider.toUpperCase()} · {proj.environment} · {proj.snapshotCount} snapshots · {proj.scanCount} scans
                    </p>
                  </div>
                  <div className="shrink-0 text-right">
                    {proj.latestSummary ? (
                      <span className="rounded border border-borderSubtle bg-canvas px-2 py-1 font-mono text-xs text-slate-300">
                        {proj.latestSummary.totalFindings} findings
                      </span>
                    ) : (
                      <span className="text-xs text-slate-500">No scans</span>
                    )}
                  </div>
                </Link>
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}
