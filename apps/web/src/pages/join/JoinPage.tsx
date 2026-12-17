import { useEffect, useState, useSyncExternalStore, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import { isEmptyAppData } from '@diet-app/nutrition';
import {
  familyProblem,
  fetchInviteInfo,
  getPendingJoinCode,
  joinHousehold,
  normalizeInviteCode,
  setPendingJoinCode,
  useSession,
  type InviteInfo,
} from '@/data';
import { describeData } from '@/lib/data-summary';
import { routes } from '@/routes';
import { useTheme } from '@/theme';
import styles from './JoinPage.module.css';

const CODE = /^[A-Z0-9]{3}-[A-Z0-9]{4}$/;
const noop = () => () => {};
const planningHref = () => `${import.meta.env.BASE_URL.replace(/\/$/, '')}${routes.planning}`;

type Result = { code: string; info: InviteInfo } | { code: string; error: true };

const STATUS_TEXT: Record<Exclude<InviteInfo['status'], 'ok'>, string> = {
  unknown: 'Questo codice non esiste: controlla di averlo scritto bene.',
  expired: 'Questo invito è scaduto: chiedine uno nuovo a chi te l’ha mandato.',
  used: 'Questo invito è già stato usato o annullato: chiedine uno nuovo.',
  already_member: 'Fai già parte di questa famiglia.',
  owner_with_members:
    'Sei titolare di una famiglia con altri membri: per entrare in un’altra, prima toglili dalla pagina Famiglia (o lascia che restino tra loro con un altro titolare).',
};

function joinErrorMessage(error: unknown): string {
  if (!navigator.onLine) return 'Sei offline: per unirti serve la connessione.';
  const problem = familyProblem(error);
  return problem in STATUS_TEXT ? STATUS_TEXT[problem as keyof typeof STATUS_TEXT] : 'Non sono riuscito a unirti alla famiglia: riprova tra poco.';
}

/** Ingresso in una famiglia con il codice d'invito (dal link `/unisciti#K7P-3QMX` o scritto a mano). */
export function JoinPage() {
  useTheme();
  const { mode, loading, cloudEnabled, user, cloud, prepareHouseholdChange } = useSession();
  const [code, setCode] = useState(() => normalizeInviteCode(window.location.hash.slice(1)) || getPendingJoinCode() || '');
  const [typed, setTyped] = useState('');
  const [typedError, setTypedError] = useState<string | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [joining, setJoining] = useState(false);
  const [joinError, setJoinError] = useState<string | null>(null);
  const data = useSyncExternalStore(cloud?.subscribe ?? noop, () => cloud?.getData() ?? null, () => null);
  const signedIn = mode === 'cloud';
  const validCode = CODE.test(code);

  // Il codice resta da parte finché serve: dopo l'accesso col link via email si torna qui.
  useEffect(() => {
    if (validCode) setPendingJoinCode(code);
  }, [code, validCode]);

  useEffect(() => {
    if (!signedIn || !validCode) return;
    let active = true;
    fetchInviteInfo(code).then(
      (info) => active && setResult({ code, info }),
      () => active && setResult({ code, error: true }),
    );
    return () => {
      active = false;
    };
  }, [signedIn, validCode, code]);

  const current = result?.code === code ? result : null;

  const handleCode = (event: FormEvent) => {
    event.preventDefault();
    const next = normalizeInviteCode(typed);
    if (!CODE.test(next)) return setTypedError('Il codice è di 7 caratteri, come K7P-3QMX.');
    setTypedError(null);
    setJoinError(null);
    setCode(next);
  };

  const changeCode = () => {
    setPendingJoinCode(null);
    setCode('');
    setTyped('');
    setJoinError(null);
  };

  const stay = () => setPendingJoinCode(null);

  const join = async () => {
    setJoining(true);
    setJoinError(null);
    const carry = data && !isEmptyAppData(data) ? data : null;
    try {
      await joinHousehold(code);
    } catch (error) {
      setJoinError(joinErrorMessage(error));
      setJoining(false);
      return;
    }
    setPendingJoinCode(null);
    prepareHouseholdChange(carry);
    window.location.assign(planningHref());
  };

  const summary = data ? describeData(data) : '';

  return (
    <main className={styles.page}>
      <div className={`card ${styles.card}`}>
        <Link to={routes.home} className={styles.back}>
          ← Diet App
        </Link>
        <h1 className={styles.title}>Unisciti alla famiglia</h1>

        {!cloudEnabled ? (
          <p>Le famiglie non sono disponibili in questa versione dell’app.</p>
        ) : loading ? (
          <p className="hint">Un momento…</p>
        ) : !validCode ? (
          <form className={styles.form} onSubmit={handleCode} noValidate>
            <p className={styles.lead}>Scrivi il codice che ti hanno mandato.</p>
            <label className="field">
              <span>Codice d’invito</span>
              <input
                className={`input ${styles.codeInput}`}
                value={typed}
                onChange={(event) => setTyped(event.target.value)}
                placeholder="K7P-3QMX"
                autoCapitalize="characters"
                autoComplete="off"
                aria-invalid={Boolean(typedError)}
                aria-describedby={typedError ? 'join-code-error' : undefined}
              />
            </label>
            {typedError && (
              <p id="join-code-error" className="error" role="alert">
                {typedError}
              </p>
            )}
            <button type="submit" className="btn btnPrimary">
              Continua
            </button>
          </form>
        ) : !signedIn ? (
          <div className={styles.form}>
            <p className={styles.lead}>
              Hai un invito (codice <strong>{code}</strong>). Per entrare nella famiglia serve un account: accedi e torni qui.
            </p>
            <Link to={routes.login} className="btn btnPrimary">
              Accedi
            </Link>
            <p className="hint">Usa l’indirizzo email che hai comunicato a chi ti ha invitato.</p>
          </div>
        ) : !current ? (
          <p className="hint">Controllo l’invito…</p>
        ) : 'error' in current ? (
          <div className={styles.form}>
            <p className="error" role="alert">
              {navigator.onLine ? 'Non riesco a controllare l’invito: riprova tra poco.' : 'Sei offline: per unirti serve la connessione.'}
            </p>
            <button type="button" className="btn" onClick={() => setResult(null)}>
              Riprova
            </button>
          </div>
        ) : current.info.status !== 'ok' ? (
          <div className={styles.form}>
            <p role="alert">{STATUS_TEXT[current.info.status]}</p>
            {current.info.status === 'already_member' ? (
              <Link to={routes.planning} className="btn btnPrimary" onClick={stay}>
                Vai alla pianificazione
              </Link>
            ) : (
              <button type="button" className="btn" onClick={changeCode}>
                Usa un altro codice
              </button>
            )}
          </div>
        ) : (
          <div className={styles.form}>
            <p className={styles.lead}>
              Entri nella famiglia di <strong>{current.info.ownerEmail ?? 'chi ti ha invitato'}</strong>: vedrete e modificherete gli stessi dati.
            </p>
            <p className="hint">Entri come {user?.email}.</p>
            {summary && (
              <p className={styles.carry}>
                Porti con te quello che hai già nel tuo account ({summary}): lo aggiungiamo alla famiglia senza toccare quello che c’è già.
              </p>
            )}
            {joinError && (
              <p className="error" role="alert">
                {joinError}
              </p>
            )}
            <button type="button" className="btn btnPrimary" onClick={() => void join()} disabled={joining}>
              {joining ? 'Un momento…' : 'Unisciti alla famiglia'}
            </button>
            <Link to={routes.planning} className="btn" onClick={stay}>
              No, resto nella mia
            </Link>
          </div>
        )}
      </div>
    </main>
  );
}
