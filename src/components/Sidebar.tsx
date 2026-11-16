import {
  LayoutDashboard,
  Carrot,
  CookingPot,
  Trash2,
  Truck,
  BarChart3,
  Settings as SettingsIcon,
  RotateCcw,
  ChefHat,
} from 'lucide-react';
import type { PageId } from '@/types';

interface SidebarProps {
  page: PageId;
  setPage: (p: PageId) => void;
  onReset: () => void;
  mobileOpen: boolean;
  onCloseMobile: () => void;
  restaurantName: string;
}

const NAV: { id: PageId; label: string; icon: React.ReactNode; desc: string }[] = [
  { id: 'dashboard', label: 'Dashboard', icon: <LayoutDashboard size={18} />, desc: 'Overview & alerts' },
  { id: 'ingredients', label: 'Ingredients & Stock', icon: <Carrot size={18} />, desc: 'Inventory management' },
  { id: 'recipes', label: 'Recipes & POS', icon: <CookingPot size={18} />, desc: 'Menu & sale simulator' },
  { id: 'waste', label: 'Waste & Spoilage', icon: <Trash2 size={18} />, desc: 'Loss tracking' },
  { id: 'suppliers', label: 'Suppliers & Purchases', icon: <Truck size={18} />, desc: 'Suppliers & POs' },
  { id: 'reports', label: 'Reports & Analytics', icon: <BarChart3 size={18} />, desc: 'Inventory & sales reports' },
  { id: 'settings', label: 'Settings', icon: <SettingsIcon size={18} />, desc: 'Theme & preferences' },
];

export function Sidebar({ page, setPage, onReset, mobileOpen, onCloseMobile, restaurantName }: SidebarProps) {
  return (
    <>
      {mobileOpen && (
        <div className="fixed inset-0 z-30 bg-ink-900/40 lg:hidden" onClick={onCloseMobile} />
      )}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-72 flex-col border-r border-line bg-panel transition-transform lg:static lg:translate-x-0 ${
          mobileOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center gap-3 border-b border-line px-5 py-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand-500 text-white shadow-sm">
            <ChefHat size={20} />
          </div>
          <div className="min-w-0">
            <p className="truncate text-sm font-bold tracking-tight text-ink-900">{restaurantName}</p>
            <p className="text-xs text-ink-500">Restaurant Inventory</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1 overflow-y-auto px-3 py-4 scrollbar-thin">
          {NAV.map((item) => {
            const active = page === item.id;
            return (
              <button
                key={item.id}
                onClick={() => {
                  setPage(item.id);
                  onCloseMobile();
                }}
                className={`group flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  active ? 'bg-brand-50 text-brand-700' : 'text-ink-700 hover:bg-canvas'
                }`}
              >
                <span className={active ? 'text-brand-600' : 'text-ink-500 group-hover:text-ink-900'}>
                  {item.icon}
                </span>
                <span className="flex-1">
                  <span className="block text-sm font-semibold leading-tight">{item.label}</span>
                  <span className={`block text-xs ${active ? 'text-brand-700/70' : 'text-ink-500'}`}>
                    {item.desc}
                  </span>
                </span>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-line p-3">
          <button
            onClick={onReset}
            className="flex w-full items-center gap-2 rounded-lg border border-line px-3 py-2.5 text-sm font-medium text-ink-700 transition-colors hover:border-bad-500/40 hover:bg-bad-50 hover:text-bad-700"
          >
            <RotateCcw size={16} />
            Reset Demo Data
          </button>
        </div>
      </aside>
    </>
  );
}
