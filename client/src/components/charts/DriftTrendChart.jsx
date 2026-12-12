import { useState } from 'react';
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function DriftTrendChart({ data = [] }) {
  const { theme } = useTheme();
  const [activeTab, setActiveTab] = useState('all'); // 'all' | 'highRisk'

  const chartData = data.map((d) => ({
    ...d,
    highRisk: (d.critical || 0) + (d.high || 0),
    lowMedium: (d.medium || 0) + (d.low || 0) + (d.info || 0),
  }));

  const hasFindings = chartData.some((d) => d.total > 0);
  const strokePrimary = theme === 'dark' ? '#C6C7F8' : '#1C1C1C';
  const strokeSecondary = '#A8C5DA';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';
  const tickColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => setActiveTab('all')}
            className={`font-semibold transition-colors ${
              activeTab === 'all' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            Total Findings
          </button>
          <button
            type="button"
            onClick={() => setActiveTab('highRisk')}
            className={`font-semibold transition-colors ${
              activeTab === 'highRisk' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            Critical &amp; High
          </button>
          <span className="hidden h-3 w-px bg-borderSubtle sm:inline-block" />
          <div className="flex items-center gap-3 text-[11px] text-inkMuted">
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: strokePrimary }}
              />
              {activeTab === 'all' ? 'Total Drift' : 'Critical + High'}
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span
                className="h-1.5 w-1.5 rounded-full"
                style={{ backgroundColor: strokeSecondary }}
              />
              {activeTab === 'all' ? 'Critical + High' : 'Medium / Low'}
            </span>
          </div>
        </div>
        <span className="text-[11px] text-inkMuted">Last 14 Days</span>
      </div>

      {!hasFindings ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No scan findings recorded in the last 14 days. Run a drift scan to view trends.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="date"
                tick={{ fill: tickColor, fontSize: 11 }}
                tickFormatter={(val) => val.slice(5)}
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
                contentStyle={{
                  backgroundColor: theme === 'dark' ? '#1C1C1C' : '#FFFFFF',
                  borderColor: theme === 'dark' ? '#2E2E2E' : '#E5E7EB',
                  borderRadius: '0.75rem',
                  fontSize: '12px',
                  color: theme === 'dark' ? '#F5F5F5' : '#1C1C1C',
                }}
              />
              <Line
                type="monotone"
                dataKey={activeTab === 'all' ? 'total' : 'highRisk'}
                name={activeTab === 'all' ? 'Total Findings' : 'Critical + High'}
                stroke={strokePrimary}
                strokeWidth={2.2}
                dot={{ r: 2.5, fill: strokePrimary }}
                activeDot={{ r: 5 }}
              />
              <Line
                type="monotone"
                dataKey={activeTab === 'all' ? 'highRisk' : 'lowMedium'}
                name={activeTab === 'all' ? 'Critical + High' : 'Medium / Low'}
                stroke={strokeSecondary}
                strokeWidth={2}
                strokeDasharray="4 4"
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
