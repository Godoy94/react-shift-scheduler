import { useContext } from 'react';
import { AppContext, type AppState } from '../state/app-context';

export function useApp(): AppState {
  const ctx = useContext(AppContext);
  if (!ctx) throw new Error('useApp deve ser usado dentro de AppProvider');
  return ctx;
}
