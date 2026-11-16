import type { Ingredient, Recipe, Transaction, IngredientAlert, PurchaseOrder, Supplier } from '@/types';
import { daysUntilExpiry } from './storage';

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}

export function totalStockValue(ingredients: Ingredient[]): number {
  return ingredients.reduce((sum, ing) => sum + ing.stock * ing.unitCost, 0);
}

export function lowStockCount(ingredients: Ingredient[]): number {
  return ingredients.filter((i) => i.stock <= i.reorderLevel && i.stock > 0).length;
}

export function nearExpiryCount(ingredients: Ingredient[]): number {
  return ingredients.filter((i) => {
    const d = daysUntilExpiry(i.expiryDate);
    return d >= 0 && d <= 3;
  }).length;
}

export function criticalCount(ingredients: Ingredient[]): number {
  return ingredients.filter((i) => isCritical(i)).length;
}

export function isExpired(ing: Ingredient): boolean {
  return daysUntilExpiry(ing.expiryDate) < 0;
}

export function isZeroStock(ing: Ingredient): boolean {
  return ing.stock <= 0;
}

export function isCritical(ing: Ingredient): boolean {
  return isExpired(ing) || isZeroStock(ing);
}

export function isLowStock(ing: Ingredient): boolean {
  return ing.stock > 0 && ing.stock <= ing.reorderLevel;
}

export function isExpiringSoon(ing: Ingredient): boolean {
  const d = daysUntilExpiry(ing.expiryDate);
  return d >= 0 && d <= 3;
}

export function getAlert(ing: Ingredient): IngredientAlert {
  const d = daysUntilExpiry(ing.expiryDate);
  return {
    ingredientId: ing.id,
    lowStock: isLowStock(ing),
    expiringSoon: isExpiringSoon(ing),
    critical: isCritical(ing),
    daysToExpiry: d,
  };
}

export function hasAnyAlert(ing: Ingredient): boolean {
  const a = getAlert(ing);
  return a.lowStock || a.expiringSoon || a.critical;
}

export function recipeCost(recipe: Recipe, ingredients: Ingredient[]): number {
  return recipe.ingredients.reduce((sum, ri) => {
    const ing = ingredients.find((i) => i.id === ri.ingredientId);
    if (!ing) return sum;
    return sum + ri.quantity * ing.unitCost;
  }, 0);
}

export function foodCostPercent(recipe: Recipe, ingredients: Ingredient[]): number {
  if (recipe.price <= 0) return 0;
  return (recipeCost(recipe, ingredients) / recipe.price) * 100;
}

export function stockProgress(ing: Ingredient): number {
  if (ing.parLevel <= 0) return 0;
  return Math.min((ing.stock / ing.parLevel) * 100, 100);
}

export function todayFoodCost(transactions: Transaction[], ingredients: Ingredient[], recipes: Recipe[]): number {
  const today = new Date().toISOString().slice(0, 10);
  const todaysSales = transactions.filter(
    (t) => t.type === 'POS SALE' && t.date.slice(0, 10) === today,
  );
  if (todaysSales.length === 0) return 0;
  let totalCost = 0;
  let totalRevenue = 0;
  for (const txn of todaysSales) {
    const ing = ingredients.find((i) => i.id === txn.ingredientId);
    if (ing) totalCost += txn.quantity * ing.unitCost;
    const recipeId = txn.description.match(/recipe:([a-zA-Z0-9_]+)/)?.[1];
    if (recipeId) {
      const recipe = recipes.find((r) => r.id === recipeId);
      if (recipe) totalRevenue += recipe.price * (txn.quantity / getRecipeIngredientQty(recipe, txn.ingredientId));
    }
  }
  if (totalRevenue <= 0) return 0;
  return (totalCost / totalRevenue) * 100;
}

function getRecipeIngredientQty(recipe: Recipe, ingredientId: string): number {
  const ri = recipe.ingredients.find((r) => r.ingredientId === ingredientId);
  return ri ? ri.quantity : 0;
}

export function reorderSuggestions(ingredients: Ingredient[]): {
  ingredient: Ingredient;
  reorderQty: number;
  estCost: number;
}[] {
  return ingredients
    .filter((i) => i.stock <= i.reorderLevel && i.stock < i.parLevel)
    .map((i) => ({ ingredient: i, reorderQty: round(i.parLevel - i.stock), estCost: round((i.parLevel - i.stock) * i.unitCost) }));
}

export function inDateRange(dateStr: string, start: Date, end: Date): boolean {
  const d = new Date(dateStr);
  d.setHours(0, 0, 0, 0);
  const s = new Date(start);
  s.setHours(0, 0, 0, 0);
  const e = new Date(end);
  e.setHours(23, 59, 59, 999);
  return d >= s && d <= e;
}

export interface SalesAgg {
  totalDishes: number;
  totalRevenue: number;
  totalCost: number;
  avgFoodCost: number;
  byRecipe: { recipeId: string; name: string; portions: number; revenue: number; cost: number }[];
  bestSeller?: { name: string; portions: number; revenue: number };
  byDay: { date: string; revenue: number; portions: number }[];
}

