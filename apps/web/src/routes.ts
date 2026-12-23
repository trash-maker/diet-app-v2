/** Percorsi delle pagine: usali sempre da qui, mai scritti a mano nei componenti. */
export const routes = {
  home: '/',
  login: '/accedi',
  password: '/password',
  planning: '/pianificazione',
  planningDay: '/pianificazione/giorno',
  shopping: '/spesa',
  recipes: '/ricette',
  recipeNew: '/ricette/nuova',
  recipeEdit: '/ricette/:id/modifica',
  participants: '/partecipanti',
  family: '/famiglia',
  join: '/unisciti',
} as const;

/** Percorso della modifica di una ricetta. */
export const recipeEditPath = (id: string) => routes.recipeEdit.replace(':id', encodeURIComponent(id));

/** Percorso della nuova ricetta con il nome già scritto. */
export const recipeNewPath = (name: string) => `${routes.recipeNew}?nome=${encodeURIComponent(name)}`;

/** Percorso della pagina ricette con una ricetta aperta. */
export const recipePath = (id: string) => `${routes.recipes}?ricetta=${encodeURIComponent(id)}`;

/** Indirizzo completo dell'invito da mandare a chi entra in famiglia. */
export const joinUrl = (code: string) => `${window.location.origin}${import.meta.env.BASE_URL.replace(/\/$/, '')}${routes.join}#${code}`;
