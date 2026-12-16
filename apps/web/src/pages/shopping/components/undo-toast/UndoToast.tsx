import { useEffect } from 'react';
import styles from './UndoToast.module.css';

export interface UndoToastProps {
  message: string;
  /** Dopo quanto sparisce da solo, in millisecondi. */
  duration?: number;
  onUndo: () => void;
  onDismiss: () => void;
}

/** Avviso in basso con "Annulla", per tornare indietro da un'eliminazione. Chi lo usa lo monta con una `key` per ogni avviso. */
export function UndoToast({ message, duration = 8000, onUndo, onDismiss }: UndoToastProps) {
  useEffect(() => {
    const timer = window.setTimeout(onDismiss, duration);
    return () => window.clearTimeout(timer);
    // Il timer parte una volta per avviso: `onDismiss` cambia a ogni render della pagina.
  }, [duration]);

  return (
    <div role="status" className={styles.toast}>
      <span className={styles.message}>{message}</span>
      <button type="button" className={styles.undo} onClick={onUndo}>
        Annulla
      </button>
    </div>
  );
}
