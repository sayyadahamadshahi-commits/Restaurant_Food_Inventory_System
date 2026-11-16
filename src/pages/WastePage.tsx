import { useMemo, useState } from 'react';
import { Trash2, TrendingDown, ClipboardList, Package, AlertCircle } from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, EmptyState, Field, inputClass, StatusPill } from '@/components/ui';
import { WASTE_REASONS, formatINR, formatQty, formatDateTime } from '@/lib/storage';
import { recordWaste } from '@/lib/operations';
import type { WasteReason } from '@/types';

export function WastePage() {
  const { state, setState, pushToast } = useApp();
  const [ingredientId, setIngredientId] = useState('');
  const [qty, setQty] = useState('');
  const [reason, setReason] = useState<WasteReason>('Expired');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [filterIngredient, setFilterIngredient] = useState('all');
  const [filterReason, setFilterReason] = useState('all');

  const selected = state.ingredients.find((i) => i.id === ingredientId);
  const qtyNum = parseFloat(qty) || 0;
  const projectedLoss = selected ? qtyNum * selected.unitCost : 0;

  const filteredWaste = useMemo(() => {
    return state.wasteRecords.filter((w) => {
      if (filterIngredient !== 'all' && w.ingredientId !== filterIngredient) return false;
      if (filterReason !== 'all' && w.reason !== filterReason) return false;
      return true;
    });
  }, [state.wasteRecords, filterIngredient, filterReason]);

  const summary = useMemo(() => {
    const totalQty = state.wasteRecords.reduce((s, w) => s + w.quantity, 0);
    const totalLoss = state.wasteRecords.reduce((s, w) => s + w.loss, 0);
    return { totalQty, totalLoss, count: state.wasteRecords.length };
  }, [state.wasteRecords]);

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!ingredientId) e.ingredient = 'Select an ingredient.';
    if (isNaN(qtyNum) || qtyNum <= 0) e.qty = 'Enter a quantity greater than 0.';
    if (selected && qtyNum > selected.stock) {
      e.qty = `Cannot waste more than available stock (${formatQty(selected.stock, selected.unit)}).`;
    }
    setErrors(e);
    if (Object.keys(e).length > 0 || !selected) return;
    setState(recordWaste(ingredientId, qtyNum, reason, notes));
    pushToast(
      'success',
      `Recorded ${formatQty(qtyNum, selected.unit)} ${selected.name} waste — Loss: ${formatINR(projectedLoss)}.`,
    );
    setIngredientId('');
    setQty('');
    setNotes('');
    setErrors({});
  };

  return (
    <div>
      <PageHeader
        title="Waste & Spoilage Log"
        description="Record wasted stock, track financial losses and review waste history."
      />

      <AlertBanner />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink-900">Record Waste</h2>
            <p className="text-xs text-ink-500">Deduct stock and calculate loss</p>
          </div>
          <div className="space-y-4 p-5">
            <Field label="Ingredient" error={errors.ingredient}>
              <select
                className={inputClass}
                value={ingredientId}
                onChange={(e) => {
                  setIngredientId(e.target.value);
                  setErrors({});
                }}
              >
                <option value="">Select ingredient...</option>
                {state.ingredients.map((i) => (
                  <option key={i.id} value={i.id}>{i.name}</option>
                ))}
              </select>
            </Field>

            {selected && (
              <div className="rounded-lg border border-line bg-canvas px-4 py-2.5 text-sm">
                <div className="flex justify-between">
                  <span className="text-ink-500">Available quantity</span>
                  <span className="tnum font-semibold text-ink-900">{formatQty(selected.stock, selected.unit)}</span>
                </div>
                <div className="mt-1 flex justify-between">
                  <span className="text-ink-500">Unit cost</span>
                  <span className="tnum font-semibold text-ink-900">{formatINR(selected.unitCost)}/{selected.unit}</span>
                </div>
              </div>
            )}

            <Field label={`Wasted quantity${selected ? ` (${selected.unit})` : ''}`} error={errors.qty}>
              <input
                type="number"
                min="0"
                step="0.01"
                className={`${inputClass} tnum`}
                value={qty}
                onChange={(e) => {
                  setQty(e.target.value);
                  setErrors({});
                }}
                placeholder="0.00"
              />
            </Field>

            <Field label="Waste reason">
              <select className={inputClass} value={reason} onChange={(e) => setReason(e.target.value as WasteReason)}>
                {WASTE_REASONS.map((r) => (
                  <option key={r} value={r}>{r}</option>
                ))}
              </select>
            </Field>

            <Field label="Notes (optional)">
              <textarea
                className={`${inputClass} min-h-[72px] resize-y`}
                value={notes}
                onChange={(e) => setNotes(e.target.value)}
                placeholder="Add context about the waste event..."
              />
            </Field>

            {selected && qtyNum > 0 && qtyNum <= selected.stock && (
              <div className="flex items-center justify-between rounded-lg border border-bad-500/20 bg-bad-50 px-4 py-2.5 text-sm">
                <span className="text-bad-700">Estimated financial loss</span>
                <span className="tnum font-bold text-bad-700">{formatINR(projectedLoss)}</span>
              </div>
            )}

            <Button variant="danger" onClick={handleSubmit} disabled={!selected} className="w-full">
              <Trash2 size={16} /> Record Waste
            </Button>
          </div>
        </Card>

        <div className="space-y-6 lg:col-span-2">
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <SummaryCard
              icon={<Package size={16} />}
              label="Total quantity wasted"
              value={formatQty(summary.totalQty, 'kg')}
              tone="neutral"
            />
            <SummaryCard
              icon={<TrendingDown size={16} />}
              label="Total financial loss"
              value={formatINR(summary.totalLoss)}
              tone="bad"
            />
            <SummaryCard
              icon={<ClipboardList size={16} />}
              label="Waste records"
              value={`${summary.count}`}
              tone="neutral"
            />
          </div>

          <Card className="overflow-hidden">
            <div className="flex flex-col gap-3 border-b border-line px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <h2 className="text-sm font-semibold text-ink-900">Waste History</h2>
                <p className="text-xs text-ink-500">All recorded waste events</p>
              </div>
              <div className="flex flex-wrap gap-2">
                <select
                  className={`${inputClass} w-auto py-1.5 text-xs`}
                  value={filterIngredient}
                  onChange={(e) => setFilterIngredient(e.target.value)}
                >
                  <option value="all">All ingredients</option>
                  {state.ingredients.map((i) => (
                    <option key={i.id} value={i.id}>{i.name}</option>
                  ))}
                </select>
                <select
                  className={`${inputClass} w-auto py-1.5 text-xs`}
                  value={filterReason}
                  onChange={(e) => setFilterReason(e.target.value)}
                >
                  <option value="all">All reasons</option>
                  {WASTE_REASONS.map((r) => (
                    <option key={r} value={r}>{r}</option>
                  ))}
                </select>
              </div>
            </div>

            {filteredWaste.length === 0 ? (
              <EmptyState
                icon={<Trash2 size={20} />}
                title="No waste records"
                description="Recorded waste events will appear here. Use the form to log your first entry."
              />
            ) : (
              <div className="overflow-x-auto">
                <table className="w-full text-sm">
                  <thead>
                    <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase tracking-wide text-ink-500">
                      <th className="px-5 py-3 font-semibold">Date & time</th>
                      <th className="px-5 py-3 font-semibold">Ingredient</th>
                      <th className="px-5 py-3 font-semibold">Qty</th>
                      <th className="px-5 py-3 font-semibold">Reason</th>
                      <th className="px-5 py-3 font-semibold">Unit cost</th>
                      <th className="px-5 py-3 text-right font-semibold">Loss</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-line">
                    {filteredWaste.map((w) => (
                      <tr key={w.id} className="hover:bg-canvas/50">
                        <td className="tnum px-5 py-3 text-ink-700">{formatDateTime(w.date)}</td>
                        <td className="px-5 py-3 font-medium text-ink-900">{w.ingredientName}</td>
                        <td className="tnum px-5 py-3 text-ink-700">{formatQty(w.quantity, w.unit)}</td>
                        <td className="px-5 py-3">
                          <StatusPill kind={w.reason === 'Expired' ? 'bad' : 'warn'}>{w.reason}</StatusPill>
                        </td>
                        <td className="tnum px-5 py-3 text-ink-700">{formatINR(w.unitCost)}</td>
                        <td className="tnum px-5 py-3 text-right font-semibold text-bad-700">{formatINR(w.loss)}</td>
                      </tr>
                    ))}
                  </tbody>
                  <tfoot>
                    <tr className="border-t-2 border-line bg-canvas/60">
                      <td colSpan={5} className="px-5 py-3 text-right text-xs font-semibold uppercase text-ink-500">
                        Total loss ({filteredWaste.length} records)
                      </td>
                      <td className="tnum px-5 py-3 text-right font-bold text-bad-700">
                        {formatINR(filteredWaste.reduce((s, w) => s + w.loss, 0))}
                      </td>
                    </tr>
                  </tfoot>
                </table>
              </div>
            )}
          </Card>
        </div>
      </div>

      {Object.keys(errors).length > 0 && (
        <div className="mt-4 flex items-start gap-2 rounded-lg border border-bad-500/30 bg-bad-50 px-3 py-2.5 text-sm text-bad-700">
          <AlertCircle size={16} className="mt-0.5 shrink-0" />
          <span>Please fix the errors above before recording waste.</span>
        </div>
      )}
    </div>
  );
}

function SummaryCard({
  icon,
  label,
  value,
  tone,
}: {
  icon: React.ReactNode;
  label: string;
  value: string;
  tone: 'bad' | 'neutral';
}) {
  const toneClass = tone === 'bad' ? 'bg-bad-50 text-bad-600' : 'bg-ink-300/30 text-ink-700';
  return (
    <Card className="p-4">
      <span className={`flex h-8 w-8 items-center justify-center rounded-lg ${toneClass}`}>{icon}</span>
      <p className="mt-2 text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className="tnum mt-0.5 text-lg font-bold text-ink-900">{value}</p>
    </Card>
  );
}
