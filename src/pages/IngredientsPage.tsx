import { useMemo, useState } from 'react';
import { Search, Plus, PackagePlus, Carrot, SlidersHorizontal } from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, EmptyState, StatusPill, Field, inputClass } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { UNITS, ADJUSTMENT_REASONS, formatINR, formatQty, formatDate, daysUntilExpiry, expiryLabel } from '@/lib/storage';
import { getAlert, stockProgress, isLowStock, isExpiringSoon, isCritical } from '@/lib/calc';
import { addIngredient, receiveStock, adjustStock } from '@/lib/operations';
import type { Ingredient, Unit, AdjustmentReason } from '@/types';

type FilterId = 'all' | 'low' | 'expiring';

export function IngredientsPage() {
  const { state, setState, pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [filter, setFilter] = useState<FilterId>('all');
  const [addOpen, setAddOpen] = useState(false);
  const [receiveOpen, setReceiveOpen] = useState(false);
  const [adjustOpen, setAdjustOpen] = useState(false);

  const filtered = useMemo(() => {
    return state.ingredients.filter((i) => {
      const matchesSearch = i.name.toLowerCase().includes(search.toLowerCase());
      if (!matchesSearch) return false;
      if (filter === 'all') return true;
      if (filter === 'low') return isLowStock(i) || isCritical(i);
      if (filter === 'expiring') return isExpiringSoon(i) || isCritical(i);
      return true;
    });
  }, [state.ingredients, search, filter]);

  const counts = useMemo(
    () => ({
      all: state.ingredients.length,
      low: state.ingredients.filter((i) => isLowStock(i) || isCritical(i)).length,
      expiring: state.ingredients.filter((i) => isExpiringSoon(i) || isCritical(i)).length,
    }),
    [state.ingredients],
  );

  return (
    <div>
      <PageHeader
        title="Ingredients & Stock"
        description="Manage your inventory, receive stock and add new ingredients."
        actions={
          <>
            <Button variant="secondary" onClick={() => setAdjustOpen(true)}>
              <SlidersHorizontal size={16} /> Stock Adjustment
            </Button>
            <Button variant="secondary" onClick={() => setReceiveOpen(true)}>
              <PackagePlus size={16} /> Receive Stock
            </Button>
            <Button onClick={() => setAddOpen(true)}>
              <Plus size={16} /> Add Ingredient
            </Button>
          </>
        }
      />

      <AlertBanner />

      <Card className="mb-5 p-3">
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
            <input
              className={`${inputClass} pl-9`}
              placeholder="Search ingredients..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </div>
          <div className="flex flex-wrap gap-1.5">
            <FilterPill active={filter === 'all'} onClick={() => setFilter('all')} count={counts.all}>
              All
            </FilterPill>
            <FilterPill active={filter === 'low'} onClick={() => setFilter('low')} count={counts.low} tone="warn">
              Low Stock
            </FilterPill>
            <FilterPill active={filter === 'expiring'} onClick={() => setFilter('expiring')} count={counts.expiring} tone="bad">
              Expiring Soon
            </FilterPill>
          </div>
        </div>
      </Card>

      <Card className="overflow-hidden">
        {filtered.length === 0 ? (
          <EmptyState
            icon={<Carrot size={20} />}
            title={search ? 'No matching ingredients' : 'No ingredients yet'}
            description={search ? 'Try a different search term.' : 'Add your first ingredient to get started.'}
            action={
              !search && (
                <Button size="sm" onClick={() => setAddOpen(true)}>
                  <Plus size={16} /> Add Ingredient
                </Button>
              )
            }
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3 font-semibold">Ingredient</th>
                  <th className="px-5 py-3 font-semibold">Current Stock</th>
                  <th className="px-5 py-3 font-semibold">Par Level</th>
                  <th className="px-5 py-3 font-semibold">Stock Progress</th>
                  <th className="px-5 py-3 font-semibold">Unit Cost</th>
                  <th className="px-5 py-3 font-semibold">Expiry</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((ing) => {
                  const a = getAlert(ing);
                  const progress = stockProgress(ing);
                  const d = daysUntilExpiry(ing.expiryDate);
                  return (
                    <tr key={ing.id} className="hover:bg-canvas/50">
                      <td className="px-5 py-3.5">
                        <p className="font-semibold text-ink-900">{ing.name}</p>
                        <p className="text-xs text-ink-500">Reorder at {formatQty(ing.reorderLevel, ing.unit)}</p>
                      </td>
                      <td className="tnum px-5 py-3.5 font-medium text-ink-900">{formatQty(ing.stock, ing.unit)}</td>
                      <td className="tnum px-5 py-3.5 text-ink-700">{formatQty(ing.parLevel, ing.unit)}</td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center gap-2">
                          <div className="h-1.5 w-24 overflow-hidden rounded-full bg-ink-300/40">
                            <div
                              className={`h-full rounded-full ${
                                a.critical ? 'bg-bad-500' : a.lowStock ? 'bg-warn-500' : 'bg-good-500'
                              }`}
                              style={{ width: `${progress}%` }}
                            />
                          </div>
                          <span className="tnum text-xs text-ink-500">{progress.toFixed(0)}%</span>
                        </div>
                      </td>
                      <td className="tnum px-5 py-3.5 text-ink-700">{formatINR(ing.unitCost)}/{ing.unit}</td>
                      <td className="px-5 py-3.5">
                        <p className="tnum text-ink-900">{formatDate(ing.expiryDate)}</p>
                        <ExpiryCountdown days={d} />
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex flex-wrap gap-1">
                          {a.critical ? (
                            <StatusPill kind="bad">{ing.stock <= 0 ? 'Out of stock' : 'Expired'}</StatusPill>
                          ) : (
                            <>
                              {a.lowStock && <StatusPill kind="warn">Low stock</StatusPill>}
                              {a.expiringSoon && <StatusPill kind="bad">Expiring in {a.daysToExpiry}d</StatusPill>}
                              {!a.lowStock && !a.expiringSoon && <StatusPill kind="good">In stock</StatusPill>}
                            </>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </Card>

      <AddIngredientModal
        open={addOpen}
        onClose={() => setAddOpen(false)}
        onSave={(data) => {
          setState(addIngredient(data));
          pushToast('success', `${data.name} added to inventory.`);
          setAddOpen(false);
        }}
      />
      <ReceiveStockModal
        open={receiveOpen}
        onClose={() => setReceiveOpen(false)}
        ingredients={state.ingredients}
        onSubmit={(id, qty, supplier, ref, name, unit) => {
          setState(receiveStock(id, qty, supplier, ref));
          pushToast('success', `Received ${qty} ${unit} ${name} successfully.`);
          setReceiveOpen(false);
        }}
      />
      <StockAdjustmentModal
        open={adjustOpen}
        onClose={() => setAdjustOpen(false)}
        ingredients={state.ingredients}
        onSubmit={(id, direction, qty, reason, notes, name) => {
          setState(adjustStock(id, direction, qty, reason, notes));
          pushToast('success', `Stock ${direction}d by ${qty} for ${name} (${reason}).`);
          setAdjustOpen(false);
        }}
      />
    </div>
  );
}

function ExpiryCountdown({ days }: { days: number }) {
  const label = expiryLabel(days);
  const tone =
    days < 0 ? 'text-bad-600'
      : days <= 3 ? 'text-warn-600'
        : 'text-ink-500';
  const pill = days < 0 ? 'bad' : days <= 3 ? 'warn' : 'neutral';
  return (
    <div className="mt-0.5 flex items-center gap-1.5">
      <span className={`text-xs ${tone}`}>{label}</span>
      {days >= 0 && days <= 3 && <StatusPill kind={pill as 'bad' | 'warn' | 'neutral'}>{days}d</StatusPill>}
    </div>
  );
}

function FilterPill({
  active,
  onClick,
  count,
  children,
  tone = 'neutral',
}: {
  active: boolean;
  onClick: () => void;
  count: number;
  children: React.ReactNode;
  tone?: 'neutral' | 'warn' | 'bad';
}) {
  const activeTone =
    tone === 'warn' ? 'bg-warn-500 text-white' : tone === 'bad' ? 'bg-bad-500 text-white' : 'bg-brand-500 text-white';
  return (
    <button
      onClick={onClick}
      className={`tnum inline-flex items-center gap-1.5 rounded-full border px-3 py-1.5 text-xs font-semibold transition-colors ${
        active ? `${activeTone} border-transparent` : 'border-line bg-white text-ink-700 hover:bg-canvas'
      }`}
    >
      {children}
      <span className={`rounded-full px-1.5 ${active ? 'bg-white/20' : 'bg-ink-300/30 text-ink-700'}`}>{count}</span>
    </button>
  );
}

interface AddIngredientData {
  name: string;
  unit: Unit;
  stock: number;
  reorderLevel: number;
  parLevel: number;
  unitCost: number;
  expiryDate: string;
}

function AddIngredientModal({
  open,
  onClose,
  onSave,
}: {
  open: boolean;
  onClose: () => void;
  onSave: (data: AddIngredientData) => void;
}) {
  const [name, setName] = useState('');
  const [unit, setUnit] = useState<Unit>('kg');
  const [stock, setStock] = useState('');
  const [reorder, setReorder] = useState('');
  const [par, setPar] = useState('');
  const [cost, setCost] = useState('');
  const [expiry, setExpiry] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const reset = () => {
    setName('');
    setUnit('kg');
    setStock('');
    setReorder('');
    setPar('');
    setCost('');
    setExpiry('');
    setErrors({});
  };

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Name is required.';
    const s = parseFloat(stock);
    const r = parseFloat(reorder);
    const p = parseFloat(par);
    const c = parseFloat(cost);
    if (isNaN(s) || s < 0) e.stock = 'Enter a valid quantity.';
    if (isNaN(r) || r < 0) e.reorder = 'Enter a valid reorder level.';
    if (isNaN(p) || p < 0) e.par = 'Enter a valid par level.';
    if (isNaN(c) || c < 0) e.cost = 'Enter a valid unit cost.';
    if (!expiry) e.expiry = 'Expiry date is required.';
    if (r > p) e.reorder = 'Reorder level should not exceed par level.';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSave({ name, unit, stock: s, reorderLevel: r, parLevel: p, unitCost: c, expiryDate: expiry });
    reset();
  };

  return (
    <Modal
      open={open}
      title="Add New Ingredient"
      description="Create a new ingredient entry with opening stock."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit}>Save Ingredient</Button>
        </>
      }
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2">
          <Field label="Ingredient name" error={errors.name}>
            <input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Tomato Puree" />
          </Field>
        </div>
        <Field label="Measurement unit" htmlFor="unit">
          <select id="unit" className={inputClass} value={unit} onChange={(e) => setUnit(e.target.value as Unit)}>
            {UNITS.map((u) => (
              <option key={u} value={u}>{u}</option>
            ))}
          </select>
        </Field>
        <Field label="Opening stock" error={errors.stock}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={stock} onChange={(e) => setStock(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Reorder level" error={errors.reorder}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={reorder} onChange={(e) => setReorder(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Par level" error={errors.par}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={par} onChange={(e) => setPar(e.target.value)} placeholder="0" />
        </Field>
        <Field label="Unit cost (₹)" error={errors.cost}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={cost} onChange={(e) => setCost(e.target.value)} placeholder="0.00" />
        </Field>
        <Field label="Expiry date" error={errors.expiry}>
          <input type="date" className={inputClass} value={expiry} onChange={(e) => setExpiry(e.target.value)} />
        </Field>
      </div>
    </Modal>
  );
}

function ReceiveStockModal({
  open,
  onClose,
  ingredients,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  onSubmit: (id: string, qty: number, supplier: string, ref: string, name: string, unit: Unit) => void;
}) {
  const [ingredientId, setIngredientId] = useState('');
  const [qty, setQty] = useState('');
  const [supplier, setSupplier] = useState('');
  const [ref, setRef] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selected = ingredients.find((i) => i.id === ingredientId);

  const reset = () => {
    setIngredientId('');
    setQty('');
    setSupplier('');
    setRef('');
    setErrors({});
  };

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!ingredientId) e.ingredient = 'Select an ingredient.';
    const q = parseFloat(qty);
    if (isNaN(q) || q <= 0) e.qty = 'Enter a quantity greater than 0.';
    setErrors(e);
    if (Object.keys(e).length > 0 || !selected) return;
    onSubmit(ingredientId, q, supplier, ref, selected.name, selected.unit);
    reset();
  };

  return (
    <Modal
      open={open}
      title="Receive Stock"
      description="Record a stock purchase and increase inventory."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!selected}>Receive Stock</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Ingredient" error={errors.ingredient}>
          <select className={inputClass} value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
            <option value="">Select ingredient...</option>
            {ingredients.map((i) => (
              <option key={i.id} value={i.id}>{i.name} — {formatQty(i.stock, i.unit)} on hand</option>
            ))}
          </select>
        </Field>
        {selected && (
          <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Current stock</span>
              <span className="tnum font-semibold text-ink-900">{formatQty(selected.stock, selected.unit)}</span>
            </div>
            <div className="mt-1 flex justify-between">
              <span className="text-ink-500">Unit cost</span>
              <span className="tnum font-semibold text-ink-900">{formatINR(selected.unitCost)}/{selected.unit}</span>
            </div>
          </div>
        )}
        <Field label={`Received quantity${selected ? ` (${selected.unit})` : ''}`} error={errors.qty}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0.00" />
        </Field>
        <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
          <Field label="Supplier name (optional)">
            <input className={inputClass} value={supplier} onChange={(e) => setSupplier(e.target.value)} placeholder="e.g. FreshFarms Co." />
          </Field>
          <Field label="Purchase reference (optional)">
            <input className={inputClass} value={ref} onChange={(e) => setRef(e.target.value)} placeholder="e.g. PO-1024" />
          </Field>
        </div>
      </div>
    </Modal>
  );
}

function StockAdjustmentModal({
  open,
  onClose,
  ingredients,
  onSubmit,
}: {
  open: boolean;
  onClose: () => void;
  ingredients: Ingredient[];
  onSubmit: (id: string, direction: 'increase' | 'decrease', qty: number, reason: AdjustmentReason, notes: string, name: string) => void;
}) {
  const [ingredientId, setIngredientId] = useState('');
  const [direction, setDirection] = useState<'increase' | 'decrease'>('increase');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState<AdjustmentReason>('Physical Stock Correction');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  const selected = ingredients.find((i) => i.id === ingredientId);

  const reset = () => {
    setIngredientId('');
    setDirection('increase');
    setQty('');
    setReason('Physical Stock Correction');
    setNotes('');
    setErrors({});
  };

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!ingredientId) e.ingredient = 'Select an ingredient.';
    const q = parseFloat(qty);
    if (isNaN(q) || q <= 0) e.qty = 'Enter a quantity greater than 0.';
    if (selected && direction === 'decrease' && q > selected.stock) {
      e.qty = `Cannot decrease more than available stock (${formatQty(selected.stock, selected.unit)}).`;
    }
    setErrors(e);
    if (Object.keys(e).length > 0 || !selected) return;
    onSubmit(ingredientId, direction, q, reason, notes, selected.name);
    reset();
  };

  return (
    <Modal
      open={open}
      title="Stock Adjustment"
      description="Manually increase or decrease stock with a recorded reason."
      onClose={onClose}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>Cancel</Button>
          <Button onClick={handleSubmit} disabled={!selected}>Apply Adjustment</Button>
        </>
      }
    >
      <div className="space-y-4">
        <Field label="Ingredient" error={errors.ingredient}>
          <select className={inputClass} value={ingredientId} onChange={(e) => setIngredientId(e.target.value)}>
            <option value="">Select ingredient...</option>
            {ingredients.map((i) => (
              <option key={i.id} value={i.id}>{i.name} — {formatQty(i.stock, i.unit)} on hand</option>
            ))}
          </select>
        </Field>
        {selected && (
          <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm">
            <div className="flex justify-between">
              <span className="text-ink-500">Current stock</span>
              <span className="tnum font-semibold text-ink-900">{formatQty(selected.stock, selected.unit)}</span>
            </div>
          </div>
        )}
        <Field label="Adjustment direction">
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setDirection('increase')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                direction === 'increase' ? 'border-good-500 bg-good-50 text-good-700' : 'border-line text-ink-700 hover:bg-canvas'
              }`}
            >
              Increase (+)
            </button>
            <button
              type="button"
              onClick={() => setDirection('decrease')}
              className={`rounded-lg border px-3 py-2 text-sm font-medium transition-colors ${
                direction === 'decrease' ? 'border-bad-500 bg-bad-50 text-bad-700' : 'border-line text-ink-700 hover:bg-canvas'
              }`}
            >
              Decrease (−)
            </button>
          </div>
        </Field>
        <Field label={`Quantity${selected ? ` (${selected.unit})` : ''}`} error={errors.qty}>
          <input type="number" min="0" step="0.01" className={`${inputClass} tnum`} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="0.00" />
        </Field>
        <Field label="Reason">
          <select className={inputClass} value={reason} onChange={(e) => setReason(e.target.value as AdjustmentReason)}>
            {ADJUSTMENT_REASONS.map((r) => (
              <option key={r} value={r}>{r}</option>
            ))}
          </select>
        </Field>
        <Field label="Notes (optional)">
          <textarea className={`${inputClass} min-h-[60px] resize-y`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Add context for this adjustment..." />
        </Field>
      </div>
    </Modal>
  );
}
