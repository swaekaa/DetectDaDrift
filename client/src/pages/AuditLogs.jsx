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
          <h2 className="text-sm font-semibold text-ink">Audit Logs</h2>
          <p className="text-xs text-inkMuted">
            Immutable record of project changes, snapshot uploads, scans, triage updates, and report exports.
          </p>
        </div>

        <select
          value={actionFilter}
          onChange={(e) => setActionFilter(e.target.value)}
          className="rounded-xl border border-borderSubtle bg-surface px-3 py-1.5 text-xs text-ink focus:border-inkMuted focus:outline-none"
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
        <div className="flex items-center gap-2 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-400">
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
        <div className="overflow-x-auto rounded-2xl border border-borderSubtle bg-surface">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-borderSubtle text-[11px] font-medium text-inkMuted">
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
                <tr key={log._id} className="hover:bg-surfaceMuted/50">
                  <td className="whitespace-nowrap px-4 py-3 text-inkMuted">
                    {formatDateTime(log.timestamp)}
                  </td>
                  <td className="px-4 py-3 font-mono font-medium text-ink">
                    {log.action}
                  </td>
                  <td className="px-4 py-3 text-ink">
                    {log.projectId?.name || '—'}
                  </td>
                  <td className="px-4 py-3 font-mono text-inkMuted">
                    {log.entityType}
                  </td>
                  <td className="px-4 py-3 font-mono text-[11px] text-inkMuted">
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
