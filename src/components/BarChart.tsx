interface BarChartProps {
  data: { label: string; value: number }[];
  formatValue?: (n: number) => string;
  color?: string;
  height?: number;
}

export function BarChart({ data, formatValue, color = 'bg-brand-500', height = 160 }: BarChartProps) {
  if (data.length === 0) return null;
  const max = Math.max(...data.map((d) => d.value), 1);
  const barWidth = data.length > 1 ? `${100 / data.length}%` : '100%';
  return (
    <div className="flex items-end gap-1" style={{ height }}>
      {data.map((d, i) => {
        const h = max > 0 ? (d.value / max) * 100 : 0;
        return (
          <div key={i} className="flex flex-1 flex-col items-center justify-end gap-1" style={{ width: barWidth }}>
            <span className="tnum text-[10px] font-medium text-ink-500">
              {d.value > 0 ? (formatValue ? formatValue(d.value) : d.value) : ''}
            </span>
            <div
              className={`w-full max-w-[28px] rounded-t ${color} transition-all`}
              style={{ height: `${Math.max(h, 2)}%` }}
              title={`${d.label}: ${d.value}`}
            />
            <span className="truncate text-[10px] text-ink-500" style={{ maxWidth: 60 }}>
              {d.label}
            </span>
          </div>
        );
      })}
    </div>
  );
}
