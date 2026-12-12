import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ScanSearch, ArrowRight, AlertCircle } from 'lucide-react';
import { listAllScans } from '../services/scanService.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

export default function Scans() {
  const [scans, setScans] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadScans() {
      try {
        const res = await listAllScans({ limit: 50 });
        if (active) {
          setScans(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load scans.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadScans();
    return () => {
      active = false;
    };
  }, []);

  if (loading) return <LoadingSpinner label="Loading scan history..." />;

  if (error) {
    return (
      <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
        <AlertCircle className="h-4 w-4 shrink-0" />
        <span>{error}</span>
      </div>
    );
  }

  if (scans.length === 0) {
    return (
      <EmptyState
        icon={ScanSearch}
        title="No drift scans run yet"
        description="Open a project, upload at least one Desired and one Observed configuration snapshot, and run a scan."
        action={
          <Link
            to="/projects"
            className="inline-flex items-center gap-1.5 rounded-lg bg-[#95A4FC] px-3.5 py-2 text-xs font-semibold text-[#1C1C1C] hover:opacity-90"
          >
            <span>Open Projects</span>
            <ArrowRight className="h-3.5 w-3.5" />
          </Link>
        }
      />
    );
  }

  return (
    <div className="space-y-4">
      <div>
        <h2 className="text-sm font-semibold text-ink">Scan History</h2>
        <p className="text-xs text-inkMuted">
          All snapshot comparison scans across your infrastructure projects.
        </p>
      </div>

      <div className="overflow-x-auto rounded-2xl border border-borderSubtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-borderSubtle text-[11px] font-medium text-inkMuted">
            <tr>
              <th className="px-4 py-3">Project</th>
              <th className="px-4 py-3">Comparison</th>
              <th className="px-4 py-3">Status</th>
              <th className="px-4 py-3">Findings</th>
              <th className="px-4 py-3">Severity Breakdown</th>
              <th className="px-4 py-3">Completed</th>
              <th className="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-borderSubtle">
            {scans.map((scan) => {
              const sev = scan.summary?.bySeverity || {};
              return (
                <tr key={scan._id} className="hover:bg-surfaceMuted/50">
                  <td className="px-4 py-3 font-medium text-ink">
                    {scan.projectId?.name || 'Project'}
                  </td>
                  <td className="px-4 py-3 font-mono text-inkMuted">
                    v{scan.desiredSnapshotId?.version ?? '?'} → v{scan.observedSnapshotId?.version ?? '?'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="inline-flex items-center gap-1.5 capitalize text-emerald-500">
                      <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                      {scan.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-ink">
                    {scan.summary?.totalFindings ?? 0}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-400">
                        {sev.critical ?? 0}C
                      </span>
                      <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-orange-400">
                        {sev.high ?? 0}H
                      </span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-500">
                        {sev.medium ?? 0}M
                      </span>
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-400">
                        {sev.low ?? 0}L
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-inkMuted">
                    {formatDateTime(scan.completedAt || scan.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/scans/${scan._id}`}
                      className="inline-flex items-center gap-1 font-medium text-ink hover:underline"
                    >
                      <span>Inspect</span>
                      <ArrowRight className="h-3.5 w-3.5" />
                    </Link>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
