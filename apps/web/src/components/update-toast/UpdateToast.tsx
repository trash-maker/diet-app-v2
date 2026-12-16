import styles from './UpdateToast.module.css';

export interface UpdateToastProps {
  message: string;
  /** Testo e azione del pulsante principale, se c'è (es. "Aggiorna"). */
  actionLabel?: string;
  onAction?: () => void;
  onClose: () => void;
}

/** Avviso in basso, sopra il contenuto: nuova versione disponibile o app pronta offline. */
export function UpdateToast({ message, actionLabel, onAction, onClose }: UpdateToastProps) {
  return (
    <div className={styles.toast} role="status">
      <p className={styles.message}>{message}</p>
      <div className={styles.actions}>
        {actionLabel && onAction && (
          <button type="button" className="btn btnPrimary" onClick={onAction}>
            {actionLabel}
          </button>
        )}
        <button type="button" className="btn" onClick={onClose}>
          {actionLabel ? 'Più tardi' : 'Ok'}
        </button>
      </div>
    </div>
  );
}
