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

const CHANGE_TYPE_META = [
  { key: 'attribute_modified', label: 'Attr Mod', color: '#95A4FC' },
  { key: 'resource_added', label: 'Res Added', color: '#BAEDBD' },
  { key: 'resource_removed', label: 'Res Rem', color: '#B1E3FF' },
  { key: 'attribute_added', label: 'Attr Add', color: '#C6C7F8' },
  { key: 'attribute_removed', label: 'Attr Rem', color: '#A8C5DA' },
  { key: 'type_mismatch', label: 'Mismatch', color: '#FDE68A' },
  { key: 'unknown_value', label: 'Unknown', color: '#CBD5E1' },
];

export default function ChangeTypeBarChart({ byChangeType = {} }) {
  const { theme } = useTheme();
  const data = CHANGE_TYPE_META.map((item) => ({
    name: item.label,
    count: byChangeType[item.key] || 0,
    color: item.color,
  }));

  const total = data.reduce((sum, item) => sum + item.count, 0);
  const gridColor = theme === 'dark' ? 'rgba(255,255,255,0.06)' : 'rgba(28,28,28,0.06)';
  const tickColor = theme === 'dark' ? '#9CA3AF' : '#6B7280';

  return (
    <div className="rounded-2xl border border-borderSubtle bg-surface p-5">
      <div className="mb-4 flex items-center justify-between">
        <div>
          <h3 className="text-xs font-semibold text-ink">Structural Change Types</h3>
          <p className="text-[11px] text-inkMuted">What kind of configuration mutations occurred</p>
        </div>
        <span className="font-mono text-[11px] text-inkMuted">{total} diffs</span>
      </div>

      {total === 0 ? (
        <div className="flex h-48 items-center justify-center rounded-xl border border-dashed border-borderSubtle bg-canvas/40 text-xs text-inkMuted">
          No structural diffs recorded yet.
        </div>
      ) : (
        <div className="h-48 w-full">
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={data} margin={{ top: 4, right: 8, left: -24, bottom: 0 }}>
              <CartesianGrid stroke={gridColor} vertical={false} />
              <XAxis
                dataKey="name"
                tick={{ fill: tickColor, fontSize: 10 }}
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
              <Bar dataKey="count" name="Findings" barSize={26} radius={[8, 8, 0, 0]}>
                {data.map((entry) => (
                  <Cell key={entry.name} fill={entry.color} />
                ))}
              </Bar>
            </BarChart>
          </ResponsiveContainer>
        </div>
      )}
    </div>
  );
}

