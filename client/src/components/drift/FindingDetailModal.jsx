import { useState } from 'react';
import { X, ShieldAlert, CheckCircle2 } from 'lucide-react';
import SeverityBadge from './SeverityBadge.jsx';
import FindingStatusBadge from './FindingStatusBadge.jsx';
import { formatValue } from '../../utils/formatters.js';

const STATUS_OPTIONS = ['open', 'acknowledged', 'resolved', 'ignored'];

export default function FindingDetailModal({ finding, onClose, onStatusChange }) {
  const [updating, setUpdating] = useState(false);

  if (!finding) return null;

  async function handleStatusSelect(newStatus) {
    if (newStatus === finding.status) return;
    setUpdating(true);
    try {
      await onStatusChange(finding._id, newStatus);
    } finally {
      setUpdating(false);
    }
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-2xl border border-borderSubtle bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-borderSubtle px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={finding.severity} />
              <FindingStatusBadge status={finding.status} />
              <span className="rounded bg-surfaceMuted px-2 py-0.5 font-mono text-[11px] text-ink">
                {finding.ruleId}
              </span>
            </div>
            <h3 className="font-mono text-sm font-semibold text-ink">
              {finding.resourceId} → {finding.attributePath}
            </h3>
            <p className="text-xs text-inkMuted">
              Resource type: <span className="font-mono text-ink">{finding.resourceType}</span> · Change:{' '}
              <span className="font-mono text-ink">{finding.changeType}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-inkMuted hover:bg-surfaceMuted hover:text-ink"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-xl border border-borderSubtle bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-500">
                Desired Value
              </p>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-ink">
                {formatValue(finding.oldValue)}
              </pre>
            </div>
            <div className="rounded-xl border border-borderSubtle bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-500">
                Observed Value
              </p>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-ink">
                {formatValue(finding.newValue)}
              </pre>
            </div>
          </div>

          <div className="rounded-xl border border-borderSubtle bg-canvas/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-ink">
              <ShieldAlert className="h-4 w-4 text-amber-500" />
              <span>Deterministic Explanation</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-inkMuted">
              {finding.explanation}
            </p>
          </div>

          <div className="rounded-xl border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-500">
              <CheckCircle2 className="h-4 w-4" />
              <span>Recommended Remediation (Manual Review Required)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-inkMuted">
              {finding.recommendation}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borderSubtle pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-inkMuted">Triage Status:</span>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusSelect(statusOption)}
                    className={`rounded-lg border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                      finding.status === statusOption
                        ? 'border-[#95A4FC] bg-[#95A4FC] text-[#1C1C1C]'
                        : 'border-borderSubtle bg-canvas text-inkMuted hover:text-ink'
                    }`}
                  >
                    {statusOption}
                  </button>
                ))}
              </div>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-borderSubtle bg-canvas px-4 py-1.5 text-xs font-medium text-ink hover:bg-surfaceMuted"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
