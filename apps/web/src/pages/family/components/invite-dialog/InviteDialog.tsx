import { Dialog } from '@/components/dialog';
import styles from './InviteDialog.module.css';

export interface InviteDialogProps {
  code: string;
  link: string;
  expiry: string;
  /** Esito dell'ultima copia o condivisione, es. "Link copiato". */
  feedback: string | null;
  onCopy: () => void;
  onShare: () => void;
  onClose: () => void;
}

/** Il codice appena creato, da mandare a chi entra in famiglia. */
export function InviteDialog({ code, link, expiry, feedback, onCopy, onShare, onClose }: InviteDialogProps) {
  return (
    <Dialog
      title="Invita in famiglia"
      onClose={onClose}
      footer={
        <>
          <button type="button" className="btn" onClick={onClose}>
            Fatto
          </button>
          <button type="button" className="btn btnPrimary" onClick={onShare}>
            Condividi
          </button>
        </>
      }
    >
      <div className={styles.body}>
        <p>Manda questo link a chi vuoi in famiglia: vedrà e modificherà le stesse ricette, pianificazioni e liste della spesa.</p>
        <div className={styles.codeBox}>
          <span className={styles.label}>Codice</span>
          <code className={styles.code}>{code}</code>
          <span className="hint">Vale una volta sola, {expiry}.</span>
        </div>
        <div className={styles.linkRow}>
          <input className={`input ${styles.link}`} value={link} readOnly aria-label="Link dell’invito" onFocus={(event) => event.target.select()} />
          <button type="button" className="btn" onClick={onCopy}>
            Copia
          </button>
        </div>
        {feedback && (
          <p className="hint" role="status">
            {feedback}
          </p>
        )}
        <p className={styles.note}>Per entrare serve un account: la sua email deve essere abilitata da chi gestisce l’app.</p>
      </div>
    </Dialog>
  );
}
