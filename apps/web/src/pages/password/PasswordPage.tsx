import { useState, type FormEvent } from 'react';
import { Link, Navigate } from 'react-router-dom';
import { PasswordField } from '@/components/password-field';
import { closePasswordHint, setPassword, setPasswordProblem, useSession } from '@/data';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import styles from './PasswordPage.module.css';

const MIN_LENGTH = 10;

type Step = { kind: 'form'; error?: string } | { kind: 'saving' } | { kind: 'saved' };

/** Messaggio per chi usa l'app: mai il testo tecnico (in inglese) di Supabase. */
function saveErrorMessage(error: unknown): string {
  if (!navigator.onLine) return 'Sei offline: per salvare la password serve la connessione.';
  switch (setPasswordProblem(error)) {
    case 'weak':
      return 'Questa password è troppo facile da indovinare: scegline una più lunga o più varia.';
    case 'loginAgain':
      return 'Per sicurezza serve un accesso recente: esci, rientra con il link via email e riprova.';
    case 'rateLimited':
      return 'Troppe richieste in poco tempo: aspetta qualche minuto e riprova.';
    case 'other':
      return 'Password non salvata: riprova tra poco.';
  }
}

/** Imposta o cambia la password dell'account con cui si è collegati. */
export function PasswordPage() {
  useTheme();
  const { mode, loading, user } = useSession();
  const [value, setValue] = useState('');
  const [step, setStep] = useState<Step>({ kind: 'form' });

  if (loading) return null;
  if (mode !== 'cloud' || !user) return <Navigate to={routes.login} replace />;

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault();
    if (value.length < MIN_LENGTH) return setStep({ kind: 'form', error: `La password deve avere almeno ${MIN_LENGTH} caratteri.` });
    setStep({ kind: 'saving' });
    try {
      await setPassword(value);
      closePasswordHint(user.id);
      setStep({ kind: 'saved' });
    } catch (error) {
      setStep({ kind: 'form', error: saveErrorMessage(error) });
    }
  };

  const error = step.kind === 'form' ? step.error : undefined;

  return (
    <main className={styles.page}>
      <div className={`card ${styles.card}`}>
        {step.kind === 'saved' ? (
          <>
            <h1 className={styles.title}>Password salvata</h1>
            <p role="status">
              Dalla prossima volta accedi con <strong>{user.email}</strong> e la password.
            </p>
            <Link to={routes.planning} className="btn btnPrimary">
              Vai alla pianificazione
            </Link>
          </>
        ) : (
          <>
            <Link to={routes.planning} className={styles.back}>
              ← Pianificazione
            </Link>
            <h1 className={styles.title}>Imposta una password</h1>
            <p className={styles.lead}>Accedi subito, senza aspettare il link via email. Il link continua comunque a funzionare.</p>
            <form className={styles.form} onSubmit={(event) => void handleSubmit(event)} noValidate>
              {/* L'email è nel modulo perché il gestore delle password salvi la coppia giusta. */}
              <label className="field">
                <span>Email</span>
                <input className={`input ${styles.email}`} type="email" name="username" autoComplete="username" value={user.email} readOnly />
              </label>
              <PasswordField
                id="new-password"
                label="Nuova password"
                autoComplete="new-password"
                value={value}
                onChange={setValue}
                invalid={Boolean(error)}
                describedBy={error ? 'password-error' : 'password-rule'}
              />
              {error ? (
                <p id="password-error" className="error" role="alert">
                  {error}
                </p>
              ) : (
                <p id="password-rule" className="hint">
                  Almeno {MIN_LENGTH} caratteri. Se il dispositivo te ne propone una, accettala: la ricorda lui.
                </p>
              )}
              <button type="submit" className="btn btnPrimary" disabled={step.kind === 'saving'}>
                {step.kind === 'saving' ? 'Salvataggio…' : 'Salva password'}
              </button>
            </form>
          </>
        )}
      </div>
    </main>
  );
}
