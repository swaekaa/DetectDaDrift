import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  TrendingUp,
  ArrowRight,
  ScanSearch,
  FolderGit2,
  AlertCircle,
} from 'lucide-react';
import { fetchDashboardStats, fetchDashboardTrends } from '../services/dashboardService.js';
import DriftTrendChart from '../components/charts/DriftTrendChart.jsx';
import ChangeTypeBarChart from '../components/charts/ChangeTypeBarChart.jsx';
import SeverityDonutChart from '../components/charts/SeverityDonutChart.jsx';
import TopRulesCard from '../components/charts/TopRulesCard.jsx';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

export default function Dashboard() {
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [hotspotTab, setHotspotTab] = useState('resources'); // 'resources' | 'projects'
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
      <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  const totals = stats?.totals || {};
  const bySeverity = stats?.bySeverity || {};
  const byChangeType = stats?.byChangeType || {};
  const byStatus = stats?.byStatus || {};
  const byResourceType = stats?.byResourceType || [];
  const topRules = stats?.topRules || [];
  const scanTimeline = stats?.scanTimeline || [];
  const projectSummaries = stats?.projectSummaries || [];

  const maxProjectFindings = Math.max(
    1,
    ...projectSummaries.map((p) => p.latestSummary?.totalFindings || 0)
  );
  const maxResourceHits = Math.max(1, ...byResourceType.map((r) => r.count || 0));

  const kpiCards = [
    {
      label: 'Projects',
      value: totals.projects ?? 0,
      sub: 'Isolated IaC workspaces',
      bg: 'bg-[#E3F5FF]',
    },
    {
      label: 'Snapshots',
      value: totals.snapshots ?? 0,
      sub: 'Immutable HCL & JSON',
      bg: 'bg-[#E5ECF6]',
    },
    {
      label: 'Scans Run',
      value: totals.scans ?? 0,
      sub: `${totals.findings ?? 0} total findings`,
      bg: 'bg-[#E3F5FF]',
    },
    {
      label: 'Critical & High',
      value: (totals.criticalFindings ?? 0) + (totals.highFindings ?? 0),
      sub: `${totals.criticalFindings ?? 0} Crit · ${totals.highFindings ?? 0} High`,
      bg: 'bg-[#E5ECF6]',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-sm font-semibold text-ink">Overview</h2>
        <span className="rounded-lg border border-borderSubtle bg-surface px-2.5 py-1 text-[11px] text-inkMuted">
          Snapshot Comparison Mode
        </span>
      </div>

      {/* Top Row: SnowUI Pastel KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ label, value, sub, bg }) => (
          <div
            key={label}
            className={`rounded-2xl ${bg} p-5 text-[#1C1C1C] transition-transform duration-150 hover:-translate-y-0.5`}
          >
            <p className="text-xs font-medium text-[#1C1C1C]/80">{label}</p>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-semibold tracking-tight text-[#1C1C1C]">
                {value}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C1C1C]/70">
                <span>{sub}</span>
                <TrendingUp className="h-3 w-3" />
              </span>
            </div>
          </div>
        ))}
      </section>

      {/* Row 2: Scan Trajectory / Daily Trend + Hotspots (Resource Types | Projects) */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DriftTrendChart dailyTrends={trends} scanTimeline={scanTimeline} />
        </div>

        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-4">
          <div className="mb-4 flex items-center justify-between gap-2">
            <div className="flex items-center gap-3 text-xs">
              <button
                type="button"
                onClick={() => setHotspotTab('resources')}
                className={`font-semibold transition-colors ${
                  hotspotTab === 'resources' ? 'text-ink' : 'text-inkMuted hover:text-ink'
                }`}
              >
                Resource Types
              </button>
              <button
                type="button"
                onClick={() => setHotspotTab('projects')}
                className={`font-semibold transition-colors ${
                  hotspotTab === 'projects' ? 'text-ink' : 'text-inkMuted hover:text-ink'
                }`}
              >
                By Project
              </button>
            </div>
            <Link to="/projects" className="text-[11px] text-inkMuted hover:text-ink">
              View all
            </Link>
          </div>

          {hotspotTab === 'resources' ? (
            byResourceType.length === 0 ? (
              <EmptyState
                icon={ScanSearch}
                title="No resource drift yet"
                description="Run a scan to see which Terraform resource types drift most."
              />
            ) : (
              <div className="space-y-3.5">
                {byResourceType.map((item) => {
                  const widthPct = Math.max(12, Math.round((item.count / maxResourceHits) * 100));
                  return (
                    <div key={item.resourceType}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="truncate font-mono text-[11px] font-medium text-ink">
                          {item.resourceType}
                        </span>
                        <span className="font-mono text-[11px] text-inkMuted">
                          {item.count} {item.count === 1 ? 'finding' : 'findings'}
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surfaceMuted">
                        <div
                          className="h-full rounded-full bg-[#B1E3FF]"
                          style={{ width: `${widthPct}%` }}
                        />
                      </div>
                    </div>
                  );
                })}
              </div>
            )
          ) : projectSummaries.length === 0 ? (
            <EmptyState
              icon={FolderGit2}
              title="No projects"
              description="Create a project to track drift."
            />
          ) : (
            <div className="space-y-3.5">
              {projectSummaries.slice(0, 6).map((proj) => {
                const count = proj.latestSummary?.totalFindings ?? 0;
                const widthPct =
                  count === 0 ? 6 : Math.max(12, Math.round((count / maxProjectFindings) * 100));
                return (
                  <Link
                    key={proj.projectId}
                    to={`/projects/${proj.projectId}`}
                    className="group block"
                  >
                    <div className="flex items-center justify-between text-xs">
                      <span className="truncate font-medium text-ink group-hover:underline">
                        {proj.name}
                      </span>
                      <span className="font-mono text-[11px] text-inkMuted">
                        {count} {count === 1 ? 'finding' : 'findings'}
                      </span>
                    </div>
                    <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surfaceMuted">
                      <div
                        className="h-full rounded-full bg-ink transition-all"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 3: Distinct Dimensions — Structural Change Types + Severity/Triage Donut */}
      <section className="grid gap-5 lg:grid-cols-2">
        <ChangeTypeBarChart byChangeType={byChangeType} />
        <SeverityDonutChart bySeverity={bySeverity} byStatus={byStatus} />
      </section>

      {/* Row 4: Top Triggered Risk Rules + Recent Scans */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TopRulesCard topRules={topRules} />
        </div>

        <div className="rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-xs font-semibold text-ink">Recent Scans</h3>
            <Link to="/scans" className="text-xs font-medium text-inkMuted hover:text-ink">
              All scans
            </Link>
          </div>

          {!stats?.recentScans?.length ? (
            <EmptyState
              icon={ScanSearch}
              title="No scans executed yet"
              description="Create a project, upload desired and observed snapshots, and run your first drift scan."
              action={
                <Link
                  to="/projects"
                  className="inline-flex items-center gap-1.5 rounded-lg bg-[#95A4FC] px-3.5 py-2 text-xs font-semibold text-[#1C1C1C] hover:opacity-90"
                >
                  <span>Go to Projects</span>
                  <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              }
            />
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs">
                <thead>
                  <tr className="border-b border-borderSubtle text-[11px] font-medium text-inkMuted">
                    <th className="pb-2.5 pr-4">Project</th>
                    <th className="pb-2.5 pr-4">Findings</th>
                    <th className="pb-2.5 pr-4">Date</th>
                    <th className="pb-2.5 pr-4">Status</th>
                    <th className="pb-2.5 text-right">Details</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-borderSubtle">
                  {stats.recentScans.map((scan) => (
                    <tr key={scan._id} className="hover:bg-surfaceMuted/50">
                      <td className="py-3 pr-4 font-medium text-ink">
                        {scan.projectId?.name || 'Project'}
                      </td>
                      <td className="py-3 pr-4 font-mono text-ink">
                        {scan.summary?.totalFindings ?? 0}{' '}
                        <span className="text-inkMuted">
                          ({scan.summary?.bySeverity?.critical ?? 0}C / {scan.summary?.bySeverity?.high ?? 0}H)
                        </span>
                      </td>
                      <td className="py-3 pr-4 text-inkMuted">
                        {formatDateTime(scan.completedAt || scan.createdAt)}
                      </td>
                      <td className="py-3 pr-4">
                        <span className="inline-flex items-center gap-1.5 capitalize text-emerald-500">
                          <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                          {scan.status}
                        </span>
                      </td>
                      <td className="py-3 text-right">
                        <Link
                          to={`/scans/${scan._id}`}
                          className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                        >
                          <span>Inspect</span>
                          <ArrowRight className="h-3.5 w-3.5" />
                        </Link>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
