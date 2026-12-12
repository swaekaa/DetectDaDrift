import { useState } from 'react';
import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

const SEVERITY_ENTRIES = [
  { key: 'critical', label: 'Critical', color: '#95A4FC' },
  { key: 'high', label: 'High', color: '#BAEDBD' },
  { key: 'medium', label: 'Medium', color: '#B1E3FF' },
  { key: 'low', label: 'Low', color: '#C6C7F8' },
  { key: 'info', label: 'Info', color: '#A8C5DA' },
];

const STATUS_ENTRIES = [
  { key: 'open', label: 'Open', color: '#95A4FC' },
  { key: 'acknowledged', label: 'Acknowledged', color: '#B1E3FF' },
  { key: 'resolved', label: 'Resolved', color: '#BAEDBD' },
  { key: 'ignored', label: 'Ignored', color: '#A8C5DA' },
];

export default function SeverityDonutChart({ bySeverity = {}, byStatus = {} }) {
  const { theme } = useTheme();
  const [view, setView] = useState('severity'); // 'severity' | 'status'

  const entries = view === 'severity' ? SEVERITY_ENTRIES : STATUS_ENTRIES;
  const source = view === 'severity' ? bySeverity : byStatus;

  const rows = entries.map((item) => ({
    ...item,
    value: source[item.key] || 0,
  }));

  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const nonZero = rows.filter((r) => r.value > 0);

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div className="flex items-center gap-3 text-xs">
          <button
            type="button"
            onClick={() => setView('severity')}
            className={`font-semibold transition-colors ${
              view === 'severity' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            By Severity
          </button>
          <button
            type="button"
            onClick={() => setView('status')}
            className={`font-semibold transition-colors ${
              view === 'status' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            Triage Status
          </button>
        </div>
        <span className="font-mono text-[11px] text-inkMuted">{total} total</span>
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          Run a drift scan to inspect proportions.
        </div>
      ) : (
        <div className="grid items-center gap-4 sm:grid-cols-2">
          <div className="h-44 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <PieChart>
                <Pie
                  data={nonZero}
                  dataKey="value"
                  nameKey="label"
                  innerRadius={44}
                  outerRadius={70}
                  paddingAngle={4}
                  stroke="none"
                >
                  {nonZero.map((entry) => (
                    <Cell key={entry.key} fill={entry.color} />
                  ))}
                </Pie>
                <Tooltip
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1C1C1C' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#2E2E2E' : '#E5E7EB',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F5F5F5' : '#1C1C1C',
                  }}
                />
              </PieChart>
            </ResponsiveContainer>
          </div>

          <div className="space-y-2.5">
            {rows.map((item) => {
              const pct = total > 0 ? ((item.value / total) * 100).toFixed(1) : '0.0';
              return (
                <div key={item.key} className="flex items-center justify-between text-xs">
                  <div className="flex items-center gap-2">
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: item.color }}
                    />
                    <span className="text-ink">{item.label}</span>
                  </div>
                  <span className="font-mono text-inkMuted">
                    {pct}% ({item.value})
                  </span>
                </div>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}
