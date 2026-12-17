import { useState } from 'react';
import { AppShell } from '@/components/app-shell';
import { EmptyState } from '@/components/empty-state';
import { useSession } from '@/data';
import { joinUrl, routes } from '@/routes';
import { useTheme } from '@/theme';
import { InviteDialog } from './components/invite-dialog';
import { InviteList } from './components/invite-list';
import { MemberList } from './components/member-list';
import { useFamily } from './hooks/useFamily';
import { copyInvite, expiryLabel, shareInvite, type ShareOutcome } from './lib/share';
import styles from './FamilyPage.module.css';

const FEEDBACK: Record<ShareOutcome, string | null> = {
  shared: null,
  copied: 'Link copiato: incollalo in un messaggio.',
  failed: 'Non riesco a copiare: seleziona il link e copialo a mano.',
};

/** Chi condivide i dati dell'account: il titolare invita e toglie, i membri possono uscire. */
export function FamilyPage() {
  const { theme, setTheme } = useTheme();
  const { mode, user, prepareHouseholdChange } = useSession();
  const family = useFamily(mode === 'cloud');
  const [open, setOpen] = useState<{ code: string; expiresAt: string } | null>(null);
  const [feedback, setFeedback] = useState<string | null>(null);
  const [confirmingRemove, setConfirmingRemove] = useState<string | null>(null);
  const [confirmingLeave, setConfirmingLeave] = useState(false);
  const [busy, setBusy] = useState(false);

  const handleInvite = async () => {
    setBusy(true);
    const invite = await family.invite();
    setBusy(false);
    if (invite) {
      setFeedback(null);
      setOpen({ code: invite.code, expiresAt: invite.expiresAt });
    }
  };

  const handleShare = async (code: string) => setFeedback(FEEDBACK[await shareInvite(code)]);
  const handleCopy = async (code: string) => setFeedback(FEEDBACK[await copyInvite(code)]);

  const handleRemove = async (id: string) => {
    if (confirmingRemove !== id) return setConfirmingRemove(id);
    setConfirmingRemove(null);
    await family.remove(id);
  };

  const handleLeave = async () => {
    if (!confirmingLeave) return setConfirmingLeave(true);
    setBusy(true);
    if (await family.leave()) {
      // si riparte da una famiglia nuova, vuota
      prepareHouseholdChange(null);
      window.location.assign(`${import.meta.env.BASE_URL.replace(/\/$/, '')}${routes.planning}`);
      return;
    }
    setBusy(false);
    setConfirmingLeave(false);
  };

  return (
    <AppShell theme={theme} onThemeChange={setTheme}>
      <div className={styles.head}>
        <h1>Famiglia</h1>
        <p className={styles.lead}>Chi fa parte della famiglia vede e modifica gli stessi dati: ricette, pianificazione e spesa.</p>
      </div>

      {mode !== 'cloud' ? (
        <EmptyState title="Serve un account">
          <p>Nella demo i dati restano su questo dispositivo. Accedi con un account per condividerli con la tua famiglia.</p>
        </EmptyState>
      ) : family.load.status === 'loading' ? (
        <p className="hint">Un momento…</p>
      ) : family.load.status === 'error' ? (
        <EmptyState
          title="Famiglia non disponibile"
          actions={
            <button type="button" className="btn btnPrimary" onClick={family.retry}>
              Riprova
            </button>
          }
        >
          <p>{navigator.onLine ? 'Non riesco a leggere la famiglia: riprova tra poco.' : 'Sei offline: per vedere la famiglia serve la connessione.'}</p>
        </EmptyState>
      ) : (
        <>
          {family.error && (
            <p className="error" role="alert">
              {family.error}
            </p>
          )}

          <section className={`card ${styles.section}`} aria-labelledby="members-title">
            <h2 id="members-title" className={styles.sectionTitle}>
              Membri
            </h2>
            <MemberList
              members={family.load.members.map((m) => ({
                id: m.userId,
                email: m.email,
                role: m.role === 'owner' ? 'Titolare' : 'Membro',
                isMe: m.isMe,
                removable: family.isOwner && !m.isMe,
              }))}
              confirming={confirmingRemove}
              onRemove={(id) => void handleRemove(id)}
              onCancelRemove={() => setConfirmingRemove(null)}
            />
          </section>

          {family.isOwner ? (
            <section className={`card ${styles.section}`} aria-labelledby="invites-title">
              <div className={styles.sectionHead}>
                <h2 id="invites-title" className={styles.sectionTitle}>
                  Inviti in attesa
                </h2>
                <button type="button" className="btn btnPrimary" onClick={() => void handleInvite()} disabled={busy}>
                  + Invita qualcuno
                </button>
              </div>
              {family.load.invites.length === 0 ? (
                <p className="hint">Nessun invito in attesa. Ogni invito vale una volta sola, per 7 giorni.</p>
              ) : (
                <InviteList
                  invites={family.load.invites.map((i) => ({ code: i.code, expiry: expiryLabel(i.expiresAt) }))}
                  onShare={(code) => void handleShare(code)}
                  onRevoke={(code) => void family.revoke(code)}
                />
              )}
              {!open && feedback && (
                <p className="hint" role="status">
                  {feedback}
                </p>
              )}
            </section>
          ) : (
            <section className={`card ${styles.section}`} aria-labelledby="leave-title">
              <h2 id="leave-title" className={styles.sectionTitle}>
                Esci dalla famiglia
              </h2>
              <p className="hint">
                Solo il titolare può invitare altre persone. Se esci, {user?.email ?? 'il tuo account'} riparte con una famiglia nuova, vuota: i dati condivisi restano agli
                altri.
              </p>
              <div className={styles.leaveActions}>
                <button type="button" className={`btn ${confirmingLeave ? 'btnDanger' : ''}`} onClick={() => void handleLeave()} disabled={busy}>
                  {confirmingLeave ? 'Sì, esci dalla famiglia' : 'Esci dalla famiglia'}
                </button>
                {confirmingLeave && (
                  <button type="button" className="btn" onClick={() => setConfirmingLeave(false)}>
                    Annulla
                  </button>
                )}
              </div>
            </section>
          )}
        </>
      )}

      {open && (
        <InviteDialog
          code={open.code}
          link={joinUrl(open.code)}
          expiry={expiryLabel(open.expiresAt)}
          feedback={feedback}
          onCopy={() => void handleCopy(open.code)}
          onShare={() => void handleShare(open.code)}
          onClose={() => {
            setOpen(null);
            setFeedback(null);
          }}
        />
      )}
    </AppShell>
  );
}
