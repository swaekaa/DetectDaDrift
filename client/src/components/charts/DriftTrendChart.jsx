import {
  ResponsiveContainer,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  Tooltip,
  CartesianGrid,
} from 'recharts';

export default function DriftTrendChart({ data = [] }) {
  const hasFindings = data.some((d) => d.total > 0);

  if (!hasFindings) {
    return (
      <div className="flex h-56 items-center justify-center rounded-md border border-dashed border-borderSubtle bg-canvas/50 text-xs text-slate-500">
        No scan findings recorded in this time window yet. Run a scan to populate drift trends.
      </div>
    );
  }

  return (
    <div className="h-60 w-full">
      <ResponsiveContainer width="100%" height="100%">
        <BarChart data={data} margin={{ top: 8, right: 8, left: -20, bottom: 0 }}>
          <CartesianGrid strokeDasharray="3 3" stroke="#1f2937" vertical={false} />
          <XAxis
            dataKey="date"
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            tickFormatter={(val) => val.slice(5)}
            axisLine={{ stroke: '#1f2937' }}
            tickLine={false}
          />
          <YAxis
            allowDecimals={false}
            tick={{ fill: '#94a3b8', fontSize: 11 }}
            axisLine={false}
            tickLine={false}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: '#111827',
              borderColor: '#1f2937',
              borderRadius: '0.5rem',
              fontSize: '12px',
              color: '#f1f5f9',
            }}
          />
          <Bar dataKey="critical" stackId="a" fill="#fb7185" name="Critical" />
          <Bar dataKey="high" stackId="a" fill="#fb923c" name="High" />
          <Bar dataKey="medium" stackId="a" fill="#fbbf24" name="Medium" />
          <Bar dataKey="low" stackId="a" fill="#38bdf8" name="Low" />
          <Bar dataKey="info" stackId="a" fill="#64748b" name="Info" radius={[3, 3, 0, 0]} />
        </BarChart>
      </ResponsiveContainer>
    </div>
  );
}

