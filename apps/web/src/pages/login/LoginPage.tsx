import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { getPendingJoinCode, loginLinkProblem, sendLoginLink, useSession } from '@/data';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import styles from './LoginPage.module.css';

type Step = { kind: 'form'; error?: string } | { kind: 'sending' } | { kind: 'sent'; email: string };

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

/** Accesso con un link via email; il link riporta qui e l'app apre la pianificazione. */
export function LoginPage() {
  useTheme();
  const { mode, loading, cloudEnabled } = useSession();
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'form' });
  // Errori restituiti dal link (scaduto o già usato) arrivano nell'indirizzo.
  const linkError = new URLSearchParams(window.location.hash.slice(1)).get('error_description');

  // Chi aveva aperto un invito prima di accedere torna a unirsi alla famiglia.
  if (mode === 'cloud') return <Navigate to={getPendingJoinCode() ? routes.join : routes.planning} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    const value = email.trim();
    if (!EMAIL.test(value)) return setStep({ kind: 'form', error: 'Scrivi un indirizzo email valido.' });
    setStep({ kind: 'sending' });
    try {
      await sendLoginLink(value);
      setStep({ kind: 'sent', email: value });
    } catch (error) {
      setStep({ kind: 'form', error: sendErrorMessage(error) });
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
            <p className={styles.lead}>Con un account i tuoi dati si salvano online e li ritrovi su tutti i dispositivi, anche senza connessione.</p>
            {linkError && (
              <p className="error" role="alert">
                Il link non è più valido: chiedine uno nuovo.
              </p>
            )}
            <label className="field">
              <span>Email</span>
              <input
                className="input"
                type="email"
                autoComplete="email"
                inputMode="email"
                value={email}
                onChange={(event) => setEmail(event.target.value)}
                aria-invalid={step.kind === 'form' && Boolean(step.error)}
                aria-describedby={step.kind === 'form' && step.error ? 'login-error' : undefined}
              />
            </label>
            {step.kind === 'form' && step.error && (
              <p id="login-error" className="error" role="alert">
                {step.error}
              </p>
            )}
            <button type="submit" className="btn btnPrimary" disabled={step.kind === 'sending'}>
              {step.kind === 'sending' ? 'Invio in corso…' : 'Mandami il link di accesso'}
            </button>
            <p className="hint">Niente password: ti arriva un link via email.</p>
          </form>
        )}
      </div>
    </main>
  );
}
