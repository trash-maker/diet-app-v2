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
│       └── src/
│           ├── main.tsx         # monta <App />, importa styles/global.css
│           ├── App.tsx          # solo routing
│           ├── routes.ts        # percorsi delle pagine
│           ├── styles/global.css# token colore chiaro/scuro con light-dark()
│           ├── theme/           # tema chiaro/scuro (hook + persistenza)
│           ├── hooks/           # hook condivisi da più pagine
│           ├── components/      # componenti dumb condivisi
│           └── pages/<pagina>/  # <Nome>Page.tsx + components/, hooks/, lib/ della pagina
├── packages/
│   ├── tsconfig/                # configurazioni TypeScript condivise
│   └── nutrition/               # logica di dominio in TypeScript puro + test
└── .github/workflows/
    ├── ci.yml                   # typecheck, test, build e commitlint
    ├── release.yml              # release GitHub al push di un tag vX.Y.Z
    └── deploy.yml               # pubblicazione su GitHub Pages
```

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
