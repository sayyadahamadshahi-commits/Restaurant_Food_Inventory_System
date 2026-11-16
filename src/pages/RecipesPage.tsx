import { useMemo, useState } from 'react';
import { CookingPot, ShoppingCart, CheckCircle2, AlertCircle, TrendingUp, Receipt } from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, Field, inputClass, StatusPill } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { recipeCost, foodCostPercent, checkSale, type SaleCheckResult } from '@/lib/calc';
import { formatINR, formatQty } from '@/lib/storage';
import { processSale } from '@/lib/operations';
import type { Recipe } from '@/types';

export function RecipesPage() {
  const { state, setState, pushToast } = useApp();
  const [selectedRecipeId, setSelectedRecipeId] = useState(state.recipes[0]?.id ?? '');
  const [portions, setPortions] = useState('1');
  const [check, setCheck] = useState<SaleCheckResult | null>(null);
  const [confirmOpen, setConfirmOpen] = useState(false);
  const [error, setError] = useState('');

  const selectedRecipe = state.recipes.find((r) => r.id === selectedRecipeId);
  const portionsNum = parseFloat(portions) || 0;

  const recipeData = useMemo(
    () =>
      state.recipes.map((r) => {
        const cost = recipeCost(r, state.ingredients);
        const fc = foodCostPercent(r, state.ingredients);
        return { recipe: r, cost, fc };
      }),
    [state.recipes, state.ingredients],
  );

  const estimatedRevenue = selectedRecipe ? selectedRecipe.price * portionsNum : 0;

  const handleProcessClick = () => {
    setError('');
    if (!selectedRecipe) {
      setError('Select a dish to process a sale.');
      return;
    }
    if (portionsNum <= 0 || isNaN(portionsNum)) {
      setError('Enter a valid quantity (greater than 0).');
      return;
    }
    const result = checkSale(selectedRecipe, portionsNum, state.ingredients);
    setCheck(result);
    if (!result.ok) {
      setError(result.reason || 'Insufficient stock.');
      return;
    }
    setConfirmOpen(true);
  };

  const confirmSale = () => {
    if (!selectedRecipe) return;
    const deductions = selectedRecipe.ingredients
      .map((ri) => {
        const ing = state.ingredients.find((i) => i.id === ri.ingredientId);
        return ing ? `${formatQty(ri.quantity * portionsNum, ing.unit)} ${ing.name}` : '';
      })
      .filter(Boolean)
      .join(', ');
    setState(processSale(selectedRecipe, portionsNum));
    pushToast(
      'success',
      `Sold ${portionsNum} ${selectedRecipe.name}${portionsNum > 1 ? 's' : ''} — Deducted ${deductions}.`,
    );
    setConfirmOpen(false);
    setCheck(null);
    setPortions('1');
  };

  return (
    <div>
      <PageHeader
        title="Recipes & POS Sale Simulator"
        description="View recipe costs and process point-of-sale orders with automatic stock deduction."
      />

      <AlertBanner />

      <h2 className="mb-3 text-sm font-semibold uppercase tracking-wide text-ink-500">Menu Recipes</h2>
      <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
        {recipeData.map(({ recipe, cost, fc }) => (
          <RecipeCard key={recipe.id} recipe={recipe} cost={cost} fc={fc} ingredients={state.ingredients} />
        ))}
      </div>

      <h2 className="mb-3 mt-8 text-sm font-semibold uppercase tracking-wide text-ink-500">POS Sale Simulator</h2>
      <Card className="overflow-hidden">
        <div className="grid grid-cols-1 lg:grid-cols-5">
          <div className="space-y-4 border-b border-line p-5 lg:col-span-3 lg:border-b-0 lg:border-r">
            <Field label="Dish" htmlFor="dish">
              <select
                id="dish"
                className={inputClass}
                value={selectedRecipeId}
                onChange={(e) => {
                  setSelectedRecipeId(e.target.value);
                  setError('');
                  setCheck(null);
                }}
              >
                {state.recipes.map((r) => (
                  <option key={r.id} value={r.id}>{r.name} — {formatINR(r.price)}</option>
                ))}
              </select>
            </Field>

            <Field label="Quantity sold (portions)" htmlFor="portions">
              <input
                id="portions"
                type="number"
                min="1"
                step="1"
                className={`${inputClass} tnum`}
                value={portions}
                onChange={(e) => {
                  setPortions(e.target.value);
                  setError('');
                  setCheck(null);
                }}
              />
            </Field>

            {selectedRecipe && (
              <div className="rounded-lg border border-line bg-canvas px-4 py-3">
                <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">
                  Estimated ingredient consumption
                </p>
                <ul className="space-y-1.5">
                  {selectedRecipe.ingredients.map((ri) => {
                    const ing = state.ingredients.find((i) => i.id === ri.ingredientId);
                    if (!ing) return null;
                    const need = ri.quantity * portionsNum;
                    const ok = ing.stock >= need;
                    return (
                      <li key={ri.ingredientId} className="tnum flex items-center justify-between text-sm">
                        <span className="text-ink-700">{ing.name}</span>
                        <span className={`font-medium ${ok ? 'text-ink-900' : 'text-bad-600'}`}>
                          {formatQty(need, ing.unit)}
                          {!ok && <span className="ml-2 text-xs">(have {formatQty(ing.stock, ing.unit)})</span>}
                        </span>
                      </li>
                    );
                  })}
                </ul>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2 rounded-lg border border-bad-500/30 bg-bad-50 px-3 py-2.5 text-sm text-bad-700">
                <AlertCircle size={16} className="mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <Button onClick={handleProcessClick} disabled={!selectedRecipe}>
              <ShoppingCart size={16} /> Process Sale
            </Button>
          </div>

          <div className="bg-canvas/50 p-5 lg:col-span-2">
            <p className="mb-3 text-xs font-semibold uppercase tracking-wide text-ink-500">Order summary</p>
            <div className="space-y-3">
              <div className="rounded-lg border border-line bg-white p-4">
                <div className="flex items-center justify-between">
                  <span className="text-sm text-ink-500">Estimated revenue</span>
                  <span className="tnum text-lg font-bold text-ink-900">{formatINR(estimatedRevenue)}</span>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="text-ink-500">Recipe cost × {portionsNum || 0}</span>
                  <span className="tnum text-ink-700">
                    {formatINR(selectedRecipe ? recipeCost(selectedRecipe, state.ingredients) * portionsNum : 0)}
                  </span>
                </div>
              </div>
              <div className="rounded-lg border border-line bg-white p-4">
                <p className="mb-2 text-xs font-medium text-ink-500">How it works</p>
                <ul className="space-y-1.5 text-xs text-ink-700">
                  <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-good-600" /> Validates all ingredients before deducting</li>
                  <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-good-600" /> Atomic — no partial deductions on failure</li>
                  <li className="flex gap-2"><CheckCircle2 size={14} className="mt-0.5 shrink-0 text-good-600" /> Records a POS SALE transaction per ingredient</li>
                </ul>
              </div>
            </div>
          </div>
        </div>
      </Card>

      <ConfirmDialog
        open={confirmOpen}
        title="Confirm sale"
        description={
          selectedRecipe && check?.ok
            ? `Process ${portionsNum}× ${selectedRecipe.name} for ${formatINR(estimatedRevenue)}? This will deduct stock for all recipe ingredients.`
            : ''
        }
        confirmLabel="Process Sale"
        onConfirm={confirmSale}
        onCancel={() => setConfirmOpen(false)}
      />
    </div>
  );
}

function RecipeCard({
  recipe,
  cost,
  fc,
  ingredients,
}: {
  recipe: Recipe;
  cost: number;
  fc: number;
  ingredients: { id: string; name: string; unit: string }[];
}) {
  const fcTone: 'good' | 'warn' | 'bad' = fc < 30 ? 'good' : fc <= 35 ? 'warn' : 'bad';
  const fcLabel = fc < 30 ? 'Healthy' : fc <= 35 ? 'Borderline' : 'High';
  const fcColor =
    fcTone === 'good' ? 'text-good-600 bg-good-50' : fcTone === 'warn' ? 'text-warn-600 bg-warn-50' : 'text-bad-600 bg-bad-50';

  return (
    <Card className="overflow-hidden">
      <div className="border-b border-line p-5">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
                <CookingPot size={18} />
              </span>
              <div>
                <h3 className="font-semibold text-ink-900">{recipe.name}</h3>
                <p className="text-xs text-ink-500">{recipe.description}</p>
              </div>
            </div>
          </div>
          <div className="text-right">
            <p className="tnum text-lg font-bold text-ink-900">{formatINR(recipe.price)}</p>
            <p className="text-xs text-ink-500">selling price</p>
          </div>
        </div>
      </div>

      <div className="px-5 py-4">
        <p className="mb-2 text-xs font-semibold uppercase tracking-wide text-ink-500">Required ingredients</p>
        <ul className="space-y-1.5">
          {recipe.ingredients.map((ri) => {
            const ing = ingredients.find((i) => i.id === ri.ingredientId);
            return (
              <li key={ri.ingredientId} className="tnum flex items-center justify-between text-sm">
                <span className="text-ink-700">{ing?.name ?? 'Unknown'}</span>
                <span className="font-medium text-ink-900">{formatQty(ri.quantity, (ing?.unit as 'kg') ?? 'kg')} /portion</span>
              </li>
            );
          })}
        </ul>
      </div>

      <div className="grid grid-cols-3 gap-px border-t border-line bg-line">
        <div className="bg-panel px-4 py-3">
          <p className="text-xs text-ink-500">Recipe cost</p>
          <p className="tnum mt-0.5 text-sm font-bold text-ink-900">{formatINR(cost)}</p>
        </div>
        <div className="bg-panel px-4 py-3">
          <p className="text-xs text-ink-500">Food cost %</p>
          <p className="tnum mt-0.5 text-sm font-bold text-ink-900">{fc.toFixed(1)}%</p>
        </div>
        <div className="bg-panel px-4 py-3">
          <p className="text-xs text-ink-500">Indicator</p>
          <div className="mt-0.5">
            <span className={`tnum inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-xs font-semibold ${fcColor}`}>
              <TrendingUp size={12} /> {fcLabel}
            </span>
          </div>
        </div>
      </div>
    </Card>
  );
}
