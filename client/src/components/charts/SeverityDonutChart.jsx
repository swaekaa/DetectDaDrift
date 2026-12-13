import { ResponsiveContainer, PieChart, Pie, Cell, Tooltip } from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

const SEVERITY_ENTRIES = [
  { key: 'critical', label: 'Critical', color: '#95A4FC' },
  { key: 'high', label: 'High', color: '#BAEDBD' },
  { key: 'medium', label: 'Medium', color: '#B1E3FF' },
  { key: 'low', label: 'Low', color: '#C6C7F8' },
  { key: 'info', label: 'Info', color: '#A8C5DA' },
];

export default function SeverityDonutChart({ bySeverity = {} }) {
  const { theme } = useTheme();

  const rows = SEVERITY_ENTRIES.map((item) => ({
    ...item,
    value: bySeverity[item.key] || 0,
  }));

  const total = rows.reduce((sum, r) => sum + r.value, 0);
  const nonZero = rows.filter((r) => r.value > 0);

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-ink">Severity Distribution</h3>
          <p className="text-[11px] text-inkMuted">Proportion across risk levels</p>
        </div>
        <span className="font-mono text-[11px] text-inkMuted">{total} total</span>
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          Run a drift scan to inspect severity proportions.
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
                  innerRadius={42}
                  outerRadius={66}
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
