# Diet App

Webapp React (Vite + TypeScript strict) in un monorepo npm workspaces + Turborepo.

## Comandi

```bash
npm install          # installa le dipendenze e l'hook commitlint (husky)
npm run dev          # avvia la webapp su http://localhost:5173
npm run typecheck    # TypeScript su tutti i workspace
npm test             # test Vitest dei pacchetti
npm run build        # build di produzione in apps/web/dist
npm run release      # bump di versione, CHANGELOG.md e tag (Conventional Commits)
```

Richiede Node.js 20.19 o successivo.

## Struttura

```
.
├── apps/
│   └── web/                     # webapp React (Vite)
│       ├── public/icons/        # icone della PWA (anche maskable e Apple)
│       └── src/
│           ├── main.tsx         # monta <App />, importa styles/global.css
│           ├── App.tsx          # solo routing
│           ├── routes.ts        # percorsi delle pagine
│           ├── styles/global.css# token colore chiaro/scuro con light-dark()
│           ├── theme/           # tema chiaro/scuro (hook + persistenza)
│           ├── data/            # modalità (demo/account), sorgenti dati e hook useAppData
│           │   └── cloud/       # Supabase: accesso, sorgente sincronizzata, adattatore REST
│           ├── pwa/             # service worker: avviso di nuova versione e di uso offline
│           ├── lib/             # funzioni pure condivise (date in italiano, schede delle viste)
│           ├── hooks/           # hook condivisi da più pagine
│           ├── components/      # componenti dumb condivisi
│           └── pages/<pagina>/  # <Nome>Page.tsx + components/, hooks/, lib/ della pagina
├── packages/
│   ├── tsconfig/                # configurazioni TypeScript condivise
│   └── nutrition/               # dominio in TypeScript puro + test: partecipanti, ricette,
│                                # pasti per persona, lista della spesa, lettura dei dati salvati
│   └── sync/                    # motore di sincronizzazione in TypeScript puro + test: righe,
│                                # coda delle modifiche, invio e scaricamento incrementale
├── supabase/migrations/         # schema SQL diet_app: tabelle, revisioni, regole RLS, prima famiglia
└── .github/workflows/
    ├── ci.yml                   # typecheck, test, build e commitlint
    ├── release.yml              # release GitHub al push di un tag vX.Y.Z
    └── deploy.yml               # pubblicazione su GitHub Pages
```

## Dati

L'app ha due modalità, scelte dalla landing:

- **Demo** ("Prova la demo"): parte con tre persone e tredici ricette d'esempio; i dati restano nel browser.
- **Account** ("Accedi"): accesso con password o con un link via email; i dati sono di una *famiglia* su Supabase e
  restano anche sul dispositivo, così l'app funziona offline o con rete scarsa e si sincronizza
  in background. Compare solo se il build ha le variabili di Supabase (vedi sotto).

Senza una modalità scelta, le pagine dell'app rimandano alla landing.

| Chiave `localStorage` | Contenuto |
|---|---|
| `diet-app:mode` | modalità scelta (`demo`) |
| `diet-app:demo:data` | dati della demo: un unico JSON con `version: 1` |
| `diet-app:theme` | tema chiaro o scuro, se scelto |
| `diet-app:cloud:<utente>` | account: copia locale delle righe, coda delle modifiche da inviare, revisioni scaricate |
| `diet-app:password-hint:<utente>` | suggerimento di impostare una password: `show` dopo un accesso con il link, `done` se chiuso |
| `diet-app:demo-import:<utente>` | `dismissed` se l'utente ha rifiutato di portare la demo nell'account |
| `sb-<progetto>-auth-token` | account: sessione di Supabase |

I dati salvati sotto la vecchia chiave `diet-app:data` vengono spostati nella demo al primo avvio.
Le pagine leggono i dati con `useAppData`, che li prende dalla `DataSource` della modalità attiva
(`apps/web/src/data/`): `createLocalDataSource` per la demo, `createCloudDataSource` per l'account.

### Sincronizzazione con Supabase

Ogni modifica si applica subito in locale; `@diet-app/sync` confronta i dati prima e dopo e mette in
coda solo le righe cambiate (una riga per partecipante, ricetta, pasto di un giorno, prodotto spuntato,
prodotto aggiunto a mano alla spesa).
La coda parte poco dopo ogni modifica, all'avvio, al ritorno online, quando l'app torna in primo piano
e ogni minuto; se una richiesta fallisce (timeout di 10 secondi) riprova con attese crescenti.
Poi si scaricano solo le righe con revisione (`rev`) più alta dell'ultima vista; all'avvio si riscarica
tutto. Le cancellazioni sono righe con `deleted = true`. In caso di conflitto vince l'ultima scrittura
arrivata al database, riga per riga; una modifica locale ancora in coda non viene sovrascritta.
Uscendo dall'account si cancella la copia locale (con un avviso se ci sono modifiche non inviate).