export function aggregateSales(
  transactions: Transaction[],
  recipes: Recipe[],
  ingredients: Ingredient[],
  start: Date,
  end: Date,
): SalesAgg {
  const salesTxns = transactions.filter(
    (t) => t.type === 'POS SALE' && inDateRange(t.date, start, end),
  );
  const byRecipeMap: Record<string, { portions: number; revenue: number; cost: number }> = {};
  const byDayMap: Record<string, { revenue: number; portions: number }> = {};
  let totalCost = 0;
  let totalRevenue = 0;
  let totalDishes = 0;
  for (const t of salesTxns) {
    const ing = ingredients.find((i) => i.id === t.ingredientId);
    if (ing) totalCost += t.quantity * ing.unitCost;
    const recipeId = t.description.match(/recipe:([a-zA-Z0-9_]+)/)?.[1];
    const recipe = recipes.find((r) => r.id === recipeId);
    if (recipe) {
      const ri = recipe.ingredients.find((r) => r.ingredientId === t.ingredientId);
      if (ri && ri.quantity > 0) {
        const portions = t.quantity / ri.quantity;
        const revenue = portions * recipe.price;
        totalRevenue += revenue;
        totalDishes += portions;
        if (!byRecipeMap[recipe.id]) byRecipeMap[recipe.id] = { portions: 0, revenue: 0, cost: 0 };
        byRecipeMap[recipe.id].portions += portions;
        byRecipeMap[recipe.id].revenue += revenue;
        const day = t.date.slice(0, 10);
        if (!byDayMap[day]) byDayMap[day] = { revenue: 0, portions: 0 };
        byDayMap[day].revenue += revenue;
        byDayMap[day].portions += portions;
      }
    }
  }
  const byRecipe = Object.entries(byRecipeMap).map(([recipeId, v]) => {
    const r = recipes.find((rr) => rr.id === recipeId);
    return { recipeId, name: r?.name ?? 'Unknown', portions: round(v.portions), revenue: round(v.revenue), cost: round(v.cost) };
  }).sort((a, b) => b.portions - a.portions);
  const byDay = Object.entries(byDayMap).map(([date, v]) => ({ date, revenue: round(v.revenue), portions: round(v.portions) })).sort((a, b) => a.date.localeCompare(b.date));
  const avgFoodCost = totalRevenue > 0 ? (totalCost / totalRevenue) * 100 : 0;
  let bestSeller: SalesAgg['bestSeller'];
  if (byRecipe.length > 0 && byRecipe[0].portions > 0) {
    bestSeller = { name: byRecipe[0].name, portions: byRecipe[0].portions, revenue: byRecipe[0].revenue };
  }
  return {
    totalDishes: round(totalDishes),
    totalRevenue: round(totalRevenue),
    totalCost: round(totalCost),
    avgFoodCost,
    byRecipe,
    bestSeller,
    byDay,
  };
}

export interface PurchaseAgg {
  totalAmount: number;
  totalOrders: number;
  pendingOrders: number;
  completedOrders: number;
  bySupplier: { supplierId: string; name: string; amount: number; orders: number }[];
}

export function aggregatePurchases(
  orders: PurchaseOrder[],
  suppliers: Supplier[],
  start: Date,
  end: Date,
): PurchaseAgg {
  const inRange = orders.filter((o) => inDateRange(o.date, start, end));
  let totalAmount = 0;
  let pending = 0;
  let completed = 0;
  const bySup: Record<string, { amount: number; orders: number }> = {};
  for (const o of inRange) {
    if (o.status === 'Cancelled') continue;
    const amt = o.items.reduce((s, i) => s + i.ordered * i.unitCost, 0);
    totalAmount += amt;
    if (o.status === 'Received') completed++;
    else pending++;
    if (!bySup[o.supplierId]) bySup[o.supplierId] = { amount: 0, orders: 0 };
    bySup[o.supplierId].amount += amt;
    bySup[o.supplierId].orders += 1;
  }
  const bySupplier = Object.entries(bySup).map(([supplierId, v]) => {
    const s = suppliers.find((ss) => ss.id === supplierId);
    return { supplierId, name: s?.name ?? oName(orders, supplierId), amount: round(v.amount), orders: v.orders };
  }).sort((a, b) => b.amount - a.amount);
  return { totalAmount: round(totalAmount), totalOrders: inRange.filter((o) => o.status !== 'Cancelled').length, pendingOrders: pending, completedOrders: completed, bySupplier };
}

function oName(orders: PurchaseOrder[], supplierId: string): string {
  return orders.find((o) => o.supplierId === supplierId)?.supplierName ?? 'Unknown';
}

export function purchaseAmount(po: PurchaseOrder): number {
  return round(po.items.reduce((s, i) => s + i.ordered * i.unitCost, 0));
}

export function receivedAmount(po: PurchaseOrder): number {
  return round(po.items.reduce((s, i) => s + i.received * i.unitCost, 0));
}

export interface SaleCheckResult {
  ok: boolean;
  reason?: string;
  insufficient: { name: string; required: number; available: number; unit: string }[];
}

export function checkSale(
  recipe: Recipe,
  portions: number,
  ingredients: Ingredient[],
): SaleCheckResult {
  const insufficient: SaleCheckResult['insufficient'] = [];
  for (const ri of recipe.ingredients) {
    const ing = ingredients.find((i) => i.id === ri.ingredientId);
    if (!ing) {
      insufficient.push({ name: 'Unknown ingredient', required: 0, available: 0, unit: '' });
      continue;
    }
    const required = ri.quantity * portions;
    if (ing.stock < required) {
      insufficient.push({
        name: ing.name,
        required,
        available: ing.stock,
        unit: ing.unit,
      });
    }
  }
  if (insufficient.length > 0) {
    return {
      ok: false,
      reason: `Insufficient stock for ${insufficient.map((i) => i.name).join(', ')}.`,
      insufficient,
    };
  }
  return { ok: true, insufficient: [] };
}
