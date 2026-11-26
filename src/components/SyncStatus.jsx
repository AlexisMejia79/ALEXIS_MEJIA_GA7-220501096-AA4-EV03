import { Cloud, CloudOff, RefreshCw, Wifi, WifiOff } from 'lucide-react';
import { useSync } from '../context/useSync';
import Alert from './Alert';

export default function SyncStatus() {
  const { isOnline, pendingSales, isSyncing, syncMessage, syncPendingSales } = useSync();
  const unresolvedCount = pendingSales.length;

  return (
    <div className="sync-status">
      <div className={`sync-status__line ${isOnline ? 'is-online' : 'is-offline'}`}>
        {isOnline ? <Wifi size={16} /> : <WifiOff size={16} />}
        <span>{isOnline ? 'Con conexión' : 'Sin conexión'}</span>
        {unresolvedCount > 0 && (
          <span className="sync-status__count">{unresolvedCount} pendiente{unresolvedCount !== 1 ? 's' : ''}</span>
        )}
        {unresolvedCount > 0 && navigator.onLine && (
          <button className="sync-button" type="button" onClick={syncPendingSales} disabled={isSyncing}>
            {isSyncing ? <RefreshCw className="spin" size={14} /> : <Cloud size={14} />}
            {isSyncing ? 'Sincronizando' : isOnline ? 'Sincronizar' : 'Reintentar'}
          </button>
        )}
        {!isOnline && <CloudOff size={15} className="sync-status__cloud" />}
      </div>
      {syncMessage && (
        <Alert
          type={syncMessage.includes('revisión') ? 'info' : syncMessage.includes('sincronizadas') ? 'success' : 'error'}
          className="sync-status__message"
        >
          {syncMessage}
        </Alert>
      )}
      {pendingSales.some((sale) => sale.status === 'conflict' || sale.status === 'invalid') && (
        <p className="sync-status__warning">
          Algunas ventas requieren revisión: {pendingSales.filter((sale) => sale.status === 'conflict' || sale.status === 'invalid').length}.
        </p>
      )}
    </div>
  );
}
