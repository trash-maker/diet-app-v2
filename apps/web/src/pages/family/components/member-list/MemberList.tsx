import styles from './MemberList.module.css';

export interface MemberListItem {
  id: string;
  email: string;
  /** "Titolare" o "Membro". */
  role: string;
  isMe: boolean;
  /** Mostra "Rimuovi" (solo il titolare, per gli altri). */
  removable: boolean;
}

export interface MemberListProps {
  members: MemberListItem[];
  /** Id del membro di cui si sta confermando la rimozione. */
  confirming: string | null;
  onRemove: (id: string) => void;
  onCancelRemove: () => void;
}

/** Chi fa parte della famiglia. */
export function MemberList({ members, confirming, onRemove, onCancelRemove }: MemberListProps) {
  return (
    <ul className={styles.list}>
      {members.map((m) => (
        <li key={m.id} className={styles.item}>
          <span className={styles.avatar} aria-hidden="true">
            {m.email.slice(0, 1).toUpperCase()}
          </span>
          <span className={styles.text}>
            <span className={styles.email}>
              {m.email}
              {m.isMe && <span className={styles.me}> (tu)</span>}
            </span>
            <span className={styles.role}>{m.role}</span>
          </span>
          {m.removable &&
            (confirming === m.id ? (
              <span className={styles.confirm}>
                <button type="button" className="btn btnDanger" onClick={() => onRemove(m.id)}>
                  Conferma
                </button>
                <button type="button" className="btn" onClick={onCancelRemove}>
                  Annulla
                </button>
              </span>
            ) : (
              <button type="button" className="btn btnLink" onClick={() => onRemove(m.id)} aria-label={`Rimuovi ${m.email}`}>
                Rimuovi
              </button>
            ))}
        </li>
      ))}
    </ul>
  );
}
