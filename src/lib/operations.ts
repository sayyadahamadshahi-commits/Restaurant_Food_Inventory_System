import type {
  AppState,
  Ingredient,
  Transaction,
  WasteRecord,
  Recipe,
  Unit,
  Supplier,
  PurchaseOrder,
  POStatus,
  AdjustmentReason,
  ActivityEntry,
  ActivityKind,
  Settings,
} from '@/types';
import { newId } from './storage';

type StateUpdater = (prev: AppState) => AppState;

function makeTxn(
  type: Transaction['type'],
  ingredient: Ingredient,
  quantity: number,
  description: string,
): Transaction {
  return {
    id: newId('txn'),
    type,
    ingredientId: ingredient.id,
    ingredientName: ingredient.name,
    quantity: Math.round(quantity * 10000) / 10000,
    unit: ingredient.unit,
    date: new Date().toISOString(),
    description,
  };
}

export function activity(kind: ActivityKind, description: string): ActivityEntry {
  return { id: newId('act'), kind, description, date: new Date().toISOString() };
}

function prependActivity(prev: AppState, entries: ActivityEntry[]): AppState {
  if (entries.length === 0) return prev;
  return { ...prev, activityLog: [...entries, ...prev.activityLog].slice(0, 500) };
}

export function receiveStock(
  ingredientId: string,
  quantity: number,
  supplier: string,
  reference: string,
): StateUpdater {
  return (prev) => {
    const ing = prev.ingredients.find((i) => i.id === ingredientId);
    if (!ing || quantity <= 0) return prev;
    const desc = [
      `Received ${quantity} ${ing.unit} of ${ing.name}`,
      supplier && `Supplier: ${supplier}`,
      reference && `Ref: ${reference}`,
    ]
      .filter(Boolean)
      .join(' — ');
    const txn = makeTxn('PURCHASE', ing, quantity, desc);
    const next = {
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: round(i.stock + quantity) } : i,
      ),
      transactions: [txn, ...prev.transactions],
    };
    return prependActivity(next, [activity('Stock Received', desc)]);
  };
}

export function quickRestockToPar(ingredientId: string): StateUpdater {
  return (prev) => {
    const ing = prev.ingredients.find((i) => i.id === ingredientId);
    if (!ing) return prev;
    if (ing.stock >= ing.parLevel) return prev;
    const qty = round(ing.parLevel - ing.stock);
    const txn = makeTxn('PURCHASE', ing, qty, `Quick restock to par level (+${qty} ${ing.unit})`);
    const next = {
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: ing.parLevel } : i,
      ),
      transactions: [txn, ...prev.transactions],
    };
    return prependActivity(next, [activity('Stock Received', `${ing.name} quick-restocked to par (+${qty} ${ing.unit})`)]);
  };
}

export function addIngredient(data: {
  name: string;
  unit: Unit;
  stock: number;
  reorderLevel: number;
  parLevel: number;
  unitCost: number;
  expiryDate: string;
}): StateUpdater {
  return (prev) => {
    const id = newId('ing');
    const newIng: Ingredient = {
      id,
      name: data.name.trim(),
      unit: data.unit,
      stock: round(data.stock),
      reorderLevel: round(data.reorderLevel),
      parLevel: round(data.parLevel),
      unitCost: round(data.unitCost),
      expiryDate: new Date(data.expiryDate).toISOString(),
      createdAt: new Date().toISOString(),
    };
    const txns: Transaction[] = [];
    const acts: ActivityEntry[] = [];
    if (data.stock > 0) {
      txns.push(makeTxn('PURCHASE', newIng, data.stock, `Opening stock for ${newIng.name}`));
      acts.push(activity('Stock Received', `Opening stock for ${newIng.name}: ${data.stock} ${newIng.unit}`));
    }
    acts.push(activity('Ingredient Added', `Added ingredient ${newIng.name}`));
    const next = {
      ...prev,
      ingredients: [...prev.ingredients, newIng],
      transactions: [...txns, ...prev.transactions],
    };
    return prependActivity(next, acts);
  };
}

export function recordWaste(
  ingredientId: string,
  quantity: number,
  reason: WasteRecord['reason'],
  notes: string,
): StateUpdater {
  return (prev) => {
    const ing = prev.ingredients.find((i) => i.id === ingredientId);
    if (!ing || quantity <= 0 || quantity > ing.stock) return prev;
    const loss = round(quantity * ing.unitCost);
    const waste: WasteRecord = {
      id: newId('waste'),
      ingredientId: ing.id,
      ingredientName: ing.name,
      quantity: round(quantity),
      unit: ing.unit,
      reason,
      unitCost: ing.unitCost,
      loss,
      notes: notes.trim(),
      date: new Date().toISOString(),
    };
    const txn = makeTxn('WASTE', ing, quantity, `Waste (${reason}) — Loss: ₹${loss.toFixed(2)}`);
    const next = {
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: round(i.stock - quantity) } : i,
      ),
      wasteRecords: [waste, ...prev.wasteRecords],
      transactions: [txn, ...prev.transactions],
    };
    return prependActivity(next, [activity('Waste Recorded', `${formatQtyLocal(quantity, ing.unit)} ${ing.name} (${reason}) — Loss ₹${loss.toFixed(2)}`)]);
  };
}