**Dalla demo all'account.** Se sul dispositivo c'è una demo con dei dati, dopo il primo accesso (e la
prima sincronizzazione riuscita) l'app propone di aggiungerli all'account. `mergeAppData` li unisce senza
toccare nulla di esistente: persone e ricette entrano con nuovi id, i pasti solo nei momenti ancora
vuoti. Accettando, la demo si svuota; rifiutando, l'invito non torna più per quell'utente.

### Accesso e password

La prima volta si entra con il link via email; poi, dalla voce **Password** nella barra dell'account (o
dal suggerimento che compare dopo l'accesso con il link), si imposta una password di almeno 10 caratteri.
Chi la dimentica rientra con il link e ne sceglie un'altra: non c'è una procedura a parte. L'app non salva
mai la password e non crea account con essa: chi può entrare lo decide sempre Supabase.
La password serve anche dove il link non arriva, come nelle app installate su iPhone (il link si apre
in Safari, che ha un archivio separato).

### Famiglia e inviti

Un account appartiene a una sola famiglia, che condivide tutti i dati. Chi accede per la prima volta
ne diventa **titolare**. Dalla pagina **Famiglia** (link nella barra dell'account):

- solo il titolare crea inviti, li annulla e toglie i membri. Un invito è un codice come `K7P-3QMX`
  (link `…/unisciti#K7P-3QMX`), vale 7 giorni e una volta sola;
- chi apre il link (o scrive il codice in **Unisciti**) vede di chi è la famiglia ed entra come
  **membro**. Se non ha ancora fatto l'accesso, il codice resta da parte e dopo il link via email l'app
  torna lì. I dati che aveva nel suo account vengono aggiunti alla famiglia con `mergeAppData`, senza
  sovrascrivere nulla; la sua famiglia vecchia, rimasta vuota, viene eliminata. Un titolare con altri membri non può
  entrare in un'altra famiglia;
- un membro può uscire, e allora riparte con una famiglia nuova e vuota; il titolare non può uscire.

L'invito non basta per entrare: con le iscrizioni chiuse l'email dell'invitato va abilitata su Supabase
(punto 4 di "Configurare Supabase"). Gli inviti stanno in `diet_app.household_invites`, che dalle API non
si legge: tutto passa dalle funzioni `create_invite`, `list_invites`, `revoke_invite`, `invite_info`,
`join_household`, `household_members_list`, `remove_member` e `leave_household`, che controllano chi
chiama. L'app ricontrolla la famiglia a ogni avvio, al ritorno in primo piano e dopo un errore: se
l'account è passato a un'altra famiglia, o è stato tolto, la copia locale riparte da zero.

### App installabile e offline

La webapp è una PWA (`vite-plugin-pwa`): si installa dal browser ("Aggiungi a schermata Home") e si
apre su Pianificazione. Il service worker tiene in cache l'app (HTML, JS, CSS, icone, caratteri
latini), così si riapre anche senza rete; i dati arrivano da `localStorage` e, per l'account, si
sincronizzano al ritorno online. Quando esce una nuova versione compare l'avviso "Aggiorna": la
pagina si ricarica solo se l'utente lo chiede.

### Configurare Supabase

