import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';
import { useTheme } from '../../context/ThemeContext.jsx';

const TIMEFRAMES = [
  { id: '1d', label: '1D' },
  { id: '1w', label: '1W' },
  { id: '1m', label: '1M' },
  { id: 'scans', label: 'By Scan' },
];

export default function DriftTrendChart({
  range = '1m',
  onRangeChange,
  dailyTrends = [],
  scanTimeline = [],
  loading = false,
}) {
  const { theme } = useTheme();

  const timelineData = dailyTrends.map((d) => ({
    ...d,
    displayLabel: d.label || d.date?.slice(5),
    highRisk: (d.critical || 0) + (d.high || 0),
  }));

  const isScanMode = range === 'scans';
  const activeData = isScanMode ? scanTimeline : timelineData;
  const hasData = isScanMode
    ? scanTimeline.length > 0
    : timelineData.some((d) => d.total > 0);
  const windowTotal = isScanMode
    ? scanTimeline.reduce((s, x) => s + (x.totalFindings || 0), 0)
    : timelineData.reduce((s, x) => s + (x.total || 0), 0);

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
        <div className="flex flex-wrap items-center gap-3">
          <h3 className="text-xs font-semibold text-ink">Drift Activity</h3>
          <span className="hidden h-3 w-px bg-borderSubtle sm:inline-block" />
          <div className="flex flex-wrap items-center gap-3 text-[11px] text-inkMuted">
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokePrimary }} />
              Total Findings
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokeSecondary }} />
              Critical + High
            </span>
            {isScanMode && (
              <span className="inline-flex items-center gap-1.5">
                <span className="h-1.5 w-1.5 rounded-full" style={{ backgroundColor: strokeResources }} />
                Resources
              </span>
            )}
          </div>
        </div>

        <div className="flex items-center gap-2">
          <span className="hidden font-mono text-[11px] text-inkMuted sm:inline">
            {windowTotal} findings
          </span>
          <div className="inline-flex rounded-lg border border-borderSubtle bg-canvas p-0.5">
            {TIMEFRAMES.map((tf) => (
              <button
                key={tf.id}
                type="button"
                onClick={() => onRangeChange?.(tf.id)}
                className={`rounded-md px-2.5 py-1 text-[11px] font-medium transition-colors ${
                  range === tf.id
                    ? 'bg-[#95A4FC] text-[#1C1C1C]'
                    : 'text-inkMuted hover:text-ink'
                }`}
              >
                {tf.label}
              </button>
            ))}
          </div>
        </div>
      </div>

      {loading ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          Loading trend window...
        </div>
      ) : !hasData ? (
        <div className="flex h-56 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No drift findings in this timeframe. Try switching to 1M / By Scan or click Load Demo Data.
        </div>
      ) : (
        <div className="h-56 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <AreaChart data={activeData} margin={{ top: 8, right: 12, left: -24, bottom: 0 }}>
              <defs>
                <linearGradient id="driftAreaFill" x1="0" y1="0" x2="0" y2="1">
                  <stop offset="5%" stopColor={strokePrimary} stopOpacity={0.28} />
                  <stop offset="95%" stopColor={strokePrimary} stopOpacity={0} />
                </linearGradient>
              </defs>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis
                dataKey={isScanMode ? 'label' : 'displayLabel'}
                tick={{ fill: tickColor, fontSize: 11 }}
                tickFormatter={(val) =>
                  isScanMode && typeof val === 'string' ? val.split(' ')[0] : val
                }
                interval={range === '1m' ? 4 : range === '1d' ? 3 : 'preserveStartEnd'}
                padding={{ left: 10, right: 10 }}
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
                dataKey={isScanMode ? 'totalFindings' : 'total'}
                name="Total Findings"
                stroke={strokePrimary}
                strokeWidth={2.2}
                fill="url(#driftAreaFill)"
                dot={{ r: 2.5, fill: strokePrimary }}
                activeDot={{ r: 5 }}
              />
              <Area
                type="monotone"
                dataKey="highRisk"
                name="Critical + High"
                stroke={strokeSecondary}
                strokeWidth={2}
                strokeDasharray="4 4"
                fill="none"
                dot={false}
              />
              {isScanMode && (
                <Area
                  type="monotone"
                  dataKey="resourcesCompared"
                  name="Resources Compared"
                  stroke={strokeResources}
                  strokeWidth={1.8}
                  fill="none"
                  dot={false}
                />
              )}
            </AreaChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}
