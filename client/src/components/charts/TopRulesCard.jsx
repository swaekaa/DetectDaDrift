import { SEVERITY_META } from '../../utils/severity.js';

export default function TopRulesCard({ topRules = [] }) {
  const maxCount = Math.max(1, ...topRules.map((r) => r.count || 0));

  return (
    <div className="flex h-full flex-col rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-ink">Top Triggered Risk Rules</h3>
          <p className="text-[11px] text-inkMuted">
            Most frequent deterministic policy violations detected
          </p>
        </div>
      </div>

      {topRules.length === 0 ? (
        <div className="flex flex-1 min-h-[140px] items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No rules triggered yet.
        </div>
      ) : (
        <div className="flex flex-1 flex-col justify-between gap-3">
          {topRules.map((rule) => {
            const widthPct = Math.max(10, Math.round((rule.count / maxCount) * 100));
            const meta = SEVERITY_META[rule.severity] || SEVERITY_META.info;
            return (
              <div key={rule.ruleId} className="space-y-1.5">
                <div className="flex items-center justify-between gap-2 text-xs">
                  <div className="flex min-w-0 items-center gap-2">
                    <span className={`h-2 w-2 shrink-0 rounded-full ${meta.dotClass}`} />
                    <span className="truncate font-mono text-[11px] font-medium text-ink">
                      {rule.ruleId}
                    </span>
                  </div>
                  <span className="shrink-0 font-mono text-[11px] text-inkMuted">
                    {meta.label} · {rule.count} {rule.count === 1 ? 'hit' : 'hits'}
                  </span>
                </div>
                <div className="h-1.5 w-full overflow-hidden rounded-full bg-surfaceMuted">
                  <div
                    className="h-full rounded-full bg-[#95A4FC]"
                    style={{ width: `${widthPct}%` }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
