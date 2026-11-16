import type { AppState, Ingredient, Recipe, Unit, WasteReason, Settings } from '@/types';

const STORAGE_KEY = 'rfis_state_v2';

export const UNITS: Unit[] = ['kg', 'litre', 'pieces', 'g', 'ml', 'dozen'];

export const WASTE_REASONS: WasteReason[] = ['Expired', 'Spoiled', 'Damaged', 'Preparation Loss'];

export const ADJUSTMENT_REASONS = [
  'Physical Stock Correction',
  'Supplier Return',
  'Counting Error',
  'Other',
] as const;

function uid(prefix = 'id'): string {
  return `${prefix}_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 8)}`;
}

export function addDays(date: string | Date, days: number): Date {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  d.setHours(0, 0, 0, 0);
  return d;
}

export function dateKey(date: string | Date): string {
  const d = new Date(date);
  d.setHours(0, 0, 0, 0);
  return d.toISOString().slice(0, 10);
}

export function formatDate(date: string): string {
  const d = new Date(date);
  return d.toLocaleDateString('en-IN', { day: '2-digit', month: 'short', year: 'numeric' });
}

export function formatDateTime(date: string): string {
  const d = new Date(date);
  return d.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}

export function formatMoney(amount: number, settings?: Pick<Settings, 'currencySymbol'>): string {
  const symbol = settings?.currencySymbol ?? '₹';
  return `${symbol}${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatINR(amount: number): string {
  return `₹${amount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
}

export function formatQty(n: number, unit: Unit): string {
  const rounded = Math.round(n * 1000) / 1000;
  const str = Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2).replace(/0$/, '');
  return `${str} ${unit}`;
}

export function daysUntilExpiry(expiryDate: string): number {
  const today = new Date();
  today.setHours(0, 0, 0, 0);
  const expiry = new Date(expiryDate);
  expiry.setHours(0, 0, 0, 0);
  return Math.round((expiry.getTime() - today.getTime()) / 86400000);
}

export function expiryLabel(days: number): string {
  if (days < 0) return 'Expired';
  if (days === 0) return 'Expires Today';
  if (days === 1) return '1 Day Left';
  if (days === 2) return '2 Days Left';
  if (days === 3) return '3 Days Left';
  return 'Safe';
}

export const DEFAULT_SETTINGS: Settings = {
  initializedAt: '',
  theme: 'light',
  restaurantName: 'RFIS',
  currencySymbol: '₹',
  currencyCode: 'INR',
  expiryAlertDays: 3,
};

function createSampleIngredients(createdAt: string): Ingredient[] {
  return [
    {
      id: 'ing_chicken',
      name: 'Chicken Breast',
      unit: 'kg',
      stock: 3.0,
      reorderLevel: 4.0,
      parLevel: 12.0,
      unitCost: 240,
      expiryDate: addDays(new Date(), 2).toISOString(),
      createdAt,
    },
    {
      id: 'ing_rice',
      name: 'Basmati Rice',
      unit: 'kg',
      stock: 18.0,
      reorderLevel: 5.0,
      parLevel: 25.0,
      unitCost: 60,
      expiryDate: addDays(new Date(), 45).toISOString(),
      createdAt,
    },
    {
      id: 'ing_veg',
      name: 'Mixed Vegetables',
      unit: 'kg',
      stock: 6.5,
      reorderLevel: 3.0,
      parLevel: 10.0,
      unitCost: 80,
      expiryDate: addDays(new Date(), 4).toISOString(),
      createdAt,
    },
    {
      id: 'ing_sauce',
      name: 'Signature Sauce',
      unit: 'litre',
      stock: 2.4,
      reorderLevel: 1.0,
      parLevel: 5.0,
      unitCost: 100,
      expiryDate: addDays(new Date(), 15).toISOString(),
      createdAt,
    },
  ];
}

function createSampleRecipes(): Recipe[] {
  return [
    {
      id: 'rec_chicken_bowl',
      name: 'Chicken Rice Bowl',
      description: 'Grilled chicken with basmati rice, veggies and house sauce.',
      price: 180,
      ingredients: [
        { ingredientId: 'ing_chicken', quantity: 0.15 },
        { ingredientId: 'ing_rice', quantity: 0.1 },
        { ingredientId: 'ing_veg', quantity: 0.08 },
        { ingredientId: 'ing_sauce', quantity: 0.02 },
      ],
    },
    {
      id: 'rec_veg_fried',
      name: 'Veg Fried Rice',
      description: 'Wok-tossed basmati rice with fresh vegetables and sauce.',
      price: 140,
      ingredients: [
        { ingredientId: 'ing_rice', quantity: 0.12 },
        { ingredientId: 'ing_veg', quantity: 0.1 },
        { ingredientId: 'ing_sauce', quantity: 0.02 },
      ],
    },
  ];
}

export function createInitialData(): AppState {
  const createdAt = new Date().toISOString();
  return {
    ingredients: createSampleIngredients(createdAt),
    recipes: createSampleRecipes(),
    transactions: [],
    wasteRecords: [],
    suppliers: [],
    purchaseOrders: [],
    activityLog: [],
    settings: { ...DEFAULT_SETTINGS, initializedAt: createdAt },
  };
}

function migrateV1(parsed: Record<string, unknown>): AppState {
  const fresh = createInitialData();
  const settings = { ...fresh.settings, ...(parsed.settings as Partial<Settings> | undefined) };
  return {
    ingredients: (parsed.ingredients as AppState['ingredients']) ?? fresh.ingredients,
    recipes: (parsed.recipes as AppState['recipes']) ?? fresh.recipes,
    transactions: (parsed.transactions as AppState['transactions']) ?? [],
    wasteRecords: (parsed.wasteRecords as AppState['wasteRecords']) ?? [],
    suppliers: (parsed.suppliers as AppState['suppliers']) ?? [],
    purchaseOrders: (parsed.purchaseOrders as AppState['purchaseOrders']) ?? [],
    activityLog: (parsed.activityLog as AppState['activityLog']) ?? [],
    settings: { ...DEFAULT_SETTINGS, ...settings, initializedAt: settings.initializedAt || fresh.settings.initializedAt },
  };
}

export function loadState(): AppState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Record<string, unknown>;
      if (parsed.ingredients && parsed.recipes) {
        const migrated = migrateV1(parsed);
        saveState(migrated);
        return migrated;
      }
    }
    const v1Raw = localStorage.getItem('rfis_state_v1');
    if (v1Raw) {
      const parsed = JSON.parse(v1Raw) as Record<string, unknown>;
      if (parsed.ingredients && parsed.recipes) {
        const migrated = migrateV1(parsed);
        saveState(migrated);
        localStorage.removeItem('rfis_state_v1');
        return migrated;
      }
    }
    const initial = createInitialData();
    saveState(initial);
    return initial;
  } catch {
    const initial = createInitialData();
    saveState(initial);
    return initial;
  }
}

export function saveState(state: AppState): void {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
}

export function resetState(): AppState {
  const fresh = createInitialData();
  saveState(fresh);
  return fresh;
}

export function newId(prefix = 'id'): string {
  return uid(prefix);
}

export function nextPoNumber(orders: { poNumber: string }[]): string {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;
  let max = 0;
  for (const o of orders) {
    const m = o.poNumber.match(/PO-\d{4}-(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}
