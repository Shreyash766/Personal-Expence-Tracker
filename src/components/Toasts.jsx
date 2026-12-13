import { useEffect } from 'react';
import { useExpenses } from '../context/ExpenseContext.jsx';

function ToastItem({ toast, onDismiss }) {
  // Auto-dismiss after 4 seconds
  useEffect(() => {
    const timer = setTimeout(() => onDismiss(toast.id), 4000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div role="status" className="toast pointer-events-auto flex items-center gap-4 rounded-md bg-ink px-4 py-3 text-sm text-paper shadow-lg">
      <span>{toast.message}</span>
      {toast.action && (
        <button
          type="button"
          onClick={() => {
            toast.action.run();
            onDismiss(toast.id);
          }}
          className="font-semibold text-ochre hover:underline"
        >
          {toast.action.label}
        </button>
      )}
    </div>
  );
}

export default function Toasts() {
  const { toasts, dismissToast } = useExpenses();
  return (
    <div aria-live="polite" className="pointer-events-none fixed bottom-4 right-4 z-50 flex flex-col items-end gap-2">
      {toasts.map((t) => (
        <ToastItem key={t.id} toast={t} onDismiss={dismissToast} />
      ))}
    </div>
  );
}
