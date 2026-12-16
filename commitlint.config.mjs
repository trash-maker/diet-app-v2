/** @type {import('@commitlint/types').UserConfig} */
export default {
  extends: ['@commitlint/config-conventional'],
  rules: {
    // Scope ammessi: un workspace o un'area trasversale. Aggiorna la lista quando aggiungi un pacchetto.
    'scope-enum': [2, 'always', ['web', 'nutrition', 'sync', 'db', 'tsconfig', 'deps', 'release', 'ci', 'repo']],
  },
};
