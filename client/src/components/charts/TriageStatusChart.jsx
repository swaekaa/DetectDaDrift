import {
  ResponsiveContainer,
  BarChart,
  Bar,
  Cell,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

const STATUS_META = [
  { key: 'open', label: 'Open', color: '#95A4FC' },
  { key: 'acknowledged', label: 'Acknowledged', color: '#B1E3FF' },
  { key: 'resolved', label: 'Resolved', color: '#BAEDBD' },
  { key: 'ignored', label: 'Ignored', color: '#A8C5DA' },
];

export default function TriageStatusChart({ byStatus = {}, triagedRatePct = 0 }) {
  const { theme } = useTheme();
  const data = STATUS_META.map((item) => ({
    name: item.label,
    count: byStatus[item.key] || 0,
    color: item.color,
  }));

  const total = data.reduce((sum, item) => sum + item.count, 0);
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';
  const tickColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between gap-2">
        <div>
          <h3 className="text-xs font-semibold text-ink">Triage &amp; Resolution</h3>
          <p className="text-[11px] text-inkMuted">Open vs. acknowledged, resolved, ignored</p>
        </div>
        <span className="rounded-md bg-surfaceMuted px-2 py-0.5 font-mono text-[11px] text-ink">
          {triagedRatePct}% triaged
        </span>
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No findings to triage yet.
        </div>
      ) : (
        <div className="space-y-3">
          <div className="h-36 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={data}
                layout="vertical"
                margin={{ top: 0, right: 16, left: 10, bottom: 0 }}
              >
                <CartesianGrid stroke={gridColor} horizontal={false} />
                <XAxis
                  type="number"
                  allowDecimals={false}
                  tick={{ fill: tickColor, fontSize: 10 }}
                  axisLine={false}
                  tickLine={false}
                />
                <YAxis
                  type="category"
                  dataKey="name"
                  width={84}
                  tick={{ fill: tickColor, fontSize: 11 }}
                  axisLine={false}
                  tickLine={false}
                />
                <Tooltip
                  cursor={{
                    fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(28,28,28,0.04)',
                  }}
                  contentStyle={{
                    backgroundColor: theme === 'dark' ? '#1C1C1C' : '#FFFFFF',
                    borderColor: theme === 'dark' ? '#2E2E2E' : '#E5E7EB',
                    borderRadius: '0.75rem',
                    fontSize: '12px',
                    color: theme === 'dark' ? '#F5F5F5' : '#1C1C1C',
                  }}
                />
                <Bar dataKey="count" name="Findings" barSize={16} radius={[0, 6, 6, 0]}>
                  {data.map((entry) => (
                    <Cell key={entry.name} fill={entry.color} />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>

          <div className="grid grid-cols-4 gap-1.5 border-t border-borderSubtle pt-2.5 text-center">
            {data.map((item) => (
              <div key={item.name} className="rounded-lg bg-canvas px-1.5 py-1.5">
                <p className="truncate text-[10px] text-inkMuted">{item.name}</p>
                <p className="font-mono text-xs font-semibold text-ink">{item.count}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}

