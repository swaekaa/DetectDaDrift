import { useCallback, useEffect, useState } from 'react';
import { Link, useOutletContext } from 'react-router-dom';
import {
  TrendingUp,
  ArrowRight,
  ScanSearch,
  FolderGit2,
  AlertCircle,
  Sparkles,
  Trash2,
  ShieldAlert,
} from 'lucide-react';
import {
  fetchDashboardStats,
  fetchDashboardTrends,
  seedDemoData,
  clearDemoData,
} from '../services/dashboardService.js';
import DriftTrendChart from '../components/charts/DriftTrendChart.jsx';
import ChangeTypeBarChart from '../components/charts/ChangeTypeBarChart.jsx';
import SeverityDonutChart from '../components/charts/SeverityDonutChart.jsx';
import TriageStatusChart from '../components/charts/TriageStatusChart.jsx';
import TopRulesCard from '../components/charts/TopRulesCard.jsx';
import { SEVERITY_META } from '../utils/severity.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

export default function Dashboard() {
  const { refreshWorkspaceMeta } = useOutletContext() || {};
  const [stats, setStats] = useState(null);
  const [trends, setTrends] = useState([]);
  const [range, setRange] = useState('1m'); // '1d' | '1w' | '1m' | 'scans'
  const [trendLoading, setTrendLoading] = useState(false);
  const [hotspotTab, setHotspotTab] = useState('resources'); // 'resources' | 'providers' | 'projects'
  const [loading, setLoading] = useState(true);
  const [seeding, setSeeding] = useState(false);
  const [banner, setBanner] = useState(null);
  const [error, setError] = useState('');

  const loadAll = useCallback(async (selectedRange = range) => {
    setError('');
    try {
      const trendParam = selectedRange === 'scans' ? '1m' : selectedRange;
      const [statsData, trendsData] = await Promise.all([
        fetchDashboardStats(),
        fetchDashboardTrends({ range: trendParam }),
      ]);
      setStats(statsData);
      setTrends(trendsData);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load dashboard metrics.'));
    } finally {
      setLoading(false);
    }
  }, [range]);

  useEffect(() => {
    loadAll('1m');
  }, [loadAll]);

  async function handleRangeChange(nextRange) {
    setRange(nextRange);
    if (nextRange === 'scans') return;
    setTrendLoading(true);
    try {
      const data = await fetchDashboardTrends({ range: nextRange });
      setTrends(data);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to switch trend timeframe.'));
    } finally {
      setTrendLoading(false);
    }
  }

  async function handleSeedDemo() {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await seedDemoData();
      setBanner(
        `Seeded ${res.projectsCreated} demo projects, ${res.snapshotsCreated} snapshots, ${res.scansCreated} scans, and ${res.findingsCreated} findings across 1D / 1W / 1M history.`
      );
      await loadAll(range);
      refreshWorkspaceMeta?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load demo workspace.'));
    } finally {
      setSeeding(false);
    }
  }

  async function handleClearDemo() {
    setSeeding(true);
    setBanner(null);
    try {
      const res = await clearDemoData();
      setBanner(`Removed ${res.deletedProjects} demo project(s).`);
      await loadAll(range);
      refreshWorkspaceMeta?.();
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to clear demo data.'));
    } finally {
      setSeeding(false);
    }
  }

  if (loading) {
    return <LoadingSpinner label="Loading workspace metrics..." />;
  }

  if (error && !stats) {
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
  const byProvider = stats?.byProvider || [];
  const triageSummary = stats?.triageSummary || {};
  const openHighRiskFindings = stats?.openHighRiskFindings || [];
  const topRules = stats?.topRules || [];
  const scanTimeline = stats?.scanTimeline || [];
  const projectSummaries = stats?.projectSummaries || [];

  const hasDemoProjects = projectSummaries.some((p) => p.name?.startsWith('demo-'));

  const maxProjectFindings = Math.max(
    1,
    ...projectSummaries.map((p) => p.latestSummary?.totalFindings || 0)
  );
  const maxResourceHits = Math.max(1, ...byResourceType.map((r) => r.count || 0));
  const maxProviderHits = Math.max(1, ...byProvider.map((p) => p.findings || 0));

  const latestSnapshotProject =
    projectSummaries.find((p) => p.snapshotCount > 0)?.projectId ||
    projectSummaries[0]?.projectId;
  const latestHighRiskScanId = openHighRiskFindings[0]?.scanId;

  const kpiCards = [
    {
      label: 'Projects',
      value: totals.projects ?? 0,
      sub: `${byProvider.length} provider${byProvider.length === 1 ? '' : 's'}`,
      bg: 'bg-[#E3F5FF]',
      to: '/projects',
    },
    {
      label: 'Snapshots',
      value: totals.snapshots ?? 0,
      sub: `${triageSummary.resourcesCovered ?? 0} resources covered`,
      bg: 'bg-[#E5ECF6]',
      to: latestSnapshotProject ? `/projects/${latestSnapshotProject}` : '/projects',
    },
    {
      label: 'Scans Run',
      value: totals.scans ?? 0,
      sub: `${totals.findings ?? 0} total findings`,
      bg: 'bg-[#E3F5FF]',
      to: '/scans',
    },
    {
      label: 'Open High Risk',
      value: triageSummary.openHighRisk ?? 0,
      sub: `${triageSummary.triagedRatePct ?? 0}% triaged`,
      bg: 'bg-[#E5ECF6]',
      to: latestHighRiskScanId ? `/scans/${latestHighRiskScanId}?status=open` : '/scans',
    },
  ];

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-sm font-semibold text-ink">Overview</h2>
          <p className="text-[11px] text-inkMuted">
            Persisted snapshot drift analytics across 1D, 1W, and 1M windows
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            disabled={seeding}
            onClick={handleSeedDemo}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#95A4FC] px-3 py-1.5 text-xs font-semibold text-[#1C1C1C] hover:opacity-90 disabled:opacity-50"
          >
            <Sparkles className="h-3.5 w-3.5" />
            <span>{seeding ? 'Seeding...' : hasDemoProjects ? 'Reset Demo Data' : 'Load Demo Data'}</span>
          </button>

          {hasDemoProjects && (
            <button
              type="button"
              disabled={seeding}
              onClick={handleClearDemo}
              className="inline-flex items-center gap-1.5 rounded-xl border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-inkMuted hover:text-rose-400 disabled:opacity-50"
            >
              <Trash2 className="h-3.5 w-3.5" />
              <span>Clear Demo</span>
            </button>
          )}
        </div>
      </div>

      {banner && (
        <div className="rounded-xl border border-emerald-500/30 bg-emerald-500/10 px-4 py-2.5 text-xs text-emerald-500">
          {banner}
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-400">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Row 1: SnowUI Pastel KPI Cards */}
      <section className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {kpiCards.map(({ label, value, sub, bg, to }) => (
          <Link
            key={label}
            to={to}
            className={`group block rounded-2xl ${bg} p-5 text-[#1C1C1C] transition-transform duration-150 hover:-translate-y-0.5 hover:shadow-md`}
          >
            <div className="flex items-center justify-between">
              <p className="text-xs font-medium text-[#1C1C1C]/80">{label}</p>
              <ArrowRight className="h-3.5 w-3.5 text-[#1C1C1C]/40 transition-transform group-hover:translate-x-0.5 group-hover:text-[#1C1C1C]" />
            </div>
            <div className="mt-2.5 flex items-baseline justify-between gap-2">
              <p className="font-mono text-2xl font-semibold tracking-tight text-[#1C1C1C]">
                {value}
              </p>
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-[#1C1C1C]/70">
                <span>{sub}</span>
                <TrendingUp className="h-3 w-3" />
              </span>
            </div>
          </Link>
        ))}
      </section>

      {/* Row 2: Drift Activity (1D / 1W / 1M / By Scan) + Hotspots */}
      <section className="grid gap-5 lg:grid-cols-12">
        <div className="lg:col-span-8">
          <DriftTrendChart
            range={range}
            onRangeChange={handleRangeChange}
            dailyTrends={trends}
            scanTimeline={scanTimeline}
            loading={trendLoading}
          />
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
                Resources
              </button>
              <button
                type="button"
                onClick={() => setHotspotTab('providers')}
                className={`font-semibold transition-colors ${
                  hotspotTab === 'providers' ? 'text-ink' : 'text-inkMuted hover:text-ink'
                }`}
              >
                Providers
              </button>
              <button
                type="button"
                onClick={() => setHotspotTab('projects')}
                className={`font-semibold transition-colors ${
                  hotspotTab === 'projects' ? 'text-ink' : 'text-inkMuted hover:text-ink'
                }`}
              >
                Projects
              </button>
            </div>
            <Link to="/projects" className="text-[11px] text-inkMuted hover:text-ink">
              All
            </Link>
          </div>

          {hotspotTab === 'resources' ? (
            byResourceType.length === 0 ? (
              <EmptyState
                icon={ScanSearch}
                title="No resource drift yet"
                description="Run a scan or click Load Demo Data to inspect drifting resource types."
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
          ) : hotspotTab === 'providers' ? (
            byProvider.length === 0 ? (
              <EmptyState icon={FolderGit2} title="No providers" description="Create a project first." />
            ) : (
              <div className="space-y-3.5">
                {byProvider.map((item) => {
                  const widthPct =
                    item.findings === 0
                      ? 8
                      : Math.max(14, Math.round((item.findings / maxProviderHits) * 100));
                  return (
                    <div key={item.provider}>
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-mono text-xs font-semibold uppercase text-ink">
                          {item.provider}
                        </span>
                        <span className="font-mono text-[11px] text-inkMuted">
                          {item.projects} proj · {item.findings} findings
                        </span>
                      </div>
                      <div className="mt-1.5 h-1.5 w-full overflow-hidden rounded-full bg-surfaceMuted">
                        <div
                          className="h-full rounded-full bg-[#BAEDBD]"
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

      {/* Row 3: Distinct Dimensions — Change Types + Severity Donut + Triage & Resolution */}
      <section className="grid gap-5 lg:grid-cols-3">
        <ChangeTypeBarChart byChangeType={byChangeType} />
        <SeverityDonutChart bySeverity={bySeverity} />
        <TriageStatusChart
          byStatus={byStatus}
          triagedRatePct={triageSummary.triagedRatePct ?? 0}
        />
      </section>

      {/* Row 4: Top Triggered Rules + Open High-Risk Queue */}
      <section className="grid items-stretch gap-5 lg:grid-cols-12">
        <div className="lg:col-span-5">
          <TopRulesCard topRules={topRules} />
        </div>

        <div className="flex h-full flex-col rounded-2xl border border-borderSubtle bg-surface p-5 lg:col-span-7">
          <div className="mb-4 flex items-center justify-between">
            <div className="flex items-center gap-2">
              <ShieldAlert className="h-4 w-4 text-rose-400" />
              <div>
                <h3 className="text-xs font-semibold text-ink">
                  Open Critical &amp; High Risk Queue
                </h3>
                <p className="text-[11px] text-inkMuted">
                  Unresolved high-impact configuration drifts
                </p>
              </div>
            </div>
            <span className="font-mono text-[11px] text-inkMuted">
              {triageSummary.openHighRisk ?? 0} unresolved
            </span>
          </div>

          {openHighRiskFindings.length === 0 ? (
            <div className="flex flex-1 min-h-[140px] items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
              No unresolved critical or high findings.
            </div>
          ) : (
            <div className="flex flex-1 flex-col justify-between divide-y divide-borderSubtle">
              {openHighRiskFindings.map((finding) => {
                const meta = SEVERITY_META[finding.severity] || SEVERITY_META.info;
                return (
                  <Link
                    key={finding._id}
                    to={`/scans/${finding.scanId}`}
                    className="flex items-center justify-between gap-3 py-2.5 text-xs hover:bg-surfaceMuted/40"
                  >
                    <div className="min-w-0 space-y-0.5">
                      <div className="flex items-center gap-2">
                        <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
                        <span className="truncate font-mono font-medium text-ink">
                          {finding.resourceId}.{finding.attributePath}
                        </span>
                      </div>
                      <p className="truncate pl-4 text-[11px] text-inkMuted">
                        {meta.label} · {finding.projectId?.name || 'Project'} · {finding.ruleId}
                      </p>
                    </div>
                    <ArrowRight className="h-3.5 w-3.5 shrink-0 text-inkMuted" />
                  </Link>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {/* Row 5: Recent Scans Table */}
      <section className="rounded-2xl border border-borderSubtle bg-surface p-5">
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
            description="Create a project, upload desired and observed snapshots, or click Load Demo Data above."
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
                  <th className="pb-2.5 pr-4">Provider</th>
                  <th className="pb-2.5 pr-4">Resources</th>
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
                    <td className="py-3 pr-4 font-mono text-[11px] uppercase text-inkMuted">
                      {scan.projectId?.provider || '—'}
                    </td>
                    <td className="py-3 pr-4 font-mono text-inkMuted">
                      {scan.summary?.resourcesCompared ?? 0}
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
      </section>
    </div>
  );
}
