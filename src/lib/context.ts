import { createContext, useContext } from 'react';
import type { AppState, ToastKind } from '@/types';

export interface Toast {
  id: string;
  kind: ToastKind;
  message: string;
}

export interface AppContextValue {
  state: AppState;
  setState: (updater: (prev: AppState) => AppState) => void;
  toasts: Toast[];
  pushToast: (kind: ToastKind, message: string) => void;
  dismissToast: (id: string) => void;
}

export const AppContext = createContext<AppContextValue | null>(null);

export function useApp(): AppContextValue {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp must be used within AppProvider');
  return ctx;
}
