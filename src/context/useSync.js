import { useContext } from 'react';
import { SyncContext } from './syncContext';

export function useSync() {
  const context = useContext(SyncContext);
  if (!context) throw new Error('useSync debe usarse dentro de SyncProvider.');
  return context;
}
