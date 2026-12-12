import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import {
  ArrowLeft,
  Download,
  Filter,
  CheckCircle2,
  AlertCircle,
  Eye,
} from 'lucide-react';
import {
  getScan,
  listScanFindings,
  updateFindingStatus,
  downloadScanReport,
} from '../services/scanService.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import SeverityBadge from '../components/drift/SeverityBadge.jsx';
import FindingStatusBadge from '../components/drift/FindingStatusBadge.jsx';
import FindingDetailModal from '../components/drift/FindingDetailModal.jsx';
import { formatDateTime, formatValue, getApiErrorMessage } from '../utils/formatters.js';

export default function ScanDetails() {
  const { scanId } = useParams();

  const [scan, setScan] = useState(null);
  const [findings, setFindings] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const [severityFilter, setSeverityFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [resourceFilter, setResourceFilter] = useState('');

  const [selectedFinding, setSelectedFinding] = useState(null);
  const [exporting, setExporting] = useState(false);

  const loadScanData = useCallback(async () => {
    setError('');
    try {
      const [scanData, findingsRes] = await Promise.all([
        getScan(scanId),
        listScanFindings(scanId, {
          severity: severityFilter || undefined,
          status: statusFilter || undefined,
          resourceId: resourceFilter.trim() || undefined,
          limit: 100,
        }),
      ]);
      setScan(scanData);
      setFindings(findingsRes.data || []);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to load scan results.'));
    } finally {
      setLoading(false);
    }
  }, [scanId, severityFilter, statusFilter, resourceFilter]);

  useEffect(() => {
    loadScanData();
  }, [loadScanData]);

  async function handleStatusChange(findingId, newStatus) {
    const updated = await updateFindingStatus(findingId, newStatus);
    setFindings((prev) => prev.map((f) => (f._id === findingId ? updated : f)));
    setSelectedFinding(updated);
  }

  async function handleExport(format) {
    setExporting(true);
    try {
      await downloadScanReport(scanId, format);
    } catch (err) {
      setError(getApiErrorMessage(err, 'Failed to export report.'));
    } finally {
      setExporting(false);
    }
  }

  if (loading) return <LoadingSpinner label="Loading drift scan results..." />;

  if (error && !scan) {
    return (
      <div className="space-y-4">
        <Link
          to="/scans"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>Back to Scans</span>
        </Link>
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      </div>
    );
  }

  const summary = scan.summary || {};
  const bySev = summary.bySeverity || {};

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div>
          <Link
            to={scan.projectId?._id ? `/projects/${scan.projectId._id}` : '/scans'}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-slate-400 hover:text-slate-200"
          >
            <ArrowLeft className="h-3.5 w-3.5" />
            <span>Back to {scan.projectId?.name || 'Scans'}</span>
          </Link>
          <h2 className="mt-2 text-lg font-semibold text-slate-100">
            Scan Results — {scan.projectId?.name}
          </h2>
          <p className="mt-1 font-mono text-xs text-slate-400">
            Desired v{scan.desiredSnapshotId?.version ?? '?'} ({scan.desiredSnapshotId?.ingestionOrigin}) → Observed v{scan.observedSnapshotId?.version ?? '?'} ({scan.observedSnapshotId?.ingestionOrigin}) · {formatDateTime(scan.completedAt || scan.createdAt)} · {scan.durationMs ?? 0}ms
          </p>
        </div>

        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport('json')}
            className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export JSON</span>
          </button>
          <button
            type="button"
            disabled={exporting}
            onClick={() => handleExport('markdown')}
            className="inline-flex items-center gap-1.5 rounded-md border border-borderSubtle bg-surface px-3 py-1.5 text-xs font-medium text-slate-200 hover:border-indigo-500/50"
          >
            <Download className="h-3.5 w-3.5" />
            <span>Export Markdown</span>
          </button>
        </div>
      </div>

      {/* Summary metrics */}
      <section className="grid gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <div className="rounded-lg border border-borderSubtle bg-surface p-3.5">
          <p className="text-[11px] text-slate-400">Total Findings</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-100">
            {summary.totalFindings ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-rose-500/30 bg-rose-500/5 p-3.5">
          <p className="text-[11px] text-rose-300">Critical</p>
          <p className="mt-1 font-mono text-xl font-semibold text-rose-300">
            {bySev.critical ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-orange-500/30 bg-orange-500/5 p-3.5">
          <p className="text-[11px] text-orange-300">High</p>
          <p className="mt-1 font-mono text-xl font-semibold text-orange-300">
            {bySev.high ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-amber-500/30 bg-amber-500/5 p-3.5">
          <p className="text-[11px] text-amber-300">Medium</p>
          <p className="mt-1 font-mono text-xl font-semibold text-amber-300">
            {bySev.medium ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-borderSubtle bg-surface p-3.5">
          <p className="text-[11px] text-slate-400">Resources Compared</p>
          <p className="mt-1 font-mono text-xl font-semibold text-slate-100">
            {summary.resourcesCompared ?? 0}
          </p>
        </div>
        <div className="rounded-lg border border-borderSubtle bg-surface p-3.5">
          <p className="text-[11px] text-slate-400">+Added / -Removed / ~Mod</p>
          <p className="mt-1 font-mono text-sm font-semibold text-slate-200">
            +{summary.addedResources ?? 0} / -{summary.removedResources ?? 0} / ~{summary.modifiedResources ?? 0}
          </p>
        </div>
      </section>

      {/* Filters */}
      <section className="flex flex-wrap items-center gap-3 rounded-lg border border-borderSubtle bg-surface p-4">
        <div className="flex items-center gap-1.5 text-xs font-medium text-slate-400">
          <Filter className="h-3.5 w-3.5" />
          <span>Filters:</span>
        </div>

        <select
          value={severityFilter}
          onChange={(e) => setSeverityFilter(e.target.value)}
          className="rounded-md border border-borderSubtle bg-canvas px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Severities</option>
          <option value="critical">Critical</option>
          <option value="high">High</option>
          <option value="medium">Medium</option>
          <option value="low">Low</option>
          <option value="info">Info</option>
        </select>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="rounded-md border border-borderSubtle bg-canvas px-2.5 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Statuses</option>
          <option value="open">Open</option>
          <option value="acknowledged">Acknowledged</option>
          <option value="resolved">Resolved</option>
          <option value="ignored">Ignored</option>
        </select>

        <input
          type="text"
          value={resourceFilter}
          onChange={(e) => setResourceFilter(e.target.value)}
          placeholder="Search resource ID (e.g. aws_instance)"
          className="min-w-[220px] flex-1 rounded-md border border-borderSubtle bg-canvas px-3 py-1.5 text-xs text-slate-200 placeholder-slate-500 focus:border-indigo-500 focus:outline-none"
        />
      </section>

      {/* Findings table */}
      {findings.length === 0 ? (
        <EmptyState
          icon={CheckCircle2}
          title={
            summary.totalFindings === 0
              ? 'No configuration drift detected'
              : 'No findings match the active filters'
          }
          description={
            summary.totalFindings === 0
              ? 'Desired and Observed snapshots are structurally identical.'
              : 'Clear or adjust your severity, status, or resource filters.'
          }
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-borderSubtle bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-borderSubtle bg-canvas/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Severity</th>
                <th className="px-4 py-3">Resource & Attribute</th>
                <th className="px-4 py-3">Change</th>
                <th className="px-4 py-3">Desired → Observed</th>
                <th className="px-4 py-3">Rule</th>
                <th className="px-4 py-3">Status</th>
                <th className="px-4 py-3 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {findings.map((finding) => (
                <tr
                  key={finding._id}
                  onClick={() => setSelectedFinding(finding)}
                  className="cursor-pointer hover:bg-canvas/40"
                >
                  <td className="px-4 py-3">
                    <SeverityBadge severity={finding.severity} />
                  </td>
                  <td className="px-4 py-3">
                    <p className="font-mono font-medium text-slate-200">
                      {finding.resourceId}
                    </p>
                    <p className="font-mono text-[11px] text-indigo-300">
                      {finding.attributePath}
                    </p>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">
                    {finding.changeType}
                  </td>
                  <td className="max-w-xs px-4 py-3 font-mono text-[11px]">
                    <span className="text-emerald-300">
                      {formatValue(finding.oldValue).slice(0, 40)}
                    </span>
                    <span className="mx-1.5 text-slate-500">→</span>
                    <span className="text-rose-300">
                      {formatValue(finding.newValue).slice(0, 40)}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-400">
                    {finding.ruleId}
                  </td>
                  <td className="px-4 py-3">
                    <FindingStatusBadge status={finding.status} />
                  </td>
                  <td className="px-4 py-3 text-right">
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setSelectedFinding(finding);
                      }}
                      className="inline-flex items-center gap-1 rounded border border-borderSubtle bg-canvas px-2 py-1 text-slate-300 hover:border-indigo-500/50 hover:text-indigo-300"
                    >
                      <Eye className="h-3 w-3" />
                      <span>Inspect</span>
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <FindingDetailModal
        finding={selectedFinding}
        onClose={() => setSelectedFinding(null)}
        onStatusChange={handleStatusChange}
      />
    </div>
  );
}

