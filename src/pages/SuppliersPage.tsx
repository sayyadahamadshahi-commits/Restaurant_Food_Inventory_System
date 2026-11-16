import { useMemo, useState, useEffect } from 'react';
import {
  Search,
  Plus,
  Pencil,
  Trash2,
  Eye,
  Truck,
  PackagePlus,
  History,
  ClipboardList,
  XCircle,
  CheckCircle2,
} from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { AlertBanner } from '@/components/AlertBanner';
import { Button, Card, EmptyState, Field, inputClass, POStatusPill } from '@/components/ui';
import { Modal } from '@/components/Modal';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { formatMoney, formatQty, formatDateTime, formatDate } from '@/lib/storage';
import {
  addSupplier,
  updateSupplier,
  deleteSupplier,
  createPurchaseOrder,
  cancelPurchaseOrder,
  receivePurchaseOrder,
} from '@/lib/operations';
import { purchaseAmount, receivedAmount } from '@/lib/calc';
import type { AppState, Supplier, PurchaseOrder, Unit } from '@/types';

type Tab = 'suppliers' | 'orders';

export function SuppliersPage() {
  const { state } = useApp();
  const [tab, setTab] = useState<Tab>('suppliers');

  return (
    <div>
      <PageHeader
        title="Suppliers & Purchases"
        description="Manage suppliers, create purchase orders and record deliveries."
      />
      <AlertBanner />

      <div className="mb-5 flex gap-1.5 rounded-lg border border-line bg-panel p-1">
        <TabButton active={tab === 'suppliers'} onClick={() => setTab('suppliers')}>
          <Truck size={15} /> Suppliers
        </TabButton>
        <TabButton active={tab === 'orders'} onClick={() => setTab('orders')}>
          <ClipboardList size={15} /> Purchase Orders
        </TabButton>
      </div>

      {tab === 'suppliers' ? <SuppliersPanel state={state} /> : <OrdersPanel state={state} />}
    </div>
  );
}

