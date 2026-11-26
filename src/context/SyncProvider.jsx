import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { apiRequest } from '../api/client';
import { offlineQueue } from '../data/offlineQueue';
import { SyncContext } from './syncContext';
import { useAuth } from './useAuth';

export default function SyncProvider({ children }) {
  const { user } = useAuth();
  const [isOnline, setIsOnline] = useState(navigator.onLine);
  const [pendingSales, setPendingSales] = useState([]);
  const [isSyncing, setIsSyncing] = useState(false);
  const [syncMessage, setSyncMessage] = useState('');
  const syncInProgress = useRef(false);

  const markOffline = useCallback(() => setIsOnline(false), []);
  const markOnline = useCallback(() => setIsOnline(true), []);

  const refreshQueue = useCallback(async () => {
    if (!('indexedDB' in window)) return [];
    const queue = await offlineQueue.getAll();
    const userQueue = queue.filter((sale) => (
      sale.ownerUserId === user?.id && sale.ownerTenantId === user?.tenantId
    ));
    const sortedQueue = userQueue.sort((first, second) => first.createdAt.localeCompare(second.createdAt));
    setPendingSales(sortedQueue);
    return sortedQueue;
  }, [user?.id, user?.tenantId]);

  useEffect(() => {
    const handleOnline = () => {
      setIsOnline(true);
      window.dispatchEvent(new Event('venterapp:connectivity-restored'));
    };
    const handleOffline = () => setIsOnline(false);
    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);
    if (!user) {
      return () => {
        window.removeEventListener('online', handleOnline);
        window.removeEventListener('offline', handleOffline);
      };
    }
    offlineQueue.getAll()
      .then((queue) => {
        const userQueue = queue.filter((sale) => (
          sale.ownerUserId === user.id && sale.ownerTenantId === user.tenantId
        ));
        setPendingSales(userQueue.sort((first, second) => first.createdAt.localeCompare(second.createdAt)));
        if (userQueue.some((sale) => sale.status !== 'conflict' && sale.status !== 'invalid')) {
          window.dispatchEvent(new Event('venterapp:queue-ready'));
        }
      })
      .catch((error) => setSyncMessage(error.message));
    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, [refreshQueue, user]);

  const syncPendingSales = useCallback(async () => {
    if (!navigator.onLine || syncInProgress.current) return;
    syncInProgress.current = true;
    setIsSyncing(true);
    setSyncMessage('');
    try {
      const queue = (await offlineQueue.getAll()).filter((sale) => (
        sale.ownerUserId === user?.id && sale.ownerTenantId === user?.tenantId
      ));
      if (!queue.length) {
        setSyncMessage('Todo está sincronizado.');
        return;
      }

      const pending = queue.filter((sale) => sale.status !== 'conflict' && sale.status !== 'invalid');
      // The API caps each synchronization request at 50 operations.
      for (let index = 0; index < pending.length; index += 50) {
        const batch = pending.slice(index, index + 50);
        const response = await apiRequest('/sync/operations', {
          method: 'POST',
          body: {
            operations: batch.map(({ idempotencyKey, entityId, data }) => ({
              idempotencyKey,
              entityType: 'sale',
              operation: 'create',
              entityId,
              baseVersion: 0,
              data
            }))
          }
        });

        for (const result of response.data) {
          const item = batch.find((sale) => sale.entityId === result.entityId);
          if (!item) continue;
          if (result.status === 'applied') await offlineQueue.remove(item.idempotencyKey);
          else await offlineQueue.update({ ...item, status: result.status, message: result.message });
        }
      }
      const remaining = await refreshQueue();
      markOnline();
      const hasUnresolvedSales = remaining.some((sale) => sale.status === 'conflict' || sale.status === 'invalid');
      setSyncMessage(hasUnresolvedSales
        ? 'Algunas ventas no se aplicaron y necesitan revisión.'
        : 'Ventas pendientes sincronizadas correctamente.');
    } catch (error) {
      if (error.status === 0) setIsOnline(false);
      setSyncMessage(error.message);
    } finally {
      syncInProgress.current = false;
      setIsSyncing(false);
    }
  }, [markOnline, refreshQueue, user]);

  useEffect(() => {
    const synchronizeWhenReady = () => {
      syncPendingSales();
    };
    window.addEventListener('venterapp:connectivity-restored', synchronizeWhenReady);
    window.addEventListener('venterapp:queue-ready', synchronizeWhenReady);
    return () => {
      window.removeEventListener('venterapp:connectivity-restored', synchronizeWhenReady);
      window.removeEventListener('venterapp:queue-ready', synchronizeWhenReady);
    };
  }, [syncPendingSales]);

  const addOfflineSale = useCallback(async (sale) => {
    await offlineQueue.add({
      ...sale,
      ownerUserId: user.id,
      ownerTenantId: user.tenantId
    });
    await refreshQueue();
  }, [refreshQueue, user]);

  const removeOfflineSale = useCallback(async (idempotencyKey) => {
    await offlineQueue.remove(idempotencyKey);
    await refreshQueue();
  }, [refreshQueue]);

  const visiblePendingSales = useMemo(() => (
    user
      ? pendingSales.filter((sale) => sale.ownerUserId === user.id && sale.ownerTenantId === user.tenantId)
      : []
  ), [pendingSales, user]);

  const value = useMemo(() => ({
    isOnline,
    pendingSales: visiblePendingSales,
    isSyncing,
    syncMessage,
    syncPendingSales,
    addOfflineSale,
    removeOfflineSale,
    markOffline,
    markOnline,
    refreshQueue
  }), [isOnline, visiblePendingSales, isSyncing, syncMessage, syncPendingSales, addOfflineSale, removeOfflineSale, markOffline, markOnline, refreshQueue]);

  return <SyncContext.Provider value={value}>{children}</SyncContext.Provider>;
}
