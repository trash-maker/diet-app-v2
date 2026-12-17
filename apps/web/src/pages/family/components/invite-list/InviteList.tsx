import styles from './InviteList.module.css';

export interface InviteListItem {
  code: string;
  /** Es. "scade il 24 dicembre". */
  expiry: string;
}

export interface InviteListProps {
  invites: InviteListItem[];
  onShare: (code: string) => void;
  onRevoke: (code: string) => void;
}

/** Inviti creati e non ancora usati. */
export function InviteList({ invites, onShare, onRevoke }: InviteListProps) {
  return (
    <ul className={styles.list}>
      {invites.map((invite) => (
        <li key={invite.code} className={styles.item}>
          <span className={styles.text}>
            <code className={styles.code}>{invite.code}</code>
            <span className={styles.expiry}>{invite.expiry}</span>
          </span>
          <span className={styles.actions}>
            <button type="button" className="btn" onClick={() => onShare(invite.code)}>
              Condividi
            </button>
            <button type="button" className="btn btnLink" onClick={() => onRevoke(invite.code)} aria-label={`Annulla l’invito ${invite.code}`}>
              Annulla
            </button>
          </span>
        </li>
      ))}
    </ul>
  );
}
