import { AlertCircle, CheckCircle2, Info, X } from 'lucide-react';

const alertIcons = {
  error: AlertCircle,
  success: CheckCircle2,
  info: Info
};

export default function Alert({ type = 'info', children, onClose, className = '' }) {
  const Icon = alertIcons[type] || Info;
  return (
    <div className={`alert alert--${type} ${className}`} role={type === 'error' ? 'alert' : 'status'}>
      <Icon size={18} aria-hidden="true" />
      <div>{children}</div>
      {onClose && (
        <button className="icon-button alert__close" type="button" onClick={onClose} aria-label="Cerrar aviso">
          <X size={16} />
        </button>
      )}
    </div>
  );
}
