import { useMemo, useState } from 'react';
import {
  Wallet,
  TrendingDown,
  CalendarClock,
  Percent,
  ArrowUpRight,
  ArrowDownRight,
  Trash2,
  ShoppingCart,
  Zap,
  PackageOpen,
  RotateCw,
  Crown,
  Activity as ActivityIcon,
  SlidersHorizontal,
  Plus,
} from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, EmptyState, StatusPill, Field, inputClass } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import {
  totalStockValue,
  lowStockCount,
  nearExpiryCount,
  todayFoodCost,
  getAlert,
  isLowStock,
  isExpiringSoon,
  reorderSuggestions,
  aggregateSales,
} from '@/lib/calc';
import { formatINR, formatQty, formatDateTime, daysUntilExpiry } from '@/lib/storage';
import { quickRestockToPar, createPurchaseOrder } from '@/lib/operations';
import type { PageId, TxnType, ActivityKind, Supplier } from '@/types';

export function DashboardPage({ onNavigate }: { onNavigate: (p: PageId) => void }) {
  const { state, setState, pushToast } = useApp();
  const [restockConfirm, setRestockConfirm] = useState<{ id: string; name: string } | null>(null);
  const [reorderOpen, setReorderOpen] = useState(false);

  const stockValue = useMemo(() => totalStockValue(state.ingredients), [state.ingredients]);
  const lowCount = useMemo(() => lowStockCount(state.ingredients), [state.ingredients]);
  const expiryCount = useMemo(() => nearExpiryCount(state.ingredients), [state.ingredients]);
  const foodCost = useMemo(
    () => todayFoodCost(state.transactions, state.ingredients, state.recipes),
    [state.transactions, state.ingredients, state.recipes],
  );

  const alertItems = useMemo(
    () =>
      state.ingredients
        .filter((i) => {
          const a = getAlert(i);
          return a.lowStock || a.expiringSoon || a.critical;
        })
        .sort((a, b) => {
          const ra = getAlert(a);
          const rb = getAlert(b);
          const severity = (x: typeof ra) => (x.critical ? 0 : x.expiringSoon ? 1 : 2);
          return severity(ra) - severity(rb);
        }),
    [state.ingredients],
  );

  const suggestions = useMemo(() => reorderSuggestions(state.ingredients), [state.ingredients]);

  const today = new Date();
  const salesAgg = useMemo(
    () => aggregateSales(state.transactions, state.recipes, state.ingredients, new Date(0), today),
    [state.transactions, state.recipes, state.ingredients],
  );

  const recentTxns = state.transactions.slice(0, 8);
  const recentActivity = state.activityLog.slice(0, 8);

  const confirmRestock = () => {
    if (!restockConfirm) return;
    setState(quickRestockToPar(restockConfirm.id));
    pushToast('success', `${restockConfirm.name} restocked to its par level.`);
    setRestockConfirm(null);
  };

  return (
    <div>
      <PageHeader
        title="Dashboard"
        description="Real-time overview of stock value, alerts and today's performance."
      />

      <AlertBanner />

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard
          icon={<Wallet size={18} />}
          label="Total Stock Value"
          value={formatINR(stockValue)}
          tone="brand"
          hint="Available stock × unit cost"
        />
        <KpiCard
          icon={<TrendingDown size={18} />}
          label="Low-Stock Items"
          value={`${lowCount}`}
          tone={lowCount > 0 ? 'warn' : 'good'}
          hint="At or below reorder level"
        />
        <KpiCard
          icon={<CalendarClock size={18} />}
          label="Near-Expiry Items"
          value={`${expiryCount}`}
          tone={expiryCount > 0 ? 'bad' : 'good'}
          hint="Expiring within 3 days"
        />
        <KpiCard
          icon={<Percent size={18} />}
          label="Today's Food Cost"
          value={foodCost > 0 ? `${foodCost.toFixed(1)}%` : '0.0%'}
          tone="neutral"
          hint={state.transactions.some((t) => t.type === 'POS SALE' && t.date.slice(0, 10) === new Date().toISOString().slice(0, 10)) ? "From today's sales" : 'No sales yet today'}
        />
      </div>

      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div>
              <h2 className="text-sm font-semibold text-ink-900">Actionable Alerts</h2>
              <p className="text-xs text-ink-500">Items requiring immediate attention</p>
            </div>
            {alertItems.length > 0 && <StatusPill kind="bad">{alertItems.length} active</StatusPill>}
          </div>
          {alertItems.length === 0 ? (
            <EmptyState
              icon={<Zap size={20} />}
              title="All clear"
              description="No low-stock, expiry or critical alerts. Inventory is healthy."
            />
          ) : (
            <ul className="divide-y divide-line">
              {alertItems.map((ing) => {
                const a = getAlert(ing);
                const atPar = ing.stock >= ing.parLevel;
                return (
                  <li key={ing.id} className="flex flex-col gap-3 px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
                    <div className="min-w-0 flex-1">
                      <div className="flex items-center gap-2">
                        <p className="truncate font-semibold text-ink-900">{ing.name}</p>
                        {a.critical && <StatusPill kind="bad">{ing.stock <= 0 ? 'Out of stock' : 'Expired'}</StatusPill>}
                        {isLowStock(ing) && !a.critical && <StatusPill kind="warn">Low stock</StatusPill>}
                        {isExpiringSoon(ing) && !a.critical && (
                          <StatusPill kind="bad">Expiring in {a.daysToExpiry}d</StatusPill>
                        )}
                      </div>
                      <p className="tnum mt-1 text-xs text-ink-500">
                        Stock: {formatQty(ing.stock, ing.unit)} · Reorder: {formatQty(ing.reorderLevel, ing.unit)} ·
                        Par: {formatQty(ing.parLevel, ing.unit)} · Expiry: {daysUntilExpiry(ing.expiryDate)}d
                      </p>
                    </div>
                    <Button
                      size="sm"
                      variant="subtle"
                      disabled={atPar}
                      onClick={() => setRestockConfirm({ id: ing.id, name: ing.name })}
                    >
                      <RotateCw size={14} />
                      {atPar ? 'At par' : 'Restock to par'}
                    </Button>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <div className="space-y-6">
          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2">
                <Crown size={16} className="text-warn-600" />
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">Best-Selling Dish</h2>
                  <p className="text-xs text-ink-500">From all completed POS sales</p>
                </div>
              </div>
              {salesAgg.bestSeller && <StatusPill kind="good">{salesAgg.totalDishes} sold</StatusPill>}
            </div>
            {salesAgg.bestSeller ? (
              <div className="px-5 py-5">
                <p className="text-xl font-bold text-ink-900">{salesAgg.bestSeller.name}</p>
                <div className="mt-3 flex gap-6">
                  <div>
                    <p className="text-xs text-ink-500">Portions sold</p>
                    <p className="tnum text-lg font-bold text-ink-900">{salesAgg.bestSeller.portions}</p>
                  </div>
                  <div>
                    <p className="text-xs text-ink-500">Total revenue</p>
                    <p className="tnum text-lg font-bold text-good-600">{formatINR(salesAgg.bestSeller.revenue)}</p>
                  </div>
                </div>
              </div>
            ) : (
              <EmptyState
                icon={<Crown size={20} />}
                title="No sales yet"
                description="The best-selling dish will appear here after the first POS sale."
                action={<Button size="sm" variant="ghost" onClick={() => onNavigate('recipes')}>Go to POS</Button>}
              />
            )}
          </Card>

          <Card className="overflow-hidden">
            <div className="flex items-center justify-between border-b border-line px-5 py-4">
              <div className="flex items-center gap-2">
                <SlidersHorizontal size={16} className="text-brand-600" />
                <div>
                  <h2 className="text-sm font-semibold text-ink-900">Reorder Suggestions</h2>
                  <p className="text-xs text-ink-500">At or below reorder level</p>
                </div>
              </div>
              {suggestions.length > 0 && (
                <Button size="sm" variant="subtle" onClick={() => setReorderOpen(true)} disabled={state.suppliers.length === 0}>
                  <Plus size={14} /> Create PO
                </Button>
              )}
            </div>
            {suggestions.length === 0 ? (
              <EmptyState
                icon={<SlidersHorizontal size={20} />}
                title="No reorders needed"
                description="All ingredients are above their reorder levels."
              />
            ) : (
              <ul className="divide-y divide-line">
                {suggestions.map((s) => (
                  <li key={s.ingredient.id} className="flex items-center justify-between px-5 py-3">
                    <div>
                      <p className="text-sm font-semibold text-ink-900">{s.ingredient.name}</p>
                      <p className="tnum text-xs text-ink-500">
                        Stock {formatQty(s.ingredient.stock, s.ingredient.unit)} → Par {formatQty(s.ingredient.parLevel, s.ingredient.unit)}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="tnum text-sm font-semibold text-ink-900">+{formatQty(s.reorderQty, s.ingredient.unit)}</p>
                      <p className="tnum text-xs text-ink-500">{formatINR(s.estCost)}</p>
                    </div>
                  </li>
                ))}
              </ul>
            )}
            {state.suppliers.length === 0 && suggestions.length > 0 && (
              <p className="border-t border-line px-5 py-2 text-xs text-ink-500">
                Add a supplier in Suppliers &amp; Purchases to create a purchase order.
              </p>
            )}
          </Card>
        </div>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="flex items-center justify-between border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <ActivityIcon size={16} className="text-ink-500" />
              <div>
                <h2 className="text-sm font-semibold text-ink-900">Recent Stock Transactions</h2>
                <p className="text-xs text-ink-500">Latest stock movements</p>
              </div>
            </div>
            <Button size="sm" variant="ghost" onClick={() => onNavigate('ingredients')}>
              View all
            </Button>
          </div>
          {recentTxns.length === 0 ? (
            <EmptyState
              icon={<PackageOpen size={20} />}
              title="No transactions yet"
              description="Transactions will appear here after the first purchase, sale or waste entry."
            />
          ) : (
            <ul className="divide-y divide-line">
              {recentTxns.map((t) => (
                <li key={t.id} className="flex items-center gap-3 px-5 py-3">
                  <TxnIcon type={t.type} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{t.description}</p>
                    <p className="tnum text-xs text-ink-500">{formatDateTime(t.date)}</p>
                  </div>
                  <TxnTypeBadge type={t.type} />
                </li>
              ))}
            </ul>
          )}
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <div className="flex items-center gap-2">
              <ActivityIcon size={16} className="text-brand-600" />
              <div>
                <h2 className="text-sm font-semibold text-ink-900">Activity Log</h2>
                <p className="text-xs text-ink-500">Recent application operations</p>
              </div>
            </div>
          </div>
          {recentActivity.length === 0 ? (
            <EmptyState
              icon={<ActivityIcon size={20} />}
              title="No activity yet"
              description="Operations like sales, purchases and waste entries will be logged here."
            />
          ) : (
            <ul className="divide-y divide-line">
              {recentActivity.map((a) => (
                <li key={a.id} className="flex items-center gap-3 px-5 py-3">
                  <ActivityDot kind={a.kind} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{a.description}</p>
                    <p className="tnum text-xs text-ink-500">{formatDateTime(a.date)}</p>
                  </div>
                  <ActivityBadge kind={a.kind} />
                </li>
              ))}
            </ul>
          )}
        </Card>
      </div>

      <ConfirmDialog
        open={!!restockConfirm}
        title="Quick restock to par level?"
        description={
          restockConfirm
            ? `This will increase ${restockConfirm.name} stock up to its par level and record a purchase transaction.`
            : ''
        }
        confirmLabel="Restock"
        onConfirm={confirmRestock}
        onCancel={() => setRestockConfirm(null)}
      />

      <ReorderPOModal
        open={reorderOpen}
        onClose={() => setReorderOpen(false)}
        suggestions={suggestions.map((s) => ({ ingredientId: s.ingredient.id, ordered: s.reorderQty }))}
        onSubmit={(supplier, items, notes) => {
          setState(createPurchaseOrder(supplier, items, notes));
          pushToast('success', `Purchase order created for ${supplier.name} with ${items.length} item(s).`);
          setReorderOpen(false);
        }}
      />
    </div>
  );
}

function KpiCard({
  icon,
  label,
  value,
  tone,
  hint,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: 'brand' | 'warn' | 'bad' | 'good' | 'neutral';
  hint: string;
}) {
  const tones: Record<string, string> = {
    brand: 'bg-brand-50 text-brand-600',
    warn: 'bg-warn-50 text-warn-600',
    bad: 'bg-bad-50 text-bad-600',
    good: 'bg-good-50 text-good-600',
    neutral: 'bg-ink-300/30 text-ink-700',
  };
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className={`flex h-9 w-9 items-center justify-center rounded-lg ${tones[tone]}`}>{icon}</span>
      </div>
      <p className="mt-3 text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className="tnum mt-1 text-2xl font-bold text-ink-900">{value}</p>
      <p className="mt-1 text-xs text-ink-500">{hint}</p>
    </Card>
  );
}

export function TxnIcon({ type }: { type: TxnType }) {
  if (type === 'PURCHASE')
    return <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-good-50 text-good-600"><ShoppingCart size={16} /></span>;
  if (type === 'POS SALE')
    return <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-brand-50 text-brand-600"><ArrowUpRight size={16} /></span>;
  if (type === 'ADJUSTMENT')
    return <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-ink-300/30 text-ink-700"><SlidersHorizontal size={16} /></span>;
  return <span className="flex h-8 w-8 items-center justify-center rounded-lg bg-bad-50 text-bad-600"><Trash2 size={16} /></span>;
}

export function TxnTypeBadge({ type }: { type: TxnType }) {
  if (type === 'PURCHASE')
    return (
      <span className="tnum inline-flex items-center gap-1 rounded-full bg-good-100 px-2 py-0.5 text-xs font-semibold text-good-700">
        <ArrowDownRight size={11} /> PURCHASE
      </span>
    );
  if (type === 'POS SALE')
    return (
      <span className="tnum inline-flex items-center gap-1 rounded-full bg-brand-100 px-2 py-0.5 text-xs font-semibold text-brand-700">
        <ArrowUpRight size={11} /> POS SALE
      </span>
    );
  if (type === 'ADJUSTMENT')
    return (
      <span className="tnum inline-flex items-center gap-1 rounded-full bg-ink-300/30 px-2 py-0.5 text-xs font-semibold text-ink-700">
        <SlidersHorizontal size={11} /> ADJUSTMENT
      </span>
    );
  return (
    <span className="tnum inline-flex items-center gap-1 rounded-full bg-bad-100 px-2 py-0.5 text-xs font-semibold text-bad-700">
      <Trash2 size={11} /> WASTE
    </span>
  );
}

function ActivityDot({ kind }: { kind: ActivityKind }) {
  const tone =
    kind.includes('Sale') || kind.includes('Received') || kind.includes('Created')
      ? 'bg-brand-50 text-brand-600'
      : kind.includes('Waste') || kind.includes('Deleted') || kind.includes('Cancelled')
        ? 'bg-bad-50 text-bad-600'
        : 'bg-good-50 text-good-600';
  return <span className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-lg ${tone}`}><ActivityIcon size={15} /></span>;
}

function ActivityBadge({ kind }: { kind: ActivityKind }) {
  const tone =
    kind.includes('Sale') ? 'bg-brand-100 text-brand-700'
      : kind.includes('Waste') || kind.includes('Deleted') || kind.includes('Cancelled') ? 'bg-bad-100 text-bad-700'
        : kind.includes('Received') || kind.includes('Created') || kind.includes('Added') ? 'bg-good-100 text-good-700'
          : 'bg-ink-300/30 text-ink-700';
  return <span className={`tnum inline-flex rounded-full px-2 py-0.5 text-xs font-semibold ${tone}`}>{kind}</span>;
}

function ReorderPOModal({
  open,
  onClose,
  suggestions,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  suggestions: { ingredientId: string; ordered: number }[];
  onSubmit: (supplier: Supplier, items: { ingredientId: string; ordered: number }[], notes: string) => void;
}) {
  const { state } = useApp();
  const [supplierId, setSupplierId] = useState('');
  const [notes, setNotes] = useState('');
  const [error, setError] = useState('');

  const estTotal = suggestions.reduce((s, it) => {
    const ing = state.ingredients.find((i) => i.id === it.ingredientId);
    return s + (ing ? ing.unitCost * it.ordered : 0);
  }, 0);

  const handleSubmit = () => {
    if (!supplierId) { setError('Select a supplier.'); return; }
    const sup = state.suppliers.find((s) => s.id === supplierId);
    if (!sup) return;
    setError('');
    onSubmit(sup, suggestions, notes);
    setSupplierId('');
    setNotes('');
  };

  return (
    <Modal
      open={open}
      title="Create purchase order from reorder suggestions"
      description="Pre-filled with suggested reorder quantities. You can adjust after creation."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Create Order</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Supplier" error={error}>
          <select className={inputClass} value={supplierId} onChange={(e) => { setSupplierId(e.target.value); setError(''); }}>
            <option value="">Select supplier...</option>
            {state.suppliers.map((s) => (
              <option key={s.id} value={s.id}>{s.name}</option>
            ))}
          </select>
        </Field>
        <div className="overflow-hidden rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500">
                <th className="px-3 py-2 font-semibold">Ingredient</th>
                <th className="tnum px-3 py-2 text-right font-semibold">Suggested Qty</th>
                <th className="tnum px-3 py-2 text-right font-semibold">Est. Cost</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {suggestions.map((s) => {
                const ing = state.ingredients.find((i) => i.id === s.ingredientId);
                if (!ing) return null;
                return (
                  <tr key={s.ingredientId}>
                    <td className="px-3 py-2 font-medium text-ink-900">{ing.name}</td>
                    <td className="tnum px-3 py-2 text-right text-ink-700">{formatQty(s.ordered, ing.unit)}</td>
                    <td className="tnum px-3 py-2 text-right text-ink-900">{formatINR(s.ordered * ing.unitCost)}</td>
                  </tr>
                );
              })}
            </tbody>
            <tfoot>
              <tr className="border-t-2 border-line bg-canvas/60">
                <td colSpan={2} className="px-3 py-2 text-right text-xs font-semibold uppercase text-ink-500">Estimated total</td>
                <td className="tnum px-3 py-2 text-right font-bold text-ink-900">{formatINR(estTotal)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
        <Field label="Notes (optional)">
          <input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions..." />
        </Field>
      </div>
    </Modal>
  );
}
