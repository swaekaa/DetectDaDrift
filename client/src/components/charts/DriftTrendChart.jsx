import { useState } from 'react';
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  LineChart,
  Line,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

export default function DriftTrendChart({ dailyTrends = [], scanTimeline = [] }) {
  const { theme } = useTheme();
  const [mode, setMode] = useState('scans'); // 'scans' | 'daily'

  const dailyData = dailyTrends.map((d) => ({
    ...d,
    highRisk: (d.critical || 0) + (d.high || 0),
  }));

  const hasScanData = scanTimeline.length > 0;
  const hasDailyData = dailyData.some((d) => d.total > 0);

  const strokePrimary = theme === 'dark' ? '#C6C7F8' : '#1C1C1C';
  const strokeSecondary = '#A8C5DA';
  const strokeResources = '#BAEDBD';
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';
  const tickColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';
  const tooltipStyle = {
    backgroundColor: theme === 'dark' ? '#1C1C1C' : '#FFFFFF',
    borderColor: theme === 'dark' ? '#2E2E2E' : '#E5E7EB',
    borderRadius: '0.75rem',
    fontSize: '12px',
    color: theme === 'dark' ? '#F5F5F5' : '#1C1C1C',
  };

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-4 text-xs">
          <button
            type="button"
            onClick={() => setMode('scans')}
            className={`font-semibold transition-colors ${
              mode === 'scans' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            Scan Trajectory
          </button>
          <button
            type="button"
            onClick={() => setMode('daily')}
            className={`font-semibold transition-colors ${
              mode === 'daily' ? 'text-ink' : 'text-inkMuted hover:text-ink'
            }`}
          >
            14-Day Timeline
          </button>
          <span className="hidden h-3 w-px bg-borderSubtle sm:inline-block" />
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-inkMuted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokePrimary }} />
              Findings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokeSecondary }} />
              Critical + High
            </span>
            {mode === 'scans' && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokeResources }} />
                Resources
              </span>
            )}
          </div>
        </div>
        <span className="text-[11px] text-inkMuted">
          {mode === 'scans' ? `Last ${scanTimeline.length} scans` : 'Daily UTC'}
        </span>
      </div>

      {mode === 'scans' ? (
        !hasScanData ? (
          <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
            No completed scans yet. Run a scan to plot drift trajectory across versions.
          </div>
        ) : (
          <div className="h-56 w-full">
            <ResponsiveContainer width="100%" height="100%">
              <AreaChart data={scanTimeline} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
                <defs>
                  <linearGradient id="driftAreaFill" x1="0" y1="0" x2="0" y2="1">
                    <stop offset="5%" stopColor={strokePrimary} stopOpacity={0.25} />
                    <stop offset="95%" stopColor={strokePrimary} stopOpacity={0} />
                  </linearGradient>
                </defs>
                <CartesianGrid stroke={gridColor} vertical={false} />
                <XAxis
                  dataKey="label"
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
                <Tooltip contentStyle={tooltipStyle} />
                <Area
                  type="monotone"
                  dataKey="totalFindings"
                  name="Total Findings"
                  stroke={strokePrimary}
                  strokeWidth={2.2}
                  fill="url(#driftAreaFill)"
                  dot={{ r: 3, fill: strokePrimary }}
                />
                <Area
                  type="monotone"
                  dataKey="highRisk"
                  name="Critical + High"
                  stroke={strokeSecondary}
                  strokeWidth={2}
                  strokeDasharray="4 4"
                  fill="none"
                  dot={{ r: 2.5, fill: strokeSecondary }}
                />
                <Area
                  type="monotone"
                  dataKey="resourcesCompared"
                  name="Resources Compared"
                  stroke={strokeResources}
                  strokeWidth={1.8}
                  fill="none"
                  dot={false}
                />
              </AreaChart>
            </ResponsiveContainer>
          </div>
        )
      ) : !hasDailyData ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No scan findings recorded in the last 14 days.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={dailyData} margin={{ top: 8, right: 10, left: -24, bottom: 0 }}>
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
              <Tooltip contentStyle={tooltipStyle} />
              <Line
                type="monotone"
                dataKey="total"
                name="Total Findings"
                stroke={strokePrimary}
                strokeWidth={2.2}
                dot={{ r: 2.5, fill: strokePrimary }}
              />
              <Line
                type="monotone"
                dataKey="highRisk"
                name="Critical + High"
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
