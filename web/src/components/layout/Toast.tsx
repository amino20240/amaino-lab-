import { useEffect } from 'react';
import { RotateCcw } from 'lucide-react';
import { useAppStore } from '@/stores/useAppStore';

export function Toast() {
  const message = useAppStore((s) => s.toastMessage);
  const clearToast = useAppStore((s) => s.clearToast);
  const undoToast = useAppStore((s) => s.undoToast);
  const clearUndoToast = useAppStore((s) => s.clearUndoToast);

  useEffect(() => {
    if (!message) return;
    const timer = window.setTimeout(clearToast, 2600);
    return () => window.clearTimeout(timer);
  }, [message, clearToast]);

  useEffect(() => {
    if (!undoToast) return;
    const timer = window.setTimeout(clearUndoToast, 5000);
    return () => window.clearTimeout(timer);
  }, [undoToast, clearUndoToast]);

  return (
    <>
      {undoToast && (
        <div className="undo-toast" role="status">
          <span>{undoToast.message}</span>
          <button
            type="button"
            className="btn btn-sm"
            style={{ minHeight: 32, padding: '4px 10px' }}
            onClick={() => undoToast.onUndo()}
          >
            <RotateCcw size={13} />
            <span>{undoToast.undoLabel}</span>
          </button>
        </div>
      )}
      {!undoToast && message && <div className="toast">{message}</div>}
    </>
  );
}