1. Crea un progetto su [supabase.com](https://supabase.com) ed esegui
   in ordine i file di `supabase/migrations/` (SQL Editor, oppure `supabase db push` con la CLI).
   Tutto finisce nello schema dedicato `diet_app`, separato da `public` e da altre app sullo stesso progetto.
2. In **Project Settings → Data API → Exposed schemas** aggiungi `diet_app`: senza, le API rispondono
   che lo schema non esiste.
3. In **Authentication → URL Configuration** aggiungi agli indirizzi di ritorno
   `https://<owner>.github.io/<repo>/accedi` e, per lo sviluppo, `http://localhost:5173/accedi`.
4. Chi può entrare: con **Authentication → Sign In / Providers → Allow new users to sign up** acceso,
   chiunque riceve il link e l'account si crea al primo accesso. Per un uso privato spegnilo e aggiungi
   le persone da **Authentication → Users → Invite user** (arriva un'email con il link): chi non è stato
   invitato vede "Questo indirizzo non è abilitato" e non riceve nulla. Lo controlla Supabase, quindi
   vale anche per chi chiamasse le API a mano. Lascia spento **Allow anonymous sign-ins**.
   In ogni caso ognuno vede solo i dati della propria famiglia.
5. In **Authentication → Sign In / Providers → Email** porta a 10 la lunghezza minima della password: l'app
   lo chiede già, così vale anche per le chiamate dirette alle API.
6. Per il sito: in GitHub, **Settings → Secrets and variables → Actions → Variables**, crea
   `SUPABASE_URL` e `SUPABASE_ANON_KEY` (chiave *anon/publishable*: è pubblica, i dati sono protetti
   dalle regole RLS). Il deploy le passa al build.
7. In locale: copia `apps/web/.env.example` in `apps/web/.env.local` e compila le due variabili.

Il modello è in `packages/nutrition/src/planner.ts`:

- **partecipanti** con colore e pasti abituali;
- **ricette** con pasti in cui si servono, ingredienti per porzione (quantità, unità, reparto) e,
  per ogni persona, i giorni in cui la ricetta *non* è ammessa;
- **pasti**, per data e momento della giornata: un elenco di piatti, ognuno una ricetta più le persone
  che la mangiano (un solo piatto = stesso piatto per tutti), e una descrizione facoltativa. Un piatto
  può essere *già in casa* (es. un avanzo): non entra nella lista della spesa, che lo elenca a parte.
  Un pasto può avere anche solo la descrizione (es. "Cena fuori"). I pasti salvati prima della
  descrizione (solo l'elenco dei piatti) vengono riletti senza perdite;
- **prodotti aggiunti a mano** alla lista della spesa, per lunedì della settimana: nome, quantità,
  unità e reparto. Restano righe a sé anche se il prodotto viene già dai pasti e, a differenza di
  quelli, si possono eliminare (con "Annulla" per qualche secondo);
- **prodotti presi** della lista della spesa, per lunedì della settimana (`extra:<id>` per quelli
  aggiunti a mano).

Le pagine cambiano i dati solo con le funzioni pure del pacchetto (`setMeal`, `saveRecipe`,
`removeParticipant`, `addExtra`…) passate a `update` di `useAppData`; `parseAppData` scarta ciò che non riconosce
quando rilegge i dati salvati. Più schede aperte restano allineate tramite l'evento `storage`.

## Regole

- **Page smart, componenti dumb**: le page gestiscono stato, dati e navigazione; i componenti ricevono
  tutto via props e comunicano con callback `onX`.
- **Il componente sta vicino a chi lo usa**: usato da una sola pagina → `pages/<pagina>/components/`;
  da due o più → `src/components/`.
- **Una cartella per componente** in kebab-case, con `NomeComponente.tsx`, `NomeComponente.module.css`
  e `index.ts`. Solo export nominati.
- **Logica fuori dalla UI**: calcoli e regole di dominio in `packages/nutrition` (funzioni pure con test).
- **Colori solo da token** di `styles/global.css`, così il tema scuro funziona ovunque.
- **Import** fuori cartella con `@/` (→ `src/`); percorsi delle pagine sempre da `routes.ts`.
- **Commit** in formato Conventional Commits (`feat(web): …`), verificati da commitlint. Scope ammessi in
  `commitlint.config.mjs`.

## Release e pubblicazione

Il sito è su https://trash-maker.github.io/diet-app-v2/ e si aggiorna **solo alle release**, così ciò che
è online corrisponde sempre a una versione con changelog.

```bash
npm run release:dry                 # anteprima di versione e changelog
npm run release                     # bump, CHANGELOG.md, commit chore(release) e tag vX.Y.Z
git push --follow-tags origin main
```

Il push del tag avvia **Release GitHub** (`release.yml`): crea la release con le note prese da
`CHANGELOG.md` e, se è l'ultima versione stabile, avvia **Deploy GitHub Pages** (`deploy.yml`). Le
pre-release (`v1.2.0-beta.1`) e le release di versioni precedenti non sostituiscono il sito.

Senza push dei tag: Actions → Release GitHub → Run workflow, indicando il tag (viene creato sul commit
in "target" se manca). Per ripubblicare: Actions → Deploy GitHub Pages → Run workflow (tag vuoto =
ultima release).

Prima volta: in Settings → Pages scegli come sorgente **GitHub Actions**.

Prova in locale la build con il percorso di Pages:

```bash
BASE_PATH=/diet-app-v2/ npm run build    # su Windows: set BASE_PATH=/diet-app-v2/ && npm run build
```
