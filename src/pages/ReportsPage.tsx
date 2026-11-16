import { useMemo, useState } from 'react';
import {
  BarChart3,
  Wallet,
  TrendingDown,
  CalendarClock,
  ShoppingCart,
  Receipt,
  Trash2,
  Download,
  Printer,
  Package,
  Boxes,
  Crown,
} from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, EmptyState, StatusPill } from '@/components/ui';
import { BarChart } from '@/components/BarChart';
import { formatMoney, formatQty, formatDate, daysUntilExpiry } from '@/lib/storage';
import {
  totalStockValue,
  lowStockCount,
  nearExpiryCount,
  aggregateSales,
  aggregatePurchases,
  purchaseAmount,
  inDateRange,
} from '@/lib/calc';
import { presetRange, downloadCSV, printReport, type RangePreset } from '@/lib/export';
import { formatDateTime } from '@/lib/storage';

export function ReportsPage() {
  const { state } = useApp();
  const [preset, setPreset] = useState<RangePreset>('30d');
  const [customFrom, setCustomFrom] = useState('');
  const [customTo, setCustomTo] = useState('');

  const range = useMemo(
    () => (preset === 'custom' ? presetRange('custom', { from: customFrom, to: customTo }) : presetRange(preset)),
    [preset, customFrom, customTo],
  );

  const stockValue = useMemo(() => totalStockValue(state.ingredients), [state.ingredients]);
  const lowCount = useMemo(() => lowStockCount(state.ingredients), [state.ingredients]);
  const expiryCount = useMemo(() => nearExpiryCount(state.ingredients), [state.ingredients]);

  const sales = useMemo(
    () => aggregateSales(state.transactions, state.recipes, state.ingredients, range.start, range.end),
    [state.transactions, state.recipes, state.ingredients, range],
  );

  const purchases = useMemo(
    () => aggregatePurchases(state.purchaseOrders, state.suppliers, range.start, range.end),
    [state.purchaseOrders, state.suppliers, range],
  );

  const wasteIn = useMemo(() => {
    const recs = state.wasteRecords.filter((w) => inDateRange(w.date, range.start, range.end));
    const totalQty = recs.reduce((s, w) => s + w.quantity, 0);
    const totalLoss = recs.reduce((s, w) => s + w.loss, 0);
    const byIng: Record<string, { name: string; qty: number; loss: number }> = {};
    const byReason: Record<string, number> = {};
    for (const w of recs) {
      if (!byIng[w.ingredientId]) byIng[w.ingredientId] = { name: w.ingredientName, qty: 0, loss: 0 };
      byIng[w.ingredientId].qty += w.quantity;
      byIng[w.ingredientId].loss += w.loss;
      byReason[w.reason] = (byReason[w.reason] ?? 0) + w.loss;
    }
    const mostWasted = Object.values(byIng).sort((a, b) => b.qty - a.qty)[0];
    return { recs, totalQty, totalLoss, byIng, byReason, mostWasted, count: recs.length };
  }, [state.wasteRecords, range]);

  const dayChartData = useMemo(() => {
    return sales.byDay.slice(-10).map((d) => ({ label: d.date.slice(5), value: d.revenue }));
  }, [sales]);

  const exportInventory = () => {
    const rows: (string | number)[][] = [['Ingredient', 'Unit', 'Stock', 'Reorder Level', 'Par Level', 'Unit Cost', 'Stock Value', 'Expiry Date', 'Days to Expiry']];
    state.ingredients.forEach((i) => {
      rows.push([i.name, i.unit, i.stock, i.reorderLevel, i.parLevel, i.unitCost, (i.stock * i.unitCost).toFixed(2), formatDate(i.expiryDate), daysUntilExpiry(i.expiryDate)]);
    });
    downloadCSV(`rfis_inventory_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const exportSales = () => {
    const rows: (string | number)[][] = [['Date', 'Dish', 'Ingredient', 'Quantity', 'Unit', 'Recipe', 'Portions']];
    state.transactions
      .filter((t) => t.type === 'POS SALE' && inDateRange(t.date, range.start, range.end))
      .forEach((t) => {
        const recipeId = t.description.match(/recipe:([a-zA-Z0-9_]+)/)?.[1];
        const recipe = state.recipes.find((r) => r.id === recipeId);
        const ri = recipe?.ingredients.find((r) => r.ingredientId === t.ingredientId);
        const portions = ri && ri.quantity > 0 ? t.quantity / ri.quantity : 0;
        rows.push([formatDateTime(t.date), recipe?.name ?? '—', t.ingredientName, t.quantity, t.unit, recipe?.name ?? '—', portions.toFixed(2)]);
      });
    downloadCSV(`rfis_sales_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const exportPurchases = () => {
    const rows: (string | number)[][] = [['PO Number', 'Supplier', 'Date', 'Status', 'Ingredient', 'Unit', 'Ordered', 'Received', 'Unit Cost', 'Line Total']];
    state.purchaseOrders
      .filter((p) => inDateRange(p.date, range.start, range.end))
      .forEach((p) => {
        p.items.forEach((it) => {
          rows.push([p.poNumber, p.supplierName, formatDate(p.date), p.status, it.ingredientName, it.unit, it.ordered, it.received, it.unitCost, (it.ordered * it.unitCost).toFixed(2)]);
        });
      });
    downloadCSV(`rfis_purchases_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  const exportWaste = () => {
    const rows: (string | number)[][] = [['Date', 'Ingredient', 'Quantity', 'Unit', 'Reason', 'Unit Cost', 'Loss', 'Notes']];
    wasteIn.recs.forEach((w) => {
      rows.push([formatDateTime(w.date), w.ingredientName, w.quantity, w.unit, w.reason, w.unitCost, w.loss.toFixed(2), w.notes]);
    });
    downloadCSV(`rfis_waste_${new Date().toISOString().slice(0, 10)}.csv`, rows);
  };

  return (
    <div>
      <PageHeader
        title="Reports & Analytics"
        description="Insights from real transaction, purchase and waste records."
        actions={
          <Button variant="secondary" onClick={printReport}>
            <Printer size={16} /> Print Report
          </Button>
        }
      />
      <AlertBanner />

      <Card className="no-print mb-5 p-4">
        <div className="flex flex-col gap-3 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap gap-1.5">
            {(['today', '7d', '30d', 'all', 'custom'] as RangePreset[]).map((p) => (
              <RangeButton key={p} active={preset === p} onClick={() => setPreset(p)}>
                {p === 'today' ? 'Today' : p === '7d' ? 'Last 7 Days' : p === '30d' ? 'Last 30 Days' : p === 'all' ? 'All Time' : 'Custom'}
              </RangeButton>
            ))}
          </div>
          {preset === 'custom' && (
            <div className="flex flex-wrap items-center gap-2">
              <input type="date" className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink-900 dark:bg-ink-900/40" value={customFrom} onChange={(e) => setCustomFrom(e.target.value)} />
              <span className="text-ink-500">to</span>
              <input type="date" className="rounded-lg border border-line bg-white px-3 py-1.5 text-sm text-ink-900 dark:bg-ink-900/40" value={customTo} onChange={(e) => setCustomTo(e.target.value)} />
            </div>
          )}
          <div className="flex flex-wrap gap-2">
            <Button size="sm" variant="secondary" onClick={exportInventory}><Download size={14} /> Inventory</Button>
            <Button size="sm" variant="secondary" onClick={exportSales}><Download size={14} /> Sales</Button>
            <Button size="sm" variant="secondary" onClick={exportPurchases}><Download size={14} /> Purchase</Button>
            <Button size="sm" variant="secondary" onClick={exportWaste}><Download size={14} /> Waste</Button>
          </div>
        </div>
      </Card>

      <div className="print-area space-y-6">
        <ReportSection title="Inventory Report" icon={<Boxes size={16} />}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Total Ingredients" value={`${state.ingredients.length}`} />
            <Stat label="Total Stock Value" value={formatMoney(stockValue, state.settings)} />
            <Stat label="Low-Stock" value={`${lowCount}`} tone={lowCount > 0 ? 'warn' : undefined} />
            <Stat label="Near-Expiry" value={`${expiryCount}`} tone={expiryCount > 0 ? 'bad' : undefined} />
          </div>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500">
                  <th className="px-4 py-2 font-semibold">Ingredient</th>
                  <th className="tnum px-4 py-2 text-right font-semibold">Stock</th>
                  <th className="tnum px-4 py-2 text-right font-semibold">Par Level</th>
                  <th className="px-4 py-2 font-semibold">Progress</th>
                  <th className="tnum px-4 py-2 text-right font-semibold">Value</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {state.ingredients.map((i) => {
                  const progress = i.parLevel > 0 ? Math.min((i.stock / i.parLevel) * 100, 100) : 0;
                  return (
                    <tr key={i.id}>
                      <td className="px-4 py-2 font-medium text-ink-900">{i.name}</td>
                      <td className="tnum px-4 py-2 text-right text-ink-700">{formatQty(i.stock, i.unit)}</td>
                      <td className="tnum px-4 py-2 text-right text-ink-700">{formatQty(i.parLevel, i.unit)}</td>
                      <td className="px-4 py-2">
                        <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-300/40">
                          <div className="h-full rounded-full bg-brand-500" style={{ width: `${progress}%` }} />
                        </div>
                      </td>
                      <td className="tnum px-4 py-2 text-right font-medium text-ink-900">{formatMoney(i.stock * i.unitCost, state.settings)}</td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </ReportSection>

        <ReportSection title="Sales Report" icon={<Receipt size={16} />}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Total Dishes Sold" value={sales.totalDishes > 0 ? `${sales.totalDishes}` : '0'} />
            <Stat label="Total Revenue" value={formatMoney(sales.totalRevenue, state.settings)} />
            <Stat label="Total Recipe Cost" value={formatMoney(sales.totalCost, state.settings)} />
            <Stat label="Avg Food Cost" value={`${sales.avgFoodCost.toFixed(1)}%`} />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 lg:grid-cols-3">
            <Card className="print-card p-4 lg:col-span-2">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Daily sales revenue</p>
              {dayChartData.length === 0 ? (
                <EmptyState icon={<BarChart3 size={20} />} title="No sales in this period" description="Process POS sales to see the daily revenue chart." />
              ) : (
                <BarChart data={dayChartData} formatValue={(n) => formatMoney(n, state.settings)} />
              )}
            </Card>
            <Card className="print-card p-4">
              <p className="mb-3 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><Crown size={13} /> Best-selling dish</p>
              {sales.bestSeller ? (
                <div>
                  <p className="text-lg font-bold text-ink-900">{sales.bestSeller.name}</p>
                  <p className="tnum mt-1 text-sm text-ink-700">{sales.bestSeller.portions} portions sold</p>
                  <p className="tnum text-sm text-good-600">{formatMoney(sales.bestSeller.revenue, state.settings)} revenue</p>
                </div>
              ) : (
                <EmptyState icon={<Crown size={20} />} title="No sales yet" description="Best seller appears after the first POS sale." />
              )}
              <div className="mt-3 space-y-1.5 border-t border-line pt-3">
                {sales.byRecipe.slice(0, 3).map((r) => (
                  <div key={r.recipeId} className="tnum flex justify-between text-sm">
                    <span className="text-ink-700">{r.name}</span>
                    <span className="font-medium text-ink-900">{r.portions}</span>
                  </div>
                ))}
              </div>
            </Card>
          </div>
        </ReportSection>

        <ReportSection title="Purchase Report" icon={<ShoppingCart size={16} />}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Total Purchase Amount" value={formatMoney(purchases.totalAmount, state.settings)} />
            <Stat label="Total Orders" value={`${purchases.totalOrders}`} />
            <Stat label="Pending Orders" value={`${purchases.pendingOrders}`} tone={purchases.pendingOrders > 0 ? 'warn' : undefined} />
            <Stat label="Completed Orders" value={`${purchases.completedOrders}`} />
          </div>
          <div className="mt-4 overflow-x-auto rounded-lg border border-line">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500">
                  <th className="px-4 py-2 font-semibold">Supplier</th>
                  <th className="tnum px-4 py-2 text-right font-semibold">Orders</th>
                  <th className="tnum px-4 py-2 text-right font-semibold">Total Amount</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {purchases.bySupplier.length === 0 ? (
                  <tr><td colSpan={3} className="px-4 py-6 text-center text-ink-500">No purchase orders in this period.</td></tr>
                ) : (
                  purchases.bySupplier.map((s) => (
                    <tr key={s.supplierId}>
                      <td className="px-4 py-2 font-medium text-ink-900">{s.name}</td>
                      <td className="tnum px-4 py-2 text-right text-ink-700">{s.orders}</td>
                      <td className="tnum px-4 py-2 text-right font-medium text-ink-900">{formatMoney(s.amount, state.settings)}</td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </ReportSection>

        <ReportSection title="Waste Report" icon={<Trash2 size={16} />}>
          <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
            <Stat label="Waste Records" value={`${wasteIn.count}`} />
            <Stat label="Total Wasted" value={formatQty(wasteIn.totalQty, 'kg')} />
            <Stat label="Financial Loss" value={formatMoney(wasteIn.totalLoss, state.settings)} tone="bad" />
            <Stat label="Most Wasted" value={wasteIn.mostWasted?.name ?? '—'} />
          </div>
          <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
            <Card className="print-card p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Loss by ingredient</p>
              {Object.values(wasteIn.byIng).length === 0 ? (
                <p className="py-4 text-center text-sm text-ink-500">No waste in this period.</p>
              ) : (
                <div className="space-y-1.5">
                  {Object.values(wasteIn.byIng).sort((a, b) => b.loss - a.loss).map((v) => (
                    <div key={v.name} className="tnum flex justify-between text-sm">
                      <span className="text-ink-700">{v.name}</span>
                      <span className="font-medium text-bad-600">{formatMoney(v.loss, state.settings)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
            <Card className="print-card p-4">
              <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Loss by reason</p>
              {Object.keys(wasteIn.byReason).length === 0 ? (
                <p className="py-4 text-center text-sm text-ink-500">No waste in this period.</p>
              ) : (
                <div className="space-y-1.5">
                  {Object.entries(wasteIn.byReason).sort((a, b) => b[1] - a[1]).map(([r, loss]) => (
                    <div key={r} className="tnum flex justify-between text-sm">
                      <span className="text-ink-700">{r}</span>
                      <span className="font-medium text-bad-600">{formatMoney(loss, state.settings)}</span>
                    </div>
                  ))}
                </div>
              )}
            </Card>
          </div>
        </ReportSection>
      </div>
    </div>
  );
}

function RangeButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button
      onClick={onClick}
      className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
        active ? 'border-transparent bg-brand-500 text-white' : 'border-line bg-white text-ink-700 hover:bg-canvas dark:bg-ink-900/40'
      }`}
    >
      {children}
    </button>
  );
}

function ReportSection({ title, icon, children }: { title: string; icon: React.ReactNode; children: React.ReactNode }) {
  return (
    <Card className="print-card overflow-hidden">
      <div className="flex items-center gap-2 border-b border-line px-5 py-3">
        <span className="flex h-7 w-7 items-center justify-center rounded-lg bg-brand-50 text-brand-600">{icon}</span>
        <h2 className="text-sm font-semibold text-ink-900">{title}</h2>
      </div>
      <div className="p-5">{children}</div>
    </Card>
  );
}

function Stat({ label, value, tone }: { label: string; value: string; tone?: 'warn' | 'bad' | 'good' }) {
  const toneClass = tone === 'bad' ? 'text-bad-600' : tone === 'warn' ? 'text-warn-600' : tone === 'good' ? 'text-good-600' : 'text-ink-900';
  return (
    <div className="rounded-lg border border-line bg-canvas/40 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className={`tnum mt-0.5 text-lg font-bold ${toneClass}`}>{value}</p>
    </div>
  );
}