function SuppliersPanel({ state }: { state: AppState }) {
  const { setState, pushToast } = useApp();
  const [search, setSearch] = useState('');
  const [addOpen, setAddOpen] = useState(false);
  const [editTarget, setEditTarget] = useState<Supplier | null>(null);
  const [viewTarget, setViewTarget] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const filtered = useMemo(
    () =>
      state.suppliers.filter((s) =>
        [s.name, s.contactPerson, s.phone, s.email].some((f) => f.toLowerCase().includes(search.toLowerCase())),
      ),
    [state.suppliers, search],
  );

  const supplierStats = useMemo(() => {
    const map: Record<string, { total: number; orders: number }> = {};
    for (const po of state.purchaseOrders) {
      if (po.status === 'Cancelled') continue;
      if (!map[po.supplierId]) map[po.supplierId] = { total: 0, orders: 0 };
      map[po.supplierId].total += purchaseAmount(po);
      map[po.supplierId].orders += 1;
    }
    return map;
  }, [state.purchaseOrders]);

  const ingredientsFor = (supId: string): string[] => {
    const ingIds = new Set<string>();
    state.purchaseOrders.filter((p) => p.supplierId === supId).forEach((p) => p.items.forEach((i) => ingIds.add(i.ingredientName)));
    return Array.from(ingIds);
  };

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-line p-4 sm:flex-row sm:items-center sm:justify-between">
          <div className="relative flex-1">
            <Search size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
            <input className={`${inputClass} pl-9`} placeholder="Search suppliers..." value={search} onChange={(e) => setSearch(e.target.value)} />
          </div>
          <Button onClick={() => setAddOpen(true)}><Plus size={16} /> Add Supplier</Button>
        </div>

        {filtered.length === 0 ? (
          <EmptyState
            icon={<Truck size={20} />}
            title={search ? 'No matching suppliers' : 'No suppliers yet'}
            description={search ? 'Try a different search.' : 'Add your first supplier to start creating purchase orders.'}
            action={!search && <Button size="sm" onClick={() => setAddOpen(true)}><Plus size={16} /> Add Supplier</Button>}
          />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3 font-semibold">Supplier</th>
                  <th className="px-5 py-3 font-semibold">Contact</th>
                  <th className="px-5 py-3 font-semibold">Phone</th>
                  <th className="px-5 py-3 font-semibold">Email</th>
                  <th className="px-5 py-3 font-semibold">Supplied</th>
                  <th className="tnum px-5 py-3 text-right font-semibold">Total Purchased</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {filtered.map((s) => {
                  const stats = supplierStats[s.id] ?? { total: 0, orders: 0 };
                  const ings = ingredientsFor(s.id);
                  return (
                    <tr key={s.id} className="hover:bg-canvas/50">
                      <td className="px-5 py-3.5 font-semibold text-ink-900">{s.name}</td>
                      <td className="px-5 py-3.5 text-ink-700">{s.contactPerson || '—'}</td>
                      <td className="tnum px-5 py-3.5 text-ink-700">{s.phone || '—'}</td>
                      <td className="px-5 py-3.5 text-ink-700">{s.email || '—'}</td>
                      <td className="px-5 py-3.5 text-ink-700">{ings.length > 0 ? `${ings.length} ingredient${ings.length > 1 ? 's' : ''}` : '—'}</td>
                      <td className="tnum px-5 py-3.5 text-right font-medium text-ink-900">
                        {formatMoney(stats.total, state.settings)}
                        <span className="block text-xs font-normal text-ink-500">{stats.orders} order{stats.orders !== 1 ? 's' : ''}</span>
                      </td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton title="View" onClick={() => setViewTarget(s)}><Eye size={15} /></IconButton>
                          <IconButton title="Edit" onClick={() => setEditTarget(s)}><Pencil size={15} /></IconButton>
                          <IconButton title="Delete" danger onClick={() => setDeleteTarget(s)}><Trash2 size={15} /></IconButton>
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

      <SupplierFormModal open={addOpen} title="Add Supplier" onClose={() => setAddOpen(false)} onSubmit={(data) => { setState(addSupplier(data)); pushToast('success', `Supplier ${data.name} added.`); setAddOpen(false); }} />
      <SupplierFormModal open={!!editTarget} title="Edit Supplier" initial={editTarget ?? undefined} onClose={() => setEditTarget(null)} onSubmit={(data) => { if (!editTarget) return; setState(updateSupplier(editTarget.id, data)); pushToast('success', `Supplier ${data.name} updated.`); setEditTarget(null); }} />
      <SupplierDetailsModal open={!!viewTarget} supplier={viewTarget} onClose={() => setViewTarget(null)} />
      <ConfirmDialog
        open={!!deleteTarget}
        title="Delete supplier?"
        description={deleteTarget ? `Delete ${deleteTarget.name}? Historical purchase orders will be retained for reporting.` : ''}
        confirmLabel="Delete"
        destructive
        onConfirm={() => { if (!deleteTarget) return; setState(deleteSupplier(deleteTarget.id)); pushToast('success', `Supplier ${deleteTarget.name} deleted.`); setDeleteTarget(null); }}
        onCancel={() => setDeleteTarget(null)}
      />
    </>
  );
}

function OrdersPanel({ state }: { state: AppState }) {
  const { setState, pushToast } = useApp();
  const [createOpen, setCreateOpen] = useState(false);
  const [viewPo, setViewPo] = useState<PurchaseOrder | null>(null);
  const [receivePo, setReceivePo] = useState<PurchaseOrder | null>(null);
  const [cancelPo, setCancelPo] = useState<PurchaseOrder | null>(null);

  return (
    <>
      <Card className="overflow-hidden">
        <div className="flex items-center justify-between border-b border-line p-4">
          <div>
            <h2 className="text-sm font-semibold text-ink-900">Purchase Orders</h2>
            <p className="text-xs text-ink-500">{state.purchaseOrders.length} order(s) total</p>
          </div>
          <Button onClick={() => setCreateOpen(true)} disabled={state.suppliers.length === 0}><Plus size={16} /> New Purchase Order</Button>
        </div>

        {state.suppliers.length === 0 ? (
          <EmptyState icon={<Truck size={20} />} title="Add a supplier first" description="You need at least one supplier before creating a purchase order." />
        ) : state.purchaseOrders.length === 0 ? (
          <EmptyState icon={<ClipboardList size={20} />} title="No purchase orders yet" description="Create your first purchase order to order ingredients from a supplier." action={<Button size="sm" onClick={() => setCreateOpen(true)}><Plus size={16} /> New Purchase Order</Button>} />
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase tracking-wide text-ink-500">
                  <th className="px-5 py-3 font-semibold">PO Number</th>
                  <th className="px-5 py-3 font-semibold">Supplier</th>
                  <th className="px-5 py-3 font-semibold">Date</th>
                  <th className="px-5 py-3 font-semibold">Items</th>
                  <th className="tnum px-5 py-3 text-right font-semibold">Total</th>
                  <th className="px-5 py-3 font-semibold">Status</th>
                  <th className="px-5 py-3 text-right font-semibold">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-line">
                {state.purchaseOrders.map((po) => {
                  const total = purchaseAmount(po);
                  const rec = receivedAmount(po);
                  return (
                    <tr key={po.id} className="hover:bg-canvas/50">
                      <td className="px-5 py-3.5 font-semibold text-ink-900">{po.poNumber}</td>
                      <td className="px-5 py-3.5 text-ink-700">{po.supplierName}</td>
                      <td className="tnum px-5 py-3.5 text-ink-700">{formatDate(po.date)}</td>
                      <td className="tnum px-5 py-3.5 text-ink-700">{po.items.length}</td>
                      <td className="tnum px-5 py-3.5 text-right font-medium text-ink-900">
                        {formatMoney(total, state.settings)}
                        {rec < total && po.status !== 'Cancelled' && <span className="block text-xs font-normal text-good-600">Received: {formatMoney(rec, state.settings)}</span>}
                      </td>
                      <td className="px-5 py-3.5"><POStatusPill status={po.status} /></td>
                      <td className="px-5 py-3.5">
                        <div className="flex items-center justify-end gap-1">
                          <IconButton title="View" onClick={() => setViewPo(po)}><Eye size={15} /></IconButton>
                          {(po.status === 'Submitted' || po.status === 'Partially Received') && <IconButton title="Receive" onClick={() => setReceivePo(po)}><PackagePlus size={15} /></IconButton>}
                          {po.status !== 'Received' && po.status !== 'Cancelled' && <IconButton title="Cancel" danger onClick={() => setCancelPo(po)}><XCircle size={15} /></IconButton>}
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

      <CreatePOModal open={createOpen} onClose={() => setCreateOpen(false)} onSubmit={(supplier, items, notes) => { setState(createPurchaseOrder(supplier, items, notes)); pushToast('success', `Purchase order created for ${supplier.name}.`); setCreateOpen(false); }} />
      <ViewPOModal open={!!viewPo} po={viewPo} onClose={() => setViewPo(null)} onReceive={(po) => { setViewPo(null); setReceivePo(po); }} />
      <ReceivePOModal open={!!receivePo} po={receivePo} onClose={() => setReceivePo(null)} onSubmit={(poId, map) => { setState(receivePurchaseOrder(poId, map)); const po = state.purchaseOrders.find((p) => p.id === poId); pushToast('success', `Delivery recorded for ${po?.poNumber ?? 'purchase order'}. Stock updated.`); setReceivePo(null); }} />
      <ConfirmDialog
        open={!!cancelPo}
        title="Cancel purchase order?"
        description={cancelPo ? `Cancel ${cancelPo.poNumber}? Cancelled orders cannot receive stock.` : ''}
        confirmLabel="Cancel order"
        destructive
        onConfirm={() => { if (!cancelPo) return; setState(cancelPurchaseOrder(cancelPo.id)); pushToast('success', `Purchase order ${cancelPo.poNumber} cancelled.`); setCancelPo(null); }}
        onCancel={() => setCancelPo(null)}
      />
    </>
  );
}

function TabButton({ active, onClick, children }: { active: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={`flex flex-1 items-center justify-center gap-2 rounded-md px-3 py-2 text-sm font-medium transition-colors ${active ? 'bg-brand-500 text-white' : 'text-ink-700 hover:bg-canvas'}`}>
      {children}
    </button>
  );
}

function IconButton({ title, onClick, children, danger }: { title: string; onClick: () => void; children: React.ReactNode; danger?: boolean }) {
  return (
    <button title={title} onClick={onClick} className={`rounded-md p-1.5 transition-colors hover:bg-canvas ${danger ? 'text-ink-500 hover:text-bad-600' : 'text-ink-500 hover:text-ink-900'}`}>
      {children}
    </button>
  );
}

interface SupplierFormData { name: string; contactPerson: string; phone: string; email: string; notes: string }

function SupplierFormModal({ open, title, initial, onClose, onSubmit }: { open: boolean; title: string; initial?: Supplier; onClose: () => void; onSubmit: (data: SupplierFormData) => void }) {
  const [name, setName] = useState('');
  const [contactPerson, setContactPerson] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (open) {
      setName(initial?.name ?? '');
      setContactPerson(initial?.contactPerson ?? '');
      setPhone(initial?.phone ?? '');
      setEmail(initial?.email ?? '');
      setNotes(initial?.notes ?? '');
      setErrors({});
    }
  }, [open, initial]);

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!name.trim()) e.name = 'Supplier name is required.';
    if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) e.email = 'Enter a valid email address.';
    setErrors(e);
    if (Object.keys(e).length > 0) return;
    onSubmit({ name, contactPerson, phone, email, notes });
  };

  return (
    <Modal open={open} title={title} description="Supplier contact details used in purchase orders." onClose={onClose} footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={handleSubmit}>Save</Button></>}>
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <div className="sm:col-span-2"><Field label="Supplier name" error={errors.name}><input className={inputClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. FreshFarms Co." /></Field></div>
        <Field label="Contact person"><input className={inputClass} value={contactPerson} onChange={(e) => setContactPerson(e.target.value)} placeholder="e.g. Rajesh Kumar" /></Field>
        <Field label="Phone number"><input className={inputClass} value={phone} onChange={(e) => setPhone(e.target.value)} placeholder="+91 98765 43210" /></Field>
        <div className="sm:col-span-2"><Field label="Email address" error={errors.email}><input className={inputClass} value={email} onChange={(e) => setEmail(e.target.value)} placeholder="orders@freshfarms.com" /></Field></div>
        <div className="sm:col-span-2"><Field label="Notes (optional)"><textarea className={`${inputClass} min-h-[60px] resize-y`} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Payment terms, delivery schedule, etc." /></Field></div>
      </div>
    </Modal>
  );
}

function SupplierDetailsModal({ open, supplier, onClose }: { open: boolean; supplier: Supplier | null; onClose: () => void }) {
  const { state } = useApp();
  if (!supplier) return null;
  const orders = state.purchaseOrders.filter((p) => p.supplierId === supplier.id);
  const totalPurchased = orders.filter((o) => o.status !== 'Cancelled').reduce((s, o) => s + purchaseAmount(o), 0);
  return (
    <Modal open={open} title={supplier.name} description="Supplier details and purchase history" onClose={onClose} size="lg">
      <div className="space-y-5">
        <div className="grid grid-cols-2 gap-4 text-sm sm:grid-cols-4">
          <Detail label="Contact" value={supplier.contactPerson || '—'} />
          <Detail label="Phone" value={supplier.phone || '—'} />
          <Detail label="Email" value={supplier.email || '—'} />
          <Detail label="Total purchased" value={formatMoney(totalPurchased, state.settings)} />
        </div>
        {supplier.notes && <div className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink-700">{supplier.notes}</div>}
        <div>
          <p className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wide text-ink-500"><History size={13} /> Purchase history ({orders.length})</p>
          {orders.length === 0 ? (
            <p className="rounded-lg border border-line bg-canvas px-4 py-6 text-center text-sm text-ink-500">No purchase orders for this supplier yet.</p>
          ) : (
            <div className="overflow-hidden rounded-lg border border-line">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500"><th className="px-3 py-2 font-semibold">PO</th><th className="px-3 py-2 font-semibold">Date</th><th className="tnum px-3 py-2 text-right font-semibold">Total</th><th className="px-3 py-2 font-semibold">Status</th></tr></thead>
                <tbody className="divide-y divide-line">
                  {orders.map((o) => (<tr key={o.id}><td className="px-3 py-2 font-medium text-ink-900">{o.poNumber}</td><td className="tnum px-3 py-2 text-ink-700">{formatDate(o.date)}</td><td className="tnum px-3 py-2 text-right text-ink-900">{formatMoney(purchaseAmount(o), state.settings)}</td><td className="px-3 py-2"><POStatusPill status={o.status} /></td></tr>))}
                </tbody>
              </table>
            </div>
          )}
        </div>
      </div>
    </Modal>
  );
}

function Detail({ label, value }: { label: string; value: string }) {
  return (<div><p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p><p className="mt-0.5 font-medium text-ink-900">{value}</p></div>);
}

function CreatePOModal({ open, onClose, onSubmit }: { open: boolean; onClose: () => void; onSubmit: (supplier: Supplier, items: { ingredientId: string; ordered: number }[], notes: string) => void }) {
  const { state } = useApp();
  const [supplierId, setSupplierId] = useState('');
  const [selected, setSelected] = useState<Record<string, string>>({});
  const [notes, setNotes] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});

  useEffect(() => { if (open) { setSupplierId(''); setSelected({}); setNotes(''); setErrors({}); } }, [open]);

  const supplier = state.suppliers.find((s) => s.id === supplierId);
  const selectedItems = Object.entries(selected).map(([id, qty]) => ({ ingredientId: id, ordered: parseFloat(qty) })).filter((i) => !isNaN(i.ordered) && i.ordered > 0);
  const estimated = selectedItems.reduce((s, it) => { const ing = state.ingredients.find((i) => i.id === it.ingredientId); return s + (ing ? ing.unitCost * it.ordered : 0); }, 0);

  const toggle = (id: string) => setSelected((p) => { const next = { ...p }; if (next[id]) delete next[id]; else next[id] = ''; return next; });

  const handleSubmit = () => {
    const e: Record<string, string> = {};
    if (!supplierId) e.supplier = 'Select a supplier.';
    if (selectedItems.length === 0) e.items = 'Select at least one ingredient with a quantity.';
    setErrors(e);
    if (Object.keys(e).length > 0 || !supplier) return;
    onSubmit(supplier, selectedItems, notes);
  };

  return (
    <Modal open={open} title="New Purchase Order" description="Select a supplier and ingredients to order." onClose={onClose} size="lg" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={handleSubmit} disabled={!supplier}>Create Order</Button></>}>
      <div className="space-y-4">
        <Field label="Supplier" error={errors.supplier}>
          <select className={inputClass} value={supplierId} onChange={(e) => setSupplierId(e.target.value)}><option value="">Select supplier...</option>{state.suppliers.map((s) => (<option key={s.id} value={s.id}>{s.name}</option>))}</select>
        </Field>
        <div>
          <p className="mb-2 text-sm font-medium text-ink-700">Ingredients</p>
          {errors.items && <p className="mb-2 text-xs font-medium text-bad-600">{errors.items}</p>}
          <div className="max-h-64 space-y-2 overflow-y-auto rounded-lg border border-line p-3 scrollbar-thin">
            {state.ingredients.map((ing) => {
              const isOn = selected[ing.id] !== undefined;
              return (
                <div key={ing.id} className="flex items-center gap-3">
                  <label className="flex flex-1 cursor-pointer items-center gap-2 text-sm">
                    <input type="checkbox" checked={isOn} onChange={() => toggle(ing.id)} className="h-4 w-4 rounded border-line accent-brand-500" />
                    <span className="font-medium text-ink-900">{ing.name}</span>
                    <span className="tnum text-xs text-ink-500">{formatMoney(ing.unitCost, state.settings)}/{ing.unit}</span>
                  </label>
                  {isOn && <input type="number" min="0" step="0.01" placeholder={`qty (${ing.unit})`} className={`${inputClass} tnum w-28`} value={selected[ing.id]} onChange={(e) => setSelected((p) => ({ ...p, [ing.id]: e.target.value }))} />}
                </div>
              );
            })}
          </div>
        </div>
        <Field label="Notes (optional)"><input className={inputClass} value={notes} onChange={(e) => setNotes(e.target.value)} placeholder="Delivery instructions, expected date..." /></Field>
        {selectedItems.length > 0 && (
          <div className="flex items-center justify-between rounded-lg border border-line bg-canvas px-4 py-3">
            <span className="text-sm text-ink-500">Estimated total ({selectedItems.length} item{selectedItems.length > 1 ? 's' : ''})</span>
            <span className="tnum text-lg font-bold text-ink-900">{formatMoney(estimated, state.settings)}</span>
          </div>
        )}
      </div>
    </Modal>
  );
}

function ViewPOModal({ open, po, onClose, onReceive }: { open: boolean; po: PurchaseOrder | null; onClose: () => void; onReceive: (po: PurchaseOrder) => void }) {
  const { state } = useApp();
  if (!po) return null;
  return (
    <Modal open={open} title={po.poNumber} description={`${po.supplierName} · ${formatDate(po.date)}`} onClose={onClose} size="lg" footer={<><Button variant="secondary" onClick={onClose}>Close</Button>{(po.status === 'Submitted' || po.status === 'Partially Received') && <Button onClick={() => onReceive(po)}><PackagePlus size={15} /> Receive Delivery</Button>}</>}>
      <div className="space-y-4">
        <div className="flex items-center gap-3"><POStatusPill status={po.status} /><span className="tnum text-sm text-ink-500">{po.items.length} item(s)</span></div>
        <div className="overflow-hidden rounded-lg border border-line">
          <table className="w-full text-sm">
            <thead><tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500"><th className="px-3 py-2 font-semibold">Ingredient</th><th className="tnum px-3 py-2 text-right font-semibold">Ordered</th><th className="tnum px-3 py-2 text-right font-semibold">Received</th><th className="tnum px-3 py-2 text-right font-semibold">Remaining</th><th className="tnum px-3 py-2 text-right font-semibold">Line Total</th></tr></thead>
            <tbody className="divide-y divide-line">
              {po.items.map((it) => (<tr key={it.ingredientId}><td className="px-3 py-2 font-medium text-ink-900">{it.ingredientName}</td><td className="tnum px-3 py-2 text-right text-ink-700">{formatQty(it.ordered, it.unit)}</td><td className="tnum px-3 py-2 text-right text-good-600">{formatQty(it.received, it.unit)}</td><td className="tnum px-3 py-2 text-right text-ink-700">{formatQty(it.ordered - it.received, it.unit)}</td><td className="tnum px-3 py-2 text-right text-ink-900">{formatMoney(it.ordered * it.unitCost, state.settings)}</td></tr>))}
            </tbody>
            <tfoot><tr className="border-t-2 border-line bg-canvas/60"><td colSpan={4} className="px-3 py-2 text-right text-xs font-semibold uppercase text-ink-500">Order total</td><td className="tnum px-3 py-2 text-right font-bold text-ink-900">{formatMoney(purchaseAmount(po), state.settings)}</td></tr></tfoot>
          </table>
        </div>
        {po.notes && <p className="rounded-lg border border-line bg-canvas px-4 py-3 text-sm text-ink-700">{po.notes}</p>}
      </div>
    </Modal>
  );
}

function ReceivePOModal({ open, po, onClose, onSubmit }: { open: boolean; po: PurchaseOrder | null; onClose: () => void; onSubmit: (poId: string, map: { ingredientId: string; quantity: number }[]) => void }) {
  const [received, setReceived] = useState<Record<string, string>>({});
  const [error, setError] = useState('');

  useEffect(() => { if (open && po) { const init: Record<string, string> = {}; po.items.forEach((i) => { init[i.ingredientId] = ''; }); setReceived(init); setError(''); } }, [open, po]);

  if (!po) return null;
  const canReceive = po.status !== 'Cancelled' && po.status !== 'Received';

  const handleSubmit = () => {
    if (!po) return;
    const map: { ingredientId: string; quantity: number }[] = [];
    for (const item of po.items) {
      const raw = received[item.ingredientId];
      if (!raw) continue;
      const qty = parseFloat(raw);
      if (isNaN(qty) || qty < 0) { setError('Enter valid received quantities.'); return; }
      const remaining = item.ordered - item.received;
      if (qty > remaining) { setError(`${item.ingredientName}: cannot receive more than ${formatQty(remaining, item.unit)} remaining.`); return; }
      if (qty > 0) map.push({ ingredientId: item.ingredientId, quantity: qty });
    }
    if (map.length === 0) { setError('Enter at least one received quantity.'); return; }
    setError('');
    onSubmit(po.id, map);
  };

  return (
    <Modal open={open} title={`Receive delivery — ${po.poNumber}`} description={canReceive ? 'Record quantities received in this delivery. Partial deliveries are supported.' : 'This order cannot receive stock.'} onClose={onClose} size="lg" footer={<><Button variant="secondary" onClick={onClose}>Cancel</Button><Button onClick={handleSubmit} disabled={!canReceive}><CheckCircle2 size={15} /> Record Delivery</Button></>}>
      {error && <div className="mb-3 rounded-lg border border-bad-500/30 bg-bad-50 px-3 py-2 text-sm text-bad-700">{error}</div>}
      <div className="overflow-hidden rounded-lg border border-line">
        <table className="w-full text-sm">
          <thead><tr className="border-b border-line bg-canvas/60 text-left text-xs uppercase text-ink-500"><th className="px-3 py-2 font-semibold">Ingredient</th><th className="tnum px-3 py-2 text-right font-semibold">Ordered</th><th className="tnum px-3 py-2 text-right font-semibold">Already Received</th><th className="tnum px-3 py-2 text-right font-semibold">Receive now</th></tr></thead>
          <tbody className="divide-y divide-line">
            {po.items.map((it) => {
              const remaining = it.ordered - it.received;
              const done = remaining <= 0;
              return (
                <tr key={it.ingredientId}>
                  <td className="px-3 py-2 font-medium text-ink-900">{it.ingredientName}{done && <span className="ml-2 text-xs text-good-600">complete</span>}</td>
                  <td className="tnum px-3 py-2 text-right text-ink-700">{formatQty(it.ordered, it.unit)}</td>
                  <td className="tnum px-3 py-2 text-right text-good-600">{formatQty(it.received, it.unit)}</td>
                  <td className="px-3 py-2 text-right"><input type="number" min="0" max={remaining} step="0.01" disabled={done || !canReceive} placeholder={done ? '—' : `max ${remaining}`} className={`${inputClass} tnum ml-auto w-28`} value={received[it.ingredientId] ?? ''} onChange={(e) => setReceived((p) => ({ ...p, [it.ingredientId]: e.target.value }))} /></td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
      <p className="mt-3 text-xs text-ink-500">Stock increases only by the newly received quantity. Order status updates automatically to Partially Received or Received.</p>
    </Modal>
  );
}
