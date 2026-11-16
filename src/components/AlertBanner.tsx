import { useMemo } from 'react';
import { AlertTriangle, TrendingDown, CalendarClock } from 'lucide-react';
import { useApp } from '@/lib/context';
import { getAlert } from '@/lib/calc';

export function AlertBanner() {
  const { state } = useApp();

  const summary = useMemo(() => {
    let low = 0;
    let expiring = 0;
    let critical = 0;
    const items: { name: string; tags: string[]; critical: boolean }[] = [];
    for (const ing of state.ingredients) {
      const a = getAlert(ing);
      const tags: string[] = [];
      if (a.critical) {
        critical++;
        tags.push(ing.stock <= 0 ? 'Out of stock' : 'Expired');
      }
      if (a.lowStock) {
        low++;
        if (!a.critical) tags.push('Low stock');
      }
      if (a.expiringSoon) {
        expiring++;
        if (!a.critical) tags.push(`Expiring in ${a.daysToExpiry}d`);
      }
      if (tags.length > 0) items.push({ name: ing.name, tags, critical: a.critical });
    }
    return { low, expiring, critical, items };
  }, [state.ingredients]);

  if (summary.items.length === 0) return null;

  const total = summary.items.length;
  const hasCritical = summary.critical > 0;
  const tone = hasCritical
    ? 'border-bad-500/30 bg-bad-50 text-bad-700'
    : 'border-warn-500/30 bg-warn-50 text-warn-700';

  return (
    <div className={`animate-fade-in mb-5 rounded-xl border px-4 py-3 ${tone}`}>
      <div className="flex flex-wrap items-center gap-3">
        <div className="flex items-center gap-2 font-semibold">
          <AlertTriangle size={18} />
          <span>{total} item{total > 1 ? 's' : ''} need attention</span>
        </div>
        <div className="flex flex-wrap items-center gap-2 text-xs font-medium">
          {summary.critical > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-bad-100 px-2 py-0.5 text-bad-700">
              <AlertTriangle size={12} /> {summary.critical} critical
            </span>
          )}
          {summary.low > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warn-100 px-2 py-0.5 text-warn-700">
              <TrendingDown size={12} /> {summary.low} low stock
            </span>
          )}
          {summary.expiring > 0 && (
            <span className="inline-flex items-center gap-1 rounded-full bg-warn-100 px-2 py-0.5 text-warn-700">
              <CalendarClock size={12} /> {summary.expiring} expiring soon
            </span>
          )}
        </div>
      </div>
      <div className="mt-2 flex flex-wrap gap-1.5">
        {summary.items.map((it) => (
          <span
            key={it.name}
            className={`tnum inline-flex items-center gap-1.5 rounded-md border px-2 py-0.5 text-xs ${
              it.critical ? 'border-bad-500/30 bg-white text-bad-700' : 'border-warn-500/30 bg-white text-warn-700'
            }`}
          >
            <span className="font-semibold">{it.name}</span>
            <span className="text-ink-500">·</span>
            {it.tags.map((t) => (
              <span key={t}>{t}</span>
            ))}
          </span>
        ))}
      </div>
    </div>
  );
}
