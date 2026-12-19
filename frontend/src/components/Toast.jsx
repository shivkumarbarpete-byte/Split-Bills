// Slide-in toast notification with status icon, dismiss button, and shrinking progress bar.
import { AlertCircle, CheckCircle2, X } from 'lucide-react';

export default function Toast({ toast, onClose }) {
  if (!toast) return null;
  const isError = toast.type === 'error';

  return (
    <div key={toast.id} className={`toast toast--${toast.type}`} role="status" aria-live="polite">
      {isError ? (
        <AlertCircle size={18} className="toast__icon--error" aria-hidden="true" />
      ) : (
        <CheckCircle2 size={18} className="toast__icon--success" aria-hidden="true" />
      )}
      <span className="toast__msg">{toast.message}</span>
      <button type="button" className="toast__close" onClick={onClose} aria-label="Dismiss notification">
        <X size={16} />
      </button>
      <span className="toast__progress" aria-hidden="true" />
    </div>
  );
}
