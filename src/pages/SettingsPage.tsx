import { useState } from 'react';
import { Sun, Moon, Store, Coins, CalendarClock, Database, RotateCcw, Save } from 'lucide-react';
import { useApp } from '@/lib/context';
import { PageHeader } from '@/components/PageHeader';
import { Button, Card, Field, inputClass } from '@/components/ui';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { updateSettings } from '@/lib/operations';
import { resetState } from '@/lib/storage';

export function SettingsPage() {
  const { state, setState, pushToast } = useApp();
  const s = state.settings;
  const [restaurantName, setRestaurantName] = useState(s.restaurantName);
  const [currencySymbol, setCurrencySymbol] = useState(s.currencySymbol);
  const [currencyCode, setCurrencyCode] = useState(s.currencyCode);
  const [expiryAlertDays, setExpiryAlertDays] = useState(String(s.expiryAlertDays));
  const [resetOpen, setResetOpen] = useState(false);
  const [saved, setSaved] = useState(false);

  const toggleTheme = () => {
    const next = s.theme === 'dark' ? 'light' : 'dark';
    setState(updateSettings({ theme: next }));
    pushToast('success', `Switched to ${next} mode.`);
  };

  const handleSave = () => {
    const days = parseInt(expiryAlertDays, 10);
    setState(
      updateSettings({
        restaurantName: restaurantName.trim() || 'RFIS',
        currencySymbol: currencySymbol.trim() || '₹',
        currencyCode: currencyCode.trim() || 'INR',
        expiryAlertDays: isNaN(days) || days < 0 ? 3 : days,
      }),
    );
    setSaved(true);
    pushToast('success', 'Settings saved.');
    setTimeout(() => setSaved(false), 2000);
  };

  const handleReset = () => {
    const fresh = resetState();
    setState(() => fresh);
    pushToast('success', 'Demo data restored. Application reset to original state.');
    setResetOpen(false);
  };

  return (
    <div>
      <PageHeader
        title="Settings"
        description="Customize appearance, restaurant details and data preferences."
      />

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink-900">Appearance</h2>
            <p className="text-xs text-ink-500">Theme preference is saved and applied across all pages</p>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-2 gap-3">
              <button
                onClick={() => s.theme !== 'light' && toggleTheme()}
                className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${
                  s.theme === 'light' ? 'border-brand-500 bg-brand-50' : 'border-line hover:bg-canvas'
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-warn-50 text-warn-600"><Sun size={18} /></span>
                <div className="text-left">
                  <p className="text-sm font-semibold text-ink-900">Light Mode</p>
                  <p className="text-xs text-ink-500">Bright, high-contrast</p>
                </div>
              </button>
              <button
                onClick={() => s.theme !== 'dark' && toggleTheme()}
                className={`flex items-center gap-3 rounded-xl border p-4 transition-colors ${
                  s.theme === 'dark' ? 'border-brand-500 bg-brand-50' : 'border-line hover:bg-canvas'
                }`}
              >
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-ink-900/10 text-ink-700"><Moon size={18} /></span>
                <div className="text-left">
                  <p className="text-sm font-semibold text-ink-900">Dark Mode</p>
                  <p className="text-xs text-ink-500">Easy on the eyes</p>
                </div>
              </button>
            </div>
          </div>
        </Card>

        <Card className="overflow-hidden">
          <div className="border-b border-line px-5 py-4">
            <h2 className="text-sm font-semibold text-ink-900">Restaurant Details</h2>
            <p className="text-xs text-ink-500">Shown in the sidebar and reports</p>
          </div>
          <div className="space-y-4 p-5">
            <Field label="Restaurant name" htmlFor="restaurantName">
              <div className="relative">
                <Store size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                <input
                  id="restaurantName"
                  className={`${inputClass} pl-9`}
                  value={restaurantName}
                  onChange={(e) => setRestaurantName(e.target.value)}
                  placeholder="RFIS"
                />
              </div>
            </Field>
            <div className="grid grid-cols-2 gap-4">
              <Field label="Currency symbol" htmlFor="currencySymbol">
                <div className="relative">
                  <Coins size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                  <input
                    id="currencySymbol"
                    className={`${inputClass} pl-9 tnum`}
                    value={currencySymbol}
                    onChange={(e) => setCurrencySymbol(e.target.value)}
                    placeholder="₹"
                  />
                </div>
              </Field>
              <Field label="Currency code" htmlFor="currencyCode">
                <input
                  id="currencyCode"
                  className={`${inputClass} tnum`}
                  value={currencyCode}
                  onChange={(e) => setCurrencyCode(e.target.value)}
                  placeholder="INR"
                />
              </Field>
            </div>
            <Field label="Expiry alert threshold (days)" htmlFor="expiryDays" hint="Ingredients expiring within this many days trigger near-expiry alerts">
              <div className="relative">
                <CalendarClock size={16} className="absolute left-3 top-1/2 -translate-y-1/2 text-ink-500" />
                <input
                  id="expiryDays"
                  type="number"
                  min="0"
                  step="1"
                  className={`${inputClass} pl-9 tnum`}
                  value={expiryAlertDays}
                  onChange={(e) => setExpiryAlertDays(e.target.value)}
                />
              </div>
            </Field>
            <Button onClick={handleSave}>
              <Save size={16} /> {saved ? 'Saved!' : 'Save Settings'}
            </Button>
          </div>
        </Card>

        <Card className="overflow-hidden lg:col-span-2">
          <div className="border-b border-line px-5 py-4">
            <h2 className="flex items-center gap-2 text-sm font-semibold text-ink-900">
              <Database size={16} className="text-ink-500" /> Data Management
            </h2>
            <p className="text-xs text-ink-500">All data is stored locally in your browser</p>
          </div>
          <div className="p-5">
            <div className="grid grid-cols-2 gap-4 sm:grid-cols-4">
              <DataStat label="Ingredients" value={`${state.ingredients.length}`} />
              <DataStat label="Transactions" value={`${state.transactions.length}`} />
              <DataStat label="Suppliers" value={`${state.suppliers.length}`} />
              <DataStat label="Purchase Orders" value={`${state.purchaseOrders.length}`} />
              <DataStat label="Waste Records" value={`${state.wasteRecords.length}`} />
              <DataStat label="Recipes" value={`${state.recipes.length}`} />
              <DataStat label="Activity Log" value={`${state.activityLog.length}`} />
              <DataStat label="Initialized" value={new Date(s.initializedAt).toLocaleDateString('en-IN')} />
            </div>
            <div className="mt-5 flex flex-col gap-3 border-t border-line pt-5 sm:flex-row sm:items-center sm:justify-between">
              <div>
                <p className="text-sm font-semibold text-ink-900">Reset Demo Data</p>
                <p className="text-xs text-ink-500">Restores original sample data and clears all history. This cannot be undone.</p>
              </div>
              <Button variant="danger" onClick={() => setResetOpen(true)}>
                <RotateCcw size={16} /> Reset Everything
              </Button>
            </div>
          </div>
        </Card>
      </div>

      <ConfirmDialog
        open={resetOpen}
        title="Reset all demo data?"
        description="This will restore the original sample ingredients and recipes, clear all transactions, waste records, suppliers, purchase orders and activity history, and recalculate expiry dates relative to today. This cannot be undone."
        confirmLabel="Reset everything"
        destructive
        onConfirm={handleReset}
        onCancel={() => setResetOpen(false)}
      />
    </div>
  );
}

function DataStat({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-lg border border-line bg-canvas/40 px-4 py-3">
      <p className="text-xs font-medium uppercase tracking-wide text-ink-500">{label}</p>
      <p className="tnum mt-0.5 text-base font-bold text-ink-900">{value}</p>
    </div>
  );
}
