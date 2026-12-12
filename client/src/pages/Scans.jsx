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
      <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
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
            className="inline-flex items-center gap-1.5 rounded-md bg-indigo-600 px-3.5 py-2 text-xs font-medium text-white hover:bg-indigo-500"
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
        <h2 className="text-base font-semibold text-slate-100">Scan History</h2>
        <p className="text-xs text-slate-400">
          All snapshot comparison scans across your infrastructure projects.
        </p>
      </div>

      <div className="overflow-x-auto rounded-lg border border-borderSubtle bg-surface">
        <table className="w-full text-left text-xs">
          <thead className="border-b border-borderSubtle bg-canvas/60 text-[11px] uppercase tracking-wider text-slate-400">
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
                <tr key={scan._id} className="hover:bg-canvas/40">
                  <td className="px-4 py-3 font-medium text-slate-200">
                    {scan.projectId?.name || 'Project'}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-300">
                    v{scan.desiredSnapshotId?.version ?? '?'} → v{scan.observedSnapshotId?.version ?? '?'}
                  </td>
                  <td className="px-4 py-3">
                    <span className="rounded border border-emerald-500/30 bg-emerald-500/10 px-2 py-0.5 capitalize text-emerald-300">
                      {scan.status}
                    </span>
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-200">
                    {scan.summary?.totalFindings ?? 0}
                  </td>
                  <td className="px-4 py-3 font-mono">
                    <div className="flex flex-wrap gap-1">
                      <span className="rounded bg-rose-500/15 px-1.5 py-0.5 text-rose-300">
                        {sev.critical ?? 0}C
                      </span>
                      <span className="rounded bg-orange-500/15 px-1.5 py-0.5 text-orange-300">
                        {sev.high ?? 0}H
                      </span>
                      <span className="rounded bg-amber-500/15 px-1.5 py-0.5 text-amber-300">
                        {sev.medium ?? 0}M
                      </span>
                      <span className="rounded bg-sky-500/15 px-1.5 py-0.5 text-sky-300">
                        {sev.low ?? 0}L
                      </span>
                    </div>
                  </td>
                  <td className="px-4 py-3 text-slate-400">
                    {formatDateTime(scan.completedAt || scan.createdAt)}
                  </td>
                  <td className="px-4 py-3 text-right">
                    <Link
                      to={`/scans/${scan._id}`}
                      className="inline-flex items-center gap-1 font-medium text-indigo-400 hover:text-indigo-300"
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