export function processSale(recipe: Recipe, portions: number): StateUpdater {
  return (prev) => {
    if (portions <= 0) return prev;
    const txns: Transaction[] = [];
    const nextIngredients = prev.ingredients.map((i) => ({ ...i }));
    for (const ri of recipe.ingredients) {
      const ing = nextIngredients.find((i) => i.id === ri.ingredientId);
      if (!ing) continue;
      const required = round(ri.quantity * portions);
      ing.stock = round(ing.stock - required);
      txns.push(
        makeTxn(
          'POS SALE',
          { ...ing },
          required,
          `Sold ${portions}× ${recipe.name} — Deducted ${required} ${ing.unit} recipe:${recipe.id}`,
        ),
      );
    }
    const next = {
      ...prev,
      ingredients: nextIngredients,
      transactions: [...txns, ...prev.transactions],
    };
    return prependActivity(next, [activity('POS Sale', `Sold ${portions}× ${recipe.name}`)]);
  };
}

export function adjustStock(
  ingredientId: string,
  direction: 'increase' | 'decrease',
  quantity: number,
  reason: AdjustmentReason,
  notes: string,
): StateUpdater {
  return (prev) => {
    const ing = prev.ingredients.find((i) => i.id === ingredientId);
    if (!ing || quantity <= 0) return prev;
    if (direction === 'decrease' && quantity > ing.stock) return prev;
    const delta = direction === 'increase' ? quantity : -quantity;
    const newStock = round(ing.stock + delta);
    if (newStock < 0) return prev;
    const desc = `Adjustment (${direction}) — ${reason}: ${quantity} ${ing.unit}${notes ? ` — ${notes}` : ''}`;
    const txn = makeTxn('ADJUSTMENT', ing, quantity, desc);
    const next = {
      ...prev,
      ingredients: prev.ingredients.map((i) =>
        i.id === ingredientId ? { ...i, stock: newStock } : i,
      ),
      transactions: [txn, ...prev.transactions],
    };
    return prependActivity(next, [activity('Stock Adjusted', `${ing.name} ${direction}d by ${quantity} ${ing.unit} (${reason})`)]);
  };
}

export function addSupplier(data: { name: string; contactPerson: string; phone: string; email: string; notes: string }): StateUpdater {
  return (prev) => {
    const supplier: Supplier = {
      id: newId('sup'),
      name: data.name.trim(),
      contactPerson: data.contactPerson.trim(),
      phone: data.phone.trim(),
      email: data.email.trim(),
      notes: data.notes.trim(),
      createdAt: new Date().toISOString(),
    };
    const next = { ...prev, suppliers: [...prev.suppliers, supplier] };
    return prependActivity(next, [activity('Supplier Added', `Added supplier ${supplier.name}`)]);
  };
}

export function updateSupplier(id: string, data: { name: string; contactPerson: string; phone: string; email: string; notes: string }): StateUpdater {
  return (prev) => {
    const next = {
      ...prev,
      suppliers: prev.suppliers.map((s) =>
        s.id === id
          ? { ...s, name: data.name.trim(), contactPerson: data.contactPerson.trim(), phone: data.phone.trim(), email: data.email.trim(), notes: data.notes.trim() }
          : s,
      ),
    };
    return prependActivity(next, [activity('Supplier Updated', `Updated supplier ${data.name}`)]);
  };
}

export function deleteSupplier(id: string): StateUpdater {
  return (prev) => {
    const sup = prev.suppliers.find((s) => s.id === id);
    if (!sup) return prev;
    const next = { ...prev, suppliers: prev.suppliers.filter((s) => s.id !== id) };
    return prependActivity(next, [activity('Supplier Deleted', `Deleted supplier ${sup.name} (purchase history retained)`)]);
  };
}

