import { useEffect, useState } from 'react';
import { History, AlertCircle } from 'lucide-react';
import { listUserAuditLogs } from '../services/auditService.js';
import LoadingSpinner from '../components/ui/LoadingSpinner.jsx';
import EmptyState from '../components/ui/EmptyState.jsx';
import { formatDateTime, getApiErrorMessage } from '../utils/formatters.js';

const ACTIONS = [
  'PROJECT_CREATED',
  'PROJECT_UPDATED',
  'PROJECT_DELETED',
  'SNAPSHOT_UPLOADED',
  'SCAN_INITIATED',
  'SCAN_COMPLETED',
  'SCAN_FAILED',
  'FINDING_STATUS_UPDATED',
  'REPORT_EXPORTED',
];

export default function AuditLogs() {
  const [logs, setLogs] = useState([]);
  const [actionFilter, setActionFilter] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    let active = true;

    async function loadLogs() {
      setLoading(true);
      try {
        const res = await listUserAuditLogs({
          action: actionFilter || undefined,
          limit: 50,
        });
        if (active) {
          setLogs(res.data || []);
        }
      } catch (err) {
        if (active) {
          setError(getApiErrorMessage(err, 'Failed to load audit logs.'));
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    }

    loadLogs();
    return () => {
      active = false;
    };
  }, [actionFilter]);

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-base font-semibold text-slate-100">Audit Logs</h2>
          <p className="text-xs text-slate-400">
            Immutable record of project changes, snapshot uploads, scans, triage updates, and report exports.
          </p>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-md border border-borderSubtle bg-surface px-3 py-1.5 text-xs text-slate-200 focus:border-indigo-500 focus:outline-none"
        >
          <option value="">All Actions</option>
          {ACTIONS.map((act) => (
            <option key={act} value={act}>
              {act}
            </option>
          ))}
        </select>
      </div>

      {error && (
        <div className="flex items-center gap-2 rounded-lg border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-300">
          <AlertCircle className="h-4 w-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {loading ? (
        <LoadingSpinner label="Loading audit trail..." />
      ) : logs.length === 0 ? (
        <EmptyState
          icon={History}
          title="No audit events found"
          description="Actions such as creating projects, uploading snapshots, and running scans will be recorded here."
        />
      ) : (
        <div className="overflow-x-auto rounded-lg border border-borderSubtle bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-borderSubtle bg-canvas/60 text-[11px] uppercase tracking-wider text-slate-400">
              <tr>
                <th className="px-4 py-3">Timestamp</th>
                <th className="px-4 py-3">Action</th>
                <th className="px-4 py-3">Project</th>
                <th className="px-4 py-3">Entity</th>
                <th className="px-4 py-3">Metadata</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-borderSubtle">
              {logs.map((log) => (
                <tr key={log._id} className="hover:bg-canvas/40">
                  <td className="whitespace-nowrap px-4 py-3 text-slate-400">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-indigo-300">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-slate-200">
                    {log.projectId?.name || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-slate-400">
                    {log.entityType}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-slate-300">
                    {JSON.stringify(log.metadata || {})}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

