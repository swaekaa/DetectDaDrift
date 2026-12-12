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

const BAR_COLORS = {
  Critical: '#95A4FC',
  High: '#BAEDBD',
  Medium: '#B1E3FF',
  Low: '#C6C7F8',
  Info: '#A8C5DA',
};

export default function SeverityBarChart({ bySeverity = {} }) {
  const { theme } = useTheme();
  const data = [
    { name: 'Critical', count: bySeverity.critical || 0 },
    { name: 'High', count: bySeverity.high || 0 },
    { name: 'Medium', count: bySeverity.medium || 0 },
    { name: 'Low', count: bySeverity.low || 0 },
    { name: 'Info', count: bySeverity.info || 0 },
  ];

  const total = data.reduce((sum, item) => sum + item.count, 0);
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';
  const tickColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-xs font-semibold text-ink">Findings by Severity</h3>
        <span className="font-mono text-[11px] text-inkMuted">{total} total</span>
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No findings recorded yet.
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: tickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <YAxis
                allowDecimals={false}
                tick={{ fill: tickColor, fontSize: 11 }}
                axisLine={false}
                tickLine={false}
              />
              <Tooltip
                cursor={{ fill: theme === 'dark' ? 'rgba(255,255,255,0.04)' : 'rgba(28,28,28,0.04)' }}
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#1C1C1C' : '#FFFFFF',
                  borderColor: theme === 'dark' ? '#2E2E2E' : '#E5E7EB',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: theme === 'dark' ? '#F5F5F5' : '#1C1C1C',
                }}
              />
              <Bar dataKey="count" barSize={28} radius={[8, 8, 0, 0]}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={BAR_COLORS[entry.name]} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

