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
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-y-auto rounded-lg border border-borderSubtle bg-surface shadow-2xl">
        <div className="flex items-start justify-between gap-4 border-b border-borderSubtle px-5 py-4">
          <div className="space-y-1">
            <div className="flex flex-wrap items-center gap-2">
              <SeverityBadge severity={finding.severity} />
              <FindingStatusBadge status={finding.status} />
              <span className="rounded bg-slate-800 px-2 py-0.5 font-mono text-[11px] text-slate-300">
                {finding.ruleId}
              </span>
            </div>
            <h3 className="font-mono text-sm font-semibold text-slate-100">
              {finding.resourceId} → {finding.attributePath}
            </h3>
            <p className="text-xs text-slate-400">
              Resource type: <span className="font-mono text-slate-300">{finding.resourceType}</span> · Change:{' '}
              <span className="font-mono text-slate-300">{finding.changeType}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-md p-1.5 text-slate-400 hover:bg-slate-800 hover:text-slate-200"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-5 p-5">
          <div className="grid gap-4 md:grid-cols-2">
            <div className="rounded-md border border-borderSubtle bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-emerald-400">
                Desired Value
              </p>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-slate-200">
                {formatValue(finding.oldValue)}
              </pre>
            </div>
            <div className="rounded-md border border-borderSubtle bg-canvas p-3.5">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-rose-400">
                Observed Value
              </p>
              <pre className="mt-2 max-h-56 overflow-auto whitespace-pre-wrap break-words font-mono text-xs text-slate-200">
                {formatValue(finding.newValue)}
              </pre>
            </div>
          </div>

          <div className="rounded-md border border-borderSubtle bg-canvas/70 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-200">
              <ShieldAlert className="h-4 w-4 text-amber-400" />
              <span>Deterministic Explanation</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {finding.explanation}
            </p>
          </div>

          <div className="rounded-md border border-emerald-500/20 bg-emerald-500/5 p-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-300">
              <CheckCircle2 className="h-4 w-4" />
              <span>Recommended Remediation (Manual Review Required)</span>
            </div>
            <p className="mt-1.5 text-xs leading-relaxed text-slate-300">
              {finding.recommendation}
            </p>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-3 border-t border-borderSubtle pt-4">
            <div className="flex items-center gap-2">
              <span className="text-xs font-medium text-slate-400">Triage Status:</span>
              <div className="flex flex-wrap gap-1.5">
                {STATUS_OPTIONS.map((statusOption) => (
                  <button
                    key={statusOption}
                    type="button"
                    disabled={updating}
                    onClick={() => handleStatusSelect(statusOption)}
                    className={`rounded-md border px-2.5 py-1 text-xs font-medium capitalize transition-colors ${
                      finding.status === statusOption
                        ? 'border-indigo-500 bg-indigo-500/20 text-indigo-200'
                        : 'border-borderSubtle bg-canvas text-slate-400 hover:text-slate-200'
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
              className="rounded-md border border-borderSubtle bg-canvas px-4 py-1.5 text-xs font-medium text-slate-200 hover:bg-slate-800"
            >
              Close
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

