import { useState } from 'react';
import { Menu, Moon, Sun } from 'lucide-react';
import { AppProvider } from '@/components/AppProvider';
import { Sidebar } from '@/components/Sidebar';
import { DashboardPage } from '@/pages/DashboardPage';
import { IngredientsPage } from '@/pages/IngredientsPage';
import { RecipesPage } from '@/pages/RecipesPage';
import { WastePage } from '@/pages/WastePage';
import { SuppliersPage } from '@/pages/SuppliersPage';
import { ReportsPage } from '@/pages/ReportsPage';
import { SettingsPage } from '@/pages/SettingsPage';
import { ConfirmDialog } from '@/components/ConfirmDialog';
import { useApp } from '@/lib/context';
import { resetState } from '@/lib/storage';
import { updateSettings } from '@/lib/operations';
import type { PageId } from '@/types';

function Shell() {
  const { state, setState, pushToast } = useApp();
  const [page, setPage] = useState<PageId>('dashboard');
  const [mobileOpen, setMobileOpen] = useState(false);
  const [resetOpen, setResetOpen] = useState(false);

  const handleReset = () => {
    const fresh = resetState();
    setState(() => fresh);
    pushToast('success', 'Demo data restored. Application reset to original state.');
    setResetOpen(false);
    setPage('dashboard');
  };

  const toggleTheme = () => {
    const next = state.settings.theme === 'dark' ? 'light' : 'dark';
    setState(updateSettings({ theme: next }));
  };

  return (
    <div className="flex min-h-screen bg-canvas">
      <Sidebar
        page={page}
        setPage={setPage}
        onReset={() => setResetOpen(true)}
        mobileOpen={mobileOpen}
        onCloseMobile={() => setMobileOpen(false)}
        restaurantName={state.settings.restaurantName}
      />
      <div className="flex min-w-0 flex-1 flex-col">
        <header className="sticky top-0 z-20 flex items-center gap-3 border-b border-line bg-panel/90 px-4 py-3 backdrop-blur lg:px-8">
          <button
            onClick={() => setMobileOpen(true)}
            className="rounded-lg p-1.5 text-ink-700 hover:bg-canvas lg:hidden"
            aria-label="Open navigation"
          >
            <Menu size={20} />
          </button>
          <div className="flex-1" />
          <div className="hidden items-center gap-2 text-xs text-ink-500 sm:flex">
            <span className="h-2 w-2 rounded-full bg-good-500" />
            Live inventory · auto-saved locally
          </div>
          <button
            onClick={toggleTheme}
            className="rounded-lg border border-line p-1.5 text-ink-700 transition-colors hover:bg-canvas"
            aria-label="Toggle theme"
            title={state.settings.theme === 'dark' ? 'Switch to light mode' : 'Switch to dark mode'}
          >
            {state.settings.theme === 'dark' ? <Sun size={18} /> : <Moon size={18} />}
          </button>
        </header>
        <main className="flex-1 px-4 py-6 lg:px-8">
          <div className="mx-auto max-w-7xl">
            {page === 'dashboard' && <DashboardPage onNavigate={setPage} />}
            {page === 'ingredients' && <IngredientsPage />}
            {page === 'recipes' && <RecipesPage />}
            {page === 'waste' && <WastePage />}
            {page === 'suppliers' && <SuppliersPage />}
            {page === 'reports' && <ReportsPage />}
            {page === 'settings' && <SettingsPage />}
          </div>
        </main>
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

export default function App() {
  return (
    <AppProvider>
      <Shell />
    </AppProvider>
  );
}