export function createPurchaseOrder(
  supplier: Supplier,
  items: { ingredientId: string; ordered: number }[],
  notes: string,
): StateUpdater {
  return (prev) => {
    const poItems = items
      .map((it) => {
        const ing = prev.ingredients.find((i) => i.id === it.ingredientId);
        if (!ing || it.ordered <= 0) return null;
        return {
          ingredientId: ing.id,
          ingredientName: ing.name,
          unit: ing.unit,
          unitCost: ing.unitCost,
          ordered: round(it.ordered),
          received: 0,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
    if (poItems.length === 0) return prev;
    const po: PurchaseOrder = {
      id: newId('po'),
      poNumber: nextPoNumberLocal(prev.purchaseOrders),
      supplierId: supplier.id,
      supplierName: supplier.name,
      date: new Date().toISOString(),
      items: poItems,
      status: 'Submitted',
      notes: notes.trim(),
    };
    const next = { ...prev, purchaseOrders: [po, ...prev.purchaseOrders] };
    return prependActivity(next, [activity('Purchase Order Created', `Created ${po.poNumber} with ${poItems.length} item(s) for ${supplier.name}`)]);
  };
}

export function cancelPurchaseOrder(poId: string): StateUpdater {
  return (prev) => {
    const po = prev.purchaseOrders.find((p) => p.id === poId);
    if (!po) return prev;
    if (po.status === 'Received') return prev;
    const next = {
      ...prev,
      purchaseOrders: prev.purchaseOrders.map((p) => (p.id === poId ? { ...p, status: 'Cancelled' as POStatus } : p)),
    };
    return prependActivity(next, [activity('Purchase Order Cancelled', `Cancelled ${po.poNumber}`)]);
  };
}

export function receivePurchaseOrder(
  poId: string,
  receivedMap: { ingredientId: string; quantity: number }[],
): StateUpdater {
  return (prev) => {
    const po = prev.purchaseOrders.find((p) => p.id === poId);
    if (!po || po.status === 'Cancelled' || po.status === 'Received') return prev;
    let poItems = po.items.map((i) => ({ ...i }));
    const txns: Transaction[] = [];
    const acts: ActivityEntry[] = [];
    const ingredientUpdates: Record<string, number> = {};
    for (const rec of receivedMap) {
      if (rec.quantity <= 0) continue;
      const item = poItems.find((i) => i.ingredientId === rec.ingredientId);
      if (!item) continue;
      const remaining = item.ordered - item.received;
      const toReceive = Math.min(rec.quantity, remaining);
      if (toReceive <= 0) continue;
      item.received = round(item.received + toReceive);
      const ing = prev.ingredients.find((i) => i.id === item.ingredientId);
      if (!ing) continue;
      ingredientUpdates[ing.id] = (ingredientUpdates[ing.id] ?? ing.stock) + toReceive;
      txns.push(
        makeTxn(
          'PURCHASE',
          ing,
          toReceive,
          `PO ${po.poNumber} delivery — Received ${toReceive} ${ing.unit} of ${ing.name} from ${po.supplierName}`,
        ),
      );
      acts.push(activity('Stock Received', `PO ${po.poNumber}: received ${toReceive} ${ing.unit} ${ing.name}`));
    }
    if (txns.length === 0) return prev;
    const allReceived = poItems.every((i) => i.received >= i.ordered);
    const newStatus: POStatus = allReceived ? 'Received' : poItems.some((i) => i.received > 0) ? 'Partially Received' : po.status;
    const nextIngredients = prev.ingredients.map((i) =>
      ingredientUpdates[i.id] !== undefined ? { ...i, stock: round(ingredientUpdates[i.id]) } : i,
    );
    const next = {
      ...prev,
      ingredients: nextIngredients,
      purchaseOrders: prev.purchaseOrders.map((p) =>
        p.id === poId ? { ...p, items: poItems, status: newStatus } : p,
      ),
      transactions: [...txns, ...prev.transactions],
    };
    acts.push(activity('Purchase Order Received', `PO ${po.poNumber} status updated to ${newStatus}`));
    return prependActivity(next, acts);
  };
}

export function updateSettings(patch: Partial<Settings>): StateUpdater {
  return (prev) => {
    const next = { ...prev, settings: { ...prev.settings, ...patch } };
    return prependActivity(next, [activity('Settings Updated', `Updated application settings`)]);
  };
}

function round(n: number): number {
  return Math.round(n * 10000) / 10000;
}

function formatQtyLocal(n: number, unit: Unit): string {
  const rounded = Math.round(n * 1000) / 1000;
  const str = Number.isInteger(rounded) ? rounded.toString() : rounded.toFixed(2).replace(/0$/, '');
  return `${str} ${unit}`;
}

function nextPoNumberLocal(orders: { poNumber: string }[]): string {
  const year = new Date().getFullYear();
  const prefix = `PO-${year}-`;
  let max = 0;
  for (const o of orders) {
    const m = o.poNumber.match(/PO-\d{4}-(\d+)/);
    if (m) max = Math.max(max, parseInt(m[1], 10));
  }
  return `${prefix}${String(max + 1).padStart(3, '0')}`;
}
