import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { PasswordField } from '@/components/password-field';
import { getPendingJoinCode, loginLinkProblem, passwordLoginProblem, sendLoginLink, signInWithPassword, useSession } from '@/data';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import styles from './LoginPage.module.css';

/** Campi da segnare quando qualcosa non va; nessuno se il problema non è in quello che si è scritto. */
type FormError = { text: string; fields: ('email' | 'password')[] };

type Step = { kind: 'form'; error?: FormError } | { kind: 'signingIn' } | { kind: 'sending' } | { kind: 'sent'; email: string };

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/** Messaggio per chi usa l'app: mai il testo tecnico (in inglese) di Supabase. */
function sendErrorMessage(error: unknown): string {
  if (!navigator.onLine) return 'Sei offline: per accedere serve la connessione.';
  switch (loginLinkProblem(error)) {
    case 'notAllowed':
      return 'Questo indirizzo non è abilitato: chiedi un invito a chi gestisce l’app.';
    case 'rateLimited':
      return 'Troppe richieste in poco tempo: aspetta qualche minuto e riprova.';
    case 'other':
      return 'Invio non riuscito: riprova tra poco.';
  }
}

function signInError(error: unknown): FormError {
  if (!navigator.onLine) return { text: 'Sei offline: per accedere serve la connessione.', fields: [] };
  switch (passwordLoginProblem(error)) {
    case 'invalid':
      return { text: 'Email o password non corrette. Se non hai ancora una password, o l’hai dimenticata, entra con il link.', fields: ['email', 'password'] };
    case 'rateLimited':
      return { text: 'Troppi tentativi in poco tempo: aspetta qualche minuto e riprova.', fields: [] };
    case 'other':
      return { text: 'Accesso non riuscito: riprova tra poco.', fields: [] };
  }
}

/**
 * Accesso con email e password, oppure con un link via email (la prima volta, o se la password
 * è stata dimenticata). Il link riporta qui e l'app apre la pianificazione.
 */
export function LoginPage() {
  useTheme();
  const { mode, loading, cloudEnabled } = useSession();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'form' });
  // Errori restituiti dal link (scaduto o già usato) arrivano nell'indirizzo.
  const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_description');

  // Chi aveva aperto un invito prima di accedere torna a unirsi alla famiglia.
  if (mode === 'cloud') return <Navigate to={getPendingJoinCode() ? routes.join : routes.planning} replace />;

  const busy = step.kind === 'signingIn' || step.kind === 'sending';
  const formError = step.kind === 'form' ? step.error : undefined;

  /** L'indirizzo scritto, o `null` (con l'errore mostrato) se non è valido. */
  const validEmail = (): string | null => {
    const value = email.trim();
    if (EMAIL.test(value)) return value;
    setStep({ kind: 'form', error: { text: 'Scrivi un indirizzo email valido.', fields: ['email'] } });
    return null;
  };

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const value = validEmail();
    if (!value) return;
    if (!password) return setStep({ kind: 'form', error: { text: 'Scrivi la password, oppure fatti mandare il link.', fields: ['password'] } });
    setStep({ kind: 'signingIn' });
    try {
      // Riuscito l'accesso, cambia la modalità e la pagina passa da sola alla pianificazione.
      await signInWithPassword(value, password);
    } catch (error) {
      setStep({ kind: 'form', error: signInError(error) });
    }
  };

  const handleSendLink = async () => {
    const value = validEmail();
    if (!value) return;
    setStep({ kind: 'sending' });
    try {
      await sendLoginLink(value);
      setStep({ kind: 'sent', email: value });
    } catch (error) {
      setStep({ kind: 'form', error: { text: sendErrorMessage(error), fields: [] } });
    }
  };

  return (
    <main className={styles.page}>
      <div className={`card ${styles.card}`}>
        <Link to={routes.home} className={styles.back}>
          ← Diet App
        </Link>
        <h1 className={styles.title}>Accedi</h1>

        {!cloudEnabled ? (
          <p>L’accesso con account non è disponibile in questa versione. Puoi comunque provare l’app nella demo.</p>
        ) : loading ? (
          <p className="hint">Un momento…</p>
        ) : step.kind === 'sent' ? (
          <div className={styles.sent} role="status">
            <p>
              Ti abbiamo mandato un link a <strong>{step.email}</strong>.
            </p>
            <p className="hint">Aprilo su questo dispositivo: entrerai direttamente nella tua pianificazione. Non lo trovi? Guarda nella posta indesiderata.</p>
            <button type="button" className={`btn btnLink ${styles.again}`} onClick={() => setStep({ kind: 'form' })}>
              Usa un altro indirizzo
            </button>
          </div>
        ) : (
          <form className={styles.form} onSubmit={handleSubmit} noValidate>
            <p className={styles.lead}>Con un account i tuoi dati si salvano online e li ritrovi su tutti i dispositivi.</p>
            {linkError && (
              <p className="error" role="alert">
                Il link non è più valido: fattene mandare uno nuovo.
              </p>
            )}
            <label className="field">
              <span>Email</span>
              <input
                className="input"
                type="email"
                name="username"
                autoComplete="username"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={formError?.fields.includes('email') ?? false}
                aria-describedby={formError ? 'login-error' : undefined}
              />
            </label>
            <PasswordField
              id="login-password"
              label="Password"
              autoComplete="current-password"
              value={password}
              onChange={setPassword}
              invalid={formError?.fields.includes('password') ?? false}
              describedBy={formError ? 'login-error' : undefined}
            />
            {formError && (
              <p id="login-error" className={`error ${styles.error}`} role="alert">
                {formError.text}
              </p>
            )}
            <button type="submit" className="btn btnPrimary" disabled={busy}>
              {step.kind === 'signingIn' ? 'Accesso in corso…' : 'Accedi'}
            </button>
            <p className={styles.or}>oppure</p>
            <button type="button" className="btn" disabled={busy} onClick={() => void handleSendLink()}>
              {step.kind === 'sending' ? 'Invio in corso…' : 'Mandami un link via email'}
            </button>
            <p className="hint">Per il primo accesso, o se hai dimenticato la password.</p>
          </form>
        )}
      </div>
    </main>
  );
}
