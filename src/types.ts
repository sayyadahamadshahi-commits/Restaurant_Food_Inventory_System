export type Unit = 'kg' | 'litre' | 'pieces' | 'g' | 'ml' | 'dozen';

export interface Ingredient {
  id: string;
  name: string;
  unit: Unit;
  stock: number;
  reorderLevel: number;
  parLevel: number;
  unitCost: number;
  expiryDate: string;
  createdAt: string;
}

export interface RecipeIngredient {
  ingredientId: string;
  quantity: number;
}

export interface Recipe {
  id: string;
  name: string;
  description: string;
  price: number;
  ingredients: RecipeIngredient[];
}

export type TxnType = 'PURCHASE' | 'POS SALE' | 'WASTE' | 'ADJUSTMENT';

export interface Transaction {
  id: string;
  type: TxnType;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: Unit;
  date: string;
  description: string;
}

export type WasteReason = 'Expired' | 'Spoiled' | 'Damaged' | 'Preparation Loss';

export interface WasteRecord {
  id: string;
  ingredientId: string;
  ingredientName: string;
  quantity: number;
  unit: Unit;
  reason: WasteReason;
  unitCost: number;
  loss: number;
  notes: string;
  date: string;
}

export type AdjustmentReason =
  | 'Physical Stock Correction'
  | 'Supplier Return'
  | 'Counting Error'
  | 'Other';

export interface Supplier {
  id: string;
  name: string;
  contactPerson: string;
  phone: string;
  email: string;
  notes: string;
  createdAt: string;
}

export type POStatus = 'Draft' | 'Submitted' | 'Partially Received' | 'Received' | 'Cancelled';

export interface PurchaseOrderItem {
  ingredientId: string;
  ingredientName: string;
  unit: Unit;
  unitCost: number;
  ordered: number;
  received: number;
}

export interface PurchaseOrder {
  id: string;
  poNumber: string;
  supplierId: string;
  supplierName: string;
  date: string;
  items: PurchaseOrderItem[];
  status: POStatus;
  notes: string;
}

export type ActivityKind =
  | 'Ingredient Added'
  | 'Stock Received'
  | 'Stock Adjusted'
  | 'POS Sale'
  | 'Waste Recorded'
  | 'Supplier Added'
  | 'Supplier Updated'
  | 'Supplier Deleted'
  | 'Purchase Order Created'
  | 'Purchase Order Received'
  | 'Purchase Order Cancelled'
  | 'Settings Updated'
  | 'Demo Reset';

export interface ActivityEntry {
  id: string;
  kind: ActivityKind;
  description: string;
  date: string;
}

export interface Settings {
  initializedAt: string;
  theme: 'light' | 'dark';
  restaurantName: string;
  currencySymbol: string;
  currencyCode: string;
  expiryAlertDays: number;
}

export interface AppState {
  ingredients: Ingredient[];
  recipes: Recipe[];
  transactions: Transaction[];
  wasteRecords: WasteRecord[];
  suppliers: Supplier[];
  purchaseOrders: PurchaseOrder[];
  activityLog: ActivityEntry[];
  settings: Settings;
}

export type AlertSeverity = 'critical' | 'low' | 'expiring' | 'ok';

export interface IngredientAlert {
  ingredientId: string;
  lowStock: boolean;
  expiringSoon: boolean;
  critical: boolean;
  daysToExpiry: number;
}

export type PageId =
  | 'dashboard'
  | 'ingredients'
  | 'recipes'
  | 'waste'
  | 'suppliers'
  | 'reports'
  | 'settings';

export type ToastKind = 'success' | 'error' | 'info';
